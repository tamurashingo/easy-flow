"use client";

import { WorkflowConfig } from "@/lib/types";

interface JsonPreviewProps {
  config: WorkflowConfig;
}

export function JsonPreview({ config }: JsonPreviewProps) {
  return (
    <pre className="bg-muted p-4 rounded-md border font-mono text-sm overflow-auto max-h-[600px] whitespace-pre-wrap">
      {JSON.stringify(config, null, 2)}
    </pre>
  );
}
