"use client";

import { WorkflowConfig } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MetadataEditor } from "./metadata-editor";
import { ScreenListEditor } from "./screen-list-editor";
import { StepListEditor } from "./step-list-editor";
import { JsonPreview } from "./json-preview";

interface WorkflowEditorProps {
  config: WorkflowConfig;
  onChange: (config: WorkflowConfig) => void;
}

export function WorkflowEditor({ config, onChange }: WorkflowEditorProps) {
  return (
    <Tabs defaultValue="metadata">
      <TabsList>
        <TabsTrigger value="metadata">基本設定</TabsTrigger>
        <TabsTrigger value="screens">画面定義</TabsTrigger>
        <TabsTrigger value="steps">遷移定義</TabsTrigger>
        <TabsTrigger value="json">JSON</TabsTrigger>
      </TabsList>

      <TabsContent value="metadata" className="mt-4">
        <MetadataEditor config={config} onChange={onChange} />
      </TabsContent>

      <TabsContent value="screens" className="mt-4">
        <ScreenListEditor config={config} onChange={onChange} />
      </TabsContent>

      <TabsContent value="steps" className="mt-4">
        <StepListEditor config={config} onChange={onChange} />
      </TabsContent>

      <TabsContent value="json" className="mt-4">
        <JsonPreview config={config} />
      </TabsContent>
    </Tabs>
  );
}
