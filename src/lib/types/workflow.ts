import { FieldDefinition } from "./field";

export type TriggerType = "manual" | "csv_upload" | "api" | "flow_link";

export type StepType = "advance" | "back" | "flow_link" | "end";

export interface ScreenDefinition {
  id: string;
  name: string;
  description?: string;
  fields: FieldDefinition[];
}

export interface StepMapping {
  from: string; // "screenId.fieldName"
  to: string; // "fieldName" (target screen)
}

export interface FlowLinkConfig {
  target_workflow: string;
  mappings: StepMapping[];
}

export interface StepDefinition {
  from: string;
  to: string | null;
  type: StepType;
  condition: string;
  label: string;
  mappings?: StepMapping[];
  flow_link?: FlowLinkConfig;
}

export interface WorkflowConfig {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  triggers: TriggerType[];
  screens: ScreenDefinition[];
  steps: StepDefinition[];
  end_screens: string[];
}

export interface WorkflowDefinitionRecord {
  id: string;
  workflowId: string;
  name: string;
  icon?: string | null;
  description?: string | null;
  version: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  definition: WorkflowConfig;
  triggers: string[];
  endScreens: string[];
  idPrefix: string;
  createdAt: Date;
  updatedAt: Date;
}
