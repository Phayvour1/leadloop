"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bot,
  Braces,
  CalendarCheck,
  Check,
  GitBranch,
  Inbox,
  MailCheck,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/logo";
import { TierChip } from "@/components/lead-badges";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HeroFlow } from "./hero-flow";

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

/* ---------------------------------------------------------------- nav */

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/75 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" aria-label="Leadloop home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-[14px] text-muted md:flex">
          <a href="#how" className="transition hover:text-foreground">How it works</a>
          <a href="#features" className="transition hover:text-foreground">Features</a>
          <a href="#integrations" className="transition hover:text-foreground">Integrations</a>
          <a href="#developers" className="transition hover:text-foreground">Developers</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="primary" size="sm" className="rounded-full px-4">
            <Link href="/app">
              Open live demo <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- hero */

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pt-20">
        <motion.div {...fadeUp} className="mx-auto max-w-3xl text-center">
          <Link
            href="/app"
            className="group inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface py-1 pl-1 pr-3 text-[13px] text-muted shadow-sm transition hover:text-foreground"
          >
            <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-semibold text-lime-foreground">New</span>
            Claude-powered qualification agent
            <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
          </Link>
          <h1 className="mt-6 font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] text-balance sm:text-[68px]">
            Every lead scored, answered and routed{" "}
            <span className="relative whitespace-nowrap">
              <span className="relative z-10">in seconds.</span>
              <span className="absolute inset-x-0 bottom-[0.08em] -z-0 h-[0.32em] rounded-sm bg-lime" />
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-muted sm:text-lg">
            Leadloop&apos;s AI agent enriches each inbound lead, scores it against your ideal customer profile with a
            reason you can actually read, drafts a personal reply — then books the call, nurtures, or archives.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="xl" variant="lime" className="w-full rounded-full sm:w-auto">
              <Link href="/app">
                Try the live demo <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="w-full rounded-full sm:w-auto">
              <Link href="/app/workflows">
                <Workflow /> See the workflow builder
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-[12.5px] text-subtle">No sign-up · Demo workspace for “Northwind Studio” · fictional data</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-14 max-w-5xl"
        >
          <HeroFlow />
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- integrations */

const WORDMARKS: Array<{ name: string; className: string }> = [
  { name: "HubSpot", className: "font-display font-bold tracking-tight" },
  { name: "Pipedrive", className: "font-sans font-semibold" },
  { name: "Gmail", className: "font-sans font-medium tracking-tight" },
  { name: "Slack", className: "font-display font-bold" },
  { name: "Calendly", className: "font-sans font-semibold tracking-tight" },
  { name: "Zapier", className: "font-display font-extrabold lowercase" },
  { name: "n8n", className: "font-mono font-bold" },
  { name: "Make", className: "font-display font-bold" },
  { name: "Typeform", className: "font-sans font-medium" },
];

