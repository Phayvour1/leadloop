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
import { Columns3, Rows3, Search, UserRoundPen } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Avatar, ScoreCell, SourceBadge, TierChip } from "@/components/lead-badges";
import { Input, Select } from "@/components/ui/input";
import { SOURCE_META, STAGE_META } from "@/lib/constants";
import { LEAD_SOURCES, LEAD_STAGES, type LeadSource, type LeadStage, type Tier } from "@/lib/types";
import { cn, formatCurrency, formatDuration, formatRelative } from "@/lib/utils";
import { LEAD_INGESTED_EVENT } from "./simulate-button";

export interface LeadCardData {
  id: string;
  name: string;
  company?: string;
  email: string;
  source: LeadSource;
  stage: LeadStage;
  score: number;
  tier: Tier;
  summary: string;
  createdAt: string;
  archived: boolean;
  awaitingReview: boolean;
  dealValue?: number;
  firstResponseSeconds?: number;
}

type TierFilter = Tier | "all";

const STAGE_DOT: Record<LeadStage, string> = {
  new: "bg-subtle",
  qualified: "bg-accent",
  contacted: "bg-cold",
  meeting: "bg-warm",
  won: "bg-positive",
  lost: "bg-border-strong",
};

/** Prevents the card link from firing on the click that ends a drag. */
let suppressClicksUntil = 0;

function median(values: number[]) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function PipelineBoard({ initialLeads }: { initialLeads: LeadCardData[] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [previousInitial, setPreviousInitial] = useState(initialLeads);
  if (initialLeads !== previousInitial) {
    // Server data refreshed (a new lead arrived, for example): adopt it.
    setPreviousInitial(initialLeads);
    setLeads(initialLeads);
  }

  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = params.get("view") === "board" ? "board" : "table";
  const setView = (next: "table" | "board") => router.replace(next === "board" ? `${pathname}?view=board` : pathname, { scroll: false });

  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<TierFilter>("all");
  const [source, setSource] = useState<LeadSource | "all">("all");
  const [freshId, setFreshId] = useState<string | null>(null);

  useEffect(() => {
    const onIngested = (event: Event) => setFreshId((event as CustomEvent<string>).detail);
    window.addEventListener(LEAD_INGESTED_EVENT, onIngested);
    return () => window.removeEventListener(LEAD_INGESTED_EVENT, onIngested);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (l) =>
        (tier === "all" || l.tier === tier) &&
        (source === "all" || l.source === source) &&
        (!q || `${l.name} ${l.company ?? ""} ${l.email} ${l.summary}`.toLowerCase().includes(q)),
    );
  }, [leads, query, tier, source]);

  const stats = useMemo(() => {
    const open = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
    return {
      total: leads.length,
      hot: open.filter((l) => l.tier === "hot").length,
      avg: Math.round(leads.reduce((s, l) => s + l.score, 0) / Math.max(1, leads.length)),
      reply: median(leads.map((l) => l.firstResponseSeconds).filter((v): v is number => typeof v === "number")),
      review: leads.filter((l) => l.awaitingReview).length,
      pipeline: leads.filter((l) => l.stage === "meeting" || l.stage === "won").reduce((s, l) => s + (l.dealValue ?? 0), 0),
    };
  }, [leads]);

  async function moveLead(id: string, target: LeadStage) {
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.stage === target) return;
    const previous = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, stage: target, awaitingReview: false } : l)));
    try {
      const response = await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage: target }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      toast.success(`${lead.company ?? lead.name} moved to ${STAGE_META[target].label}`);
    } catch {
      setLeads(previous);
      toast.error("Couldn't move that lead. Nothing changed.");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-3 xl:grid-cols-6" data-testid="stat-strip">
        <Stat label="Leads" value={String(stats.total)} />
        <Stat label="Hot, still open" value={String(stats.hot)} tone="text-hot" />
        <Stat label="Average score" value={String(stats.avg)} />
        <Stat label="Median first reply" value={stats.reply === null ? "n/a" : formatDuration(stats.reply)} />
        <Stat label="Replies to review" value={String(stats.review)} />
        <Stat label="Pipeline value" value={formatCurrency(stats.pipeline)} />
      </dl>

      <div className="flex flex-col gap-2 border-b border-border px-4 py-2 sm:flex-row sm:items-center lg:px-5">
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, company, reason" className="h-7 pl-8 text-[12.5px]" aria-label="Search leads" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-7 items-center rounded-md border border-border-strong bg-surface-2 p-0.5" role="group" aria-label="Filter by tier">
            {(["all", "hot", "warm", "cold"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTier(t)}
                className={cn("h-full rounded-sm px-2 text-[12px] capitalize transition", tier === t ? "bg-surface-3 text-foreground" : "text-subtle hover:text-foreground")}
                aria-pressed={tier === t}
              >
                {t}
              </button>
            ))}
          </div>
          <Select value={source} onChange={(e) => setSource(e.target.value as LeadSource | "all")} className="h-7 w-36 text-[12.5px]" aria-label="Filter by source">
            <option value="all">All sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_META[s].label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-3 sm:ml-auto">
          <span className="num text-[11.5px] text-subtle">
            {filtered.length} of {leads.length}
          </span>
          <div className="flex h-7 items-center rounded-md border border-border-strong bg-surface-2 p-0.5" role="group" aria-label="View">
            <button onClick={() => setView("table")} aria-pressed={view === "table"} className={cn("flex h-full items-center gap-1 rounded-sm px-2 text-[12px]", view === "table" ? "bg-surface-3 text-foreground" : "text-subtle")}>
              <Rows3 className="size-3.5" /> Table
            </button>
            <button onClick={() => setView("board")} aria-pressed={view === "board"} className={cn("flex h-full items-center gap-1 rounded-sm px-2 text-[12px]", view === "board" ? "bg-surface-3 text-foreground" : "text-subtle")}>
              <Columns3 className="size-3.5" /> Board
            </button>
          </div>
        </div>
      </div>

      {view === "table" ? <LeadTable leads={filtered} freshId={freshId} /> : <Board leads={filtered} allLeads={leads} freshId={freshId} onMove={moveLead} />}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-background px-4 py-2.5 lg:px-5">
      <dt className="text-[11.5px] text-subtle">{label}</dt>
      <dd className={cn("num mt-0.5 text-[19px] leading-tight", tone)}>{value}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------- table */

