# ワークフロー基盤 設計仕様書 v0.5

## 1. 概要

### 1.1 目的

Claude Code等のAIコード生成ツールで作成したアプリケーションを、GCP上に安全にデプロイできる共通基盤を提供する。Salesforceのように「制約付きの自由」を設計思想とし、フィールドの型が入力UI・バリデーション・表示フォーマットを自動決定することで、開発品質を担保する。

### 1.2 設計思想

- **型が制約を決める**: フィールドに `type: currency` と定義するだけで、入力UIは通貨フォーマット、バリデーションは数値チェック、表示は `¥1,234,567` になる。テキストフィールドで金額を入力するようなミスが構造的に起きない。
- **定義駆動**: 開発者（またはAI）が書くのはYAML/JSON形式の業務定義ファイルのみ。API・UI・バリデーション・ワークフローエンジンは基盤が自動提供する。
- **DocumentDB前提**: 業務ごと・画面ごとにスキーマが異なるため、RDBではなくDocumentDB（Firestore / MongoDB等）にデータを保存する。

### 1.3 利用者

- 社内の開発者に提供する内部プラットフォーム

### 1.4 技術スタック

- フロントエンド: TypeScript / Next.js
- バックエンド: Ruby（Rails API mode）
- データストア: DocumentDB（Firestore / MongoDB）
- インフラ: GCP（Cloud Run + Firestore 等）

---

## 2. コアコンセプト

### 2.1 3つの画面

| 画面 | 対象ユーザー | 役割 |
|------|-------------|------|
| 業務定義画面 | 開発者・管理者 | 業務フロー・画面・遷移ルール・マッピングを定義する |
| 業務運用画面 | 実務担当者 | 定義された業務を実行する（フォーム入力・遷移操作） |
| 監査画面 | 管理者・監査担当 | 全操作ログ・データ系譜・業務別ステータスを確認する |

### 2.2 定義の階層構造

```
業務定義（Workflow）
├── メタ情報（ID, 名前, アイコン）
├── 開始トリガー（manual / csv_upload / api / flow_link）
├── 画面定義（Screen）× N
│   └── フィールド定義（Field）× N
│       └── 型（type）→ 入力UI・バリデーション・表示が自動決定
├── 遷移定義（Step）× N
│   ├── 条件分岐（同一画面から複数の遷移先）
│   ├── 差戻し（前画面への戻り）
│   ├── フロー間遷移（別業務フローの起動）
│   └── データマッピング（画面間のフィールドコピー）
└── 終了画面（end_screens）
```

### 2.3 画面とデータの関係

- **画面とデータは 1:1**
- 1つの画面定義が1つのデータ構造（ドキュメント内のネストされたオブジェクト）に対応する
- 1つの業務インスタンス（案件）= 1つのDocumentDBドキュメント
- ドキュメント内に各画面のデータがネストされて保存される

---

## 3. フィールド型定義

型を指定するだけで、入力UI・バリデーション・表示フォーマットが自動決定される。

| type | 入力UI | 自動バリデーション | 表示フォーマット |
|------|--------|-------------------|-----------------|
| `text` | テキスト入力 | `max_length` | そのまま |
| `textarea` | 複数行テキスト | `max_length` | そのまま（長い場合は省略） |
| `integer` | 数値入力（整数） | `min`, `max`, 整数チェック | カンマ区切り |
| `decimal` | 数値入力（小数） | `min`, `max`, `precision` | 小数点表示 |
| `currency` | 通貨入力（¥プレフィックス） | 数値チェック, `min`, `max` | `¥1,234,567` |
| `percent` | %入力（%サフィックス） | 0〜100, 数値チェック | `10%` |
| `date` | 日付ピッカー | 日付形式 | `2025-01-15` |
| `datetime` | 日時ピッカー | 日時形式 | `2025-01-15 10:00` |
| `time` | 時刻ピッカー | 時刻形式 | `10:00` |
| `select` | ドロップダウン | `options` 内の値のみ | ラベル表示 |
| `boolean` | トグルスイッチ | `true` / `false` | はい / いいえ |
| `email` | メール入力 | メール形式チェック | リンク付き表示 |
| `phone` | 電話番号入力 | 電話形式チェック | そのまま |
| `url` | URL入力 | URL形式チェック | リンク付き表示 |

