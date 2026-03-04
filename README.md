# Easy-Flow

YAML 定義ファイルで業務フローを構築・実行できるワークフローエンジンです。
フィールドの型宣言ひとつで入力 UI・バリデーション・表示フォーマットが自動決定される「型駆動」設計を採用しています。

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フロントエンド | Next.js / React 19 / TypeScript / Tailwind CSS / shadcn/ui |
| バックエンド | Next.js API Routes |
| DB（定義） | PostgreSQL 16（Prisma ORM） |
| DB（実行データ） | MongoDB 7 |
| ワークフロー定義 | YAML |

## セットアップ

### 前提

- Docker / Docker Compose

### 手順

```bash
# 1. リポジトリをクローン
git clone <repository-url>
cd easy-flow

# 2. 環境変数ファイルを作成
cp .env.example .env

# 3. コンテナを起動（app / postgres / mongo）
make up

# 4. DB マイグレーション
make db-migrate

# 5. サンプル業務定義を投入
make db-seed
```

`.env` のデフォルト値:

```
DATABASE_URL="postgresql://easyflow:easyflow@localhost:5432/easyflow?schema=public"
MONGODB_URI="mongodb://easyflow:easyflow@localhost:27017/easyflow?authSource=admin"
```

## 動かし方

```bash
make up          # コンテナ起動（http://localhost:3000）
make down        # コンテナ停止
make logs        # app コンテナのログ表示
make build       # イメージ再ビルド
make db-migrate  # Prisma マイグレーション実行
make db-seed     # samples/*.yml をシード投入
make db-reset    # DB リセット（データ全削除）
make dev         # ローカル npm run dev
make studio      # Prisma Studio 起動
```

起動後、ブラウザで http://localhost:3000 を開くと 3 つの画面にアクセスできます。

| 画面 | パス | 用途 |
|------|------|------|
| 業務運用 | `/workflows` | ワークフローの新規作成・フォーム入力・遷移実行 |
| 業務定義 | `/definitions` | 業務定義の作成・編集・一覧管理 |
| 監査 | `/audit` | 統計サマリー・操作タイムライン・ステータス集計 |

## 業務の定義方法

業務は YAML ファイルで定義します。`samples/` ディレクトリにサンプルがあります。

### 基本構造

```yaml
workflow:
  id: "wf_quote"              # 一意な業務 ID
  name: "見積承認業務"          # 表示名
  icon: "📋"                   # アイコン（絵文字）
  description: "見積書の作成→上長承認→顧客送付"
  triggers:
    - manual                   # トリガー種別（後述）

  screens: [...]               # 画面定義
  steps: [...]                 # 遷移ルール
  end_screens: [...]           # 終了画面の ID 一覧
```

### トリガー種別

| 値 | 意味 |
|----|------|
| `manual` | 手動で新規作成 |
| `csv_upload` | CSV アップロードで起票 |
| `api` | 外部 API 呼び出しで起票 |
| `flow_link` | 他の業務からのフローリンクで起票 |

### 画面定義（screens）

```yaml
screens:
  - id: "scr_draft"
    name: "見積作成"
    description: "営業担当が見積書を作成する"
    fields:
      - name: "title"
        label: "見積件名"
        type: "text"
        required: true
        max_length: 200
        placeholder: "例: Webサイトリニューアル"
      - name: "amount"
        label: "見積金額"
        type: "currency"
        required: true
        currency: "JPY"
```

### フィールド型

型の宣言だけで入力 UI・バリデーション・表示フォーマットが自動的に決まります。

| 型 | 入力 UI | 表示例 | 主なオプション |
|----|---------|--------|---------------|
| `text` | テキスト入力 | そのまま表示 | `max_length` |
| `textarea` | 複数行テキスト | 100 文字で省略 | `rows`, `max_length` |
| `integer` | 数値入力（整数） | `1,234` | `min`, `max` |
| `decimal` | 数値入力（小数） | `1,234.56` | `min`, `max`, `precision` |
| `currency` | 数値入力（¥ プレフィックス） | `¥1,234,567` | `min`, `max`, `currency` |
| `percent` | 数値入力（% サフィックス） | `10%` | `min`, `max` |
| `date` | 日付ピッカー | `2025-01-15` | `default: "today"` |
| `datetime` | 日時ピッカー | `2025-01-15 10:30` | — |
| `time` | 時刻ピッカー | `10:30` | — |
| `select` | ドロップダウン | 選択肢のラベル | `options` |
| `boolean` | トグルスイッチ | はい / いいえ | — |
| `email` | メール入力 | mailto リンク | — |
| `phone` | 電話番号入力 | そのまま表示 | — |
| `url` | URL 入力 | クリック可能なリンク | — |

#### フィールド共通オプション

```yaml
- name: "field_name"        # フィールドキー（必須）
  label: "表示ラベル"        # 画面表示名（必須）
  type: "text"              # 型（必須）
  required: true            # 必須フラグ
  readOnly: true            # 読み取り専用
  default: "初期値"          # デフォルト値（date 型は "today" 可）
  placeholder: "入力例"      # プレースホルダー
  source: "scr_draft.amount" # 他画面のフィールドから自動転記
```

### 遷移ルール（steps）

画面間の遷移を定義します。

