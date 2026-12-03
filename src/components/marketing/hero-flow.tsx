"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Calendar, FileSpreadsheet, Globe, Mail, Sparkles, Webhook, Zap } from "lucide-react";
import { useEffect, useState } from "react";

import { TierChip } from "@/components/lead-badges";
import type { Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Hero visual: raw leads arrive from sources on the left, pass through the AI
 * node in the middle (criteria fill, score counts up) and land, scored, in the
 * pipeline lanes on the right. Purely illustrative; fictional data.
 */

interface DemoLead {
  name: string;
  company: string;
  source: SourceKey;
  snippet: string;
  score: number;
  tier: Tier;
  reason: string;
  criteria: [number, number, number, number];
}

type SourceKey = "form" | "gmail" | "typeform" | "zapier" | "csv";

const SOURCES: Array<{ key: SourceKey; label: string; icon: typeof Globe }> = [
  { key: "form", label: "Website form", icon: Globe },
  { key: "gmail", label: "Gmail", icon: Mail },
  { key: "typeform", label: "Typeform", icon: Sparkles },
  { key: "zapier", label: "Zapier", icon: Zap },
  { key: "csv", label: "CSV import", icon: FileSpreadsheet },
];

const LEADS: DemoLead[] = [
  { name: "Priya R.", company: "Lumen Ledger", source: "typeform", snippet: "Series A, need rebrand + Next.js site in 6 weeks…", score: 94, tier: "hot", reason: "$35k budget, 6-week launch", criteria: [10, 9, 10, 9] },
  { name: "Kevin O.", company: "RankRocket", source: "gmail", snippet: "We offer SEO services and backlinks…", score: 14, tier: "cold", reason: "Vendor pitch, not a buyer", criteria: [2, 0, 2, 2] },
  { name: "Hannah L.", company: "Petal & Pine", source: "form", snippet: "DTC skincare, moving off Shopify theme…", score: 70, tier: "warm", reason: "$10k fits, intent needs confirming", criteria: [7, 6, 7, 8] },
  { name: "Marcus F.", company: "Gridwise", source: "zapier", snippet: "Climate startup, new site + identity ASAP…", score: 90, tier: "hot", reason: "Funded, urgent, core vertical", criteria: [10, 8, 10, 10] },
  { name: "Rachel K.", company: "Harbor Health", source: "csv", snippet: "4 clinics, redesign later this year…", score: 64, tier: "warm", reason: "Good fit, timeline 3–6 months", criteria: [6, 6, 10, 5] },
  { name: "Ben W.", company: "Side project", source: "form", snippet: "Need a cheap logo under $200…", score: 28, tier: "cold", reason: "Budget far below minimum", criteria: [1, 5, 2, 4] },
];

const CRITERIA_LABELS = ["Budget", "Intent", "Company", "Timeline"];
const CYCLE_MS = 2600;

interface Landed extends DemoLead {
  key: number;
}

export function HeroFlow() {
  const reduceMotion = useReducedMotion();
  const [tick, setTick] = useState(0);
  const [landed, setLanded] = useState<Landed[]>(() =>
    LEADS.map((lead, i) => ({ ...lead, key: -i - 1 })),
  );

  const active = LEADS[tick % LEADS.length];

  useEffect(() => {
    if (reduceMotion) return;
    let t = 0;
    const interval = window.setInterval(() => {
      const current = LEADS[t % LEADS.length];
      const key = t;
      setLanded((prev) => [{ ...current, key }, ...prev.filter((l) => l.company !== current.company)].slice(0, 9));
      t += 1;
      setTick(t);
    }, CYCLE_MS);
    return () => window.clearInterval(interval);
  }, [reduceMotion]);

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0e100e] p-3 text-[#eceee7] shadow-[0_40px_120px_-40px_rgba(18,20,18,0.55)] sm:p-5">
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:18px_18px]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-[#c6f135]/15 blur-3xl" />

      <div className="relative grid gap-3 md:grid-cols-[0.78fr_1.1fr_1.45fr] md:gap-5">
        {/* Sources */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <PanelTitle index="01" title="Inbound" />
          <ul className="mt-2 grid grid-cols-2 gap-1.5 md:grid-cols-1">
            {SOURCES.map(({ key, label, icon: Icon }) => {
              const isActive = active.source === key;
              return (
                <li
                  key={key}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[12.5px] transition-all duration-300",
                    isActive ? "border-[#c6f135]/50 bg-[#c6f135]/10 text-white" : "border-white/5 bg-white/[0.02] text-white/55",
                  )}
                >
                  <Icon className={cn("size-3.5", isActive ? "text-[#c6f135]" : "text-white/40")} />
                  <span className="truncate">{label}</span>
                  {isActive && <span className="ml-auto size-1.5 animate-pulse rounded-full bg-[#c6f135]" />}
                </li>
              );
            })}
          </ul>
          <AnimatePresence mode="wait">
            <motion.div
              key={tick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.35 }}
              className="mt-3 hidden rounded-xl border border-white/10 bg-white/[0.04] p-2.5 md:block"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">raw submission</p>
              <p className="mt-1 text-[12px] font-medium">
                {active.name} · {active.company}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-white/55">“{active.snippet}”</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* AI node */}
        <div className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <PanelTitle index="02" title="AI qualify" />
          <Beam className="absolute -left-5 top-1/2 hidden w-5 md:block" />
          <Beam className="absolute -right-5 top-1/2 hidden w-5 md:block" />
          <div className="mt-3 flex items-center gap-3">
            <div className="relative grid size-14 shrink-0 place-items-center">
              <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-[#c6f135]/30" />
              <span className="relative grid size-14 place-items-center rounded-2xl bg-[#c6f135] text-[#0e100e] shadow-[0_0_40px_rgba(198,241,53,0.45)]">
                <Sparkles className="size-6" strokeWidth={2.2} />
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">scoring against ICP</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={tick}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="truncate text-sm font-medium"
                >
                  {active.company}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className="ml-auto text-right">
              <ScoreCounter key={tick} value={active.score} />
              <p className="font-mono text-[10px] text-white/40">/ 100</p>
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            {CRITERIA_LABELS.map((label, i) => (
              <div key={label} className="grid grid-cols-[64px_1fr_20px] items-center gap-2 text-[11.5px]">
                <span className="text-white/55">{label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    key={`${tick}-${label}`}
                    className="h-full rounded-full bg-[#c6f135]"
                    initial={{ width: 0 }}
                    animate={{ width: `${active.criteria[i] * 10}%` }}
                    transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease: "easeOut" }}
                  />
                </div>
                <span className="text-right font-mono tabular-nums text-white/70">{active.criteria[i]}</span>
              </div>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={tick}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-2 text-[11.5px]"
            >
              <TierChip tier={active.tier} className="!bg-white/10" />
              <span className="truncate text-white/70">{active.reason}</span>
            </motion.div>
          </AnimatePresence>
          <AnimatePresence mode="wait">
            <motion.div
              key={`draft-${tick}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.1 }}
              className="mt-2 rounded-xl border border-dashed border-white/10 px-2.5 py-2"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                {active.tier === "hot" ? "drafting reply + booking link" : active.tier === "warm" ? "drafting personal reply" : "drafting polite decline"}
              </p>
              <p className="mt-1 truncate text-[11.5px] text-white/60">
                Hi {active.name.split(" ")[0]}, {active.tier === "cold" ? "thanks for thinking of us —" : "thanks for reaching out about"} {active.company}…
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Pipeline */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <PanelTitle index="03" title="Routed" />
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(["hot", "warm", "cold"] as const).map((tier) => (
              <div key={tier} className="min-h-[200px] rounded-xl bg-black/25 p-1.5">
                <p className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] text-white/50">
                  <span>{tier === "hot" ? "Book call" : tier === "warm" ? "Nurture" : "Archive"}</span>
                  {tier === "hot" && <Calendar className="size-3" />}
                  {tier === "warm" && <Mail className="size-3" />}
                  {tier === "cold" && <Webhook className="size-3" />}
                </p>
                <div className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {landed
                      .filter((l) => l.tier === tier)
                      .slice(0, 3)
                      .map((lead) => (
                        <motion.div
                          key={lead.key}
                          layout
                          initial={{ opacity: 0, scale: 0.85, x: -24 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="rounded-lg border border-white/10 bg-[#171a17] p-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[11px] font-medium">{lead.company}</span>
                            <span className="font-mono text-[10.5px] tabular-nums" style={{ color: `var(--${tier})` }}>
                              {lead.score}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-white/45">{lead.reason}</p>
                        </motion.div>
                      ))}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelTitle({ index, title }: { index: string; title: string }) {
  return (
    <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">
      <span className="font-mono text-[#c6f135]">{index}</span>
      {title}
    </p>
  );
}

function Beam({ className }: { className?: string }) {
  return (
    <svg className={className} height="2" viewBox="0 0 20 2" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="1" x2="20" y2="1" stroke="#c6f135" strokeWidth="2" strokeDasharray="3 3">
        <animate attributeName="stroke-dashoffset" from="12" to="0" dur="0.6s" repeatCount="indefinite" />
      </line>
    </svg>
  );
}

function ScoreCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / 900);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <p className="font-display text-3xl font-semibold tabular-nums leading-none">{display}</p>;
}
