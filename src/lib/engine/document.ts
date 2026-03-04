import {
  WorkflowConfig,
  WorkflowDocument,
  ScreenDefinition,
  HistoryEntry,
  AuditLogEntry,
} from "@/lib/types";

/**
 * Build default data for a screen based on its field definitions.
 */
export function buildScreenDefaults(
  screen: ScreenDefinition
): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const field of screen.fields) {
    if (field.default !== undefined) {
      if (field.default === "today") {
        data[field.name] = new Date().toISOString().slice(0, 10);
      } else {
        data[field.name] = field.default;
      }
    } else {
      data[field.name] = field.type === "boolean" ? false : "";
    }
  }
  return data;
}

/**
 * Create a new workflow document for a given workflow config.
 */
export function createNewDocument(
  documentId: string,
  workflow: WorkflowConfig,
  user: string
): WorkflowDocument {
  const firstScreen = workflow.screens[0];
  if (!firstScreen) throw new Error("Workflow has no screens defined");

  const now = new Date().toISOString();

  const doc: WorkflowDocument = {
    _id: documentId,
    _workflow: workflow.id,
    _current_screen: firstScreen.id,
    _status: "active",
    _created_at: now,
    _updated_at: now,
    _lineage: {
      origin: { wf: workflow.id, doc: documentId },
      parent: null,
      children: [],
    },
    _history: [],
    _audit_log: [
      {
        action: "create",
        user,
        screen: firstScreen.id,
        timestamp: now,
        detail: "新規作成",
      },
    ],
  };

  // Initialize all screens with default data
  for (const screen of workflow.screens) {
    doc[screen.id] = buildScreenDefaults(screen);
  }

  return doc;
}

/**
 * Record a screen transition in the document history.
 */
export function addHistoryEntry(
  doc: WorkflowDocument,
  entry: Omit<HistoryEntry, "at">
): void {
  doc._history.push({
    ...entry,
    at: new Date().toISOString(),
  });
}

/**
 * Record an audit log entry in the document.
 */
export function addAuditEntry(
  doc: WorkflowDocument,
  entry: Omit<AuditLogEntry, "timestamp">
): void {
  doc._audit_log.push({
    ...entry,
    timestamp: new Date().toISOString(),
  });
}
