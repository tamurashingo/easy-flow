"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { WorkflowDocument, WorkflowDefinitionRecord } from "@/lib/types";

export default function WorkflowsPage() {
  const [instances, setInstances] = useState<WorkflowDocument[]>([]);
  const [definitions, setDefinitions] = useState<WorkflowDefinitionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [filterWorkflow, setFilterWorkflow] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const fetchInstances = () => {
    const params = new URLSearchParams();
    if (filterWorkflow !== "all") params.set("workflowId", filterWorkflow);
    if (filterStatus !== "all") params.set("status", filterStatus);

    fetch(`/api/workflows?${params}`)
      .then((res) => res.json())
      .then(setInstances)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetch("/api/definitions")
      .then((res) => res.json())
      .then(setDefinitions)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchInstances();
  }, [filterWorkflow, filterStatus]);

  const handleCreate = async (workflowId: string) => {
    setCreating(true);
    const res = await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId }),
    });
    if (res.ok) {
      fetchInstances();
    }
    setCreating(false);
  };

  const activeDefs = definitions.filter((d) => d.status !== "ARCHIVED");

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">業務運用</h1>
          <p className="text-muted-foreground mt-1">
            業務インスタンスを管理・操作します。
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              新規作成
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>業務を開始する</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              {activeDefs.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  有効な業務定義がありません。
                </p>
              ) : (
                activeDefs.map((def) => (
                  <Button
                    key={def.workflowId}
                    variant="outline"
                    className="w-full justify-start gap-3 h-auto py-3"
                    disabled={creating}
                    onClick={() => handleCreate(def.workflowId)}
                  >
                    <span className="text-lg">{def.icon || "📄"}</span>
                    <div className="text-left">
                      <div className="font-medium">{def.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {def.description}
                      </div>
                    </div>
                  </Button>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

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
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="ステータス" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべて</SelectItem>
            <SelectItem value="active">進行中</SelectItem>
            <SelectItem value="ended">完了</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-muted-foreground">読み込み中...</p>
      ) : instances.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>インスタンスがありません。</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>業務</TableHead>
              <TableHead>現在の画面</TableHead>
              <TableHead>ステータス</TableHead>
              <TableHead>作成日</TableHead>
              <TableHead>更新日</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {instances.map((inst) => {
              const def = definitions.find(
                (d) => d.workflowId === inst._workflow
              );
              return (
                <TableRow key={inst._id}>
                  <TableCell>
                    <Link
                      href={`/workflows/${inst._id}`}
                      className="text-primary hover:underline font-mono text-sm"
                    >
                      {inst._id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {def?.icon} {def?.name ?? inst._workflow}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {inst._current_screen}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        inst._status === "active" ? "default" : "secondary"
                      }
                    >
                      {inst._status === "active" ? "進行中" : "完了"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(inst._created_at).toLocaleDateString("ja-JP")}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(inst._updated_at).toLocaleDateString("ja-JP")}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
