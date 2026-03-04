"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus } from "lucide-react";
import { WorkflowDefinitionRecord } from "@/lib/types";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  DRAFT: { label: "下書き", variant: "secondary" },
  ACTIVE: { label: "有効", variant: "default" },
  ARCHIVED: { label: "アーカイブ", variant: "outline" },
};

export default function DefinitionsPage() {
  const [definitions, setDefinitions] = useState<WorkflowDefinitionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/definitions")
      .then((res) => res.json())
      .then((data) => {
        setDefinitions(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">業務定義</h1>
          <p className="text-muted-foreground mt-1">
            ワークフローの定義を管理します。
          </p>
        </div>
        <Link href="/definitions/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            新規作成
          </Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-muted-foreground">読み込み中...</p>
      ) : definitions.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>業務定義がありません。</p>
          <p className="text-sm mt-1">「新規作成」から業務定義を追加してください。</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>アイコン</TableHead>
              <TableHead>ID</TableHead>
              <TableHead>名前</TableHead>
              <TableHead>ステータス</TableHead>
              <TableHead>バージョン</TableHead>
              <TableHead>画面数</TableHead>
              <TableHead>更新日</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {definitions.map((def) => {
              const config = def.definition;
              const status = statusLabels[def.status] ?? statusLabels.DRAFT;
              return (
                <TableRow key={def.id}>
                  <TableCell className="text-lg">{def.icon || "📄"}</TableCell>
                  <TableCell>
                    <Link
                      href={`/definitions/${def.workflowId}`}
                      className="text-primary hover:underline font-mono text-sm"
                    >
                      {def.workflowId}
                    </Link>
                  </TableCell>
                  <TableCell className="font-medium">{def.name}</TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                  <TableCell>v{def.version}</TableCell>
                  <TableCell>{config.screens?.length ?? 0}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(def.updatedAt).toLocaleDateString("ja-JP")}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
