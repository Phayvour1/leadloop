import { BarChart3, Kanban, Settings2, Workflow } from "lucide-react";

import { Avatar, ScoreCell, SourceBadge, TierChip } from "@/components/lead-badges";
import { LogoMark } from "@/components/logo";
import { STAGE_META } from "@/lib/constants";
import { SAMPLE_EPOCH, sampleSnapshot } from "@/lib/sample-stats";
import { cn, formatCurrency, formatDuration, formatRelative } from "@/lib/utils";

const STAGE_DOT: Record<string, string> = { new: "bg-subtle", qualified: "bg-accent", contacted: "bg-cold", meeting: "bg-warm", won: "bg-positive", lost: "bg-border-strong" };

/** The pipeline screen, rendered from the sample workspace's real data. */
export function ProductWindow() {
  const { leads, insights } = sampleSnapshot();
  const now = new Date(SAMPLE_EPOCH);
  const rows = [...leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 9);
  const focus = leads.find((l) => l.id === "lead_001")!;
  const q = focus.qualification!;
  const total = q.criteria.reduce((s, c) => s + c.weight, 0);
  const open = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const stats: Array<[string, string, string?]> = [
    ["Leads", String(leads.length)],
    ["Hot, still open", String(open.filter((l) => l.qualification?.tier === "hot").length), "text-hot"],
    ["Median first reply", formatDuration(insights.kpis.medianResponseSeconds)],
    ["Qualified", `${Math.round(insights.kpis.qualifiedRate * 100)}%`],
    ["Pipeline value", formatCurrency(insights.kpis.pipelineValue)],
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-border-strong bg-background shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]" aria-label="Leadloop pipeline, showing the sample workspace">
      <div className="flex h-8 items-center gap-1.5 border-b border-border bg-surface px-3">
        <span className="size-2 rounded-full bg-border-strong" />
        <span className="size-2 rounded-full bg-border-strong" />
        <span className="size-2 rounded-full bg-border-strong" />
        <span className="num ml-3 text-[10.5px] text-subtle">leadloop · northwind studio · pipeline</span>
      </div>
      <div className="flex">
        <div className="hidden w-[150px] shrink-0 border-r border-border bg-surface p-2 lg:block">
          <div className="flex items-center gap-1.5 px-1.5 py-1">
            <LogoMark className="size-4" />
            <span className="text-[12px] font-semibold">Northwind Studio</span>
          </div>
          <div className="mt-2 space-y-px">
            {[
              [Kanban, "Pipeline", true],
              [Workflow, "Routing", false],
              [BarChart3, "Insights", false],
              [Settings2, "Settings", false],
            ].map(([Icon, label, active]) => {
              const I = Icon as typeof Kanban;
              return (
                <div key={label as string} className={cn("flex h-6 items-center gap-1.5 rounded-sm px-1.5 text-[11.5px]", active ? "bg-surface-3 text-foreground" : "text-subtle")}>
                  <I className={cn("size-3", active && "text-accent")} /> {label as string}
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <dl className="grid grid-cols-3 gap-px border-b border-border bg-border sm:grid-cols-5">
            {stats.map(([label, value, tone], i) => (
              <div key={label} className={cn("bg-background px-3 py-2", i > 2 && "hidden sm:block")}>
                <dt className="text-[10.5px] text-subtle">{label}</dt>
                <dd className={cn("num text-[15px]", tone)}>{value}</dd>
              </div>
            ))}
          </dl>
          <table className="w-full text-[11.5px]">
            <thead>
              <tr className="border-b border-border text-left text-[10.5px] text-subtle">
                <th className="py-1.5 pl-3 font-medium">Lead</th>
                <th className="w-12 px-1.5 font-medium">Score</th>
                <th className="hidden w-16 px-1.5 font-medium sm:table-cell">Tier</th>
                <th className="hidden w-28 px-1.5 font-medium md:table-cell">Stage</th>
                <th className="hidden px-1.5 font-medium xl:table-cell">Why</th>
                <th className="hidden w-16 px-1.5 font-medium sm:table-cell">Source</th>
                <th className="w-16 pr-3 text-right font-medium">Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((lead) => {
                const lq = lead.qualification!;
                return (
                  <tr key={lead.id} className={cn("h-9 border-b border-border/70", lead.id === focus.id && "bg-surface-2")}>
                    <td className="py-1 pl-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <Avatar name={lead.raw.name} className="size-5 text-[8px]" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{lead.raw.company ?? lead.raw.name}</span>
                          <span className="block truncate text-[10.5px] text-subtle">{lead.raw.name}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-1.5">
                      <ScoreCell score={lq.score} tier={lq.tier} className="w-7" />
                    </td>
                    <td className="hidden px-1.5 sm:table-cell">
                      <TierChip tier={lq.tier} />
                    </td>
                    <td className="hidden px-1.5 text-muted md:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={cn("size-1.5 rounded-full", STAGE_DOT[lead.stage])} />
                        {STAGE_META[lead.stage].label}
                      </span>
                    </td>
                    <td className="hidden max-w-0 px-1.5 xl:table-cell">
                      <span className="block truncate text-muted">{lq.summary}</span>
                    </td>
                    <td className="hidden px-1.5 sm:table-cell">
                      <SourceBadge source={lead.raw.source} />
                    </td>
                    <td className="num pr-3 text-right text-[10.5px] text-subtle">{formatRelative(lead.createdAt, now)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="hidden w-[300px] shrink-0 border-l border-border bg-surface lg:block">
          <div className="border-b border-border px-3 py-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold">{focus.raw.company}</p>
              <TierChip tier={q.tier} />
            </div>
            <p className="mt-1 line-clamp-3 text-[11px] leading-snug text-muted">{focus.raw.message}</p>
          </div>
          <table className="w-full text-[11px]">
            <tbody>
              {q.criteria.map((c) => (
                <tr key={c.criterionId} className="border-b border-border/70">
                  <td className="py-1.5 pl-3">{c.label}</td>
                  <td className="num w-10 text-right text-subtle">×{c.weight}</td>
                  <td className="num w-10 text-right">{c.score}/10</td>
                  <td className="num w-12 pr-3 text-right">{((c.weight * c.score) / (total * 10) * 100).toFixed(1)}</td>
                </tr>
              ))}
              <tr>
                <td className="py-1.5 pl-3 text-subtle" colSpan={3}>
                  Score
                </td>
                <td className="num pr-3 text-right text-hot">{q.score}</td>
              </tr>
            </tbody>
          </table>
          <div className="border-t border-border px-3 py-2.5">
            <p className="text-[10.5px] text-subtle">Reply · {focus.draft?.sentAt ? "approved" : "awaiting review"}</p>
            <p className="mt-1 truncate text-[11.5px] font-medium">{focus.draft?.subject}</p>
            <p className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-muted">{focus.draft?.body.split("\n").slice(2).join(" ")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
