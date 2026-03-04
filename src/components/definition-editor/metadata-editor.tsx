"use client";

import { WorkflowConfig, TriggerType } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface MetadataEditorProps {
  config: WorkflowConfig;
  onChange: (config: WorkflowConfig) => void;
}

const TRIGGER_LABELS: Record<TriggerType, string> = {
  manual: "手動",
  csv_upload: "CSVアップロード",
  api: "API",
  flow_link: "フローリンク",
};

export function MetadataEditor({ config, onChange }: MetadataEditorProps) {
  const updateField = (key: keyof WorkflowConfig, value: unknown) => {
    onChange({ ...config, [key]: value });
  };

  const toggleTrigger = (trigger: TriggerType) => {
    const triggers = config.triggers.includes(trigger)
      ? config.triggers.filter((t) => t !== trigger)
      : [...config.triggers, trigger];
    updateField("triggers", triggers);
  };

  const toggleEndScreen = (screenId: string) => {
    const endScreens = config.end_screens.includes(screenId)
      ? config.end_screens.filter((s) => s !== screenId)
      : [...config.end_screens, screenId];
    updateField("end_screens", endScreens);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>業務ID</Label>
          <Input
            value={config.id}
            onChange={(e) => updateField("id", e.target.value)}
            placeholder="wf_example"
          />
        </div>
        <div className="space-y-1.5">
          <Label>業務名</Label>
          <Input
            value={config.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="サンプル業務"
          />
        </div>
        <div className="space-y-1.5">
          <Label>アイコン</Label>
          <Input
            value={config.icon ?? ""}
            onChange={(e) => updateField("icon", e.target.value)}
            placeholder="📄"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>説明</Label>
        <Textarea
          value={config.description ?? ""}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="業務の説明"
          rows={3}
        />
      </div>

      <div className="space-y-3">
        <Label>トリガー</Label>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(TRIGGER_LABELS) as TriggerType[]).map((trigger) => (
            <div key={trigger} className="flex items-center gap-2">
              <Switch
                checked={config.triggers.includes(trigger)}
                onCheckedChange={() => toggleTrigger(trigger)}
              />
              <span className="text-sm">{TRIGGER_LABELS[trigger]}</span>
              <span className="text-xs text-muted-foreground font-mono">
                {trigger}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Label>終了画面</Label>
        {config.screens.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            先に画面を追加してください
          </p>
        ) : (
          <div className="space-y-2">
            {config.screens.map((screen) => (
              <div key={screen.id} className="flex items-center gap-2">
                <Switch
                  checked={config.end_screens.includes(screen.id)}
                  onCheckedChange={() => toggleEndScreen(screen.id)}
                />
                <span className="text-sm">{screen.name}</span>
                <span className="text-xs text-muted-foreground font-mono">
                  {screen.id}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
