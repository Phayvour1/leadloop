import Link from "next/link";

import { Logo } from "@/components/logo";
import { sampleSnapshot } from "@/lib/sample-stats";

/** Split layout: the form on the left, one real scored enquiry from the sample workspace on the right. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const lead = sampleSnapshot().leads.find((l) => l.id === "lead_001")!;
  const q = lead.qualification!;
  const total = q.criteria.reduce((s, c) => s + c.weight, 0);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,620px)]">
      <div className="flex flex-col px-5 py-5 sm:px-10">
        <Link href="/" aria-label="Leadloop home" className="w-fit">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[360px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-[12px] text-subtle">
          <Link href="/security" className="hover:text-foreground">Security</Link>
          <span className="mx-2">·</span>
          <Link href="/docs" className="hover:text-foreground">Docs</Link>
          <span className="mx-2">·</span>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
        </p>
      </div>

      <aside className="hidden flex-col justify-center border-l border-border bg-surface p-12 lg:flex">
        <p className="num text-[11.5px] text-subtle">via Typeform · scored in {(q.latencyMs / 1000).toFixed(1)}s</p>
        <h2 className="mt-3 max-w-[460px] text-[26px] leading-[1.15] font-semibold tracking-[-0.03em]">
          Lumen Ledger asked for a proposal. Leadloop had it scored {q.score}/100 before anyone read it.
        </h2>

        <div className="mt-8 overflow-hidden rounded-lg border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">{lead.raw.company}</p>
              <p className="text-[12px] text-subtle">
                {lead.raw.name} · {lead.raw.role}
              </p>
            </div>
            <span className="num rounded-sm bg-hot/12 px-1.5 text-[12px] leading-5 text-hot">
              {q.score} hot
            </span>
          </div>
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="border-b border-border text-left text-[11px] text-subtle">
                <th className="px-3.5 py-1.5 font-medium">Criterion</th>
                <th className="w-16 px-2 py-1.5 text-right font-medium">Weight</th>
                <th className="w-16 px-2 py-1.5 text-right font-medium">Score</th>
                <th className="w-16 px-3.5 py-1.5 text-right font-medium">Points</th>
              </tr>
            </thead>
            <tbody>
              {q.criteria.map((c) => (
                <tr key={c.criterionId} className="border-b border-border/70 last:border-0">
                  <td className="px-3.5 py-2">
                    {c.label}
                    <span className="block truncate text-[11.5px] text-subtle">{c.reason}</span>
                  </td>
                  <td className="num px-2 text-right text-muted">{c.weight}</td>
                  <td className="num px-2 text-right">{c.score}/10</td>
                  <td className="num px-3.5 text-right">{((c.weight * c.score) / (total * 10) * 100).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-border bg-surface-2 px-3.5 py-2 text-[12px]">
            <span className="text-muted">Next: {q.nextAction.label.toLowerCase()}</span>
            <span className="num">= {q.score}</span>
          </div>
        </div>
        <p className="mt-4 text-[12px] text-subtle">From the sample workspace. Weights come from your profile; the engine only judges the evidence.</p>
      </aside>
    </div>
  );
}
