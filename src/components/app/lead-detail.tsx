"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  Bot,
  Briefcase,
  Building2,
  CalendarCheck,
  CircleDollarSign,
  Clock,
  Code2,
  Archive,
  Factory,
  Globe2,
  Inbox,
  ListChecks,
  Loader2,
  Mail,
  MailCheck,
  Minimize2,
  MoveRight,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  Timer,
  Trophy,
  User,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar, ScoreRing, SourceBadge, TierChip } from "@/components/lead-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SOURCE_META, STAGE_META } from "@/lib/constants";
import { LEAD_STAGES, type EmailDraft, type Lead, type LeadStage, type TimelineKind } from "@/lib/types";
import { cn, formatDateTime, formatRelative } from "@/lib/utils";

type DraftVariant = "regenerate" | "shorter" | "formal";

export function LeadDetail({ lead: initialLead }: { lead: Lead }) {
  const router = useRouter();
  const [lead, setLead] = useState(initialLead);
  const [previous, setPrevious] = useState(initialLead);
  if (initialLead !== previous) {
    setPrevious(initialLead);
    setLead(initialLead);
  }
  const q = lead.qualification;

  async function changeStage(stage: LeadStage) {
    const before = lead;
    setLead({ ...lead, stage });
    const response = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    if (!response.ok) {
      setLead(before);
      toast.error("Couldn't update stage");
      return;
    }
    const { lead: updated } = (await response.json()) as { lead: Lead };
    setLead(updated);
    toast.success(`Moved to ${STAGE_META[stage].label}`);
    router.refresh();
  }

  return (
    <div className="px-5 py-5 lg:px-8">
      <Link href="/app" className="inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-foreground">
        <ArrowLeft className="size-3.5" /> Pipeline
      </Link>

      {/* Header */}
      <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={lead.raw.name} className="size-12 text-sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight">{lead.raw.company ?? lead.raw.name}</h1>
              {q && <TierChip tier={q.tier} size="md" />}
              {lead.archived && <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">Auto-archived</span>}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-muted">
              <span>{lead.raw.name}</span>
              {lead.raw.role && <span>· {lead.raw.role}</span>}
              <span>· {lead.raw.email}</span>
              <SourceBadge source={lead.raw.source} />
              <span className="text-subtle">received {formatRelative(lead.createdAt)}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 md:ml-auto">
          <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-subtle">
            Stage
            <Select value={lead.stage} onChange={(e) => changeStage(e.target.value as LeadStage)} className="w-44 normal-case tracking-normal" aria-label="Pipeline stage">
              {LEAD_STAGES.map((s) => (
                <option key={s} value={s}>
                  {STAGE_META[s].label}
                </option>
              ))}
            </Select>
          </label>
          {q && (
            <div className="flex items-center gap-3 border-l border-border pl-4">
              <ScoreRing score={q.score} tier={q.tier} size={58} stroke={5} />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-subtle">AI score</p>
                <p className="text-[13px] text-muted">of 100</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {q ? <ScoreBreakdown lead={lead} /> : <Card className="p-6 text-sm text-muted">Not qualified yet.</Card>}
        <DraftEditor lead={lead} onLeadChange={setLead} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <EnrichmentPanel lead={lead} />
        <RawSubmission lead={lead} />
        <TimelinePanel lead={lead} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- score breakdown */

function ScoreBreakdown({ lead }: { lead: Lead }) {
  const q = lead.qualification!;
  const totalWeight = q.criteria.reduce((s, c) => s + c.weight, 0) || 1;
  return (
    <Card data-testid="score-breakdown">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <Target className="size-4 text-moss" /> Score breakdown
          </CardTitle>
          <CardDescription className="mt-1">Weighted against Northwind Studio&apos;s ideal customer profile</CardDescription>
        </div>
        <EngineBadge engine={q.engine} model={q.model} latencyMs={q.latencyMs} />
      </CardHeader>
      <CardContent>
        <div className="rounded-xl border border-border bg-background px-3.5 py-3">
          <p className="flex items-start gap-2 text-[14px] font-medium leading-snug">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-moss" />
            {q.summary}
          </p>
          <p className="mt-2 flex items-center gap-1.5 pl-6 text-[12.5px] text-muted">
            <MoveRight className="size-3.5" /> Next action: <span className="font-medium text-foreground">{q.nextAction.label}</span>
          </p>
        </div>

        <ul className="mt-4 space-y-3.5">
          {q.criteria.map((c, i) => {
            const contribution = Math.round(((c.weight * c.score) / (totalWeight * 10)) * 100);
            return (
              <li key={c.criterionId}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-medium">
                    {c.label}
                    <span className="ml-1.5 font-mono text-[11px] font-normal text-subtle">weight {c.weight}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[12px] tabular-nums text-muted">
                    <span className="text-foreground">{c.score}</span>/10 · +{contribution} pts
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: barColor(c.score) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${c.score * 10}%` }}
                    transition={{ duration: 0.7, delay: i * 0.07, ease: "easeOut" }}
                  />
                </div>
                <p className="mt-1 text-[12.5px] leading-snug text-muted">{c.reason}</p>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function barColor(score: number) {
  if (score >= 8) return "var(--moss)";
  if (score >= 5) return "var(--warm)";
  return "var(--hot)";
}

function EngineBadge({ engine, model, latencyMs }: { engine: "claude" | "heuristic"; model: string; latencyMs: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2 py-0.5 font-mono text-[10.5px] text-muted"
      title={engine === "claude" ? "Scored by Claude with structured outputs" : "Scored by the deterministic demo engine"}
    >
      <Bot className="size-3" />
      {engine === "claude" ? model : "heuristic · demo"} · {(latencyMs / 1000).toFixed(1)}s
    </span>
  );
}

/* ---------------------------------------------------------------- draft editor */

function DraftEditor({ lead, onLeadChange }: { lead: Lead; onLeadChange: (lead: Lead) => void }) {
  const router = useRouter();
  const [subject, setSubject] = useState(lead.draft?.subject ?? "");
  const [body, setBody] = useState(lead.draft?.body ?? "");
  const [syncedDraft, setSyncedDraft] = useState<EmailDraft | undefined>(lead.draft);
  const [busy, setBusy] = useState<DraftVariant | "send" | "initial" | null>(null);

  if (lead.draft !== syncedDraft) {
    setSyncedDraft(lead.draft);
    setSubject(lead.draft?.subject ?? "");
    setBody(lead.draft?.body ?? "");
  }

  const sent = Boolean(lead.draft?.sentAt);

  async function rewrite(variant: DraftVariant | "initial") {
    setBusy(variant);
    try {
      const response = await fetch(`/api/leads/${lead.id}/draft`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ variant, current: subject && body ? { subject, body } : undefined }),
      });
      if (!response.ok) throw new Error(response.status === 429 ? "Rate limit reached — try again shortly." : `HTTP ${response.status}`);
      const { draft } = (await response.json()) as { draft: EmailDraft };
      onLeadChange({ ...lead, draft });
    } catch (error) {
      toast.error("Couldn't rewrite the draft", { description: (error as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    setBusy("send");
    try {
      const response = await fetch(`/api/leads/${lead.id}/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { lead: updated } = (await response.json()) as { lead: Lead };
      onLeadChange(updated);
      toast.success("Reply sent (simulated)", { description: `To ${lead.raw.email} — logged on the timeline.` });
      router.refresh();
    } catch (error) {
      toast.error("Couldn't send", { description: (error as Error).message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card data-testid="draft-editor" className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-4 text-moss" /> AI-drafted reply
          </CardTitle>
          <CardDescription className="mt-1">
            {lead.draft
              ? `${lead.draft.generatedBy === "claude" ? `Written by ${lead.draft.model ?? "Claude"}` : lead.draft.generatedBy === "template" ? "Template draft (demo mode)" : "Edited by you"} · v${lead.draft.version}`
              : "No draft yet"}
          </CardDescription>
        </div>
        {sent ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-moss/10 px-2 py-0.5 text-[11.5px] font-medium text-moss">
            <MailCheck className="size-3.5" /> Sent {formatRelative(lead.draft!.sentAt!)}
          </span>
        ) : lead.draft ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warm/10 px-2 py-0.5 text-[11.5px] font-medium text-warm">
            <Clock className="size-3.5" /> Awaiting review
          </span>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {lead.draft ? (
          <>
            <div className="rounded-xl border border-border bg-background">
              <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[12.5px]">
                <span className="w-14 text-subtle">To</span>
                <span className="truncate">
                  {lead.raw.name} &lt;{lead.raw.email}&gt;
                </span>
              </div>
              <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-[12.5px]">
                <span className="w-14 shrink-0 text-subtle">Subject</span>
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-7 border-none bg-transparent px-0 font-medium focus:ring-0" aria-label="Email subject" />
              </div>
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={11}
                className={cn("min-h-[240px] resize-y rounded-t-none border-none bg-transparent text-[13.5px] focus:ring-0", busy && busy !== "send" && "opacity-50")}
                aria-label="Email body"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <ActionButton icon={RefreshCw} label="Regenerate" busy={busy === "regenerate"} disabled={!!busy} onClick={() => rewrite("regenerate")} />
              <ActionButton icon={Minimize2} label="Make shorter" busy={busy === "shorter"} disabled={!!busy} onClick={() => rewrite("shorter")} />
              <ActionButton icon={Briefcase} label="More formal" busy={busy === "formal"} disabled={!!busy} onClick={() => rewrite("formal")} />
              <Button className="ml-auto" size="sm" variant={sent ? "outline" : "primary"} onClick={send} disabled={!!busy || !subject || !body} data-testid="send-email">
                {busy === "send" ? <Loader2 className="animate-spin" /> : <Send />}
                {sent ? "Send again" : "Approve & send"}
              </Button>
            </div>
            <p className="mt-2 text-[11.5px] text-subtle">Sending is simulated in this demo — nothing leaves the app.</p>
          </>
        ) : (
          <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-border-strong p-8 text-center">
            <div>
              <p className="text-sm text-muted">This lead hasn&apos;t been routed yet, so there&apos;s no reply.</p>
              <Button className="mt-3" variant="lime" onClick={() => rewrite("initial")} disabled={!!busy}>
                {busy === "initial" ? <Loader2 className="animate-spin" /> : <Sparkles />} Draft a reply with AI
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActionButton({ icon: Icon, label, busy, disabled, onClick }: { icon: LucideIcon; label: string; busy: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" className="px-2.5 text-[12.5px]" onClick={onClick} disabled={disabled}>
      {busy ? <Loader2 className="animate-spin" /> : <Icon />}
      {label}
    </Button>
  );
}

/* ---------------------------------------------------------------- enrichment */

function EnrichmentPanel({ lead }: { lead: Lead }) {
  const e = lead.qualification?.enrichment;
  if (!e) return null;
  const rows: Array<{ icon: LucideIcon; label: string; value: string }> = [
    { icon: Users, label: "Company size", value: e.companySizeGuess },
    { icon: Factory, label: "Industry", value: e.industry },
    { icon: Briefcase, label: "Project", value: e.projectType },
    { icon: CircleDollarSign, label: "Budget", value: e.budgetSignal },
    { icon: Timer, label: "Timeline", value: e.timelineSignal },
    { icon: Globe2, label: "Region", value: e.region ?? "Unknown" },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-moss" /> AI enrichment
        </CardTitle>
        <span className="text-[11.5px] text-subtle">inferred from submission</span>
      </CardHeader>
      <CardContent>
        <dl className="divide-y divide-border">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 py-2 text-[13px]">
              <dt className="flex w-32 shrink-0 items-center gap-2 text-muted">
                <Icon className="size-3.5" /> {label}
              </dt>
              <dd className="min-w-0 truncate font-medium" title={value}>
                {value}
              </dd>
            </div>
          ))}
          <div className="py-2.5 text-[13px]">
            <dt className="flex items-center justify-between text-muted">
              <span className="flex items-center gap-2">
                <Target className="size-3.5" /> Intent
              </span>
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize", e.intent === "high" ? "bg-moss/15 text-moss" : e.intent === "medium" ? "bg-warm/15 text-warm" : "bg-hot/10 text-hot")}>
                {e.intent}
              </span>
            </dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {e.intentSignals.length ? (
                e.intentSignals.map((signal) => (
                  <span key={signal} className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {signal}
                  </span>
                ))
              ) : (
                <span className="text-[12px] text-subtle">No explicit signals</span>
              )}
            </dd>
          </div>
          <div className="pt-2.5 text-[13px]">
            <dt className="flex items-center justify-between text-muted">
              Confidence <span className="font-mono text-[12px]">{Math.round(e.confidence * 100)}%</span>
            </dt>
            <dd className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-ink" style={{ width: `${e.confidence * 100}%` }} />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- raw submission */

function RawSubmission({ lead }: { lead: Lead }) {
  const [showJson, setShowJson] = useState(false);
  const { raw } = lead;
  const fields: Array<[string, string | undefined, LucideIcon]> = [
    ["Name", raw.name, User],
    ["Email", raw.email, Mail],
    ["Company", raw.company, Building2],
    ["Role", raw.role, Briefcase],
    ["Budget", raw.budget, CircleDollarSign],
    ["Timeline", raw.timeline, Timer],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Inbox className="size-4 text-moss" /> Raw submission
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setShowJson((v) => !v)} className="-mr-2 -mt-1 h-7 text-[12px]">
          <Code2 /> {showJson ? "Fields" : "JSON"}
        </Button>
      </CardHeader>
      <CardContent>
        {showJson ? (
          <pre className="max-h-80 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[11.5px] leading-relaxed text-muted scrollbar-thin">
            {JSON.stringify(raw, null, 2)}
          </pre>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
              {fields.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[11.5px] text-subtle">{label}</dt>
                  <dd className={cn("truncate", !value && "text-subtle")}>{value ?? "—"}</dd>
                </div>
              ))}
            </dl>
            <blockquote className="mt-4 rounded-xl border-l-2 border-lime-strong bg-background px-3.5 py-3 text-[13px] leading-relaxed">
              {raw.message}
            </blockquote>
            <p className="mt-2 text-[11.5px] text-subtle">
              via {SOURCE_META[raw.source].label} · {formatDateTime(raw.receivedAt)}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- timeline */

const TIMELINE_ICONS: Record<TimelineKind, LucideIcon> = {
  received: Inbox,
  qualified: Sparkles,
  email_drafted: Mail,
  email_sent: MailCheck,
  slack_alert: Bell,
  crm_deal: Briefcase,
  sequence: ListChecks,
  wait: Clock,
  meeting_booked: CalendarCheck,
  archived: Archive,
  stage_changed: MoveRight,
  won: Trophy,
  lost: XCircle,
};

function TimelinePanel({ lead }: { lead: Lead }) {
  const [now] = useState(() => Date.now());
  const events = [...lead.timeline].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListChecks className="size-4 text-moss" /> Automation timeline
        </CardTitle>
        <span className="text-[11.5px] text-subtle">{events.length} events</span>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-border">
          {events.map((event) => {
            const Icon = TIMELINE_ICONS[event.kind];
            const scheduled = new Date(event.at).getTime() > now;
            return (
              <li key={event.id} className="relative flex gap-3">
                <span
                  className={cn(
                    "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border",
                    event.actor === "ai" ? "border-lime-strong bg-lime text-lime-foreground" : "border-border bg-surface text-muted",
                    scheduled && "border-dashed bg-background",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-[13px] font-medium leading-tight">{event.title}</p>
                  {event.detail && <p className="mt-0.5 truncate text-[12px] text-muted">{event.detail}</p>}
                  <p className="mt-0.5 text-[11px] text-subtle">
                    {scheduled ? "Scheduled · " : ""}
                    {formatDateTime(event.at)} · {event.actor === "ai" ? "AI agent" : event.actor === "automation" ? "Automation" : "You"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
