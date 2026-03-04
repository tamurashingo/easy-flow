import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { WorkflowConfig } from "@/lib/types";

export async function GET() {
  const definitions = await prisma.workflowDefinition.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(definitions);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const config = body.definition as WorkflowConfig;

  if (!config?.id || !config?.name || !config?.screens?.length) {
    return NextResponse.json(
      { error: "定義にはid, name, screensが必要です" },
      { status: 400 }
    );
  }

  // Derive idPrefix from workflow id (e.g. "wf_quote" → "QT")
  const idPrefix =
    body.idPrefix ||
    config.id
      .replace(/^wf_/, "")
      .slice(0, 2)
      .toUpperCase();

  const definition = await prisma.workflowDefinition.create({
    data: {
      workflowId: config.id,
      name: config.name,
      icon: config.icon || null,
      description: config.description || null,
      definition: JSON.parse(JSON.stringify(config)),
      triggers: config.triggers || ["manual"],
      endScreens: config.end_screens || [],
      idPrefix,
    },
  });

  // Create document sequence entry
  await prisma.documentSequence.upsert({
    where: { workflowId: config.id },
    update: {},
    create: { workflowId: config.id, lastNumber: 0 },
  });

  return NextResponse.json(definition, { status: 201 });
}
