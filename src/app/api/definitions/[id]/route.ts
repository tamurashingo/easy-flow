import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { WorkflowConfig } from "@/lib/types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const definition = await prisma.workflowDefinition.findUnique({
    where: { workflowId: id },
  });

  if (!definition) {
    return NextResponse.json(
      { error: "定義が見つかりません" },
      { status: 404 }
    );
  }

  return NextResponse.json(definition);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const config = body.definition as WorkflowConfig;

  const existing = await prisma.workflowDefinition.findUnique({
    where: { workflowId: id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "定義が見つかりません" },
      { status: 404 }
    );
  }

  const updated = await prisma.workflowDefinition.update({
    where: { workflowId: id },
    data: {
      name: config.name ?? existing.name,
      icon: config.icon ?? existing.icon,
      description: config.description ?? existing.description,
      definition: JSON.parse(JSON.stringify(config)),
      triggers: config.triggers ?? existing.triggers,
      endScreens: config.end_screens ?? existing.endScreens,
      version: existing.version + 1,
      status: body.status ?? existing.status,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = await prisma.workflowDefinition.findUnique({
    where: { workflowId: id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "定義が見つかりません" },
      { status: 404 }
    );
  }

  await prisma.workflowDefinition.update({
    where: { workflowId: id },
    data: { status: "ARCHIVED" },
  });

  return NextResponse.json({ success: true });
}
