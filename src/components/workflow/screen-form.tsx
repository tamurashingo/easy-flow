"use client";

import { useState, useCallback } from "react";
import { ScreenDefinition } from "@/lib/types";
import { FieldRenderer } from "@/components/fields/field-renderer";
import { validateField } from "@/lib/engine/validator";

interface ScreenFormProps {
  screen: ScreenDefinition;
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
  disabled?: boolean;
  errors?: Record<string, string>;
}

export function ScreenForm({
  screen,
  data,
  onChange,
  disabled,
  errors: externalErrors,
}: ScreenFormProps) {
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const handleFieldChange = useCallback(
    (fieldName: string, value: unknown) => {
      const newData = { ...data, [fieldName]: value };
      onChange(newData);

      // Validate on change for touched fields
      setTouchedFields((prev) => new Set(prev).add(fieldName));

      const fieldDef = screen.fields.find((f) => f.name === fieldName);
      if (fieldDef) {
        const error = validateField(fieldDef, value);
        setLocalErrors((prev) => {
          const next = { ...prev };
          if (error) {
            next[fieldName] = error;
          } else {
            delete next[fieldName];
          }
          return next;
        });
      }
    },
    [data, onChange, screen.fields]
  );

  const errors = externalErrors ?? localErrors;

  return (
    <div className="space-y-4">
      {screen.description && (
        <p className="text-sm text-muted-foreground mb-4">
          {screen.description}
        </p>
      )}
      {screen.fields.map((field) => (
        <FieldRenderer
          key={field.name}
          field={field}
          value={data[field.name]}
          onChange={(value) => handleFieldChange(field.name, value)}
          error={touchedFields.has(field.name) ? errors[field.name] : undefined}
          disabled={disabled}
        />
      ))}
    </div>
  );
}
