import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { openSampleWorkspace } from "@/app/(auth)/actions";
import { TierChip } from "@/components/lead-badges";
import { CodeBlock } from "@/components/site/code-block";
import { PreviewTag } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { SAMPLE_SETTINGS } from "@/lib/defaults";
import { sampleSnapshot } from "@/lib/sample-stats";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";
import { ProductWindow } from "./product-window";

const WRAP = "mx-auto max-w-[1160px] px-4 sm:px-6";

function SectionHead({ id, eyebrow, title, children }: { id?: string; eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="max-w-[640px] scroll-mt-16">
      <p className="num text-[12px] text-accent-ink">{eyebrow}</p>
      <h2 className="mt-2.5 text-[28px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[34px]">{title}</h2>
      {children && <p className="mt-3 text-[15px] leading-relaxed text-muted">{children}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- hero */

export function Hero() {
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "pt-16 pb-14 lg:pt-24")}>
        <div className="max-w-[860px]">
          <h1 className="text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[56px] lg:text-[64px]">
            Know which enquiries are worth a call before you open them.
          </h1>
          <p className="mt-5 max-w-[620px] text-[16px] leading-relaxed text-muted">
            Leadloop scores every inbound lead against your ideal client profile, drafts the first reply in your voice and routes it: book a call, nurture,
            or archive. Built for agencies, studios and consultancies.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <LinkButton href="/signup" size="xl">
              Create free account <ArrowRight />
            </LinkButton>
            <form action={openSampleWorkspace}>
              <Button type="submit" variant="outline" size="xl">
                Open the sample workspace
              </Button>
            </form>
          </div>
          <p className="mt-3 text-[12.5px] text-subtle">Free for 100 leads a month. The sample workspace is a private copy; no account needed.</p>
        </div>
      </div>
      <div id="product" className={cn(WRAP, "scroll-mt-16 pb-16")}>
        <ProductWindow />
        <p className="mt-3 text-[12px] text-subtle">The pipeline from the sample workspace: Northwind Studio, a twelve-person design agency.</p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- numbers */

export function Numbers() {
  const { kpis, funnel } = sampleSnapshot().insights;
  const items: Array<[string, string]> = [
    [String(kpis.totalLeads), "enquiries in the last 30 days"],
    [formatDuration(kpis.medianResponseSeconds), "median time to first reply"],
    [`${Math.round(kpis.qualifiedRate * 100)}%`, "scored hot or warm"],
    [String(funnel.find((f) => f.stage === "Meeting booked")?.count ?? 0), "discovery calls booked"],
    [formatCurrency(kpis.pipelineValue), "in meetings and signed work"],
  ];
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "py-10")}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
          {items.map(([value, label]) => (
            <div key={label} className="bg-background px-4 py-4">
              <dd className="num text-[24px] leading-none">{value}</dd>
              <dt className="mt-2 text-[12.5px] text-subtle">{label}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[12px] text-subtle">From the sample workspace, the same data you get when you open it.</p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- how it works */

const STEPS = [
  {
    n: "01",
    title: "Captured",
    body: "Each workspace gets a private inbound URL. Website forms, Typeform, Zapier, n8n and Make post JSON or a plain form to it. Common field names are mapped for you.",
    detail: "POST /api/inbound/llk_…",
  },
  {
    n: "02",
    title: "Scored",
    body: "Five weighted criteria from your profile, each scored 0 to 10 with a written reason. The total is arithmetic you can check, not a mood.",
    detail: "Σ weight × score → 0–100",
  },
  {
    n: "03",
    title: "Answered",
    body: "A first reply that mentions what they actually asked for, in the tone you set. Regenerate, shorten or make it formal, then approve.",
    detail: "warm · direct · formal · playful",
  },
  {
    n: "04",
    title: "Routed",
    body: "Hot leads get your booking link and a review step. Warm ones a reply and a nurture sequence. Vendor pitches and job applications go to the archive.",
    detail: "hot 75+ · warm 45+ · cold",
  },
];

export function HowItWorks() {
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "py-20")}>
        <SectionHead eyebrow="How a lead moves" title="From form submission to a decision in seconds.">
          Every step writes to the lead&apos;s timeline, so you can see what happened and why.
        </SectionHead>
        <ol className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <li key={step.n} className="flex flex-col bg-surface p-5">
              <span className="num text-[12px] text-subtle">{step.n}</span>
              <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.02em]">{step.title}</h3>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">{step.body}</p>
              <p className="num mt-5 border-t border-border pt-3 text-[11.5px] text-subtle">{step.detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- scoring */

export function Scoring() {
  const { leads } = sampleSnapshot();
  const picks = ["lead_009", "lead_010", "lead_006"].map((id) => leads.find((l) => l.id === id)!);
  const criteria = SAMPLE_SETTINGS.icp.criteria;
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "py-20")}>
        <SectionHead eyebrow="Scoring" title="Scores you can argue with.">
          You set the criteria and their weights. The engine only judges the evidence in the message, and writes down why. Three enquiries from the sample
          workspace:
        </SectionHead>
        <div className="mt-10 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="border-b border-border bg-surface text-left text-[11.5px] text-subtle">
                <th className="w-[200px] px-4 py-2.5 font-medium">Criterion</th>
                {picks.map((lead) => (
                  <th key={lead.id} className="px-4 py-2.5 font-medium">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13px] text-foreground">{lead.raw.company}</span>
                      <span className="flex items-center gap-2">
                        <TierChip tier={lead.qualification!.tier} />
                        <span className="num text-[15px] text-foreground">{lead.qualification!.score}</span>
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criteria.map((c) => (
                <tr key={c.id} className="border-b border-border/70 align-top last:border-0">
                  <td className="px-4 py-3">
                    {c.label}
                    <span className="num ml-2 text-[11.5px] text-subtle">×{c.weight}</span>
                  </td>
                  {picks.map((lead) => {
                    const row = lead.qualification!.criteria.find((x) => x.criterionId === c.id)!;
                    return (
                      <td key={lead.id} className="px-4 py-3">
                        <span className="num">{row.score}/10</span>
                        <span className="mt-0.5 block text-[12px] leading-snug text-subtle">{row.reason}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[720px] text-[12.5px] leading-relaxed text-subtle">
          Out of the box Leadloop uses a built-in rules engine that reads budgets, timelines, team size, industry and buying signals. With an Anthropic key
          configured, Claude does the judging instead and the weights still come from you.
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- routing */

function Node({ kind, label, preview, className }: { kind: string; label: string; preview?: boolean; className?: string }) {
  return (
    <div className={cn("rounded-md border border-border-strong bg-surface-2 px-3 py-2", className)}>
      <p className="flex items-center justify-between gap-2 text-[10.5px] text-subtle">
        {kind} {preview && <PreviewTag />}
      </p>
      <p className="mt-0.5 text-[12.5px] font-medium">{label}</p>
    </div>
  );
}

export function Routing() {
  const lanes = [
    { tier: "hot" as const, steps: [["Action", "Slack alert to #sales-hot", true], ["Action", "Reply with booking link, needs approval", false], ["Action", "Create CRM deal", true]] },
    { tier: "warm" as const, steps: [["Action", "Personal reply, sent", false], ["Delay", "Wait 2 days", false], ["Action", "Add to nurture sequence", false]] },
    { tier: "cold" as const, steps: [["Action", "Polite decline", false], ["Action", "Archive", false]] },
  ];
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "grid gap-12 py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center")}>
        <div>
          <SectionHead id="routing" eyebrow="Routing" title="One graph decides what happens next.">
            Edit the routing on a canvas: change thresholds, add delays, choose which replies need a human. Test it against a generated lead and watch each
            step run before you save.
          </SectionHead>
          <ul className="mt-6 space-y-2 text-[13.5px] text-muted">
            {[
              "Branch by score, with your own hot and warm thresholds",
              "Replies can wait for approval or go straight out",
              "Delays schedule the rest of the path, visible on the timeline",
              "Test runs use the unsaved graph and store nothing",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-accent" /> {item}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[12.5px] leading-relaxed text-subtle">
            Steps marked Preview are recorded on the lead&apos;s timeline but not yet delivered to Slack, your CRM or your mailbox.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="mx-auto max-w-[280px] space-y-2">
            <Node kind="Trigger" label="New lead received" />
            <div className="mx-auto h-3 w-px bg-border-strong" />
            <Node kind="Qualify" label="Score against profile" />
            <div className="mx-auto h-3 w-px bg-border-strong" />
            <Node kind="Branch" label="Route by score" />
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {lanes.map((lane) => (
              <div key={lane.tier} className="space-y-2">
                <div className="flex h-6 items-center justify-center">
                  <TierChip tier={lane.tier} />
                </div>
                {lane.steps.map(([kind, label, preview]) => (
                  <Node key={label as string} kind={kind as string} label={label as string} preview={preview as boolean} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- developers */

export function Developers() {
  const { leads } = sampleSnapshot();
  const sample = leads.find((l) => l.id === "lead_009")!;
  const q = sample.qualification!;
  const body: Record<string, unknown> = {
    id: "lead_m8k2x1p0q",
    stage: "qualified",
    score: q.score,
    tier: q.tier,
    reason: q.summary,
    nextAction: q.nextAction,
    engine: q.engine,
    steps: [
      { label: "New lead received", status: "done" },
      { label: "Qualify & enrich", status: "done" },
      { label: "Route by score", status: "done" },
      { label: "Reply + booking link", status: "pending_review" },
    ],
  };
  const compact = (value: unknown) => JSON.stringify(value).replace(/":/g, '": ').replace(/,"/g, ', "');
  const response = `{\n${Object.entries(body)
    .map(([key, value]) =>
      Array.isArray(value) ? `  "${key}": [\n${value.map((v) => `    ${compact(v)}`).join(",\n")}\n  ]` : `  "${key}": ${compact(value)}`,
    )
    .join(",\n")}\n}`;
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "grid gap-10 py-20 lg:grid-cols-2")}>
        <div>
          <SectionHead eyebrow="For whoever wires up the forms" title="One URL. No SDK, no header to forget.">
            The key in the URL routes the lead to your workspace and nobody else&apos;s. It accepts JSON or a URL-encoded form post, answers CORS
            preflights for browser forms, and replies with the score so a Zap can branch on it.
          </SectionHead>
          <LinkButton href="/docs#inbound" variant="outline" className="mt-6">
            Read the inbound docs <ArrowRight />
          </LinkButton>
        </div>
        <div className="min-w-0 space-y-2">
          <CodeBlock title="request">{`curl -X POST https://leadloop-one.vercel.app/api/inbound/<your key> \\
  -H "content-type: application/json" \\
  -d '{
    "full_name": "${sample.raw.name}",
    "work_email": "${sample.raw.email}",
    "company_name": "${sample.raw.company}",
    "budget": "${sample.raw.budget ?? ""}",
    "message": "${sample.raw.message.slice(0, 64)}…"
  }'`}</CodeBlock>
          <CodeBlock title="201 Created">{response}</CodeBlock>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- pricing */

export const PLANS = [
  { name: "Free", price: "$0", cadence: "", note: "For a studio getting started", leads: "100 leads a month", cta: "Create free account" },
  { name: "Team", price: "$39", cadence: "/ month", note: "For agencies with steady inbound", leads: "1,000 leads a month", cta: "Start with Team", featured: true },
  { name: "Scale", price: "$129", cadence: "/ month", note: "For several brands or regions", leads: "5,000 leads a month", cta: "Start with Scale" },
];

export const PLAN_FEATURES = ["Scoring with written reasons", "Reply drafts in your tone", "Routing canvas with test runs", "Pipeline, timeline and insights", "Inbound URL for any form or automation tool"];

export function PricingTable() {
  return (
    <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
      {PLANS.map((plan) => (
        <div key={plan.name} className={cn("flex flex-col bg-surface p-5", plan.featured && "bg-surface-2")}>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold">{plan.name}</p>
            {plan.featured && <span className="text-[11px] text-accent-ink">Most teams</span>}
          </div>
          <p className="mt-1 text-[12.5px] text-subtle">{plan.note}</p>
          <p className="mt-5">
            <span className="num text-[32px] leading-none">{plan.price}</span>
            <span className="ml-1 text-[12.5px] text-subtle">{plan.cadence}</span>
          </p>
          <p className="num mt-2 text-[12.5px] text-muted">{plan.leads}</p>
          <ul className="mt-5 flex-1 space-y-2 border-t border-border pt-4 text-[13px] text-muted">
            {PLAN_FEATURES.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-accent" /> {f}
              </li>
            ))}
          </ul>
          <LinkButton href="/signup" variant={plan.featured ? "primary" : "outline"} className="mt-6 w-full">
            {plan.cta}
          </LinkButton>
        </div>
      ))}
    </div>
  );
}

export function PricingPreview() {
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "py-20")}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead eyebrow="Pricing" title="Priced by leads, not seats." />
          <Link href="/pricing" className="text-[13px] text-accent-ink hover:underline">
            Compare plans
          </Link>
        </div>
        <div className="mt-8">
          <PricingTable />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- faq */

export const FAQ: Array<[string, string]> = [
  [
    "How is the score worked out?",
    "Each criterion in your profile is scored 0 to 10 from the evidence in the enquiry, with a sentence explaining why. The total is the weighted average scaled to 100. Hot and warm thresholds are yours to set.",
  ],
  [
    "Does it use AI?",
    "It can. With an Anthropic key configured, Claude judges each criterion and writes the replies, using structured output. Without one, a built-in rules engine does both. Either way the weights come from your profile, and the lead shows which engine scored it.",
  ],
  [
    "Does Leadloop send the email for me?",
    "Not yet. Approving a reply moves the lead to Contacted and records it on the timeline; you send it from your own mailbox. Sending through Gmail, Slack alerts and CRM deals are in preview: they're logged but not delivered.",
  ],
  [
    "Where is my data kept?",
    "In Postgres, in a row that belongs to your workspace alone. Every request is checked against your signed session, and a lead from another workspace simply isn't found. See the security page for the details.",
  ],
  [
    "Can I try it without signing up?",
    "Yes. Open the sample workspace and you get a private copy of a design agency's pipeline to change as you like. Untouched copies are deleted after 8 days.",
  ],
];

export function Faq() {
  return (
    <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {FAQ.map(([q, a]) => (
        <div key={q} className="grid gap-2 bg-surface px-5 py-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-8">
          <dt className="text-[14px] font-medium">{q}</dt>
          <dd className="text-[13.5px] leading-relaxed text-muted">{a}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FaqSection() {
  return (
    <section className="border-b border-border">
      <div className={cn(WRAP, "py-20")}>
        <SectionHead eyebrow="Questions" title="What people ask first." />
        <div className="mt-8">
          <Faq />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- closing */

export function FinalCta() {
  return (
    <section>
      <div className={cn(WRAP, "py-20")}>
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-border bg-surface p-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-[26px] font-semibold tracking-[-0.035em]">Stop reading every enquiry to find the three that matter.</h2>
            <p className="mt-2 text-[14px] text-muted">Set up your profile and inbound URL in a few minutes.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/signup" size="xl">
              Create free account
            </LinkButton>
            <form action={openSampleWorkspace}>
              <Button type="submit" variant="outline" size="xl">
                Open the sample
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

