"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft } from "lucide-react";
import {
  WorkflowDocument,
  WorkflowConfig,
  WorkflowDefinitionRecord,
  StepDefinition,
} from "@/lib/types";
import { ScreenForm } from "@/components/workflow/screen-form";
import { TransitionButtons } from "@/components/workflow/transition-buttons";
import { FieldDisplay } from "@/components/fields/field-display";

export default function WorkflowInstancePage() {
  const params = useParams();
  const docId = params.id as string;
  const [doc, setDoc] = useState<WorkflowDocument | null>(null);
  const [def, setDef] = useState<WorkflowDefinitionRecord | null>(null);
  const [config, setConfig] = useState<WorkflowConfig | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDoc = useCallback(async () => {
    const res = await fetch(`/api/workflows/${docId}`);
    if (!res.ok) return;
    const data = await res.json();
    setDoc(data);
    if (data._current_screen) {
      setFormData(
        (data[data._current_screen] as Record<string, unknown>) ?? {}
      );
    }
  }, [docId]);

  useEffect(() => {
    fetchDoc().then(() => setLoading(false));
  }, [fetchDoc]);

  useEffect(() => {
    if (!doc) return;
    fetch(`/api/definitions/${doc._workflow}`)
      .then((res) => res.json())
      .then((data) => {
        setDef(data);
        setConfig(data.definition as WorkflowConfig);
      });
  }, [doc?._workflow]);

  const handleSave = async () => {
    if (!doc) return;
    setSaving(true);
    setError(null);

    const res = await fetch(`/api/workflows/${docId}/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        screenId: doc._current_screen,
        data: formData,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await fetchDoc();
    }
    setSaving(false);
  };

  const handleTransition = async (step: StepDefinition) => {
    if (!doc || !config) return;
    setSaving(true);
    setError(null);

    const stepIndex = config.steps.indexOf(step);

    const res = await fetch(`/api/workflows/${docId}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stepIndex,
        screenData: formData,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await fetchDoc();
    }
    setSaving(false);
  };

  if (loading) return <p className="text-muted-foreground">読み込み中...</p>;
  if (!doc) return <p className="text-muted-foreground">ドキュメントが見つかりません。</p>;
  if (!config) return <p className="text-muted-foreground">定義を読み込み中...</p>;

  const currentScreen = config.screens.find(
    (s) => s.id === doc._current_screen
  );
  const isEnded = doc._status === "ended";

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/workflows">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            戻る
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            {def?.icon} {doc._id}
          </h1>
          <p className="text-muted-foreground text-sm">
            {def?.name} - {currentScreen?.name}
          </p>
        </div>
        <Badge variant={isEnded ? "secondary" : "default"}>
          {isEnded ? "完了" : "進行中"}
        </Badge>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md mb-4 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Main form area */}
        <div className="col-span-2">
          {currentScreen && !isEnded && (
            <Card>
              <CardHeader>
                <CardTitle>{currentScreen.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <ScreenForm
                  screen={currentScreen}
                  data={formData}
                  onChange={setFormData}
                  disabled={isEnded}
                />
                <TransitionButtons
                  steps={config.steps}
                  currentScreen={doc._current_screen}
                  formData={formData}
                  onTransition={handleTransition}
                  onSave={handleSave}
                  loading={saving}
                />
              </CardContent>
            </Card>
          )}

          {isEnded && currentScreen && (
            <Card>
              <CardHeader>
                <CardTitle>{currentScreen.name} (完了)</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-2">
                  {currentScreen.fields.map((field) => (
                    <FieldDisplay
                      key={field.name}
                      field={field}
                      value={
                        (doc[doc._current_screen] as Record<string, unknown>)?.[
                          field.name
                        ]
                      }
                    />
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar: history & previous screens */}
        <div className="space-y-4">
          {/* Previous screens data */}
          {config.screens
            .filter(
              (s) =>
                s.id !== doc._current_screen &&
                doc[s.id] !== undefined
            )
            .map((screen) => {
              const screenData = doc[screen.id] as Record<string, unknown>;
              if (!screenData) return null;
              const hasData = Object.values(screenData).some(
                (v) => v !== "" && v !== false && v !== undefined
              );
              if (!hasData) return null;
              return (
                <Card key={screen.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{screen.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="space-y-1">
                      {screen.fields.map((field) => (
                        <FieldDisplay
                          key={field.name}
                          field={field}
                          value={screenData[field.name]}
                        />
                      ))}
                    </dl>
                  </CardContent>
                </Card>
              );
            })}

          <Separator />

          {/* History */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">操作履歴</CardTitle>
            </CardHeader>
            <CardContent>
              {doc._audit_log.length === 0 ? (
                <p className="text-xs text-muted-foreground">履歴なし</p>
              ) : (
                <div className="space-y-2">
                  {[...doc._audit_log].reverse().map((log, i) => (
                    <div
                      key={i}
                      className="text-xs border-l-2 border-muted pl-3 py-1"
                    >
                      <div className="font-medium">{log.detail}</div>
                      <div className="text-muted-foreground">
                        {log.user} ・{" "}
                        {new Date(log.timestamp).toLocaleString("ja-JP")}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
