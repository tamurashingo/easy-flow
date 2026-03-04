import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/db/mongodb";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const workflowId = searchParams.get("workflowId");
  const action = searchParams.get("action");
  const user = searchParams.get("user");
  const limit = parseInt(searchParams.get("limit") ?? "50", 10);

  const collection = await getCollection("workflow_instances");

  const filter: Record<string, unknown> = {};
  if (workflowId) filter._workflow = workflowId;

  const docs = await collection.find(filter).toArray();

  // Flatten all audit logs with document context
  interface TimelineEntry {
    docId: string;
    workflow: string;
    action: string;
    user: string;
    screen: string;
    timestamp: string;
    detail: string;
  }

  const timeline: TimelineEntry[] = [];

  for (const doc of docs) {
    const auditLog = doc._audit_log ?? [];
    for (const entry of auditLog) {
      if (action && entry.action !== action) continue;
      if (user && entry.user !== user) continue;

      timeline.push({
        docId: doc._id as string,
        workflow: doc._workflow as string,
        action: entry.action,
        user: entry.user,
        screen: entry.screen,
        timestamp: entry.timestamp,
        detail: entry.detail,
      });
    }
  }

  // Sort by timestamp descending
  timeline.sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return NextResponse.json(timeline.slice(0, limit));
}
