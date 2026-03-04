"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { WorkflowDefinitionRecord, WorkflowConfig } from "@/lib/types";

export default function DefinitionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [def, setDef] = useState<WorkflowDefinitionRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/definitions/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        setDef(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("この定義をアーカイブしますか？")) return;
    await fetch(`/api/definitions/${id}`, { method: "DELETE" });
    router.push("/definitions");
  };

  if (loading) return <p className="text-muted-foreground">読み込み中...</p>;
  if (!def) return <p className="text-muted-foreground">定義が見つかりません。</p>;

  const config = def.definition as WorkflowConfig;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/definitions">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            戻る
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            {def.icon} {def.name}
          </h1>
          <p className="text-muted-foreground text-sm">{def.description}</p>
        </div>
        <Link href={`/definitions/${id}/edit`}>
          <Button variant="outline" size="sm">
            <Pencil className="h-4 w-4 mr-1" />
            編集
          </Button>
        </Link>
        <Button variant="destructive" size="sm" onClick={handleDelete}>
          <Trash2 className="h-4 w-4 mr-1" />
          アーカイブ
        </Button>
      </div>

      <div className="grid gap-4 mb-6 grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">ID</CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-sm">{def.workflowId}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">ステータス</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge>{def.status}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">バージョン</CardTitle>
          </CardHeader>
          <CardContent>v{def.version}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">IDプレフィックス</CardTitle>
          </CardHeader>
          <CardContent className="font-mono">{def.idPrefix}</CardContent>
        </Card>
      </div>

      <Separator className="my-6" />

      <h2 className="text-lg font-semibold mb-4">画面定義</h2>
      <div className="space-y-4">
        {config.screens.map((screen, i) => (
          <Card key={screen.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">#{i + 1}</span>
                {screen.name}
                <span className="font-mono text-xs text-muted-foreground">
                  ({screen.id})
                </span>
                {def.endScreens.includes(screen.id) && (
                  <Badge variant="outline">終了画面</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {screen.description && (
                <p className="text-sm text-muted-foreground mb-3">
                  {screen.description}
                </p>
              )}
              <div className="space-y-1">
                {screen.fields.map((field) => (
                  <div
                    key={field.name}
                    className="flex items-center gap-3 text-sm py-1"
                  >
                    <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">
                      {field.type}
                    </span>
                    <span className="font-medium">{field.label}</span>
                    <span className="text-muted-foreground font-mono text-xs">
                      {field.name}
                    </span>
                    {field.required && (
                      <Badge variant="destructive" className="text-[10px] px-1 py-0">
                        必須
                      </Badge>
                    )}
                    {field.readOnly && (
                      <Badge variant="secondary" className="text-[10px] px-1 py-0">
                        読み取り専用
                      </Badge>
                    )}
                    {field.source && (
                      <Badge variant="outline" className="text-[10px] px-1 py-0">
                        引き継ぎ: {field.source}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Separator className="my-6" />

      <h2 className="text-lg font-semibold mb-4">遷移定義</h2>
      <div className="space-y-2">
        {config.steps.map((step, i) => (
          <Card key={i}>
            <CardContent className="py-3">
              <div className="flex items-center gap-3 text-sm">
                <Badge variant="outline">{step.type}</Badge>
                <span className="font-mono text-xs">{step.from}</span>
                <span className="text-muted-foreground">→</span>
                <span className="font-mono text-xs">
                  {step.to ?? step.flow_link?.target_workflow ?? "(終了)"}
                </span>
                <span className="text-muted-foreground">|</span>
                <span>{step.label}</span>
                <span className="text-muted-foreground text-xs">
                  条件: {step.condition}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
