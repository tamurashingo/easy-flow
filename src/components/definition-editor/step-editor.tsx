"use client";

import { useState } from "react";
import { StepDefinition, StepType, WorkflowConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { HelpCircle } from "lucide-react";
import { MappingEditor } from "./mapping-editor";

interface StepEditorProps {
  step: StepDefinition | null;
  config: WorkflowConfig;
  open: boolean;
  onClose: () => void;
  onSave: (step: StepDefinition) => void;
}

const STEP_TYPES: { value: StepType; label: string }[] = [
  { value: "advance", label: "前進" },
  { value: "back", label: "差戻し" },
  { value: "flow_link", label: "フローリンク" },
  { value: "end", label: "終了" },
];

const EMPTY_STEP: StepDefinition = {
  from: "",
  to: "",
  type: "advance",
  condition: "submit",
  label: "",
};

export function StepEditor({
  step,
  config,
  open,
  onClose,
  onSave,
}: StepEditorProps) {
  const [draft, setDraft] = useState<StepDefinition>(step ?? EMPTY_STEP);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setDraft(step ?? EMPTY_STEP);
    } else {
      onClose();
    }
  };

  const update = <K extends keyof StepDefinition>(
    key: K,
    value: StepDefinition[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleTypeChange = (type: StepType) => {
    setDraft((prev) => {
      const next: StepDefinition = {
        ...prev,
        type,
        to: type === "end" ? null : prev.to ?? "",
      };
      if (type === "flow_link") {
        next.flow_link = prev.flow_link ?? {
          target_workflow: "",
          mappings: [],
        };
        next.to = null;
      } else {
        delete next.flow_link;
      }
      if (type === "advance" || type === "back") {
        next.mappings = prev.mappings ?? [];
      }
      return next;
    });
  };

  const handleSave = () => {
    if (!draft.from || !draft.label) return;
    onSave(draft);
    onClose();
  };

  const fromScreen = config.screens.find((s) => s.id === draft.from);
  const availableFields = fromScreen?.fields ?? [];

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{step ? "遷移編集" : "遷移追加"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>遷移元画面</Label>
              <Select
                value={draft.from}
                onValueChange={(v) => update("from", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="選択" />
                </SelectTrigger>
                <SelectContent>
                  {config.screens.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>遷移タイプ</Label>
              <Select
                value={draft.type}
                onValueChange={(v) => handleTypeChange(v as StepType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STEP_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {draft.type !== "end" && draft.type !== "flow_link" && (
            <div className="space-y-1.5">
              <Label>遷移先画面</Label>
              <Select
                value={draft.to ?? ""}
                onValueChange={(v) => update("to", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="選択" />
                </SelectTrigger>
                <SelectContent>
                  {config.screens.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>ボタンラベル</Label>
            <Input
              value={draft.label}
              onChange={(e) => update("label", e.target.value)}
              placeholder="次へ"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1">
              <Label>条件</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-xs">
                    <p className="text-xs">
                      &quot;submit&quot; = 常に表示<br />
                      &quot;field==&apos;value&apos;&quot; = 文字列比較<br />
                      &quot;field==true&quot; = ブール比較
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Input
              value={draft.condition}
              onChange={(e) => update("condition", e.target.value)}
              placeholder="submit"
            />
            {availableFields.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {availableFields.map((f) => (
                  <Badge
                    key={f.name}
                    variant="outline"
                    className="text-[10px] cursor-pointer"
                    onClick={() =>
                      update("condition", draft.condition + f.name)
                    }
                  >
                    {f.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {draft.type === "flow_link" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>ターゲットワークフロー</Label>
                <Input
                  value={draft.flow_link?.target_workflow ?? ""}
                  onChange={(e) =>
                    update("flow_link", {
                      target_workflow: e.target.value,
                      mappings: draft.flow_link?.mappings ?? [],
                    })
                  }
                  placeholder="wf_target"
                />
              </div>
              <MappingEditor
                mappings={draft.flow_link?.mappings ?? []}
                screens={config.screens}
                targetScreenId={null}
                onChange={(mappings) =>
                  update("flow_link", {
                    target_workflow: draft.flow_link?.target_workflow ?? "",
                    mappings,
                  })
                }
              />
            </div>
          )}

          {(draft.type === "advance" || draft.type === "back") && (
            <MappingEditor
              mappings={draft.mappings ?? []}
              screens={config.screens}
              targetScreenId={draft.to}
              onChange={(mappings) => update("mappings", mappings)}
            />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          <Button onClick={handleSave} disabled={!draft.from || !draft.label}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
