import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/db/mongodb";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const collection = await getCollection("workflow_instances");
  const doc = await collection.findOne({ _id: id });

  if (!doc) {
    return NextResponse.json(
      { error: "インスタンスが見つかりません" },
      { status: 404 }
    );
  }

  return NextResponse.json(doc);
}
