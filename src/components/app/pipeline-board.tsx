"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Flame, Gauge, Inbox, Search, UserRoundPen } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Avatar, ScoreRing, SourceBadge, TierChip } from "@/components/lead-badges";
import { Input, Select } from "@/components/ui/input";
import { SOURCE_META, STAGE_META } from "@/lib/constants";
import { LEAD_SOURCES, LEAD_STAGES, type LeadSource, type LeadStage, type Tier } from "@/lib/types";
import { cn, formatCurrency, formatRelative } from "@/lib/utils";
import { LEAD_INGESTED_EVENT } from "./simulate-button";

export interface LeadCardData {
  id: string;
  name: string;
  company?: string;
  source: LeadSource;
  stage: LeadStage;
  score: number;
  tier: Tier;
  summary: string;
  createdAt: string;
  archived: boolean;
  awaitingReview: boolean;
  dealValue?: number;
}

type TierFilter = Tier | "all";

/** Prevents the card link from firing on the click that ends a drag. */
let suppressClicksUntil = 0;

export function PipelineBoard({ initialLeads }: { initialLeads: LeadCardData[] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [previousInitial, setPreviousInitial] = useState(initialLeads);
  if (initialLeads !== previousInitial) {
    // Server data refreshed (e.g. a simulated lead arrived) — adopt it.
    setPreviousInitial(initialLeads);
    setLeads(initialLeads);
  }

  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<TierFilter>("all");
  const [source, setSource] = useState<LeadSource | "all">("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);

  useEffect(() => {
    const onIngested = (event: Event) => setFreshId((event as CustomEvent<string>).detail);
    window.addEventListener(LEAD_INGESTED_EVENT, onIngested);
    return () => window.removeEventListener(LEAD_INGESTED_EVENT, onIngested);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (l) =>
        (tier === "all" || l.tier === tier) &&
        (source === "all" || l.source === source) &&
        (!q || `${l.name} ${l.company ?? ""} ${l.summary}`.toLowerCase().includes(q)),
    );
  }, [leads, query, tier, source]);

  const byStage = useMemo(() => {
    const groups = Object.fromEntries(LEAD_STAGES.map((s) => [s, [] as LeadCardData[]])) as Record<LeadStage, LeadCardData[]>;
    for (const lead of filtered) groups[lead.stage].push(lead);
    for (const stage of LEAD_STAGES) {
      groups[stage].sort((a, b) => (b.id === freshId ? 1 : 0) - (a.id === freshId ? 1 : 0) || b.score - a.score);
    }
    return groups;
  }, [filtered, freshId]);

  const stats = useMemo(() => {
    const open = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
    return {
      total: leads.length,
      hot: open.filter((l) => l.tier === "hot").length,
      avg: Math.round(leads.reduce((s, l) => s + l.score, 0) / Math.max(1, leads.length)),
      review: leads.filter((l) => l.awaitingReview).length,
      archived: leads.filter((l) => l.archived).length,
    };
  }, [leads]);

  const activeLead = activeId ? leads.find((l) => l.id === activeId) : undefined;

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  async function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    suppressClicksUntil = Date.now() + 250;
    const id = String(event.active.id);
    const target = event.over?.id as LeadStage | undefined;
    const lead = leads.find((l) => l.id === id);
    if (!lead || !target || lead.stage === target) return;

    const previous = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, stage: target, awaitingReview: false } : l)));
    try {
      const response = await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stage: target }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      toast.success(`${lead.company ?? lead.name} → ${STAGE_META[target].label}`);
    } catch {
      setLeads(previous);
      toast.error("Couldn't move that lead — reverted.");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-2 gap-3 px-5 pt-5 md:grid-cols-4 lg:px-8">
        <Stat icon={Inbox} label="Leads in pipeline" value={stats.total} />
        <Stat icon={Flame} label="Hot & open" value={stats.hot} accent="text-hot" />
        <Stat icon={Gauge} label="Average AI score" value={stats.avg} />
        <Stat icon={UserRoundPen} label="Replies awaiting review" value={stats.review} />
      </div>

      <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center lg:px-8">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search leads, companies, reasons…" className="pl-9" aria-label="Search leads" />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-2 p-0.5" role="group" aria-label="Filter by tier">
          {(["all", "hot", "warm", "cold"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTier(t)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[12.5px] font-medium capitalize transition",
                tier === t ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
              )}
              aria-pressed={tier === t}
            >
              {t}
            </button>
          ))}
        </div>
        <Select value={source} onChange={(e) => setSource(e.target.value as LeadSource | "all")} className="sm:w-44" aria-label="Filter by source">
          <option value="all">All sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {SOURCE_META[s].label}
            </option>
          ))}
        </Select>
        <p className="text-[12.5px] text-subtle sm:ml-auto">
          <Archive className="mr-1 inline size-3.5" />
          {stats.archived} auto-archived · drag cards to change stage
        </p>
      </div>

      <DndContext id="pipeline-board" sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto px-5 pb-6 scrollbar-thin lg:px-8">
          {LEAD_STAGES.map((stage) => (
            <Column key={stage} stage={stage} leads={byStage[stage]} freshId={freshId} />
          ))}
        </div>
        <DragOverlay dropAnimation={{ duration: 180 }}>
          {activeLead ? <LeadCard lead={activeLead} overlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: { icon: typeof Inbox; label: string; value: number; accent?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="flex items-center gap-1.5 text-[12px] text-muted">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className={cn("mt-1 font-display text-2xl font-semibold tabular-nums", accent)}>{value}</p>
    </div>
  );
}

