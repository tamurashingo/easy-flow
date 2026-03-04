"use client";

import { FieldDefinition } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FieldRendererProps {
  field: FieldDefinition;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  disabled?: boolean;
}

export function FieldRenderer({
  field,
  value,
  onChange,
  error,
  disabled,
}: FieldRendererProps) {
  const isDisabled = disabled || field.readOnly;
  const strValue = value === undefined || value === null ? "" : String(value);

  const renderInput = () => {
    switch (field.type) {
      case "text":
      case "email":
      case "phone":
      case "url":
        return (
          <Input
            type={
              field.type === "email"
                ? "email"
                : field.type === "phone"
                ? "tel"
                : field.type === "url"
                ? "url"
                : "text"
            }
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            maxLength={field.max_length}
            disabled={isDisabled}
          />
        );

      case "textarea":
        return (
          <Textarea
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            rows={field.rows ?? 3}
            maxLength={field.max_length}
            disabled={isDisabled}
          />
        );

      case "integer":
        return (
          <Input
            type="number"
            step="1"
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            disabled={isDisabled}
          />
        );

      case "decimal":
        return (
          <Input
            type="number"
            step={field.precision ? Math.pow(10, -field.precision).toString() : "0.01"}
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            disabled={isDisabled}
          />
        );

      case "currency":
        return (
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
              ¥
            </span>
            <Input
              type="number"
              className="pl-7"
              value={strValue}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              min={field.min}
              max={field.max}
              disabled={isDisabled}
            />
          </div>
        );

      case "percent":
        return (
          <div className="relative">
            <Input
              type="number"
              className="pr-8"
              value={strValue}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              min={field.min ?? 0}
              max={field.max ?? 100}
              disabled={isDisabled}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
              %
            </span>
          </div>
        );

      case "date":
        return (
          <Input
            type="date"
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            disabled={isDisabled}
          />
        );

      case "datetime":
        return (
          <Input
            type="datetime-local"
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            disabled={isDisabled}
          />
        );

      case "time":
        return (
          <Input
            type="time"
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            disabled={isDisabled}
          />
        );

      case "select":
        return (
          <Select
            value={strValue}
            onValueChange={(v) => onChange(v)}
            disabled={isDisabled}
          >
            <SelectTrigger>
              <SelectValue placeholder="選択してください" />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "boolean":
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={value === true || value === "true"}
              onCheckedChange={(checked) => onChange(checked)}
              disabled={isDisabled}
            />
            <span className="text-sm text-muted-foreground">
              {value === true || value === "true" ? "はい" : "いいえ"}
            </span>
          </div>
        );

      default:
        return (
          <Input
            value={strValue}
            onChange={(e) => onChange(e.target.value)}
            disabled={isDisabled}
          />
        );
    }
  };

  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1">
        {field.label}
        {field.required && <span className="text-destructive">*</span>}
      </Label>
      {renderInput()}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
