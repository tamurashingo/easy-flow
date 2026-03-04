import { FieldDefinition } from "@/lib/types";
import { fieldTypeRegistry } from "@/lib/engine/field-types";

interface FieldDisplayProps {
  field: FieldDefinition;
  value: unknown;
}

export function FieldDisplay({ field, value }: FieldDisplayProps) {
  const config = fieldTypeRegistry[field.type];
  const formatted = config
    ? config.format(value, {
        precision: field.precision,
        options: field.options,
      })
    : String(value ?? "");

  const renderValue = () => {
    if (!formatted) {
      return <span className="text-muted-foreground">-</span>;
    }

    if (field.type === "email") {
      return (
        <a
          href={`mailto:${formatted}`}
          className="text-primary hover:underline"
        >
          {formatted}
        </a>
      );
    }

    if (field.type === "url") {
      return (
        <a
          href={formatted}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          {formatted}
        </a>
      );
    }

    return <span>{formatted}</span>;
  };

  return (
    <div className="py-1">
      <dt className="text-sm text-muted-foreground">{field.label}</dt>
      <dd className="text-sm font-medium mt-0.5">{renderValue()}</dd>
    </div>
  );
}