### 3.1 フィールド定義の共通属性

```yaml
fields:
  - name: "amount"           # フィールド名（英字, API・DB上のキー）
    label: "見積金額"         # 表示ラベル
    type: "currency"          # 型（上記テーブルから選択）
    required: true            # 必須かどうか
    default: 0                # デフォルト値（"today" で当日日付）
    min: 0                    # 最小値（数値系のみ）
    max: 999999999            # 最大値（数値系のみ）
    max_length: 200           # 最大文字数（テキスト系のみ）
    placeholder: "例: ..."    # プレースホルダー
    options:                  # 選択肢（select型のみ）
      - value: "approved"
        label: "承認"
    currency: "JPY"           # 通貨コード（currency型のみ）
    rows: 4                   # 表示行数（textarea型のみ）
```

---

## 4. 業務定義（Workflow）

### 4.1 業務定義の構造

```yaml
workflow:
  id: "wf_quote"
  name: "見積承認業務"
  icon: "📋"
  description: "見積書の作成→上長承認→顧客送付"
  triggers:
    - manual
    - csv_upload

  screens:
    - id: "scr_draft"
      name: "見積作成"
      description: "営業担当が見積書を作成する"
      fields:
        - name: "title"
          label: "見積件名"
          type: "text"
          required: true
        # ... 以下フィールド定義

  steps:
    # 遷移定義（後述）

  end_screens:
    - "scr_send"
    - "scr_rejected"
```

### 4.2 開始トリガー

業務の開始方法を定義する。複数指定可能。

| trigger | 説明 |
|---------|------|
| `manual` | ユーザーがボタンを押して手動で開始 |
| `csv_upload` | CSVファイルをアップロードして一括作成 |
| `api` | 外部システムから特定のURLを叩いて開始 |
| `flow_link` | 別フローからのフロー間遷移で自動作成される |

---

## 5. 遷移定義（Step）

### 5.1 遷移タイプ

| type | 説明 | 挙動 |
|------|------|------|
| `advance` | 通常の前進 | 次画面のデフォルト値を設定し、マッピングを適用 |
| `back` | 差戻し（前画面への戻り） | 前画面の既存データを復元。戻った履歴も記録される |
| `flow_link` | 別フローの起動 | 別フローに新しいドキュメントを作成。データマッピング付き |
| `end` | その場で業務完了 | ドキュメントのステータスを `ended` に変更 |

### 5.2 遷移定義の構造

```yaml
steps:
  # 通常の前進
  - from: "scr_draft"
    to: "scr_approval"
    type: "advance"
    condition: "submit"
    label: "承認依頼"
    mappings:
      - from: "scr_draft.amount"
        to: "approved_amount"

  # 条件分岐（同一画面から複数定義）
  - from: "scr_approval"
    to: "scr_send"
    type: "advance"
    condition: "approval_result=='approved'"
    label: "承認→送付"

  - from: "scr_approval"
    to: "scr_rejected"
    type: "advance"
    condition: "approval_result=='rejected'"
    label: "却下→終了"

  - from: "scr_approval"
    to: "scr_draft"
    type: "back"
    condition: "approval_result=='revision'"
    label: "差戻し→再編集"

  # フロー間遷移
  - from: "scr_pay"
    to: null
    type: "flow_link"
    condition: "receipt_received==false"
    label: "領収書催促フローへ"
    flow_link:
      target_workflow: "wf_receipt_remind"
      mappings:
        - from: "scr_apply.applicant_name"
          to: "target_name"
        - from: "scr_pay.payment_amount"
          to: "original_amount"

  # その場で終了
  - from: "scr_pay"
    to: null
    type: "end"
    condition: "receipt_received==true"
    label: "完了"
```