function Column({ stage, leads, freshId }: { stage: LeadStage; leads: LeadCardData[]; freshId: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const pipelineValue = leads.reduce((sum, l) => sum + (l.dealValue ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      aria-label={`${STAGE_META[stage].label} column`}
      className={cn(
        "flex w-[236px] min-w-[236px] flex-1 flex-col rounded-2xl border bg-surface-2/60 transition-colors",
        isOver ? "border-lime-strong bg-lime/10" : "border-border",
      )}
    >
      <header className="flex items-center justify-between px-3 pb-2 pt-3">
        <div className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", stageDot(stage))} />
          <h2 className="text-[13px] font-semibold">{STAGE_META[stage].label}</h2>
          <span className="rounded-full bg-surface px-1.5 text-[11px] font-medium tabular-nums text-muted">{leads.length}</span>
        </div>
        {pipelineValue > 0 && <span className="font-mono text-[11px] text-subtle">{formatCurrency(pipelineValue)}</span>}
      </header>
      <div className="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2 scrollbar-thin">
        <AnimatePresence initial={false}>
          {leads.map((lead) => (
            <DraggableCard key={lead.id} lead={lead} fresh={lead.id === freshId} />
          ))}
        </AnimatePresence>
        {leads.length === 0 && (
          <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-border-strong p-4 text-center text-[12px] text-subtle">
            Drop leads here
          </div>
        )}
      </div>
    </section>
  );
}

function stageDot(stage: LeadStage) {
  return {
    new: "bg-subtle",
    qualified: "bg-cold",
    contacted: "bg-warm",
    meeting: "bg-lime-strong",
    won: "bg-moss",
    lost: "bg-border-strong",
  }[stage];
}

function DraggableCard({ lead, fresh }: { lead: LeadCardData; fresh: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <motion.div
      layout
      initial={fresh ? { opacity: 0, y: -12, scale: 0.96 } : false}
      animate={{ opacity: isDragging ? 0.35 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="touch-none"
    >
      <LeadCard lead={lead} fresh={fresh} />
    </motion.div>
  );
}

function LeadCard({ lead, overlay = false, fresh = false }: { lead: LeadCardData; overlay?: boolean; fresh?: boolean }) {
  return (
    <Link
      href={`/app/leads/${lead.id}`}
      draggable={false}
      onClick={(event) => {
        if (overlay || Date.now() < suppressClicksUntil) event.preventDefault();
      }}
      className={cn(
        "group block cursor-grab rounded-xl border border-border bg-surface p-3 transition hover:border-border-strong hover:shadow-sm active:cursor-grabbing",
        overlay && "rotate-[1.5deg] shadow-2xl",
        fresh && "ring-2 ring-lime-strong",
        lead.archived && "opacity-70",
      )}
      data-testid="lead-card"
    >
      <div className="flex items-start gap-2.5">
        <Avatar name={lead.name} className="size-7 text-[10px]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold leading-tight">{lead.company ?? lead.name}</p>
          <p className="truncate text-[12px] text-muted">
            {lead.company ? lead.name : "No company"} · <span className="text-subtle">{formatRelative(lead.createdAt)}</span>
          </p>
        </div>
        <ScoreRing score={lead.score} tier={lead.tier} size={34} stroke={3.5} />
      </div>
      <p className="mt-2 line-clamp-2 text-[12px] leading-snug text-muted">{lead.summary}</p>
      <div className="mt-2.5 flex items-center gap-1.5">
        <TierChip tier={lead.tier} />
        <SourceBadge source={lead.source} />
        {fresh && <span className="rounded-full bg-lime px-1.5 text-[10px] font-semibold text-lime-foreground">Just in</span>}
        {lead.awaitingReview && !fresh && (
          <span className="inline-flex items-center gap-0.5 rounded-full border border-border px-1.5 text-[10px] text-muted" title="AI reply awaiting your approval">
            <UserRoundPen className="size-2.5" /> Review
          </span>
        )}
        {lead.archived && <span className="text-[10px] text-subtle">Archived</span>}
      </div>
    </Link>
  );
}