export function IntegrationsStrip() {
  const row = [...WORDMARKS, ...WORDMARKS];
  return (
    <section id="integrations" className="border-y border-border bg-surface/60 py-10">
      <p className="text-center text-[13px] font-medium uppercase tracking-[0.16em] text-subtle">
        Plugs into the stack you already run
      </p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-marquee gap-14 pr-14">
          {row.map((mark, i) => (
            <span key={`${mark.name}-${i}`} className={cn("text-2xl text-foreground/55 transition hover:text-foreground", mark.className)}>
              {mark.name}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-5 text-center text-[11.5px] text-subtle">Text wordmarks only — trademarks belong to their owners.</p>
    </section>
  );
}

/* ---------------------------------------------------------------- how it works */

const STEPS = [
  { icon: Inbox, title: "Capture", body: "Forms, inboxes, CSV uploads and webhooks from Typeform, Zapier, n8n or Make land in one queue — normalised and validated." },
  { icon: ScanSearch, title: "Enrich & score", body: "Claude infers company size, industry and intent, then scores each ICP criterion 0–10 with a cited reason. Weights stay yours." },
  { icon: MailCheck, title: "Draft the reply", body: "A personal first reply in your tone of voice, referencing what they actually wrote. Auto-send it, or approve with one click." },
  { icon: GitBranch, title: "Route", body: "Hot → booking link + Slack alert + CRM deal. Warm → nurture sequence. Cold → polite decline and archive." },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-5 py-24">
      <SectionHeading eyebrow="How it works" title="From “new submission” to booked call — without anyone checking the inbox.">
        One pipeline, four steps, fully visible. Every decision the agent makes is logged on the lead&apos;s timeline.
      </SectionHeading>
      <div className="mt-14 grid gap-4 md:grid-cols-4">
        {STEPS.map((step, i) => (
          <motion.div
            key={step.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.08 }}
            className="group relative rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-[#121412] text-lime ring-1 ring-white/10">
                <step.icon className="size-5" />
              </span>
              <span className="font-mono text-xs text-subtle">0{i + 1}</span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">{step.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">{step.body}</p>
            {i < STEPS.length - 1 && (
              <ArrowRight className="absolute -right-3.5 top-9 z-10 hidden size-5 rounded-full border border-border bg-background p-0.5 text-subtle md:block" />
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- features (bento) */

export function Features() {
  return (
    <section id="features" className="bg-surface/50 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHeading eyebrow="Features" title="An AI SDR that shows its work.">
          Scores you can audit, replies you&apos;d actually send, and automations you can see.
        </SectionHeading>

        <div className="mt-14 grid gap-4 md:grid-cols-6">
          <BentoCard className="md:col-span-4" icon={BadgeCheck} title="Explainable scoring" body="Each lead is scored per ICP criterion with a reason and evidence — no mystery number.">
            <div className="mt-6 space-y-3 rounded-xl border border-border bg-background p-4">
              {[
                { label: "Budget fit", weight: 30, score: 9, reason: "$20k stated — covers website + brand" },
                { label: "Buying intent", weight: 25, score: 9, reason: "Redesign + launch date + asked for proposal" },
                { label: "Company fit", weight: 20, score: 10, reason: "45 people, Series A" },
                { label: "Timeline", weight: 15, score: 9, reason: "8 weeks — inside our window" },
              ].map((c) => (
                <div key={c.label} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 text-[13px] sm:grid-cols-[130px_1fr_2fr_28px]">
                  <span className="font-medium">
                    {c.label} <span className="font-mono text-[11px] text-subtle">×{c.weight}</span>
                  </span>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <motion.div
                      className="h-full rounded-full bg-ink"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${c.score * 10}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                  <span className="hidden truncate text-muted sm:block">{c.reason}</span>
                  <span className="text-right font-mono tabular-nums">{c.score}</span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
                <span className="text-muted">Weighted score</span>
                <span className="flex items-center gap-2">
                  <TierChip tier="hot" />
                  <span className="font-display text-xl font-semibold">93</span>
                </span>
              </div>
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" icon={Bot} title="Replies in your voice" body="Tone presets plus your own notes. Regenerate, shorten or formalise in one click.">
            <div className="mt-6 rounded-xl border border-border bg-background p-4 text-[13px] leading-relaxed">
              <p className="text-subtle">Subject: Quillstack × Northwind — next steps</p>
              <p className="mt-2">Hi Sofia, thanks for getting in touch! A landing-page system your team can ship without engineering is exactly…</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Regenerate", "Make shorter", "More formal"].map((a) => (
                  <span key={a} className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11.5px] text-muted">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" icon={Workflow} title="Visual workflow builder" body="Drag nodes, edit thresholds, hit “Test run” and watch a sample lead travel the graph.">
            <MiniWorkflow />
          </BentoCard>

          <BentoCard className="md:col-span-2" icon={UserCheck} title="Human in the loop" body="Auto-send for warm leads, approval queue for big-ticket ones. You decide per branch.">
            <div className="mt-6 space-y-2">
              {[
                { name: "Beacon Ops", status: "Awaiting approval", tier: "hot" as const },
                { name: "Petal & Pine", status: "Sent automatically", tier: "warm" as const },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-[13px]">
                  <span className="flex items-center gap-2">
                    <TierChip tier={row.tier} />
                    {row.name}
                  </span>
                  <span className="text-[12px] text-muted">{row.status}</span>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="md:col-span-2" icon={ShieldCheck} title="Built for production" body="Zod-validated webhooks, per-IP rate limits, size caps, prompt-injection-aware prompts and graceful fallbacks.">
            <ul className="mt-6 space-y-2 text-[13px]">
              {["Structured outputs — no JSON parsing roulette", "Heuristic fallback if the API is down", "Every automated action logged"].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-moss" />
                  <span className="text-muted">{item}</span>
                </li>
              ))}
            </ul>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}

function MiniWorkflow() {
  const nodes = [
    { label: "New lead", icon: Inbox, x: 50, y: 6 },
    { label: "AI qualify", icon: Sparkles, x: 50, y: 34 },
    { label: "Slack", icon: Bell, x: 18, y: 72 },
    { label: "Nurture", icon: MailCheck, x: 50, y: 72 },
    { label: "Book call", icon: CalendarCheck, x: 82, y: 72 },
  ];
  return (
    <div className="relative mt-6 h-44 rounded-xl border border-border bg-background bg-dots">
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {[
          "M50 14 L50 30",
          "M50 42 C50 56 18 56 18 68",
          "M50 42 L50 68",
          "M50 42 C50 56 82 56 82 68",
        ].map((d) => (
          <path key={d} d={d} fill="none" stroke="var(--border-strong)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" strokeDasharray="4 3">
            <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.9s" repeatCount="indefinite" />
          </path>
        ))}
      </svg>
      {nodes.map((n) => (
        <span
          key={n.label}
          className="absolute flex -translate-x-1/2 items-center gap-1 rounded-lg border border-border-strong bg-surface px-2 py-1 text-[11px] font-medium shadow-sm"
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
        >
          <n.icon className="size-3 text-moss" />
          {n.label}
        </span>
      ))}
    </div>
  );
}

function BentoCard({
  className,
  icon: Icon,
  title,
  body,
  children,
}: {
  className?: string;
  icon: typeof Bot;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <motion.div {...fadeUp} className={cn("rounded-2xl border border-border bg-surface p-6", className)}>
      <Icon className="size-5 text-moss" />
      <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{body}</p>
      {children}
    </motion.div>
  );
}

/* ---------------------------------------------------------------- stats */

const STATS = [
  { value: "41s", label: "median time to first reply", note: "vs. 7h 20m manual" },
  { value: "100%", label: "of inbound leads answered", note: "nights & weekends included" },
  { value: "3.1×", label: "more discovery calls booked", note: "from the same traffic" },
  { value: "9h", label: "saved per week on triage", note: "per sales person" },
];

export function Stats() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <div className="grid gap-px overflow-hidden rounded-3xl border border-border bg-border md:grid-cols-4">
        {STATS.map((stat, i) => (
          <motion.div key={stat.label} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }} className="bg-surface p-7">
            <p className="font-display text-5xl font-semibold tracking-tight">{stat.value}</p>
            <p className="mt-3 text-[14px] font-medium">{stat.label}</p>
            <p className="mt-1 text-[13px] text-subtle">{stat.note}</p>
          </motion.div>
        ))}
      </div>
      <p className="mt-3 text-center text-[12px] text-subtle">Illustrative figures from the demo workspace (fictional data).</p>
    </section>
  );
}

/* ---------------------------------------------------------------- developers */

export function Developers() {
  return (
    <section id="developers" className="mx-auto max-w-6xl px-5 pb-24">
      <div className="grid items-center gap-10 md:grid-cols-2">
        <motion.div {...fadeUp}>
          <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-moss">For developers</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance">One webhook. Any form, any automation tool.</h2>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">
            Point Typeform, Zapier, n8n or Make at a single endpoint. Payloads are validated with Zod, common field names are
            mapped automatically, and the response tells you the score, tier and every action taken.
          </p>
          <ul className="mt-6 space-y-2.5 text-[14px]">
            {["Typed Next.js route handlers + workflow engine in TypeScript", "Claude structured outputs with a deterministic fallback", "Repository layer — swap the JSON store for Postgres in one file"].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Braces className="mt-0.5 size-4 shrink-0 text-moss" />
                {item}
              </li>
            ))}
          </ul>
        </motion.div>
        <motion.div {...fadeUp} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e100e] text-[12.5px] text-[#d6dbd0] shadow-xl">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="ml-3 font-mono text-[11px] text-white/40">POST /api/leads</span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono leading-relaxed">
            <code>
              <span className="text-white/40">$ </span>curl -X POST https://your-app/api/leads \{"\n"}
              {"    "}-H <span className="text-[#c6f135]">&quot;content-type: application/json&quot;</span> \{"\n"}
              {"    "}-d <span className="text-[#c6f135]">&apos;{"{"}&quot;name&quot;:&quot;Sofia A.&quot;,&quot;email&quot;:&quot;sofia@quillstack.dev&quot;,{"\n"}
              {"         "}&quot;message&quot;:&quot;Series A SaaS, redesign in 8 weeks, ~$20k&quot;{"}"}&apos;</span>
              {"\n\n"}
              <span className="text-white/40">{"// 201 Created"}</span>
              {"\n"}
              {"{"} <span className="text-[#8fb8ff]">&quot;score&quot;</span>: 91, <span className="text-[#8fb8ff]">&quot;tier&quot;</span>: <span className="text-[#ff8a7a]">&quot;hot&quot;</span>,{"\n"}
              {"  "}<span className="text-[#8fb8ff]">&quot;reason&quot;</span>: &quot;$20k budget, 8-week timeline, B2B SaaS&quot;,{"\n"}
              {"  "}<span className="text-[#8fb8ff]">&quot;steps&quot;</span>: [ <span className="text-white/50">&quot;Slack alert&quot;, &quot;Draft reply&quot;, &quot;CRM deal&quot;</span> ] {"}"}
            </code>
          </pre>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- CTA + footer */

export function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20">
      <motion.div {...fadeUp} className="relative overflow-hidden rounded-[32px] bg-[#0e100e] px-6 py-16 text-center text-[#eceee7] sm:px-16">
        <div className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-[#c6f135]/20 blur-3xl" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Watch it qualify a lead, live.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] text-white/60">
            Open the demo workspace, hit <span className="text-white">“Simulate incoming lead”</span> and follow it from raw form
            submission to scored, replied and routed.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="xl" variant="lime" className="rounded-full">
              <Link href="/app">
                Open the live demo <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="xl" variant="ghost" className="rounded-full text-white hover:bg-white/10">
              <Link href="/app/insights">View insights</Link>
            </Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-[13px] text-muted md:flex-row md:items-center md:justify-between">
        <Logo />
        <p className="max-w-xl md:text-right">
          Leadloop is a portfolio demo product. “Northwind Studio” and every lead, person and metric shown are fictional.
          Built with Next.js, TypeScript, Claude, React Flow and dnd-kit.
        </p>
      </div>
    </footer>
  );
}

/* ---------------------------------------------------------------- shared */

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
      <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-moss">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance sm:text-[44px] sm:leading-[1.05]">{title}</h2>
      <p className="mt-4 text-[16px] leading-relaxed text-muted">{children}</p>
    </motion.div>
  );
}
