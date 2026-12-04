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
      return { icon: Inbox, kindLabel: "Trigger", summary: config.sources === "all" ? "Any source · form, email, CSV, webhook" : config.sources.join(", "), tone: "bg-surface-3 text-foreground border border-border-strong" };
    case "qualify":
      return { icon: Sparkles, kindLabel: "Qualify", summary: config.engine === "auto" ? "Claude if configured, else rules" : "Rules engine only", tone: "bg-accent-soft text-accent-ink border border-accent/30" };
    case "branch":
      return { icon: GitBranch, kindLabel: "Branch", summary: `hot ${config.hotThreshold}+ · warm ${config.warmThreshold}+`, tone: "bg-surface-2 text-foreground border border-border-strong" };
    case "wait":
      return { icon: Clock, kindLabel: "Delay", summary: `${config.days} day${config.days === 1 ? "" : "s"}`, tone: "bg-surface-2 text-foreground border border-border-strong" };
    case "action": {
      const meta = ACTION_META[config.action];
      const summary =
        config.action === "send_email"
          ? config.mode === "review"
            ? "Draft · needs approval"
            : "Draft · sends automatically"
          : config.target ?? meta.title;
      return { icon: meta.icon, kindLabel: meta.title, summary, tone: "bg-positive/10 text-positive border border-positive/20" };
    }
  }
}

const STATUS_BADGE: Record<StepStatus, { icon: LucideIcon; className: string; label: string }> = {
  done: { icon: Check, className: "bg-positive text-background", label: "Done" },
  scheduled: { icon: Clock, className: "bg-cold text-background", label: "Scheduled" },
  pending_review: { icon: UserRoundPen, className: "bg-warm text-background", label: "Awaiting review" },
  skipped: { icon: SkipForward, className: "bg-border-strong text-foreground", label: "Skipped" },
  error: { icon: SkipForward, className: "bg-hot text-background", label: "Error" },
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
        "relative w-[232px] rounded-lg border bg-surface-2 px-3 py-2.5 transition-all duration-300",
        selected ? "border-foreground/60" : "border-border-strong",
        active && "border-accent shadow-[0_0_0_3px_rgba(139,123,255,0.25)]",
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
            className="absolute -top-3 left-3 z-10 inline-flex items-center gap-1 rounded-sm bg-accent px-1.5 py-0.5 text-[10.5px] font-semibold text-[#0b0a14]"
          >
            <span className="size-1.5 animate-pulse rounded-full bg-[#0b0a14]" />
            {leadLabel}
          </motion.div>
        )}
      </AnimatePresence>

      {config.kind !== "trigger" && <Handle type="target" position={Position.Top} />}

      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-md", visual.tone)}>
          <Icon className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] text-subtle">{visual.kindLabel}</p>
          <p className="truncate text-[13px] font-medium leading-tight">{config.label}</p>
        </div>
        {status && (
          <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", status.className)} title={status.label}>
            <status.icon className="size-3" strokeWidth={3} />
          </span>
        )}
      </div>
      <p className="num mt-2 truncate rounded-sm border border-border bg-background px-1.5 py-0.5 text-[10.5px] text-muted">{visual.summary}</p>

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
  const [path, labelX, labelY] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 8 });
  const active = data?.active;
  const traversed = data?.traversed;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          stroke: active || traversed ? "var(--accent)" : selected ? "var(--foreground)" : "var(--border-strong)",
          strokeWidth: active ? 2 : 1.25,
          strokeDasharray: active ? "6 4" : undefined,
          transition: "stroke 300ms",
        }}
      />
      {active && (
        <circle r="4.5" fill="var(--accent)" stroke="var(--background)" strokeWidth="2">
          <animateMotion dur="0.85s" repeatCount="1" fill="freeze" path={path} />
        </circle>
      )}
      {selected && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute rounded-sm bg-foreground px-1.5 py-0.5 text-[10px] text-background"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            ⌫ to delete
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
