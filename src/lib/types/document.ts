export type DocumentStatus = "active" | "ended";

export type AuditAction =
  | "create"
  | "create_from_flow"
  | "save"
  | "advance"
  | "back"
  | "flow_link"
  | "end";

export interface LineageRef {
  wf: string;
  doc: string;
  screen?: string;
}

export interface Lineage {
  origin: LineageRef;
  parent: LineageRef | null;
  children: string[];
}

export interface HistoryEntry {
  screen: string;
  action: "advance" | "back" | "flow_link" | "end";
  to: string | null;
  at: string;
  data: Record<string, unknown>;
}

export interface AuditLogEntry {
  action: AuditAction;
  user: string;
  screen: string;
  timestamp: string;
  detail: string;
}

export interface WorkflowDocument {
  _id: string;
  _workflow: string;
  _current_screen: string;
  _status: DocumentStatus;
  _created_at: string;
  _updated_at: string;
  _lineage: Lineage;
  _history: HistoryEntry[];
  _audit_log: AuditLogEntry[];
  [screenId: string]: unknown;
}
