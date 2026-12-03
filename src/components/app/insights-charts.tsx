"use client";

import { motion } from "framer-motion";
import { CalendarCheck, Clock, Inbox, Target, TrendingUp, Trophy } from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { InsightsData } from "@/lib/insights";
import { TIER_META } from "@/lib/constants";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";

const AXIS = { stroke: "var(--subtle)", fontSize: 11.5, tickLine: false, axisLine: false } as const;

export function InsightsCharts({ data }: { data: InsightsData }) {
  const { kpis } = data;
  return (
    <div className="space-y-5 px-5 py-5 lg:px-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={Inbox} label="Leads received" value={String(kpis.totalLeads)} note="last 30 days" />
        <Kpi icon={Clock} label="Median first reply" value={formatDuration(kpis.medianResponseSeconds)} note="was 7h+ manually" highlight />
        <Kpi icon={Target} label="Qualified rate" value={`${Math.round(kpis.qualifiedRate * 100)}%`} note="hot + warm" />
        <Kpi icon={CalendarCheck} label="Meetings booked" value={String(kpis.meetings)} note="incl. won" />
        <Kpi icon={Trophy} label="Win rate" value={`${Math.round(kpis.winRate * 100)}%`} note="of closed deals" />
        <Kpi icon={TrendingUp} label="Pipeline value" value={formatCurrency(kpis.pipelineValue)} note="meetings + won" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard title="Time to first reply" description="Weekly median, minutes. Leadloop switched on at the dashed line.">
          <ResponseTrend data={data.responseTrend} />
        </ChartCard>

        <ChartCard title="Conversion funnel" description="From raw submission to signed deal.">
          <Funnel steps={data.funnel} />
        </ChartCard>

        <ChartCard title="Score distribution" description={`AI scores in 10-point buckets · hot ≥ ${data.thresholds.hot}, warm ≥ ${data.thresholds.warm}.`} legend={<TierLegend />}>
          <ScoreHistogram data={data.scoreBuckets} />
        </ChartCard>

        <ChartCard
          title="Leads by source"
          description="Where inbound leads come from, and how many score hot."
          legend={
            <div className="flex shrink-0 items-center gap-3 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: "var(--series-1)" }} /> All leads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: "var(--hot)" }} /> Scored hot
              </span>
            </div>
          }
        >
          <SourceBars data={data.bySource} />
        </ChartCard>
      </div>
      <p className="text-center text-[12px] text-subtle">Fictional demo data. The pre-Leadloop response baseline is illustrative.</p>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, note, highlight }: { icon: typeof Inbox; label: string; value: string; note: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-xl border px-4 py-3", highlight ? "border-transparent bg-ink text-ink-foreground" : "border-border bg-surface")}>
      <p className={cn("flex items-center gap-1.5 text-[12px]", highlight ? "text-ink-foreground/70" : "text-muted")}>
        <Icon className={cn("size-3.5", highlight && "text-lime dark:text-ink-foreground")} /> {label}
      </p>
      <p className="mt-1 font-display text-[26px] font-semibold tabular-nums leading-tight">{value}</p>
      <p className={cn("text-[11.5px]", highlight ? "text-ink-foreground/60" : "text-subtle")}>{note}</p>
    </div>
  );
}

function ChartCard({ title, description, legend, children }: { title: string; description: string; legend?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="text-[15px]">{title}</CardTitle>
          <CardDescription className="mt-1">{description}</CardDescription>
        </div>
        {legend}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function TierLegend() {
  return (
    <div className="flex shrink-0 items-center gap-3 text-[12px] text-muted">
      {(["cold", "warm", "hot"] as const).map((tier) => (
        <span key={tier} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: `var(--${tier})` }} />
          {TIER_META[tier].label}
        </span>
      ))}
    </div>
  );
}

