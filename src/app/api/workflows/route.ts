import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCollection } from "@/lib/db/mongodb";
import { WorkflowConfig } from "@/lib/types";
import { createNewDocument } from "@/lib/engine/document";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const workflowId = searchParams.get("workflowId");
  const status = searchParams.get("status");

  const collection = await getCollection("workflow_instances");

  const filter: Record<string, unknown> = {};
  if (workflowId) filter._workflow = workflowId;
  if (status) filter._status = status;

  const instances = await collection
    .find(filter)
    .sort({ _created_at: -1 })
    .limit(100)
    .toArray();

  return NextResponse.json(instances);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { workflowId, user = "user@example.com" } = body;

  if (!workflowId) {
    return NextResponse.json(
      { error: "workflowIdは必須です" },
      { status: 400 }
    );
  }

  // Get workflow definition
  const def = await prisma.workflowDefinition.findUnique({
    where: { workflowId },
  });

  if (!def) {
    return NextResponse.json(
      { error: "業務定義が見つかりません" },
      { status: 404 }
    );
  }

  const config = def.definition as unknown as WorkflowConfig;

  // Generate document ID atomically
  const seq = await prisma.documentSequence.update({
    where: { workflowId },
    data: { lastNumber: { increment: 1 } },
  });

  const docId = `${def.idPrefix}-${String(seq.lastNumber).padStart(3, "0")}`;

  // Create document
  const doc = createNewDocument(docId, config, user);

  // Insert into MongoDB
  const collection = await getCollection("workflow_instances");
  await collection.insertOne(doc);

  return NextResponse.json(doc, { status: 201 });
}
