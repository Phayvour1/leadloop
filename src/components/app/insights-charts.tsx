"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps, type TooltipValueType } from "recharts";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TIER_META } from "@/lib/constants";
import type { InsightsData } from "@/lib/insights";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";

const AXIS = { stroke: "var(--subtle)", fontSize: 11, tickLine: false, axisLine: false, fontFamily: "var(--font-mono)" } as const;

export function InsightsCharts({ data }: { data: InsightsData }) {
  const { kpis } = data;
  return (
    <div className="flex-1">
      <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-3 xl:grid-cols-6" data-testid="kpi-strip">
        <Kpi label="Leads received" value={String(kpis.totalLeads)} />
        <Kpi label="Median first reply" value={kpis.medianResponseSeconds ? formatDuration(kpis.medianResponseSeconds) : "n/a"} />
        <Kpi label="Qualified" value={`${Math.round(kpis.qualifiedRate * 100)}%`} note="hot or warm" />
        <Kpi label="Meetings" value={String(kpis.meetings)} note="incl. won" />
        <Kpi label="Win rate" value={`${Math.round(kpis.winRate * 100)}%`} note="of closed" />
        <Kpi label="Pipeline value" value={formatCurrency(kpis.pipelineValue)} note="meetings + won" />
      </dl>

      <div className="grid gap-3 p-3 lg:p-4 xl:grid-cols-2">
        <ChartCard title="Leads per week" description="By tier, last four weeks." legend={<TierLegend />}>
          <WeeklyVolume data={data.responseTrend} />
        </ChartCard>

        <ChartCard title="Conversion" description="From first message to signed work.">
          <Funnel steps={data.funnel} />
        </ChartCard>

        <ChartCard title="Score distribution" description={`10-point buckets. Hot from ${data.thresholds.hot}, warm from ${data.thresholds.warm}.`} legend={<TierLegend />}>
          <ScoreHistogram data={data.scoreBuckets} />
        </ChartCard>

        <ChartCard title="Sources" description="Where leads come from, and how many score hot.">
          <SourceTable data={data.bySource} />
        </ChartCard>
      </div>
    </div>
  );
}

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-background px-4 py-2.5 lg:px-5">
      <dt className="text-[11.5px] text-subtle">
        {label}
        {note && <span className="ml-1 text-[10.5px] text-subtle/70">{note}</span>}
      </dt>
      <dd className="num mt-0.5 text-[19px] leading-tight">{value}</dd>
    </div>
  );
}

function ChartCard({ title, description, legend, children }: { title: string; description: string; legend?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          <CardDescription className="truncate">{description}</CardDescription>
        </div>
        {legend}
      </CardHeader>
      <div className="p-3.5">{children}</div>
    </Card>
  );
}

function TierLegend() {
  return (
    <div className="flex shrink-0 items-center gap-2.5 text-[11px] text-subtle">
      {(["hot", "warm", "cold"] as const).map((tier) => (
        <span key={tier} className="inline-flex items-center gap-1">
          <span className="size-2 rounded-[2px]" style={{ background: `var(--${tier})` }} />
          {TIER_META[tier].label}
        </span>
      ))}
    </div>
  );
}

function ChartTooltip({ active, payload, label, labelPrefix }: TooltipContentProps<TooltipValueType, string | number> & { labelPrefix?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border-strong bg-raised px-2.5 py-1.5 text-[11.5px] shadow-xl">
      <p className="font-medium">
        {labelPrefix}
        {label}
      </p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="mt-0.5 flex items-center gap-1.5 text-muted">
          <span className="size-2 rounded-[2px]" style={{ background: entry.color ?? (entry.payload as { fill?: string }).fill }} />
          {entry.name} <span className="num ml-auto pl-3 text-foreground">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

function WeeklyVolume({ data }: { data: InsightsData["responseTrend"] }) {
  return (
    <div>
      <div className="h-[190px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -26, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="week" {...AXIS} />
            <YAxis {...AXIS} allowDecimals={false} />
            <Tooltip content={(props) => <ChartTooltip {...props} labelPrefix="Week of " />} cursor={{ fill: "var(--surface-2)" }} />
            <Bar dataKey="hot" name="Hot" stackId="t" fill="var(--hot)" />
            <Bar dataKey="warm" name="Warm" stackId="t" fill="var(--warm)" />
            <Bar dataKey="cold" name="Cold" stackId="t" fill="var(--cold)" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 border-t border-border pt-2">
        <p className="text-[11px] text-subtle">Median first reply</p>
        <div className="mt-1 grid pl-[34px] pr-1 text-[12px]" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          {data.map((d) => (
            <span key={d.week} className="num text-center">
              {d.minutes === null ? <span className="text-subtle">n/a</span> : formatDuration(d.minutes * 60)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Funnel({ steps }: { steps: InsightsData["funnel"] }) {
  const max = steps[0]?.count || 1;
  return (
    <table className="w-full text-[12.5px]">
      <tbody>
        {steps.map((step, i) => {
          const prev = steps[i - 1];
          const conversion = prev && prev.count ? Math.round((step.count / prev.count) * 100) : null;
          return (
            <tr key={step.stage} className="border-b border-border/70 last:border-0">
              <td className="w-32 py-2 pr-3">{step.stage}</td>
              <td className="py-2">
                <div className="h-4 rounded-[2px] bg-surface-2">
                  <div className="h-full rounded-[2px] bg-accent/80" style={{ width: `${Math.max(1.5, (step.count / max) * 100)}%` }} />
                </div>
              </td>
              <td className="num w-12 py-2 text-right">{step.count}</td>
              <td className={cn("num w-14 py-2 text-right text-[11.5px]", conversion === null ? "text-transparent" : "text-subtle")}>{conversion === null ? "-" : `${conversion}%`}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ScoreHistogram({ data }: { data: InsightsData["scoreBuckets"] }) {
  return (
    <div className="h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, left: -26, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="from" {...AXIS} interval={0} />
          <YAxis {...AXIS} allowDecimals={false} />
          <Tooltip content={(props) => <ChartTooltip {...props} labelPrefix="Score from " />} cursor={{ fill: "var(--surface-2)" }} />
          <Bar dataKey="count" name="Leads" radius={[2, 2, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.bucket} fill={`var(--${d.tier})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SourceTable({ data }: { data: InsightsData["bySource"] }) {
  const max = Math.max(1, ...data.map((d) => d.leads));
  return (
    <table className="w-full text-[12.5px]">
      <thead>
        <tr className="border-b border-border text-left text-[11px] text-subtle">
          <th className="pb-1.5 font-medium">Source</th>
          <th className="pb-1.5 font-medium" />
          <th className="w-12 pb-1.5 text-right font-medium">Leads</th>
          <th className="w-12 pb-1.5 text-right font-medium">Hot</th>
          <th className="w-14 pb-1.5 text-right font-medium">Hot %</th>
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={row.source} className="border-b border-border/70 last:border-0">
            <td className="w-28 py-2">{row.source}</td>
            <td className="py-2 pr-3">
              <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-2" style={{ width: `${(row.leads / max) * 100}%` }}>
                <div className="h-full bg-hot" style={{ width: `${(row.hot / row.leads) * 100}%` }} />
                <div className="h-full flex-1 bg-border-strong" />
              </div>
            </td>
            <td className="num py-2 text-right">{row.leads}</td>
            <td className="num py-2 text-right text-hot">{row.hot}</td>
            <td className="num py-2 text-right text-subtle">{Math.round((row.hot / row.leads) * 100)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
