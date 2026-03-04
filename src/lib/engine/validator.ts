import { FieldDefinition, ScreenDefinition } from "@/lib/types";
import { fieldTypeRegistry } from "./field-types";

export interface ValidationError {
  field: string;
  message: string;
}

export function validateField(
  field: FieldDefinition,
  value: unknown
): string | null {
  if (field.readOnly) return null;

  const config = fieldTypeRegistry[field.type];
  if (!config) return `不明なフィールド型: ${field.type}`;

  return config.validate(value, {
    required: field.required,
    min: field.min,
    max: field.max,
    max_length: field.max_length,
    precision: field.precision,
    options: field.options,
  });
}

export function validateScreen(
  screen: ScreenDefinition,
  data: Record<string, unknown>
): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const field of screen.fields) {
    const value = data[field.name];
    const error = validateField(field, value);
    if (error) {
      errors.push({ field: field.name, message: error });
    }
  }

  return errors;
}
