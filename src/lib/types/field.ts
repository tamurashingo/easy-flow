export const FIELD_TYPES = [
  "text",
  "textarea",
  "integer",
  "decimal",
  "currency",
  "percent",
  "date",
  "datetime",
  "time",
  "select",
  "boolean",
  "email",
  "phone",
  "url",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDefinition {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  readOnly?: boolean;
  default?: string | number | boolean;
  min?: number;
  max?: number;
  max_length?: number;
  placeholder?: string;
  options?: SelectOption[];
  currency?: string;
  rows?: number;
  precision?: number;
  source?: string;
}
