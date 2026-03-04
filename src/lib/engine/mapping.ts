import { ScreenDefinition, StepMapping, WorkflowDocument } from "@/lib/types";

/**
 * Apply data mappings when transitioning between screens.
 *
 * Mapping format:
 *   from: "screenId.fieldName" — source screen and field
 *   to:   "fieldName"          — destination field on target screen
 */
export function applyMappings(
  mappings: StepMapping[],
  document: WorkflowDocument,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const mapping of mappings) {
    const dotIndex = mapping.from.indexOf(".");
    if (dotIndex === -1) continue;

    const sourceScreenId = mapping.from.slice(0, dotIndex);
    const sourceFieldName = mapping.from.slice(dotIndex + 1);

    const sourceScreenData = document[sourceScreenId] as
      | Record<string, unknown>
      | undefined;

    if (sourceScreenData && sourceFieldName in sourceScreenData) {
      result[mapping.to] = sourceScreenData[sourceFieldName];
    }
  }

  return result;
}

/**
 * Apply field-level source mappings.
 *
 * Each field with a `source` property (format: "screenId.fieldName")
 * copies the value from the referenced screen/field in the document.
 */
export function applyFieldSources(
  targetScreen: ScreenDefinition,
  document: WorkflowDocument
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of targetScreen.fields) {
    if (!field.source) continue;
    const dotIndex = field.source.indexOf(".");
    if (dotIndex === -1) continue;
    const srcScreenId = field.source.slice(0, dotIndex);
    const srcFieldName = field.source.slice(dotIndex + 1);
    const srcData = document[srcScreenId] as
      | Record<string, unknown>
      | undefined;
    if (srcData && srcFieldName in srcData) {
      result[field.name] = srcData[srcFieldName];
    }
  }
  return result;
}

/**
 * Apply flow_link mappings from a source document to create
 * initial data for a new document in a different workflow.
 */
export function applyFlowLinkMappings(
  mappings: StepMapping[],
  sourceDocument: WorkflowDocument,
  targetScreenId: string
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const mapping of mappings) {
    const dotIndex = mapping.from.indexOf(".");
    if (dotIndex === -1) continue;

    const sourceScreenId = mapping.from.slice(0, dotIndex);
    const sourceFieldName = mapping.from.slice(dotIndex + 1);

    const sourceScreenData = sourceDocument[sourceScreenId] as
      | Record<string, unknown>
      | undefined;

    if (sourceScreenData && sourceFieldName in sourceScreenData) {
      result[mapping.to] = sourceScreenData[sourceFieldName];
    }
  }

  return { [targetScreenId]: result };
}
