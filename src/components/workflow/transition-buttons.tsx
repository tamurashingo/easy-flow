"use client";

import { StepDefinition } from "@/lib/types";
import { evaluateCondition } from "@/lib/engine/condition";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  CheckCircle,
  Save,
} from "lucide-react";

interface TransitionButtonsProps {
  steps: StepDefinition[];
  currentScreen: string;
  formData: Record<string, unknown>;
  onTransition: (step: StepDefinition) => void;
  onSave?: () => void;
  loading?: boolean;
}

const stepIcons = {
  advance: ArrowRight,
  back: ArrowLeft,
  flow_link: ExternalLink,
  end: CheckCircle,
};

const stepVariants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  advance: "default",
  back: "outline",
  flow_link: "secondary",
  end: "default",
};

export function TransitionButtons({
  steps,
  currentScreen,
  formData,
  onTransition,
  onSave,
  loading,
}: TransitionButtonsProps) {
  const availableSteps = steps
    .filter((s) => s.from === currentScreen)
    .filter((s) => evaluateCondition(s.condition, formData));

  return (
    <div className="flex items-center gap-3 pt-4 border-t">
      {onSave && (
        <Button variant="outline" onClick={onSave} disabled={loading}>
          <Save className="h-4 w-4 mr-2" />
          一時保存
        </Button>
      )}
      <div className="flex-1" />
      {availableSteps.map((step, i) => {
        const Icon = stepIcons[step.type];
        return (
          <Button
            key={i}
            variant={stepVariants[step.type]}
            onClick={() => onTransition(step)}
            disabled={loading}
          >
            {step.type === "back" && <Icon className="h-4 w-4 mr-2" />}
            {step.label}
            {step.type !== "back" && <Icon className="h-4 w-4 ml-2" />}
          </Button>
        );
      })}
    </div>
  );
}
