"use client";

import { useState } from "react";
import { WorkflowConfig, StepDefinition } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { StepEditor } from "./step-editor";

interface StepListEditorProps {
  config: WorkflowConfig;
  onChange: (config: WorkflowConfig) => void;
}

const STEP_TYPE_LABELS: Record<string, string> = {
  advance: "前進",
  back: "差戻し",
  flow_link: "FL",
  end: "終了",
};

export function StepListEditor({ config, onChange }: StepListEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  const saveStep = (step: StepDefinition) => {
    if (editingIndex !== null) {
      const steps = config.steps.map((s, i) =>
        i === editingIndex ? step : s
      );
      onChange({ ...config, steps });
      setEditingIndex(null);
    } else {
      onChange({ ...config, steps: [...config.steps, step] });
      setAdding(false);
    }
  };

  const removeStep = (index: number) => {
    onChange({
      ...config,
      steps: config.steps.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">遷移一覧</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAdding(true)}
        >
          <Plus className="h-3 w-3 mr-1" />
          遷移追加
        </Button>
      </div>

      {config.steps.length === 0 ? (
        <p className="text-sm text-muted-foreground">遷移なし</p>
      ) : (
        <div className="space-y-2">
          {config.steps.map((step, i) => {
            const fromScreen = config.screens.find(
              (s) => s.id === step.from
            );
            const toScreen = config.screens.find((s) => s.id === step.to);

            return (
              <Card key={i}>
                <CardContent className="py-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Badge variant="outline">
                      {STEP_TYPE_LABELS[step.type] ?? step.type}
                    </Badge>
                    <span className="font-mono text-xs">
                      {fromScreen?.name ?? step.from}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="font-mono text-xs">
                      {step.type === "end"
                        ? "(終了)"
                        : step.type === "flow_link"
                        ? step.flow_link?.target_workflow ?? "(FL)"
                        : toScreen?.name ?? step.to}
                    </span>
                    <span className="text-muted-foreground">|</span>
                    <span>{step.label}</span>
                    <span className="text-muted-foreground text-xs">
                      条件: {step.condition}
                    </span>
                    {(step.mappings?.length ?? 0) > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        マッピング {step.mappings!.length}件
                      </Badge>
                    )}
                    <div className="ml-auto flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingIndex(i)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeStep(i)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <StepEditor
        step={editingIndex !== null ? config.steps[editingIndex] : null}
        config={config}
        open={editingIndex !== null || adding}
        onClose={() => {
          setEditingIndex(null);
          setAdding(false);
        }}
        onSave={saveStep}
      />
    </div>
  );
}
