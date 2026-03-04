import { FieldType } from "@/lib/types";

export interface FieldTypeAttribute {
  key: string;
  label: string;
  type: "number" | "text";
  placeholder?: string;
}

export const fieldTypeAttributes: Partial<Record<FieldType, FieldTypeAttribute[]>> = {
  text: [
    { key: "max_length", label: "最大文字数", type: "number" },
  ],
  textarea: [
    { key: "max_length", label: "最大文字数", type: "number" },
    { key: "rows", label: "行数", type: "number" },
  ],
  integer: [
    { key: "min", label: "最小値", type: "number" },
    { key: "max", label: "最大値", type: "number" },
  ],
  decimal: [
    { key: "min", label: "最小値", type: "number" },
    { key: "max", label: "最大値", type: "number" },
    { key: "precision", label: "小数桁数", type: "number" },
  ],
  currency: [
    { key: "min", label: "最小値", type: "number" },
    { key: "max", label: "最大値", type: "number" },
    { key: "currency", label: "通貨記号", type: "text", placeholder: "¥" },
  ],
  percent: [
    { key: "min", label: "最小値", type: "number" },
    { key: "max", label: "最大値", type: "number" },
    { key: "precision", label: "小数桁数", type: "number" },
  ],
  email: [
    { key: "max_length", label: "最大文字数", type: "number" },
  ],
  phone: [
    { key: "max_length", label: "最大文字数", type: "number" },
  ],
  url: [
    { key: "max_length", label: "最大文字数", type: "number" },
  ],
};

export const fieldTypesWithOptions: FieldType[] = ["select"];
