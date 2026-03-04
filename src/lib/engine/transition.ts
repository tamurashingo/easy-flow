import {
  WorkflowConfig,
  WorkflowDocument,
  StepDefinition,
} from "@/lib/types";
import { evaluateCondition } from "./condition";
import { validateScreen } from "./validator";
import { applyMappings, applyFieldSources } from "./mapping";
import { buildScreenDefaults, addHistoryEntry, addAuditEntry } from "./document";

export interface TransitionResult {
  success: boolean;
  error?: string;
  document?: WorkflowDocument;
  flowLinkData?: {
    targetWorkflow: string;
    initialData: Record<string, unknown>;
  };
}

/**
 * Execute a transition on a workflow document.
 */
export function executeTransition(
  doc: WorkflowDocument,
  workflow: WorkflowConfig,
  step: StepDefinition,
  screenData: Record<string, unknown>,
  user: string
): TransitionResult {
  // Verify the document is on the expected screen
  if (doc._current_screen !== step.from) {
    return {
      success: false,
      error: `現在の画面は ${doc._current_screen} ですが、遷移元は ${step.from} です`,
    };
  }

  // Verify the document is active
  if (doc._status !== "active") {
    return {
      success: false,
      error: "このドキュメントは既に完了しています",
    };
  }

  // Evaluate condition
  if (!evaluateCondition(step.condition, screenData)) {
    return {
      success: false,
      error: `遷移条件が満たされていません: ${step.condition}`,
    };
  }

  // Find the current screen definition
  const currentScreen = workflow.screens.find((s) => s.id === step.from);
  if (!currentScreen) {
    return { success: false, error: `画面が見つかりません: ${step.from}` };
  }

  // Validate screen data
  const errors = validateScreen(currentScreen, screenData);
  if (errors.length > 0) {
    return {
      success: false,
      error: errors.map((e) => `${e.field}: ${e.message}`).join(", "),
    };
  }

  // Save screen data
  doc[step.from] = { ...screenData };
  doc._updated_at = new Date().toISOString();

  switch (step.type) {
    case "advance": {
      const targetScreen = workflow.screens.find((s) => s.id === step.to);
      if (!targetScreen || !step.to) {
        return { success: false, error: `遷移先画面が見つかりません: ${step.to}` };
      }

      // Apply field-level source mappings + step-level mappings
      const sourceData = applyFieldSources(targetScreen, doc);
      const mappedData = step.mappings?.length
        ? applyMappings(step.mappings, doc)
        : {};

      doc[step.to] = {
        ...buildScreenDefaults(targetScreen),
        ...(doc[step.to] as Record<string, unknown>),
        ...sourceData,
        ...mappedData,
      };

      addHistoryEntry(doc, {
        screen: step.from,
        action: "advance",
        to: step.to,
        data: { ...screenData },
      });

      addAuditEntry(doc, {
        action: "advance",
        user,
        screen: `${step.from}→${step.to}`,
        detail: step.label,
      });

      doc._current_screen = step.to;

      // Check if the target screen is an end screen
      if (workflow.end_screens.includes(step.to)) {
        doc._status = "ended";
      }

      return { success: true, document: doc };
    }

    case "back": {
      if (!step.to) {
        return { success: false, error: "差戻し先が指定されていません" };
      }

      addHistoryEntry(doc, {
        screen: step.from,
        action: "back",
        to: step.to,
        data: { ...screenData },
      });

      addAuditEntry(doc, {
        action: "back",
        user,
        screen: `${step.from}→${step.to}`,
        detail: step.label,
      });

      doc._current_screen = step.to;
      return { success: true, document: doc };
    }

    case "flow_link": {
      if (!step.flow_link) {
        return { success: false, error: "フロー間遷移の設定がありません" };
      }

      const initialData: Record<string, unknown> = {};
      for (const mapping of step.flow_link.mappings) {
        const dotIndex = mapping.from.indexOf(".");
        if (dotIndex === -1) continue;
        const srcScreen = mapping.from.slice(0, dotIndex);
        const srcField = mapping.from.slice(dotIndex + 1);
        const srcData = doc[srcScreen] as Record<string, unknown> | undefined;
        if (srcData && srcField in srcData) {
          initialData[mapping.to] = srcData[srcField];
        }
      }

      addHistoryEntry(doc, {
        screen: step.from,
        action: "flow_link",
        to: step.flow_link.target_workflow,
        data: { ...screenData },
      });

      addAuditEntry(doc, {
        action: "flow_link",
        user,
        screen: `${step.from}→${step.flow_link.target_workflow}`,
        detail: step.label,
      });

      return {
        success: true,
        document: doc,
        flowLinkData: {
          targetWorkflow: step.flow_link.target_workflow,
          initialData,
        },
      };
    }

    case "end": {
      addHistoryEntry(doc, {
        screen: step.from,
        action: "end",
        to: null,
        data: { ...screenData },
      });

      addAuditEntry(doc, {
        action: "end",
        user,
        screen: step.from,
        detail: step.label,
      });

      doc._status = "ended";
      return { success: true, document: doc };
    }

    default:
      return { success: false, error: `不明な遷移タイプ: ${step.type}` };
  }
}