function LeadTable({ leads, freshId }: { leads: LeadCardData[]; freshId: string | null }) {
  const router = useRouter();
  const [sort, setSort] = useState<"received" | "score">("received");
  const rows = useMemo(
    () => [...leads].sort((a, b) => (sort === "score" ? b.score - a.score : b.createdAt.localeCompare(a.createdAt))),
    [leads, sort],
  );
  return (
    <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
      <ul className="sm:hidden" data-testid="lead-list">
        {rows.map((lead) => (
          <li key={lead.id} className={cn("border-b border-border/70", lead.id === freshId && "bg-accent-soft")}>
            <Link href={`/app/leads/${lead.id}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-surface-2" data-testid="lead-row-mobile">
              <Avatar name={lead.name} />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-[13px] font-medium", lead.archived && "text-muted")}>{lead.company ?? lead.name}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-subtle">
                  <span className={cn("size-1.5 shrink-0 rounded-full", STAGE_DOT[lead.stage])} />
                  <span className="truncate">{STAGE_META[lead.stage].label}</span>
                  <span>·</span>
                  <span className="num shrink-0">{formatRelative(lead.createdAt)}</span>
                </span>
              </span>
              <TierChip tier={lead.tier} />
              <span className="num w-7 text-right text-[13px]">{lead.score}</span>
            </Link>
          </li>
        ))}
      </ul>
      <table className="hidden w-full min-w-[880px] text-[12.5px] sm:table" data-testid="lead-table">
        <thead className="sticky top-0 z-10 bg-background">
          <tr className="border-b border-border text-left text-[11px] text-subtle">
            <th className="py-1.5 pl-4 pr-2 font-medium lg:pl-5">Lead</th>
            <th className="w-16 px-2 py-1.5 font-medium">
              <button onClick={() => setSort("score")} className={cn("hover:text-foreground", sort === "score" && "text-foreground")}>
                Score {sort === "score" && "↓"}
              </button>
            </th>
            <th className="w-20 px-2 py-1.5 font-medium">Tier</th>
            <th className="w-32 px-2 py-1.5 font-medium">Stage</th>
            <th className="px-2 py-1.5 font-medium">Why</th>
            <th className="w-20 px-2 py-1.5 font-medium">Source</th>
            <th className="w-20 py-1.5 pl-2 pr-4 text-right font-medium lg:pr-5">
              <button onClick={() => setSort("received")} className={cn("hover:text-foreground", sort === "received" && "text-foreground")}>
                Received {sort === "received" && "↓"}
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((lead) => (
            <tr
              key={lead.id}
              onClick={() => router.push(`/app/leads/${lead.id}`)}
              className={cn("group h-10 cursor-pointer border-b border-border/70 transition-colors hover:bg-surface-2", lead.id === freshId && "bg-accent-soft", lead.archived && "text-muted")}
              data-testid="lead-row"
            >
              <td className="py-1 pl-4 pr-2 lg:pl-5">
                <Link href={`/app/leads/${lead.id}`} className="flex min-w-0 items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
                  <Avatar name={lead.name} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{lead.company ?? lead.name}</span>
                    <span className="block truncate text-[11.5px] text-subtle">{lead.company ? lead.name : lead.email}</span>
                  </span>
                </Link>
              </td>
              <td className="px-2">
                <ScoreCell score={lead.score} tier={lead.tier} />
              </td>
              <td className="px-2">
                <TierChip tier={lead.tier} />
              </td>
              <td className="px-2">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <span className={cn("size-1.5 rounded-full", STAGE_DOT[lead.stage])} />
                  {STAGE_META[lead.stage].label}
                  {lead.awaitingReview && <UserRoundPen className="size-3 text-warm" aria-label="Reply awaiting review" />}
                </span>
              </td>
              <td className="max-w-0 px-2">
                <span className="block truncate text-muted">{lead.summary}</span>
              </td>
              <td className="px-2">
                <SourceBadge source={lead.source} />
              </td>
              <td className="num py-1 pl-2 pr-4 text-right text-[11.5px] text-subtle lg:pr-5">{formatRelative(lead.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="px-5 py-10 text-center text-[12.5px] text-subtle">No leads match these filters.</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- board */

function Board({ leads, allLeads, freshId, onMove }: { leads: LeadCardData[]; allLeads: LeadCardData[]; freshId: string | null; onMove: (id: string, stage: LeadStage) => void }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const byStage = useMemo(() => {
    const groups = Object.fromEntries(LEAD_STAGES.map((s) => [s, [] as LeadCardData[]])) as Record<LeadStage, LeadCardData[]>;
    for (const lead of leads) groups[lead.stage].push(lead);
    for (const stage of LEAD_STAGES) groups[stage].sort((a, b) => (b.id === freshId ? 1 : 0) - (a.id === freshId ? 1 : 0) || b.score - a.score);
    return groups;
  }, [leads, freshId]);
  const activeLead = activeId ? allLeads.find((l) => l.id === activeId) : undefined;

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }
  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    suppressClicksUntil = Date.now() + 250;
    const target = event.over?.id as LeadStage | undefined;
    if (target) onMove(String(event.active.id), target);
  }

  return (
    <DndContext id="pipeline-board" sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
      <div className="flex min-h-0 flex-1 gap-2 overflow-x-auto p-3 scrollbar-thin lg:px-5">
        {LEAD_STAGES.map((stage) => (
          <Column key={stage} stage={stage} leads={byStage[stage]} freshId={freshId} />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 160 }}>{activeLead ? <LeadCard lead={activeLead} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}

function Column({ stage, leads, freshId }: { stage: LeadStage; leads: LeadCardData[]; freshId: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const value = leads.reduce((sum, l) => sum + (l.dealValue ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      aria-label={`${STAGE_META[stage].label} column`}
      className={cn("flex w-[244px] min-w-[244px] flex-1 flex-col rounded-lg border bg-surface transition-colors", isOver ? "border-accent/60 bg-accent-soft" : "border-border")}
    >
      <header className="flex h-9 items-center justify-between border-b border-border px-2.5">
        <div className="flex items-center gap-2">
          <span className={cn("size-1.5 rounded-full", STAGE_DOT[stage])} />
          <h2 className="text-[12.5px] font-medium">{STAGE_META[stage].label}</h2>
          <span className="num text-[11px] text-subtle">{leads.length}</span>
        </div>
        {value > 0 && <span className="num text-[11px] text-subtle">{formatCurrency(value)}</span>}
      </header>
      <div className="flex min-h-24 flex-1 flex-col gap-1.5 overflow-y-auto p-1.5 scrollbar-thin">
        {leads.map((lead) => (
          <DraggableCard key={lead.id} lead={lead} fresh={lead.id === freshId} />
        ))}
        {leads.length === 0 && <div className="grid flex-1 place-items-center rounded-md border border-dashed border-border-strong p-4 text-center text-[11.5px] text-subtle">Drop leads here</div>}
      </div>
    </section>
  );
}

function DraggableCard({ lead, fresh }: { lead: LeadCardData; fresh: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={cn("touch-none", isDragging && "opacity-30")}>
      <LeadCard lead={lead} fresh={fresh} />
    </div>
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
        "block cursor-grab rounded-md border border-border bg-surface-2 p-2.5 transition-colors hover:border-border-strong active:cursor-grabbing",
        overlay && "rotate-1 border-border-strong shadow-2xl",
        fresh && "border-accent/60",
        lead.archived && "opacity-60",
      )}
      data-testid="lead-card"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-medium leading-tight">{lead.company ?? lead.name}</p>
          <p className="mt-0.5 truncate text-[11.5px] text-subtle">
            {lead.company ? lead.name : "No company"} · {formatRelative(lead.createdAt)}
          </p>
        </div>
        <ScoreCell score={lead.score} tier={lead.tier} className="w-7 shrink-0" />
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-muted">{lead.summary}</p>
      <div className="mt-2 flex items-center gap-1">
        <TierChip tier={lead.tier} />
        <SourceBadge source={lead.source} />
        {lead.awaitingReview && (
          <span className="inline-flex h-[18px] items-center gap-0.5 rounded-sm border border-warm/25 px-1 text-[10.5px] text-warm" title="Reply awaiting your approval">
            <UserRoundPen className="size-2.5" /> Review
          </span>
        )}
      </div>
    </Link>
  );
}