### 5.3 条件分岐

- 同一の `from` 画面を持つ遷移定義を複数記述すると条件分岐になる
- フォームのフィールド値に応じて、利用可能な遷移ボタンがリアルタイムで切り替わる
- 条件式の形式: `フィールド名=='値'` または `フィールド名==true/false`
- `submit` は無条件（常にマッチ）

### 5.4 データマッピング

画面遷移時に、前の画面（またはそれ以前の画面）のフィールド値を次の画面のフィールドにコピーする。

```yaml
mappings:
  # 直前の画面からコピー
  - from: "scr_mgr.mgr_amount"
    to: "payment_amount"

  # 2つ前の画面からコピー（A→B→Cの遷移で、AのデータをCにコピー）
  - from: "scr_apply.applicant_name"
    to: "target_name"
```

- `from` の形式: `画面ID.フィールド名`
- `to` の形式: `フィールド名`（遷移先画面のフィールド）
- フロー間遷移の場合、`flow_link.mappings` に記述する

---

## 6. ドキュメント構造（DocumentDB）

### 6.1 ドキュメントの全体構造

1つの業務インスタンス（案件）= 1つのドキュメント。

```json
{
  "_id": "QT-001",
  "_workflow": "wf_quote",
  "_current_screen": "scr_approval",
  "_status": "active",
  "_created_at": "2026-02-28T10:00:00Z",
  "_updated_at": "2026-02-28T14:30:00Z",

  "_lineage": {
    "origin": { "wf": "wf_quote", "doc": "QT-001" },
    "parent": null,
    "children": []
  },

  "_history": [
    {
      "screen": "scr_draft",
      "action": "advance",
      "to": "scr_approval",
      "at": "2026-02-28T12:00:00Z",
      "data": {
        "title": "Webサイトリニューアル",
        "customer_name": "ABC株式会社",
        "amount": "3000000"
      }
    }
  ],

  "_audit_log": [
    {
      "action": "create",
      "user": "yamada@example.com",
      "screen": "scr_draft",
      "timestamp": "2026-02-28T10:00:00Z",
      "detail": "新規作成"
    },
    {
      "action": "advance",
      "user": "yamada@example.com",
      "screen": "scr_draft→scr_approval",
      "timestamp": "2026-02-28T12:00:00Z",
      "detail": "承認依頼"
    }
  ],

  "scr_draft": {
    "title": "Webサイトリニューアル",
    "customer_name": "ABC株式会社",
    "amount": "3000000",
    "tax_rate": 10,
    "delivery_date": "2026-06-30",
    "notes": ""
  },

  "scr_approval": {
    "approved_amount": "3000000",
    "approval_result": "",
    "approver_comment": ""
  }
}
```

### 6.2 システムフィールド（`_` プレフィックス）

| フィールド | 型 | 説明 |
|-----------|-----|------|
| `_id` | string | ドキュメントID（例: `QT-001`, `EX-003`） |
| `_workflow` | string | 業務定義ID |
| `_current_screen` | string | 現在の画面ID |
| `_status` | string | `active` or `ended` |
| `_created_at` | ISO8601 | 作成日時 |
| `_updated_at` | ISO8601 | 最終更新日時 |
| `_lineage` | object | データ系譜（後述） |
| `_history` | array | 画面遷移履歴（後述） |
| `_audit_log` | array | 操作ログ（後述） |

### 6.3 画面データ

ドキュメントのトップレベルに `画面ID` をキーとしてネストされる。

```json
{
  "scr_draft": { "title": "...", "amount": "3000000" },
  "scr_approval": { "approved_amount": "3000000", "approval_result": "" }
}
```

---

