import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db/mongodb";

export async function GET() {
  const collection = await getCollection("workflow_instances");

  const [totalDocs, activeDocs, allDocs] = await Promise.all([
    collection.countDocuments(),
    collection.countDocuments({ _status: "active" }),
    collection.find({}).toArray(),
  ]);

  // Count total audit log entries and flow-linked documents
  let totalOperations = 0;
  let flowLinkedDocs = 0;
  const workflowScreenCounts: Record<string, Record<string, number>> = {};

  for (const doc of allDocs) {
    const auditLog = doc._audit_log ?? [];
    totalOperations += auditLog.length;

    if (doc._lineage?.parent) {
      flowLinkedDocs++;
    }

    // Count by workflow + current screen
    const wf = doc._workflow as string;
    const screen = doc._current_screen as string;
    if (wf && screen) {
      if (!workflowScreenCounts[wf]) workflowScreenCounts[wf] = {};
      workflowScreenCounts[wf][screen] =
        (workflowScreenCounts[wf][screen] || 0) + 1;
    }
  }

  return NextResponse.json({
    totalDocuments: totalDocs,
    activeDocuments: activeDocs,
    endedDocuments: totalDocs - activeDocs,
    totalOperations,
    flowLinkedDocuments: flowLinkedDocs,
    workflowScreenCounts,
  });
}
