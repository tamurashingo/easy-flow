"use client";

import { useState } from "react";
import { ScreenDefinition, FieldDefinition } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { FieldEditor } from "./field-editor";

interface ScreenEditorProps {
  screen: ScreenDefinition;
  screens: ScreenDefinition[];
  onChange: (screen: ScreenDefinition) => void;
}

export function ScreenEditor({ screen, screens, onChange }: ScreenEditorProps) {
  const [editingFieldIndex, setEditingFieldIndex] = useState<number | null>(null);
  const [addingField, setAddingField] = useState(false);

  const updateField = (key: keyof ScreenDefinition, value: unknown) => {
    onChange({ ...screen, [key]: value });
  };

  const saveField = (field: FieldDefinition) => {
    if (editingFieldIndex !== null) {
      const fields = screen.fields.map((f, i) =>
        i === editingFieldIndex ? field : f
      );
      updateField("fields", fields);
      setEditingFieldIndex(null);
    } else {
      updateField("fields", [...screen.fields, field]);
      setAddingField(false);
    }
  };

  const removeField = (index: number) => {
    updateField(
      "fields",
      screen.fields.filter((_, i) => i !== index)
    );
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= screen.fields.length) return;
    const fields = [...screen.fields];
    [fields[index], fields[newIndex]] = [fields[newIndex], fields[index]];
    updateField("fields", fields);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>画面ID</Label>
          <Input
            value={screen.id}
            onChange={(e) => updateField("id", e.target.value)}
            placeholder="scr_input"
          />
        </div>
        <div className="space-y-1.5">
          <Label>画面名</Label>
          <Input
            value={screen.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="入力画面"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>説明</Label>
        <Textarea
          value={screen.description ?? ""}
          onChange={(e) => updateField("description", e.target.value || undefined)}
          placeholder="画面の説明"
          rows={2}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label>フィールド一覧</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAddingField(true)}
        >
          <Plus className="h-3 w-3 mr-1" />
          フィールド追加
        </Button>
      </div>

      {screen.fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">フィールドなし</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名前</TableHead>
              <TableHead>ラベル</TableHead>
              <TableHead>型</TableHead>
              <TableHead>必須</TableHead>
              <TableHead>読み取り専用</TableHead>
              <TableHead>引き継ぎ</TableHead>
              <TableHead className="w-[140px]">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {screen.fields.map((field, i) => (
              <TableRow key={i}>
                <TableCell className="font-mono text-xs">{field.name}</TableCell>
                <TableCell>{field.label}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {field.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  {field.required && (
                    <Badge variant="destructive" className="text-xs">
                      必須
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {field.readOnly && (
                    <Badge variant="secondary" className="text-xs">
                      読み取り専用
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {field.source && (
                    <Badge variant="outline" className="text-xs">
                      {field.source}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveField(i, -1)}
                      disabled={i === 0}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveField(i, 1)}
                      disabled={i === screen.fields.length - 1}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingFieldIndex(i)}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeField(i)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <FieldEditor
        field={editingFieldIndex !== null ? screen.fields[editingFieldIndex] : null}
        open={editingFieldIndex !== null || addingField}
        screens={screens}
        currentScreenId={screen.id}
        onClose={() => {
          setEditingFieldIndex(null);
          setAddingField(false);
        }}
        onSave={saveField}
      />
    </div>
  );
}