## 7. データ系譜（Lineage）

ドキュメントがどのフローのどのドキュメントから派生したかを追跡する。

### 7.1 構造

```json
{
  "_lineage": {
    "origin": {
      "wf": "wf_expense",
      "doc": "EX-001"
    },
    "parent": {
      "wf": "wf_expense",
      "doc": "EX-001",
      "screen": "scr_pay"
    },
    "children": ["RC-001"]
  }
}
```

| フィールド | 説明 |
|-----------|------|
| `origin` | そもそもの起点ドキュメント。フロー間遷移を何度経ても最初の起点を保持する |
| `parent` | 直接の親ドキュメント。どのフローのどのドキュメントのどの画面から派生したか |
| `children` | このドキュメントから派生した子ドキュメントのIDリスト |

### 7.2 系譜の例

```
EX-001（経費精算）
  └─ scr_pay（振込完了）で領収書未受領
       └─→ RC-001（領収書催促）が自動作成

RC-001._lineage:
  origin:  { wf: "wf_expense", doc: "EX-001" }   ← 起点は経費精算
  parent:  { wf: "wf_expense", doc: "EX-001", screen: "scr_pay" }

EX-001._lineage:
  origin:  { wf: "wf_expense", doc: "EX-001" }   ← 自身が起点
  parent:  null
  children: ["RC-001"]
```

---

## 8. 画面遷移履歴（History）

画面を遷移するたびに、そのときのデータスナップショットとともに記録する。差戻しも記録される。

### 8.1 構造

```json
{
  "_history": [
    {
      "screen": "scr_draft",
      "action": "advance",
      "to": "scr_approval",
      "at": "2026-02-28T12:00:00Z",
      "data": { "title": "...", "amount": "3000000" }
    },
    {
      "screen": "scr_approval",
      "action": "back",
      "to": "scr_draft",
      "at": "2026-03-01T11:00:00Z",
      "data": { "approval_result": "revision", "approver_comment": "金額再検討" }
    }
  ]
}
```

### 8.2 action の種類

| action | 説明 |
|--------|------|
| `advance` | 通常の前進遷移 |
| `back` | 差戻し（前画面への戻り） |
| `flow_link` | 別フローへの分岐（`to` にはフロー先の情報が入る） |
| `end` | 業務完了（`to` は `null`） |

---

## 9. 監査ログ（Audit Log）

すべての操作（作成・保存・遷移・差戻し・フロー間遷移）を記録する。

### 9.1 構造

```json
{
  "_audit_log": [
    {
      "action": "create",
      "user": "yamada@example.com",
      "screen": "scr_draft",
      "timestamp": "2026-02-28T10:00:00Z",
      "detail": "新規作成"
    },
    {
      "action": "advance",
      "user": "yamada@example.com",
      "screen": "scr_draft→scr_approval",
      "timestamp": "2026-02-28T12:00:00Z",
      "detail": "承認依頼"
    },
    {
      "action": "flow_link",
      "user": "system",
      "screen": "scr_pay→wf_receipt_remind",
      "timestamp": "2026-03-01T10:00:00Z",
      "detail": "催促フロー起動→RC-001"
    }
  ]
}
```

### 9.2 action の種類

| action | 説明 |
|--------|------|
| `create` | ドキュメント新規作成 |
| `create_from_flow` | フロー間遷移による自動作成 |
| `save` | 一時保存 |
| `advance` | 前進遷移 |
| `back` | 差戻し |
| `flow_link` | 別フロー起動 |
| `end` | 業務完了 |

---

## 10. サンプル業務定義

### 10.1 見積承認業務 (`wf_quote`)

