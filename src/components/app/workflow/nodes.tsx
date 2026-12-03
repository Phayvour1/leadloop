"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Handle,
  Position,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  Bell,
  Briefcase,
  CalendarCheck,
  Check,
  Clock,
  GitBranch,
  Inbox,
  ListChecks,
  Mail,
  SkipForward,
  Sparkles,
  UserRoundPen,
  type LucideIcon,
} from "lucide-react";

import type { Tier } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ActionKind, StepStatus, WorkflowNodeConfig } from "@/lib/workflow/types";

export interface StepNodeData extends Record<string, unknown> {
  config: WorkflowNodeConfig;
  runStatus?: StepStatus;
  active?: boolean;
  /** Name of the sample lead currently sitting on this node during a test run. */
  leadLabel?: string;
}

export type StepNode = Node<StepNodeData, "step">;

export interface FlowEdgeData extends Record<string, unknown> {
  active?: boolean;
  traversed?: boolean;
}

export type FlowEdge = Edge<FlowEdgeData, "flow">;

export const ACTION_META: Record<ActionKind, { icon: LucideIcon; title: string }> = {
  send_email: { icon: Mail, title: "Send email" },
  slack_alert: { icon: Bell, title: "Slack alert" },
  create_crm_deal: { icon: Briefcase, title: "Create CRM deal" },
  add_to_sequence: { icon: ListChecks, title: "Add to sequence" },
  book_call: { icon: CalendarCheck, title: "Book a call" },
  archive: { icon: Archive, title: "Archive" },
};

export function nodeVisual(config: WorkflowNodeConfig): { icon: LucideIcon; kindLabel: string; summary: string; tone: string } {
  switch (config.kind) {
    case "trigger":
      return { icon: Inbox, kindLabel: "Trigger", summary: config.sources === "all" ? "Any source · form, email, CSV, webhook" : config.sources.join(", "), tone: "bg-[#121412] text-lime ring-1 ring-white/10" };
    case "qualify":
      return { icon: Sparkles, kindLabel: "AI agent", summary: config.engine === "auto" ? "Claude · enrich + score vs ICP" : "Heuristic engine only", tone: "bg-lime text-lime-foreground" };
    case "branch":
      return { icon: GitBranch, kindLabel: "Branch", summary: `hot ≥ ${config.hotThreshold} · warm ≥ ${config.warmThreshold}`, tone: "bg-surface-2 text-foreground border border-border-strong" };
    case "wait":
      return { icon: Clock, kindLabel: "Delay", summary: `${config.days} day${config.days === 1 ? "" : "s"}`, tone: "bg-surface-2 text-foreground border border-border-strong" };
    case "action": {
      const meta = ACTION_META[config.action];
      const summary =
        config.action === "send_email"
          ? config.mode === "review"
            ? "AI draft · needs approval"
            : "AI draft · sends automatically"
          : config.target ?? meta.title;
      return { icon: meta.icon, kindLabel: meta.title, summary, tone: "bg-moss/12 text-moss border border-moss/20" };
    }
  }
}

const STATUS_BADGE: Record<StepStatus, { icon: LucideIcon; className: string; label: string }> = {
  done: { icon: Check, className: "bg-moss text-white", label: "Done" },
  scheduled: { icon: Clock, className: "bg-cold text-white", label: "Scheduled" },
  pending_review: { icon: UserRoundPen, className: "bg-warm text-white", label: "Awaiting review" },
  skipped: { icon: SkipForward, className: "bg-border-strong text-foreground", label: "Skipped" },
  error: { icon: SkipForward, className: "bg-hot text-white", label: "Error" },
};

const TIER_HANDLES: Array<{ tier: Tier; left: string; label: string }> = [
  { tier: "hot", left: "18%", label: "Hot" },
  { tier: "warm", left: "50%", label: "Warm" },
  { tier: "cold", left: "82%", label: "Cold" },
];

export function StepNodeView({ data, selected }: NodeProps<StepNode>) {
  const { config, runStatus, active, leadLabel } = data;
  const visual = nodeVisual(config);
  const Icon = visual.icon;
  const status = runStatus ? STATUS_BADGE[runStatus] : null;

  return (
    <div
      className={cn(
        "relative w-[240px] rounded-2xl border bg-surface px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-300",
        selected ? "border-ink ring-2 ring-ink/10" : "border-border-strong",
        active && "border-lime-strong shadow-[0_0_0_4px_rgba(198,241,53,0.35),0_12px_32px_-12px_rgba(166,212,15,0.7)]",
        runStatus === "skipped" && "opacity-60",
      )}
      data-testid={`node-${config.kind}`}
    >
      <AnimatePresence>
        {active && leadLabel && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute -top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[10.5px] font-semibold text-lime-foreground shadow"
          >
            <span className="size-1.5 animate-pulse rounded-full bg-lime-foreground" />
            {leadLabel}
          </motion.div>
        )}
      </AnimatePresence>

      {config.kind !== "trigger" && <Handle type="target" position={Position.Top} />}

      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", visual.tone)}>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-medium uppercase tracking-wider text-subtle">{visual.kindLabel}</p>
          <p className="truncate text-[13.5px] font-semibold leading-tight">{config.label}</p>
        </div>
        {status && (
          <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", status.className)} title={status.label}>
            <status.icon className="size-3" strokeWidth={3} />
          </span>
        )}
      </div>
      <p className="mt-2 truncate rounded-md bg-surface-2 px-2 py-1 font-mono text-[10.5px] text-muted">{visual.summary}</p>

      {config.kind === "branch" ? (
        TIER_HANDLES.map((h) => (
          <div key={h.tier}>
            <Handle id={h.tier} type="source" position={Position.Bottom} style={{ left: h.left, background: `var(--${h.tier})`, borderColor: "var(--surface)" }} />
            <span className="absolute -bottom-[19px] ml-2 text-[10px] font-semibold" style={{ left: h.left, color: `var(--${h.tier})` }}>
              {h.label}
            </span>
          </div>
        ))
      ) : (
        <Handle type="source" position={Position.Bottom} />
      )}
    </div>
  );
}

export function FlowEdgeView({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, selected }: EdgeProps<FlowEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 14 });
  const active = data?.active;
  const traversed = data?.traversed;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          stroke: active || traversed ? "var(--lime-strong)" : selected ? "var(--foreground)" : "var(--border-strong)",
          strokeWidth: active ? 2.5 : 1.75,
          strokeDasharray: active ? "6 4" : undefined,
          transition: "stroke 300ms",
        }}
      />
      {active && (
        <circle r="6" fill="var(--lime)" stroke="var(--ink)" strokeWidth="2">
          <animateMotion dur="0.85s" repeatCount="1" fill="freeze" path={path} />
        </circle>
      )}
      {selected && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute rounded bg-ink px-1.5 py-0.5 text-[10px] text-ink-foreground"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            ⌫ to delete
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
