import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/db/mongodb";
import { WorkflowDocument } from "@/lib/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { screenId, data, user = "user@example.com" } = body;

  const collection = await getCollection("workflow_instances");
  const doc = await collection.findOne({ _id: id }) as unknown as WorkflowDocument | null;

  if (!doc) {
    return NextResponse.json(
      { error: "インスタンスが見つかりません" },
      { status: 404 }
    );
  }

  if (doc._status !== "active") {
    return NextResponse.json(
      { error: "完了済みのドキュメントは編集できません" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  doc[screenId] = data;
  doc._updated_at = now;
  doc._audit_log.push({
    action: "save",
    user,
    screen: screenId,
    timestamp: now,
    detail: "一時保存",
  });

  await collection.replaceOne({ _id: id }, doc);

  return NextResponse.json(doc);
}