```
開始トリガー: 手動

フロー:
  見積作成 ──[承認依頼]──→ 上長承認 ──[承認]──→ 顧客送付 ⏹
                              │
                              ├──[却下]──→ 却下終了 ⏹
                              │
                              └──[差戻し]──→ 見積作成（↩戻る）

画面:
  1. 見積作成: 件名(text), 顧客名(text), 金額(currency), 税率(percent), 納品日(date), 備考(textarea)
  2. 上長承認: 承認結果(select:承認/却下/差戻し), 承認金額(currency), コメント(textarea)
  3. 顧客送付: 送付日(date), メール(email), 方法(select) ⏹
  4. 却下終了: 却下理由(textarea) ⏹

マッピング:
  見積作成→上長承認: amount → approved_amount
  上長承認→却下終了: approver_comment → reject_reason
```

### 10.2 経費精算 (`wf_expense`)

```
開始トリガー: 手動

フロー:
  経費申請 ──[承認依頼]──→ 上長承認 ──[承認]──→ 振込完了 ──[領収書あり]──→ 完了 ⏹
                              │                    │
                              └──[却下]──→ 却下終了 ⏹  └──[領収書なし]──→ 🔗 領収書催促フロー

画面:
  1. 経費申請: 申請者(text), 部署(select), 区分(select), 金額(currency), 目的(textarea), 領収書URL(url)
  2. 上長承認: 結果(select:承認/却下), 承認金額(currency), コメント(textarea)
  3. 振込完了: 振込日(date), 金額(currency), 領収書受領(boolean)
  4. 上長却下: 最終コメント(textarea) ⏹

マッピング:
  経費申請→上長承認: amount → mgr_amount
  上長承認→振込完了: mgr_amount → payment_amount
  上長承認→却下終了: mgr_comment → final_comment

フロー間遷移:
  振込完了（receipt_received==false）→ wf_receipt_remind
    scr_apply.applicant_name → target_name
    scr_pay.payment_amount → original_amount
    scr_pay.payment_date → payment_date
```

### 10.3 領収書催促 (`wf_receipt_remind`)

```
開始トリガー: 別フローから (flow_link)

フロー:
  催促送信 ──[結果記録へ]──→ 結果記録 ⏹

画面:
  1. 催促送信: 催促先(text), 元金額(currency), 振込日(date), 催促日(date), 方法(select), メッセージ(textarea)
  2. 結果記録: 受領(boolean), 受領日(date), 備考(textarea) ⏹
```

---

## 11. 監査画面の機能

### 11.1 サマリー統計

- 総ドキュメント数
- 進行中件数
- 総操作数
- 派生ドキュメント数（フロー間遷移で作られたもの）

### 11.2 業務別ステータス

各業務のどの画面に何件滞留しているかを一覧表示。ボトルネック発見に使用。

### 11.3 ドキュメント監査

各案件を展開すると以下が表示される:
- データ系譜（Lineage）: 起源・親・子の関係
- 全画面のデータスナップショット
- 操作ログ（時系列）

### 11.4 全体タイムライン

全業務横断の操作ログ。以下でフィルタリング可能:
- 業務種別
- 操作種別（作成/保存/進行/差戻し/完了/FL起動等）
- ユーザー

---

## 12. 今後の拡張候補

### 12.1 インフラ・デプロイ

- GCPデプロイ基盤（Cloud Run + Firestore + Terraform テンプレート）
- 認証・認可（Google Workspace SSO、画面・操作単位の権限制御）
- マルチテナンシー

### 12.2 機能拡張

- 業務定義のGUI編集（定義画面でのドラッグ&ドロップ等）
- 一覧画面のカスタマイズ（表示カラム・ソート・検索条件の定義）
- ファイルアップロード型（`file` 型の追加）
- リレーション型（他の業務のドキュメントへの参照）
- 通知機能（遷移時のメール/Slack通知）
- SLA・期限管理（画面滞留時間のアラート）

### 12.3 AI連携

- RULES.md / Claude Code用プロンプト: AIに業務定義YAMLだけを書かせるための制約定義
- 業務定義の自動生成: 自然言語での業務説明からYAMLを自動生成
