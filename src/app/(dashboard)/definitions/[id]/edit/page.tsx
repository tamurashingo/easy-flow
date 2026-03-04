"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Save } from "lucide-react";
import { WorkflowConfig } from "@/lib/types";
import { WorkflowEditor } from "@/components/definition-editor/workflow-editor";

export default function EditDefinitionPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [config, setConfig] = useState<WorkflowConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/definitions/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setConfig(data.definition as WorkflowConfig);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    if (!config) return;
    setError(null);
    setSaving(true);

    const res = await fetch(`/api/definitions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ definition: config }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "保存に失敗しました");
      setSaving(false);
      return;
    }

    router.push(`/definitions/${id}`);
  };

  if (loading) return <p className="text-muted-foreground">読み込み中...</p>;
  if (!config) return <p className="text-muted-foreground">定義が見つかりません。</p>;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href={`/definitions/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            戻る
          </Button>
        </Link>
        <h1 className="text-2xl font-bold flex-1">定義編集: {id}</h1>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "保存中..." : "保存"}
        </Button>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md mb-4 text-sm">
          {error}
        </div>
      )}

      <WorkflowEditor config={config} onChange={setConfig} />
    </div>
  );
}
