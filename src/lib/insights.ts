import type { Lead, LeadSource, Tier } from "@/lib/types";
import { LEAD_SOURCES } from "@/lib/types";
import { SOURCE_META } from "@/lib/constants";

/** Aggregations for the Insights page, computed from stored leads. */
export interface InsightsData {
  kpis: {
    totalLeads: number;
    qualifiedRate: number; // hot + warm share
    medianResponseSeconds: number;
    meetings: number;
    winRate: number;
    pipelineValue: number;
  };
  bySource: Array<{ source: string; leads: number; hot: number }>;
  scoreBuckets: Array<{ bucket: string; from: number; count: number; tier: Tier }>;
  funnel: Array<{ stage: string; count: number }>;
  responseTrend: Array<{ week: string; minutes: number; phase: "manual" | "leadloop" }>;
  thresholds: { hot: number; warm: number };
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeInsights(leads: Lead[], thresholds: { hot: number; warm: number }, now = Date.now()): InsightsData {
  const scored = leads.filter((l) => l.qualification);
  const tierOf = (l: Lead) => l.qualification?.tier ?? "cold";
  const responseTimes = leads.map((l) => l.firstResponseSeconds).filter((v): v is number => typeof v === "number");

  const reachedContacted = leads.filter((l) => ["contacted", "meeting", "won"].includes(l.stage) || (l.stage === "lost" && l.draft?.sentAt));
  const meetings = leads.filter((l) => l.stage === "meeting" || l.stage === "won");
  const won = leads.filter((l) => l.stage === "won");
  const closed = leads.filter((l) => l.stage === "won" || (l.stage === "lost" && !l.archived));

  const bySource = LEAD_SOURCES.map((source: LeadSource) => {
    const fromSource = leads.filter((l) => l.raw.source === source);
    return { source: SOURCE_META[source].label, leads: fromSource.length, hot: fromSource.filter((l) => tierOf(l) === "hot").length };
  })
    .filter((row) => row.leads > 0)
    .sort((a, b) => b.leads - a.leads);

  const scoreBuckets = Array.from({ length: 10 }, (_, i) => {
    const from = i * 10;
    const to = i === 9 ? 100 : from + 9;
    const count = scored.filter((l) => l.qualification!.score >= from && l.qualification!.score <= to).length;
    const mid = from + 5;
    const tier: Tier = mid >= thresholds.hot ? "hot" : mid >= thresholds.warm ? "warm" : "cold";
    return { bucket: `${from}–${to}`, from, count, tier };
  });

  const funnel = [
    { stage: "Received", count: leads.length },
    { stage: "Qualified (hot + warm)", count: scored.filter((l) => tierOf(l) !== "cold").length },
    { stage: "Replied", count: reachedContacted.length },
    { stage: "Meeting booked", count: meetings.length },
    { stage: "Won", count: won.length },
  ];

  // Weekly median time-to-first-reply. The first four weeks are an illustrative
  // manual baseline; the last four are computed from leads handled by Leadloop.
  const week = 7 * 24 * 3600 * 1000;
  const manual = [452, 388, 515, 431];
  const responseTrend: InsightsData["responseTrend"] = manual.map((minutes, i) => ({
    week: weekLabel(now - (7 - i) * week),
    minutes,
    phase: "manual",
  }));
  for (let i = 3; i >= 0; i--) {
    const start = now - (i + 1) * week;
    const end = now - i * week;
    const inWeek = leads
      .filter((l) => {
        const t = new Date(l.createdAt).getTime();
        return t >= start && t < end && typeof l.firstResponseSeconds === "number";
      })
      .map((l) => l.firstResponseSeconds!);
    responseTrend.push({ week: weekLabel(end - week), minutes: Number((median(inWeek.length ? inWeek : responseTimes) / 60).toFixed(1)), phase: "leadloop" });
  }

  return {
    kpis: {
      totalLeads: leads.length,
      qualifiedRate: scored.length ? scored.filter((l) => tierOf(l) !== "cold").length / scored.length : 0,
      medianResponseSeconds: median(responseTimes),
      meetings: meetings.length,
      winRate: closed.length ? won.length / closed.length : 0,
      pipelineValue: meetings.reduce((sum, l) => sum + (l.dealValue ?? 0), 0),
    },
    bySource,
    scoreBuckets,
    funnel,
    responseTrend,
    thresholds,
  };
}

function weekLabel(ms: number) {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
