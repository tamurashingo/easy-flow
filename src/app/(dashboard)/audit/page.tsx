"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { WorkflowDefinitionRecord } from "@/lib/types";

interface AuditSummary {
  totalDocuments: number;
  activeDocuments: number;
  endedDocuments: number;
  totalOperations: number;
  flowLinkedDocuments: number;
  workflowScreenCounts: Record<string, Record<string, number>>;
}

interface TimelineEntry {
  docId: string;
  workflow: string;
  action: string;
  user: string;
  screen: string;
  timestamp: string;
  detail: string;
}

const actionLabels: Record<string, string> = {
  create: "作成",
  create_from_flow: "FL作成",
  save: "一時保存",
  advance: "前進",
  back: "差戻し",
  flow_link: "FL起動",
  end: "完了",
};

const actionColors: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  create: "default",
  create_from_flow: "secondary",
  save: "outline",
  advance: "default",
  back: "destructive",
  flow_link: "secondary",
  end: "outline",
};

export default function AuditPage() {
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [definitions, setDefinitions] = useState<WorkflowDefinitionRecord[]>([]);
  const [filterWorkflow, setFilterWorkflow] = useState<string>("all");
  const [filterAction, setFilterAction] = useState<string>("all");

  useEffect(() => {
    fetch("/api/audit/summary")
      .then((res) => res.json())
      .then(setSummary)
      .catch(() => {});

    fetch("/api/definitions")
      .then((res) => res.json())
      .then(setDefinitions)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filterWorkflow !== "all") params.set("workflowId", filterWorkflow);
    if (filterAction !== "all") params.set("action", filterAction);
    params.set("limit", "100");

    fetch(`/api/audit/timeline?${params}`)
      .then((res) => res.json())
      .then(setTimeline)
      .catch(() => {});
  }, [filterWorkflow, filterAction]);

  const getDefName = (wfId: string) => {
    const def = definitions.find((d) => d.workflowId === wfId);
    return def ? `${def.icon} ${def.name}` : wfId;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">監査</h1>
      <p className="text-muted-foreground mb-6">
        操作ログ・データ系譜・業務別ステータスを確認します。
      </p>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                総ドキュメント数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalDocuments}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                進行中
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.activeDocuments}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                総操作数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.totalOperations}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                派生ドキュメント
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.flowLinkedDocuments}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Workflow Screen Counts */}
      {summary && Object.keys(summary.workflowScreenCounts).length > 0 && (
        <>
          <h2 className="text-lg font-semibold mb-3">業務別ステータス</h2>
          <div className="grid grid-cols-2 gap-4 mb-6">
            {Object.entries(summary.workflowScreenCounts).map(
              ([wfId, screens]) => (
                <Card key={wfId}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{getDefName(wfId)}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      {Object.entries(screens).map(([screenId, count]) => (
                        <div
                          key={screenId}
                          className="flex justify-between text-sm"
                        >
                          <span className="font-mono text-xs text-muted-foreground">
                            {screenId}
                          </span>
                          <Badge variant="secondary">{count}件</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )
            )}
          </div>
        </>
      )}

      <Separator className="my-6" />

      {/* Timeline */}
      <h2 className="text-lg font-semibold mb-3">全体タイムライン</h2>

      <div className="flex gap-3 mb-4">
        <Select value={filterWorkflow} onValueChange={setFilterWorkflow}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="業務種別" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべての業務</SelectItem>
            {definitions.map((d) => (
              <SelectItem key={d.workflowId} value={d.workflowId}>
                {d.icon} {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="操作種別" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべて</SelectItem>
            {Object.entries(actionLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {timeline.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">
          操作ログがありません。
        </p>
      ) : (
        <div className="space-y-2">
          {timeline.map((entry, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-3 border rounded-md text-sm"
            >
              <Badge variant={actionColors[entry.action] ?? "outline"}>
                {actionLabels[entry.action] ?? entry.action}
              </Badge>
              <Link
                href={`/workflows/${entry.docId}`}
                className="font-mono text-xs text-primary hover:underline"
              >
                {entry.docId}
              </Link>
              <span className="text-muted-foreground">{entry.detail}</span>
              <div className="flex-1" />
              <span className="text-xs text-muted-foreground">
                {entry.user}
              </span>
              <span className="text-xs text-muted-foreground">
                {new Date(entry.timestamp).toLocaleString("ja-JP")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