```yaml
steps:
  # 通常遷移
  - from: "scr_draft"
    to: "scr_approval"
    type: "advance"
    condition: "submit"          # "submit" = 常に遷移可能
    label: "承認依頼"
    mappings:                    # データマッピング（任意）
      - from: "scr_draft.amount"
        to: "approved_amount"

  # 条件分岐
  - from: "scr_approval"
    to: "scr_send"
    type: "advance"
    condition: "approval_result=='approved'"  # フィールド値による条件
    label: "承認→送付"

  # 差戻し
  - from: "scr_approval"
    to: "scr_draft"
    type: "back"
    condition: "approval_result=='revision'"
    label: "差戻し→再編集"

  # 終了
  - from: "scr_send"
    to: null
    type: "end"
    condition: "submit"
    label: "送付完了"
```

#### 遷移タイプ

| type | 動作 |
|------|------|
| `advance` | 次の画面へ進む |
| `back` | 前の画面へ戻る |
| `flow_link` | 別の業務を新規起票してリンク |
| `end` | 業務を完了する |

#### 条件式

- `"submit"` — 常に遷移可能（ボタンが常に表示される）
- `"field_name=='value'"` — フィールド値が一致する場合のみ遷移可能
- `"field_name==true"` / `"field_name==false"` — boolean フィールドの判定

### データマッピング

画面間でデータを引き継ぐ方法は 2 つあります。

**1. フィールドレベル（`source`）**

フィールド定義に `source` を指定すると、遷移時に自動転記されます。

```yaml
fields:
  - name: "approved_amount"
    source: "scr_draft.amount"    # scr_draft 画面の amount を転記
```

**2. ステップレベル（`mappings`）**

遷移ルールに `mappings` を指定して、明示的にマッピングします。

```yaml
steps:
  - from: "scr_draft"
    to: "scr_approval"
    type: "advance"
    condition: "submit"
    label: "承認依頼"
    mappings:
      - from: "scr_draft.amount"   # 転記元: 画面ID.フィールド名
        to: "approved_amount"       # 転記先: フィールド名（遷移先画面）
```

### フローリンク（業務間連携）

ある業務から別の業務を起票し、親子関係を自動追跡できます。

```yaml
steps:
  - from: "scr_pay"
    to: null
    type: "flow_link"
    condition: "receipt_received==false"
    label: "領収書催促を起票"
    flow_link:
      target_workflow: "wf_receipt_remind"  # 起票する業務 ID
      mappings:                             # 子業務への初期データ
        - from: "scr_apply.applicant_name"
          to: "scr_remind.target_name"
```

フローリンク先の業務は `triggers` に `flow_link` を含める必要があります。

### 終了画面

業務の最終状態となる画面を列挙します。

```yaml
end_screens:
  - "scr_send"       # 正常終了
  - "scr_rejected"   # 却下終了
```

## サンプル業務定義

`samples/` ディレクトリに 3 つのサンプルがあります。

| ファイル | 業務名 | フロー概要 |
|---------|--------|-----------|
| `wf_quote.yml` | 見積承認業務 | 見積作成 → 上長承認（承認/却下/差戻し） → 顧客送付 |
| `wf_expense.yml` | 経費精算 | 経費申請 → 上長承認 → 支払処理（→ 領収書催促へフローリンク） |
| `wf_receipt_remind.yml` | 領収書催促 | 催促送信 → 結果記録（経費精算からのフローリンクで起票） |

## API

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/workflows` | インスタンス一覧（`?workflowId=`, `?status=` でフィルタ） |
| POST | `/api/workflows` | 新規インスタンス作成 |
| GET | `/api/workflows/:id` | インスタンス詳細取得 |
| POST | `/api/workflows/:id/save` | 一時保存（遷移なし） |
| POST | `/api/workflows/:id/transition` | 遷移実行 |
| GET | `/api/definitions` | 業務定義一覧 |
| POST | `/api/definitions` | 業務定義作成 |
| GET | `/api/definitions/:id` | 業務定義詳細取得 |
| GET | `/api/audit/summary` | 統計サマリー |
| GET | `/api/audit/timeline` | 操作タイムライン（`?workflowId=`, `?action=`, `?limit=` でフィルタ） |

## プロジェクト構成

```
easy-flow/
├── samples/                  # 業務定義 YAML
├── prisma/
│   ├── schema.prisma         # DB スキーマ（定義・採番）
│   └── seed.ts               # YAML → DB 投入スクリプト
├── src/
│   ├── app/
│   │   ├── api/              # API ルート
│   │   └── (dashboard)/      # 画面（業務運用・業務定義・監査）
│   ├── components/
│   │   ├── ui/               # shadcn/ui コンポーネント
│   │   ├── fields/           # フィールド描画（入力・表示）
│   │   ├── workflow/         # 業務実行 UI
│   │   ├── definition-editor/ # 業務定義エディタ
│   │   └── layout/           # サイドバー等
│   └── lib/
│       ├── types/            # 型定義
│       ├── db/               # DB 接続（Prisma / MongoDB）
│       └── engine/           # ワークフローエンジン
│           ├── transition.ts # 遷移実行
│           ├── condition.ts  # 条件評価
│           ├── mapping.ts    # データマッピング
│           ├── validator.ts  # バリデーション
│           ├── field-types.ts # 型レジストリ
│           └── document.ts   # ドキュメント操作
├── docker-compose.yml
├── Dockerfile
├── Makefile
└── .env.example
```

## DB 構成

**PostgreSQL**（Prisma）— 業務定義と採番管理

- `WorkflowDefinition` — YAML から変換された業務定義を JSON として格納
- `DocumentSequence` — 業務ごとの連番管理（`QT-001`, `QT-002`, ...）

**MongoDB** — ワークフローインスタンス（実行データ）

- `workflow_instances` コレクション — 画面データ・操作履歴・監査ログをドキュメントとして格納
