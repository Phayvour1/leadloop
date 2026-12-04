"use client";

import "@xyflow/react/dist/style.css";

import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Connection,
} from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Loader2,
  MousePointerClick,
  Play,
  Plus,
  RotateCcw,
  Save,
  SkipForward,
  Trash2,
  UserRoundPen,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { TierChip } from "@/components/lead-badges";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SOURCE_META } from "@/lib/constants";
import { LEAD_SOURCES, type Tier } from "@/lib/types";
import { cn, createId } from "@/lib/utils";
import { DEFAULT_WORKFLOW } from "@/lib/workflow/default-workflow";
import type {
  ActionKind,
  StepStatus,
  WorkflowGraph,
  WorkflowNodeConfig,
  WorkflowRun,
  WorkflowStep,
} from "@/lib/workflow/types";
import { ACTION_META, FlowEdgeView, nodeVisual, StepNodeView, type FlowEdge, type StepNode } from "./nodes";

const nodeTypes = { step: StepNodeView };
const edgeTypes = { flow: FlowEdgeView };
const STEP_DELAY_MS = 950;

function toFlow(graph: WorkflowGraph): { nodes: StepNode[]; edges: FlowEdge[] } {
  return {
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      type: "step",
      position: n.position,
      deletable: n.config.kind !== "trigger",
      data: { config: n.config },
    })),
    edges: graph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      type: "flow",
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      data: {},
    })),
  };
}

function toGraph(base: WorkflowGraph, nodes: StepNode[], edges: FlowEdge[]): WorkflowGraph {
  return {
    ...base,
    nodes: nodes.map((n) => ({ id: n.id, position: { x: Math.round(n.position.x), y: Math.round(n.position.y) }, config: n.data.config })),
    edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, sourceHandle: (e.sourceHandle as Tier | null | undefined) ?? null })),
  };
}

const NEW_NODE_TEMPLATES: Array<{ key: string; label: string; config: WorkflowNodeConfig }> = [
  { key: "send_email", label: "Send email", config: { kind: "action", action: "send_email", label: "Send email", mode: "review" } },
  { key: "slack_alert", label: "Slack alert", config: { kind: "action", action: "slack_alert", label: "Slack alert", target: "#sales" } },
  { key: "create_crm_deal", label: "Create CRM deal", config: { kind: "action", action: "create_crm_deal", label: "Create CRM deal", target: "Discovery stage" } },
  { key: "add_to_sequence", label: "Add to sequence", config: { kind: "action", action: "add_to_sequence", label: "Add to sequence", target: "Nurture · 3 emails" } },
  { key: "book_call", label: "Book a call", config: { kind: "action", action: "book_call", label: "Send booking link" } },
  { key: "wait", label: "Wait", config: { kind: "wait", label: "Wait 2 days", days: 2 } },
  { key: "archive", label: "Archive", config: { kind: "action", action: "archive", label: "Archive lead" } },
];

interface LogEntry extends WorkflowStep {
  key: string;
}

export function WorkflowBuilder(props: { initialGraph: WorkflowGraph }) {
  return (
    <ReactFlowProvider>
      <Builder {...props} />
    </ReactFlowProvider>
  );
}