function ChartTooltip({ active, payload, label, unit, labelPrefix }: TooltipContentProps<TooltipValueType, string | number> & { unit?: string; labelPrefix?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-[12px] shadow-lg">
      <p className="font-medium">
        {labelPrefix}
        {label}
      </p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="mt-0.5 flex items-center gap-2 text-muted">
          <span className="size-2 rounded-sm" style={{ background: entry.color ?? (entry.payload as { fill?: string }).fill }} />
          {entry.name}: <span className="font-mono text-foreground">{entry.value}</span>
          {unit}
        </p>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- response trend */

function ResponseTrend({ data }: { data: InsightsData["responseTrend"] }) {
  const switchWeek = data.find((d) => d.phase === "leadloop")?.week;
  const last = data.at(-1);
  return (
    <div>
      <div className="mb-3 flex items-baseline gap-2">
        <span className="font-display text-3xl font-semibold tabular-nums">{last?.minutes ?? 0} min</span>
        <span className="text-[12.5px] text-muted">this week · down from {data[0]?.minutes} min</span>
      </div>
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="responseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="week" {...AXIS} />
            <YAxis {...AXIS} width={44} />
            {switchWeek && (
              <ReferenceLine x={switchWeek} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Leadloop on", position: "insideTopRight", fill: "var(--muted)", fontSize: 11 }} />
            )}
            <Tooltip content={(props) => <ChartTooltip {...props} unit=" min" labelPrefix="Week of " />} cursor={{ stroke: "var(--border-strong)" }} />
            <Area type="monotone" dataKey="minutes" name="Median reply time" stroke="var(--series-1)" strokeWidth={2} fill="url(#responseFill)" dot={{ r: 3.5, strokeWidth: 2, fill: "var(--surface)" }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- funnel */

function Funnel({ steps }: { steps: InsightsData["funnel"] }) {
  const max = steps[0]?.count || 1;
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <ol className="space-y-3 pt-1">
      {steps.map((step, i) => {
        const prev = steps[i - 1];
        const conversion = prev && prev.count ? Math.round((step.count / prev.count) * 100) : null;
        return (
          <li key={step.stage} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="group">
            <div className="mb-1 flex items-baseline justify-between text-[13px]">
              <span className="font-medium">{step.stage}</span>
              <span className="font-mono text-[12px] tabular-nums text-muted">
                <span className="text-foreground">{step.count}</span>
                {conversion !== null && <span className="ml-2 text-subtle">{conversion}% of previous</span>}
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-md bg-surface-2">
              <motion.div
                className="h-full rounded-md"
                style={{ background: "var(--series-1)", opacity: hovered === null || hovered === i ? 1 : 0.35 }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(2, (step.count / max) * 100)}%` }}
                transition={{ duration: 0.8, delay: i * 0.08, ease: "easeOut" }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- histogram */

function ScoreHistogram({ data }: { data: InsightsData["scoreBuckets"] }) {
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barCategoryGap={3}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="bucket" {...AXIS} interval={0} fontSize={10.5} />
          <YAxis {...AXIS} allowDecimals={false} />
          <Tooltip content={(props) => <ChartTooltip {...props} labelPrefix="Score " />} cursor={{ fill: "var(--surface-2)" }} />
          <Bar dataKey="count" name="Leads" radius={[4, 4, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.bucket} fill={`var(--${d.tier})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------------------------------------------------------- by source */

function SourceBars({ data }: { data: InsightsData["bySource"] }) {
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={6} barGap={2}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" {...AXIS} allowDecimals={false} />
          <YAxis type="category" dataKey="source" {...AXIS} width={100} stroke="var(--muted)" />
          <Tooltip content={(props) => <ChartTooltip {...props} />} cursor={{ fill: "var(--surface-2)" }} />
          <Bar dataKey="leads" name="All leads" fill="var(--series-1)" radius={[0, 4, 4, 0]} barSize={9} />
          <Bar dataKey="hot" name="Scored hot" fill="var(--hot)" radius={[0, 4, 4, 0]} barSize={9} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
