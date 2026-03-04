"use client";

import { StepMapping, ScreenDefinition } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface MappingEditorProps {
  mappings: StepMapping[];
  screens: ScreenDefinition[];
  targetScreenId: string | null;
  onChange: (mappings: StepMapping[]) => void;
}

export function MappingEditor({
  mappings,
  screens,
  targetScreenId,
  onChange,
}: MappingEditorProps) {
  const sourceOptions = screens.flatMap((screen) =>
    screen.fields.map((field) => ({
      value: `${screen.id}.${field.name}`,
      label: `${screen.name} / ${field.label} (${field.name})`,
    }))
  );

  const targetScreen = screens.find((s) => s.id === targetScreenId);
  const targetOptions = targetScreen
    ? targetScreen.fields.map((f) => ({
        value: f.name,
        label: `${f.label} (${f.name})`,
      }))
    : [];

  const addMapping = () => {
    onChange([...mappings, { from: "", to: "" }]);
  };

  const updateMapping = (index: number, updates: Partial<StepMapping>) => {
    const updated = mappings.map((m, i) =>
      i === index ? { ...m, ...updates } : m
    );
    onChange(updated);
  };

  const removeMapping = (index: number) => {
    onChange(mappings.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">マッピング</label>
        <Button type="button" variant="outline" size="sm" onClick={addMapping}>
          <Plus className="h-3 w-3 mr-1" />
          追加
        </Button>
      </div>
      {mappings.length === 0 && (
        <p className="text-sm text-muted-foreground">マッピングなし</p>
      )}
      {mappings.map((mapping, i) => (
        <div key={i} className="flex items-center gap-2">
          <Select
            value={mapping.from}
            onValueChange={(v) => updateMapping(i, { from: v })}
          >
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="コピー元" />
            </SelectTrigger>
            <SelectContent>
              {sourceOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground text-sm shrink-0">→</span>
          <Select
            value={mapping.to}
            onValueChange={(v) => updateMapping(i, { to: v })}
          >
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="コピー先" />
            </SelectTrigger>
            <SelectContent>
              {targetOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeMapping(i)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}