function Builder({ initialGraph }: { initialGraph: WorkflowGraph }) {
  const initial = useMemo(() => toFlow(initialGraph), [initialGraph]);
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(initial.edges);
  const [selectedId, setSelectedId] = useState<string | null>("qualify");
  const [tab, setTab] = useState<"inspector" | "log">("inspector");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // Test-run state
  const [sampleTier, setSampleTier] = useState<Tier | "random">("hot");
  const [running, setRunning] = useState(false);
  const [runStatus, setRunStatus] = useState<Record<string, StepStatus>>({});
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [traversed, setTraversed] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [runLead, setRunLead] = useState<WorkflowRun["lead"] | null>(null);
  const [revealedScore, setRevealedScore] = useState(false);
  const runToken = useRef(0);

  const selected = nodes.find((n) => n.id === selectedId);

  const displayNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          runStatus: runStatus[n.id],
          active: n.id === activeNodeId,
          leadLabel: n.id === activeNodeId && runLead ? runLead.raw.name.split(" ")[0] : undefined,
        },
      })),
    [nodes, runStatus, activeNodeId, runLead],
  );

  const displayEdges = useMemo(
    () => edges.map((e) => ({ ...e, data: { active: e.id === activeEdgeId, traversed: traversed.has(e.id) } })),
    [edges, activeEdgeId, traversed],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          { ...connection, id: createId("e_"), type: "flow", markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 }, data: {} },
          eds.filter((e) => !(e.source === connection.source && (e.sourceHandle ?? null) === (connection.sourceHandle ?? null))),
        ),
      );
      setDirty(true);
    },
    [setEdges],
  );

  function updateConfig(id: string, patch: Partial<WorkflowNodeConfig>) {
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, config: { ...n.data.config, ...patch } as WorkflowNodeConfig } } : n)));
    setDirty(true);
  }

  function addNode(config: WorkflowNodeConfig) {
    const id = createId("n_");
    const anchor = selected ?? nodes.at(-1);
    const position = anchor ? { x: anchor.position.x + 30, y: anchor.position.y + 150 } : { x: 300, y: 300 };
    setNodes((ns) => [...ns, { id, type: "step", position, data: { config: structuredClone(config) } }]);
    if (anchor && anchor.data.config.kind !== "branch" && !edges.some((e) => e.source === anchor.id)) {
      setEdges((es) => [...es, { id: createId("e_"), source: anchor.id, target: id, type: "flow", markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 }, data: {} }]);
    }
    setSelectedId(id);
    setTab("inspector");
    setAddOpen(false);
    setDirty(true);
  }

  function deleteNode(id: string) {
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.source !== id && e.target !== id));
    setSelectedId(null);
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/workflows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toGraph(initialGraph, nodes, edges)),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setDirty(false);
      toast.success("Routing saved", { description: "New leads follow this graph." });
    } catch (error) {
      toast.error("Couldn't save the routing", { description: (error as Error).message });
    } finally {
      setSaving(false);
    }
  }

  function resetToDefault() {
    const flow = toFlow(DEFAULT_WORKFLOW);
    setNodes(flow.nodes);
    setEdges(flow.edges);
    clearRun();
    setDirty(true);
  }

  function clearRun() {
    runToken.current += 1;
    setRunStatus({});
    setActiveNodeId(null);
    setActiveEdgeId(null);
    setTraversed(new Set());
    setLog([]);
    setRunLead(null);
    setRevealedScore(false);
    setRunning(false);
  }

  async function testRun() {
    clearRun();
    const token = runToken.current;
    setRunning(true);
    setTab("log");
    setSelectedId(null);
    try {
      const response = await fetch("/api/workflows/test-run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ graph: toGraph(initialGraph, nodes, edges), sampleTier }),
      });
      if (!response.ok) throw new Error(response.status === 429 ? "Rate limit reached. Try again in a few minutes." : `HTTP ${response.status}`);
      const { run } = (await response.json()) as { run: WorkflowRun };
      if (token !== runToken.current) return;
      setRunLead(run.lead);

      for (const [index, step] of run.steps.entries()) {
        if (token !== runToken.current) return;
        if (step.edgeId) {
          setActiveEdgeId(step.edgeId);
          setActiveNodeId(null);
          await sleep(STEP_DELAY_MS * 0.75);
          if (token !== runToken.current) return;
          setTraversed((t) => new Set(t).add(step.edgeId!));
        }
        setActiveEdgeId(null);
        setActiveNodeId(step.nodeId);
        await sleep(STEP_DELAY_MS * 0.6);
        if (token !== runToken.current) return;
        if (step.kind === "qualify") setRevealedScore(true);
        setRunStatus((s) => ({ ...s, [step.nodeId]: step.status }));
        setLog((l) => [...l, { ...step, key: `${index}-${step.nodeId}` }]);
      }
      setActiveNodeId(null);
    } catch (error) {
      toast.error("Test run failed", { description: (error as Error).message });
    } finally {
      if (token === runToken.current) setRunning(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2 lg:px-5">
        <div className="flex flex-wrap items-center gap-2 ">
              <div className="relative">
                <Button variant="outline" size="sm" onClick={() => setAddOpen((v) => !v)} aria-expanded={addOpen}>
                  <Plus /> Add step
                </Button>
                <AnimatePresence>
                  {addOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute left-0 top-9 z-20 w-52 rounded-md border border-border-strong bg-raised p-1 shadow-2xl"
                    >
                      {NEW_NODE_TEMPLATES.map((t) => {
                        const Icon = nodeVisual(t.config).icon;
                        return (
                          <button key={t.key} onClick={() => addNode(t.config)} className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[12.5px] hover:bg-surface-3">
                            <Icon className="size-3.5 text-subtle" /> {t.label}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <Button variant="ghost" size="sm" onClick={resetToDefault} title="Restore the default routing">
                <RotateCcw /> Reset
              </Button>
              <Button variant={dirty ? "primary" : "outline"} size="sm" onClick={save} disabled={saving || !dirty}>
                {saving ? <Loader2 className="animate-spin" /> : <Save />} {dirty ? "Save changes" : "Saved"}
              </Button>
            </div>
        <div className="ml-auto">
        <div className="flex items-center gap-2 ">
              <Select value={sampleTier} onChange={(e) => setSampleTier(e.target.value as Tier | "random")} className="h-7 w-[150px] text-[12.5px]" aria-label="Test lead for the run">
                <option value="hot">Test lead: hot</option>
                <option value="warm">Test lead: warm</option>
                <option value="cold">Test lead: cold</option>
                <option value="random">Test lead: random</option>
              </Select>
              <Button size="sm" onClick={testRun} disabled={running} data-testid="test-run">
                {running ? <Loader2 className="animate-spin" /> : <Play />} Test run
              </Button>
            </div>
        </div>
      </div>
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="relative h-[560px] min-w-0 flex-1 border-b border-border bg-background lg:h-auto lg:border-b-0 lg:border-r">
        <ReactFlow<StepNode, FlowEdge>
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={(changes) => {
            if (changes.getByType("remove").length) setDirty(true);
            onNodesChange(changes);
          }}
          onEdgesChange={(changes) => {
            if (changes.getByType("remove").length) setDirty(true);
            onEdgesChange(changes);
          }}
          onNodeDragStop={() => setDirty(true)}
          onConnect={onConnect}
          onNodeClick={(_, node) => {
            setSelectedId(node.id);
            setTab("inspector");
          }}
          onPaneClick={() => setSelectedId(null)}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.1, maxZoom: 1 }}
          minZoom={0.3}
          maxZoom={1.6}
          proOptions={{ hideAttribution: true }}
          deleteKeyCode={["Backspace", "Delete"]}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#26262d" />
          <Controls showInteractive={false} position="bottom-right" />

        </ReactFlow>
      </div>

      <aside className="flex w-full shrink-0 flex-col bg-surface lg:w-[340px]">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "inspector" | "log")} className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-border p-2">
            <TabsList className="w-full">
              <TabsTrigger value="inspector" className="flex-1">
                Inspector
              </TabsTrigger>
              <TabsTrigger value="log" className="flex-1">
                Run log {log.length > 0 && <span className="num text-[10.5px] text-subtle">{log.length}</span>}
              </TabsTrigger>
            </TabsList>
          </div>
          {runLead && (
            <div className="border-b border-border p-3" data-testid="run-lead">
              <p className="mb-1.5 flex items-center gap-2 text-[11px] text-subtle">
                <span className="relative flex size-2">
                  {running && <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />}
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
                {running ? "Test run in progress" : "Test run complete"} · nothing saved
              </p>
              <div className="rounded-md border border-border bg-surface-2 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-[13px] font-semibold">
                    {runLead.raw.name}
                    {runLead.raw.company ? ` · ${runLead.raw.company}` : ""}
                  </p>
                  {revealedScore && runLead.qualification && (
                    <span className="flex shrink-0 items-center gap-1.5">
                      <TierChip tier={runLead.qualification.tier} />
                      <span className="num text-[16px] leading-none">{runLead.qualification.score}</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-muted">“{runLead.raw.message}”</p>
              </div>
            </div>
          )}
          <TabsContent value="inspector" className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
            {selected ? (
              <Inspector key={selected.id} config={selected.data.config} onChange={(patch) => updateConfig(selected.id, patch)} onDelete={selected.data.config.kind === "trigger" ? undefined : () => deleteNode(selected.id)} />
            ) : (
              <div className="grid h-full min-h-60 place-items-center text-center">
                <div>
                  <MousePointerClick className="mx-auto size-6 text-subtle" />
                  <p className="mt-2 text-[13px] font-medium">Select a step to edit it</p>
                  <p className="mt-1 text-[12.5px] text-muted">Drag between handles to connect steps. Select an edge and press ⌫ to remove it.</p>
                </div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="log" className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
            <RunLog log={log} running={running} onStart={testRun} />
          </TabsContent>
        </Tabs>
      </aside>
    </div>
    </div>
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------------------------------------------------------------- inspector */

function Inspector({
  config,
  onChange,
  onDelete,
}: {
  config: WorkflowNodeConfig;
  onChange: (patch: Partial<WorkflowNodeConfig>) => void;
  onDelete?: () => void;
}) {
  const visual = nodeVisual(config);
  const Icon = visual.icon;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className={cn("grid size-8 place-items-center rounded-md", visual.tone)}>
          <Icon className="size-4" />
        </span>
        <div>
          <p className="text-[11px] text-subtle">{visual.kindLabel}</p>
          <p className="text-[14px] font-semibold">{config.label}</p>
        </div>
      </div>

      <Field label="Step name">
        <Input value={config.label} onChange={(e) => onChange({ label: e.target.value })} maxLength={80} />
      </Field>

      {config.kind === "trigger" && (
        <Field label="Listen to" hint="Leads from any selected source start this workflow.">
          <div className="grid grid-cols-2 gap-1.5">
            {LEAD_SOURCES.map((source) => {
              const checked = config.sources === "all" || config.sources.includes(source);
              return (
                <label key={source} className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-[12px]">
                  <input
                    type="checkbox"
                    checked={checked}
                    className="accent-[var(--accent)]"
                    onChange={() => {
                      const current = config.sources === "all" ? [...LEAD_SOURCES] : config.sources;
                      const next = checked ? current.filter((s) => s !== source) : [...current, source];
                      onChange({ sources: next.length === LEAD_SOURCES.length ? "all" : next });
                    }}
                  />
                  {SOURCE_META[source].label}
                </label>
              );
            })}
          </div>
        </Field>
      )}

      {config.kind === "qualify" && (
        <Field label="Scoring engine" hint="Auto uses Claude when an Anthropic key is configured and the rules engine otherwise. Rules only never calls an outside model.">
          <Select value={config.engine} onChange={(e) => onChange({ engine: e.target.value as "auto" | "heuristic" })}>
            <option value="auto">Auto: Claude, falling back to rules</option>
            <option value="heuristic">Rules engine only</option>
          </Select>
        </Field>
      )}

      {config.kind === "branch" && (
        <>
          <Field label={`Hot threshold · ${config.hotThreshold}`} hint="Scores at or above this go down the hot path.">
            <Slider value={[config.hotThreshold]} min={config.warmThreshold + 1} max={100} step={1} onValueChange={([v]) => onChange({ hotThreshold: v })} />
          </Field>
          <Field label={`Warm threshold · ${config.warmThreshold}`} hint="Between warm and hot takes the warm path. Below warm takes the cold path.">
            <Slider value={[config.warmThreshold]} min={0} max={config.hotThreshold - 1} step={1} onValueChange={([v]) => onChange({ warmThreshold: v })} />
          </Field>
          <div className="flex h-1.5 overflow-hidden rounded-full">
            <div style={{ width: `${config.warmThreshold}%`, background: "var(--cold)" }} />
            <div style={{ width: `${config.hotThreshold - config.warmThreshold}%`, background: "var(--warm)" }} />
            <div className="flex-1" style={{ background: "var(--hot)" }} />
          </div>
        </>
      )}

      {config.kind === "wait" && (
        <Field label="Delay (days)" hint="Steps after this are scheduled for after the delay and shown as scheduled on the timeline.">
          <Input type="number" min={0} max={60} value={config.days} onChange={(e) => onChange({ days: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} />
        </Field>
      )}

      {config.kind === "action" && (
        <>
          <Field label="Action">
            <Select value={config.action} onChange={(e) => onChange({ action: e.target.value as ActionKind })}>
              {(Object.keys(ACTION_META) as ActionKind[]).map((a) => (
                <option key={a} value={a}>
                  {ACTION_META[a].title}
                </option>
              ))}
            </Select>
          </Field>
          {config.action === "send_email" && (
            <Field label="Sending mode" hint="Review keeps a human in the loop for high-value leads.">
              <div className="grid grid-cols-2 gap-1.5">
                {(["review", "auto"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onChange({ mode })}
                    className={cn(
                      "rounded-md border px-2.5 py-2 text-left text-[12px] transition",
                      (config.mode ?? "auto") === mode ? "border-accent/50 bg-accent-soft text-accent-ink" : "border-border bg-surface-2 hover:bg-surface-3",
                    )}
                  >
                    <span className="block font-semibold">{mode === "review" ? "Needs approval" : "Send automatically"}</span>
                    <span className="opacity-70">{mode === "review" ? "Draft waits on the lead" : "Marked sent right away"}</span>
                  </button>
                ))}
              </div>
            </Field>
          )}
          {["slack_alert", "create_crm_deal", "add_to_sequence"].includes(config.action) && (
            <Field label={config.action === "slack_alert" ? "Channel" : config.action === "create_crm_deal" ? "CRM pipeline / stage" : "Sequence"}>
              <Input value={config.target ?? ""} onChange={(e) => onChange({ target: e.target.value })} maxLength={120} />
            </Field>
          )}
        </>
      )}

      {onDelete && (
        <Button variant="ghost" size="sm" className="text-hot hover:bg-hot/10" onClick={onDelete}>
          <Trash2 /> Delete step
        </Button>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-[12px] leading-snug text-subtle">{hint}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- run log */

const LOG_ICON: Record<StepStatus, typeof Check> = {
  done: Check,
  scheduled: Clock,
  pending_review: UserRoundPen,
  skipped: SkipForward,
  error: SkipForward,
};

function RunLog({ log, running, onStart }: { log: LogEntry[]; running: boolean; onStart: () => void }) {
  if (!log.length && !running) {
    return (
      <div className="grid h-full min-h-60 place-items-center text-center">
        <div>
          <Play className="mx-auto size-6 text-subtle" />
          <p className="mt-2 text-[13px] font-medium">No test run yet</p>
          <p className="mt-1 text-[12.5px] text-muted">Runs the current graph, saved or not, against a generated lead. Nothing is stored.</p>
          <Button size="sm" className="mt-3" onClick={onStart}>
            <Play /> Start test run
          </Button>
        </div>
      </div>
    );
  }
  return (
    <ol className="space-y-2" data-testid="run-log">
      <AnimatePresence initial={false}>
        {log.map((entry) => {
          const Icon = LOG_ICON[entry.status];
          return (
            <motion.li
              key={entry.key}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-md border border-border bg-surface-2 p-2.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full text-background",
                    entry.status === "done" && "bg-positive",
                    entry.status === "scheduled" && "bg-cold",
                    entry.status === "pending_review" && "bg-warm",
                    (entry.status === "skipped" || entry.status === "error") && "bg-border-strong",
                  )}
                >
                  <Icon className="size-2.5" strokeWidth={3} />
                </span>
                <span className="text-[12.5px] font-medium">{entry.label}</span>
                <span className="num ml-auto text-[10.5px] text-subtle">
                  {entry.offsetMinutes > 0 ? `+${Math.round(entry.offsetMinutes / 1440)}d` : `${entry.durationMs}ms`}
                </span>
              </div>
              <p className="mt-1 pl-6 text-[12px] leading-snug text-muted">{entry.message}</p>
            </motion.li>
          );
        })}
      </AnimatePresence>
      {running && (
        <li className="flex items-center gap-2 px-1 py-2 text-[12.5px] text-muted">
          <Loader2 className="size-3.5 animate-spin" /> Running
        </li>
      )}
    </ol>
  );
}
