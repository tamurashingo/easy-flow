import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCollection } from "@/lib/db/mongodb";
import { WorkflowConfig, WorkflowDocument } from "@/lib/types";
import { executeTransition } from "@/lib/engine/transition";
import { createNewDocument } from "@/lib/engine/document";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { stepIndex, screenData, user = "user@example.com" } = body;

  const collection = await getCollection("workflow_instances");
  const rawDoc = await collection.findOne({ _id: id });

  if (!rawDoc) {
    return NextResponse.json(
      { error: "インスタンスが見つかりません" },
      { status: 404 }
    );
  }

  const doc = rawDoc as unknown as WorkflowDocument;

  // Get workflow definition
  const def = await prisma.workflowDefinition.findUnique({
    where: { workflowId: doc._workflow },
  });

  if (!def) {
    return NextResponse.json(
      { error: "業務定義が見つかりません" },
      { status: 404 }
    );
  }

  const config = def.definition as unknown as WorkflowConfig;
  const step = config.steps[stepIndex];

  if (!step) {
    return NextResponse.json(
      { error: "遷移定義が見つかりません" },
      { status: 400 }
    );
  }

  // Execute transition
  const result = executeTransition(doc, config, step, screenData, user);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  // Update the document in MongoDB
  const updatedDoc = result.document!;
  await collection.replaceOne({ _id: id }, updatedDoc);

  // Handle flow_link: create new document in target workflow
  if (result.flowLinkData) {
    const targetDef = await prisma.workflowDefinition.findUnique({
      where: { workflowId: result.flowLinkData.targetWorkflow },
    });

    if (targetDef) {
      const targetConfig = targetDef.definition as unknown as WorkflowConfig;

      // Generate document ID
      const seq = await prisma.documentSequence.update({
        where: { workflowId: result.flowLinkData.targetWorkflow },
        data: { lastNumber: { increment: 1 } },
      });
      const newDocId = `${targetDef.idPrefix}-${String(seq.lastNumber).padStart(3, "0")}`;

      // Create new document
      const newDoc = createNewDocument(newDocId, targetConfig, "system");
      newDoc._audit_log[0] = {
        action: "create_from_flow",
        user: "system",
        screen: targetConfig.screens[0].id,
        timestamp: new Date().toISOString(),
        detail: `${doc._workflow}/${doc._id}からのフロー間遷移`,
      };

      // Set lineage
      newDoc._lineage = {
        origin: doc._lineage.origin,
        parent: {
          wf: doc._workflow,
          doc: doc._id,
          screen: step.from,
        },
        children: [],
      };

      // Apply initial data from flow_link mappings
      const firstScreenId = targetConfig.screens[0].id;
      const firstScreenData = (newDoc[firstScreenId] ?? {}) as Record<string, unknown>;
      newDoc[firstScreenId] = {
        ...firstScreenData,
        ...result.flowLinkData.initialData,
      };

      await collection.insertOne(newDoc);

      // Update parent document's children
      updatedDoc._lineage.children.push(newDocId);
      await collection.replaceOne({ _id: id }, updatedDoc);
    }
  }

  const finalDoc = await collection.findOne({ _id: id });
  return NextResponse.json(finalDoc);
}
