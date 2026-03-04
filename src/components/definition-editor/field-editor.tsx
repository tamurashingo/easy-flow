"use client";

import { useState } from "react";
import { FieldDefinition, FieldType, FIELD_TYPES, ScreenDefinition, SelectOption } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { Plus, Trash2 } from "lucide-react";
import { fieldTypeAttributes, fieldTypesWithOptions } from "./field-type-config";

interface FieldEditorProps {
  field: FieldDefinition | null;
  open: boolean;
  screens: ScreenDefinition[];
  currentScreenId: string;
  onClose: () => void;
  onSave: (field: FieldDefinition) => void;
}

const EMPTY_FIELD: FieldDefinition = {
  name: "",
  label: "",
  type: "text",
};

export function FieldEditor({ field, open, screens, currentScreenId, onClose, onSave }: FieldEditorProps) {
  const [draft, setDraft] = useState<FieldDefinition>(field ?? EMPTY_FIELD);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setDraft(field ?? EMPTY_FIELD);
    } else {
      onClose();
    }
  };

  const update = <K extends keyof FieldDefinition>(key: K, value: FieldDefinition[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateTypeAttr = (key: string, value: string) => {
    const numValue = value === "" ? undefined : Number(value);
    setDraft((prev) => ({ ...prev, [key]: key === "currency" ? (value || undefined) : numValue }));
  };

  const handleTypeChange = (type: FieldType) => {
    setDraft((prev) => {
      const next: FieldDefinition = {
        name: prev.name,
        label: prev.label,
        type,
        required: prev.required,
        readOnly: prev.readOnly,
        placeholder: prev.placeholder,
        default: prev.default,
      };
      if (type === "select") {
        next.options = prev.options ?? [{ value: "", label: "" }];
      }
      return next;
    });
  };

  const updateOption = (index: number, updates: Partial<SelectOption>) => {
    const options = (draft.options ?? []).map((o, i) =>
      i === index ? { ...o, ...updates } : o
    );
    update("options", options);
  };

  const addOption = () => {
    update("options", [...(draft.options ?? []), { value: "", label: "" }]);
  };

  const removeOption = (index: number) => {
    update("options", (draft.options ?? []).filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!draft.name || !draft.label) return;
    onSave(draft);
    onClose();
  };

  const otherScreens = screens.filter((s) => s.id !== currentScreenId);

  const sourceOptions = otherScreens.flatMap((s) =>
    s.fields.map((f) => ({
      value: `${s.id}.${f.name}`,
      label: `${s.name} / ${f.label} (${f.name})`,
    }))
  );

  const findSourceField = (sourceValue: string): FieldDefinition | undefined => {
    const dotIndex = sourceValue.indexOf(".");
    if (dotIndex === -1) return undefined;
    const screenId = sourceValue.slice(0, dotIndex);
    const fieldName = sourceValue.slice(dotIndex + 1);
    const screen = screens.find((s) => s.id === screenId);
    return screen?.fields.find((f) => f.name === fieldName);
  };

  const handleSourceChange = (value: string) => {
    if (value === "__none__") {
      setDraft((prev) => {
        const next = { ...prev };
        delete next.source;
        return next;
      });
    } else {
      const srcField = findSourceField(value);
      if (srcField) {
        // Inherit name, label, type, and type-specific attributes from the source field
        const { source: _s, required: _r, readOnly: _ro, default: _d, placeholder: _p, ...attrs } = srcField;
        setDraft((prev) => ({
          ...prev,
          ...attrs,
          source: value,
          readOnly: true,
        }));
      } else {
        setDraft((prev) => ({ ...prev, source: value, readOnly: true }));
      }
    }
  };

  const typeAttrs = fieldTypeAttributes[draft.type] ?? [];
  const showOptions = fieldTypesWithOptions.includes(draft.type);

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{field ? "フィールド編集" : "フィールド追加"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>フィールド名</Label>
              <Input
                value={draft.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="field_name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>ラベル</Label>
              <Input
                value={draft.label}
                onChange={(e) => update("label", e.target.value)}
                placeholder="表示名"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>フィールド型</Label>
            <Select value={draft.type} onValueChange={(v) => handleTypeChange(v as FieldType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FIELD_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch
                checked={draft.required ?? false}
                onCheckedChange={(v) => update("required", v)}
              />
              <Label>必須</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={draft.readOnly ?? false}
                onCheckedChange={(v) => update("readOnly", v)}
              />
              <Label>読み取り専用</Label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>デフォルト値</Label>
              <Input
                value={draft.default !== undefined ? String(draft.default) : ""}
                onChange={(e) => update("default", e.target.value || undefined)}
                placeholder="デフォルト値"
              />
            </div>
            <div className="space-y-1.5">
              <Label>プレースホルダー</Label>
              <Input
                value={draft.placeholder ?? ""}
                onChange={(e) => update("placeholder", e.target.value || undefined)}
                placeholder="入力のヒント"
              />
            </div>
          </div>

          {sourceOptions.length > 0 && (
            <div className="space-y-1.5">
              <Label>データ引き継ぎ</Label>
              <Select
                value={draft.source ?? "__none__"}
                onValueChange={handleSourceChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="なし" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">なし</SelectItem>
                  {sourceOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {typeAttrs.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {typeAttrs.map((attr) => (
                <div key={attr.key} className="space-y-1.5">
                  <Label>{attr.label}</Label>
                  <Input
                    type={attr.type}
                    value={String((draft as unknown as Record<string, unknown>)[attr.key] ?? "")}
                    onChange={(e) => updateTypeAttr(attr.key, e.target.value)}
                    placeholder={attr.placeholder}
                  />
                </div>
              ))}
            </div>
          )}

          {showOptions && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>選択肢</Label>
                <Button type="button" variant="outline" size="sm" onClick={addOption}>
                  <Plus className="h-3 w-3 mr-1" />
                  追加
                </Button>
              </div>
              {(draft.options ?? []).map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={opt.value}
                    onChange={(e) => updateOption(i, { value: e.target.value })}
                    placeholder="値"
                    className="flex-1"
                  />
                  <Input
                    value={opt.label}
                    onChange={(e) => updateOption(i, { label: e.target.value })}
                    placeholder="ラベル"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeOption(i)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          <Button onClick={handleSave} disabled={!draft.name || !draft.label}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
