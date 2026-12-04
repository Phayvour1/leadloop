"use client";

import { ArrowLeft, Briefcase, Code2, Loader2, Minimize2, RefreshCw, Send, Sparkles, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar, ScoreRing, SourceBadge, TierChip } from "@/components/lead-badges";
import { Button } from "@/components/ui/button";
import { PreviewTag } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SOURCE_META, STAGE_META } from "@/lib/constants";
import { LEAD_STAGES, type EmailDraft, type Lead, type LeadStage } from "@/lib/types";
import { LocalDateTime } from "@/components/local-time";
import { cn, formatRelative } from "@/lib/utils";

type DraftVariant = "regenerate" | "shorter" | "formal";

export function LeadDetail({ lead: initialLead, businessName }: { lead: Lead; businessName: string }) {
  const router = useRouter();
  const [lead, setLead] = useState(initialLead);
  const [previous, setPrevious] = useState(initialLead);
  const [deleting, setDeleting] = useState(false);
  if (initialLead !== previous) {
    setPrevious(initialLead);
    setLead(initialLead);
  }
  const q = lead.qualification;

  async function changeStage(stage: LeadStage) {
    const before = lead;
    setLead({ ...lead, stage });
    const response = await fetch(`/api/leads/${lead.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage }) });
    if (!response.ok) {
      setLead(before);
      toast.error("Couldn't update the stage");
      return;
    }
    const { lead: updated } = (await response.json()) as { lead: Lead };
    setLead(updated);
    toast.success(`Moved to ${STAGE_META[stage].label}`);
    router.refresh();
  }

  async function remove() {
    if (!confirm(`Delete ${lead.raw.company ?? lead.raw.name}? The lead and its history are removed for good.`)) return;
    setDeleting(true);
    const response = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
    if (response.ok) {
      toast.success("Lead deleted");
      router.push("/app");
      router.refresh();
    } else {
      setDeleting(false);
      toast.error("Couldn't delete the lead");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 md:flex-row md:items-center lg:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/app" aria-label="Back to pipeline" className="grid size-7 shrink-0 place-items-center rounded-md border border-border-strong text-muted hover:bg-surface-2 hover:text-foreground">
            <ArrowLeft className="size-3.5" />
          </Link>
          <Avatar name={lead.raw.name} className="size-8 text-[11px]" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[16px] font-semibold tracking-[-0.02em]" data-testid="lead-title">
                {lead.raw.company ?? lead.raw.name}
              </h1>
              {q && <TierChip tier={q.tier} />}
              {lead.archived && <span className="text-[11px] text-subtle">Archived</span>}
            </div>
            <p className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-subtle">
              <span className="text-muted">{lead.raw.name}</span>
              {lead.raw.role && <span>· {lead.raw.role}</span>}
              <span>· {lead.raw.email}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:ml-auto">
          <Select value={lead.stage} onChange={(e) => changeStage(e.target.value as LeadStage)} className="h-7 w-40 text-[12.5px]" aria-label="Pipeline stage">
            {LEAD_STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_META[s].label}
              </option>
            ))}
          </Select>
          <Button variant="ghost" size="icon-sm" onClick={remove} disabled={deleting} aria-label="Delete lead" title="Delete lead" data-testid="delete-lead">
            {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
          {q && <ScoreRing score={q.score} tier={q.tier} size={40} className="ml-1" />}
        </div>
      </div>

      <div className="grid flex-1 gap-3 p-3 lg:p-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          {q ? <ScoreBreakdown lead={lead} businessName={businessName} /> : <Card className="p-4 text-[13px] text-muted">Not scored yet.</Card>}
          <DraftEditor lead={lead} onLeadChange={setLead} />
        </div>
        <div className="min-w-0 space-y-3">
          <RawSubmission lead={lead} />
          <EnrichmentPanel lead={lead} />
          <TimelinePanel lead={lead} />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- score breakdown */

function ScoreBreakdown({ lead, businessName }: { lead: Lead; businessName: string }) {
  const q = lead.qualification!;
  const totalWeight = q.criteria.reduce((s, c) => s + c.weight, 0) || 1;
  return (
    <Card data-testid="score-breakdown">
      <CardHeader>
        <CardTitle>Score breakdown</CardTitle>
        <span className="num text-[11px] text-subtle" title={q.engine === "claude" ? "Scored by Claude with structured outputs" : "Scored by the built-in rules engine"}>
          {q.engine === "claude" ? q.model : "rules v1"} · {(q.latencyMs / 1000).toFixed(1)}s
        </span>
      </CardHeader>
      <div className="border-b border-border px-3.5 py-3">
        <p className="flex items-start gap-2 text-[13.5px] leading-snug">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" />
          {q.summary}
        </p>
        <p className="mt-1.5 pl-5.5 text-[12px] text-subtle">
          Next: <span className="text-muted">{q.nextAction.label}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="border-b border-border text-left text-[11px] text-subtle">
              <th className="px-3.5 py-1.5 font-medium">Criterion</th>
              <th className="hidden w-14 px-2 py-1.5 text-right font-medium sm:table-cell">Weight</th>
              <th className="w-14 px-2 py-1.5 font-medium sm:w-28">Score</th>
              <th className="w-14 px-3.5 py-1.5 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody>
            {q.criteria.map((c) => {
              const points = (c.weight * c.score) / (totalWeight * 10) * 100;
              return (
                <tr key={c.criterionId} className="border-b border-border/70 align-top last:border-0">
                  <td className="px-3.5 py-2">
                    <span className="font-medium">{c.label}</span>
                    <span className="num ml-1.5 text-[11px] text-subtle sm:hidden">×{c.weight}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-subtle">{c.reason}</span>
                  </td>
                  <td className="num hidden px-2 py-2 text-right text-muted sm:table-cell">{c.weight}</td>
                  <td className="px-2 py-2">
                    <span className="flex items-center gap-2">
                      <span className="num w-8">{c.score}/10</span>
                      <span className="hidden h-1 flex-1 rounded-full bg-surface-3 sm:block">
                        <span className="block h-full rounded-full" style={{ width: `${c.score * 10}%`, background: c.score >= 8 ? "var(--positive)" : c.score >= 5 ? "var(--warm)" : "var(--hot)" }} />
                      </span>
                    </span>
                  </td>
                  <td className="num px-3.5 py-2 text-right">{points.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-surface-2 text-[12px]">
              <td className="px-3.5 py-1.5 text-subtle" colSpan={3}>
                Weighted against {businessName}&apos;s profile
              </td>
              <td className="num px-3.5 py-1.5 text-right">{q.score}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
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
      if (!response.ok) throw new Error(response.status === 429 ? "Rate limit reached. Try again shortly." : `HTTP ${response.status}`);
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
      const response = await fetch(`/api/leads/${lead.id}/send`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subject, body }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { lead: updated } = (await response.json()) as { lead: Lead };
      onLeadChange(updated);
      toast.success("Reply approved", { description: "Logged on the timeline. Email delivery is in preview." });
      router.refresh();
    } catch (error) {
      toast.error("Couldn't approve the reply", { description: (error as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const author = lead.draft
    ? lead.draft.generatedBy === "claude"
      ? `drafted by ${lead.draft.model ?? "Claude"}`
      : lead.draft.generatedBy === "template"
        ? "drafted from template"
        : "edited by you"
    : "";

  return (
    <Card data-testid="draft-editor">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Reply</CardTitle>
          {lead.draft && (
            <span className="num text-[11px] text-subtle">
              v{lead.draft.version} · {author}
            </span>
          )}
        </div>
        {sent ? (
          <span className="text-[11.5px] text-positive">Approved {formatRelative(lead.draft!.sentAt!)}</span>
        ) : lead.draft ? (
          <span className="text-[11.5px] text-warm">Awaiting review</span>
        ) : null}
      </CardHeader>
      {lead.draft ? (
        <>
          <div className="text-[12.5px]">
            <div className="flex h-8 items-center gap-2 border-b border-border px-3.5">
              <span className="w-14 shrink-0 text-subtle">To</span>
              <span className="truncate text-muted">
                {lead.raw.name} &lt;{lead.raw.email}&gt;
              </span>
            </div>
            <div className="flex h-8 items-center gap-2 border-b border-border px-3.5">
              <span className="w-14 shrink-0 text-subtle">Subject</span>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-7 border-none bg-transparent px-0 font-medium hover:border-none focus:ring-0" aria-label="Email subject" />
            </div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={13}
              className={cn("min-h-[230px] resize-y rounded-none border-none bg-transparent px-3.5 text-[13px] hover:border-none focus:ring-0", busy && busy !== "send" && "opacity-50")}
              aria-label="Email body"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-2">
            <ActionButton icon={RefreshCw} label="Regenerate" busy={busy === "regenerate"} disabled={!!busy} onClick={() => rewrite("regenerate")} />
            <ActionButton icon={Minimize2} label="Shorter" busy={busy === "shorter"} disabled={!!busy} onClick={() => rewrite("shorter")} />
            <ActionButton icon={Briefcase} label="More formal" busy={busy === "formal"} disabled={!!busy} onClick={() => rewrite("formal")} />
            <div className="ml-auto flex items-center gap-2">
              <PreviewTag />
              <Button size="sm" variant={sent ? "outline" : "primary"} onClick={send} disabled={!!busy || !subject || !body} data-testid="send-email">
                {busy === "send" ? <Loader2 className="animate-spin" /> : <Send />}
                {sent ? "Approve again" : "Approve & send"}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <CardContent className="py-8 text-center">
          <p className="text-[12.5px] text-muted">This lead hasn&apos;t been routed to a reply yet.</p>
          <Button className="mt-3" size="sm" onClick={() => rewrite("initial")} disabled={!!busy}>
            {busy === "initial" ? <Loader2 className="animate-spin" /> : <Sparkles />} Draft a reply
          </Button>
        </CardContent>
      )}
    </Card>
  );
}

function ActionButton({ icon: Icon, label, busy, disabled, onClick }: { icon: LucideIcon; label: string; busy: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} disabled={disabled}>
      {busy ? <Loader2 className="animate-spin" /> : <Icon />}
      {label}
    </Button>
  );
}

/* ---------------------------------------------------------------- enrichment */

function EnrichmentPanel({ lead }: { lead: Lead }) {
  const e = lead.qualification?.enrichment;
  if (!e) return null;
  const rows: Array<[string, string]> = [
    ["Company size", e.companySizeGuess],
    ["Industry", e.industry],
    ["Project", e.projectType],
    ["Budget", e.budgetSignal],
    ["Timeline", e.timelineSignal],
    ["Region", e.region ?? "Unknown"],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Enrichment</CardTitle>
        <span className="num text-[11px] text-subtle">confidence {Math.round(e.confidence * 100)}%</span>
      </CardHeader>
      <dl className="text-[12.5px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex h-8 items-center gap-3 border-b border-border/70 px-3.5">
            <dt className="w-28 shrink-0 text-subtle">{label}</dt>
            <dd className="min-w-0 truncate" title={value}>
              {value}
            </dd>
          </div>
        ))}
        <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-2">
          <dt className="w-28 shrink-0 text-subtle">Intent</dt>
          <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <span className={cn("mr-1 capitalize", e.intent === "high" ? "text-positive" : e.intent === "medium" ? "text-warm" : "text-hot")}>{e.intent}</span>
            {e.intentSignals.map((signal) => (
              <span key={signal} className="num rounded-sm border border-border-strong px-1 text-[10.5px] leading-4 text-muted">
                {signal}
              </span>
            ))}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

/* ---------------------------------------------------------------- raw submission */

function RawSubmission({ lead }: { lead: Lead }) {
  const [showJson, setShowJson] = useState(false);
  const { raw } = lead;
  const fields: Array<[string, string | undefined]> = [
    ["Budget", raw.budget],
    ["Timeline", raw.timeline],
    ["Website", raw.website],
    ["Phone", raw.phone],
  ];
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Submission</CardTitle>
          <SourceBadge source={raw.source} />
        </div>
        <Button variant="ghost" size="xs" onClick={() => setShowJson((v) => !v)}>
          <Code2 /> {showJson ? "Fields" : "JSON"}
        </Button>
      </CardHeader>
      {showJson ? (
        <pre className="num max-h-80 overflow-auto p-3.5 text-[11px] leading-relaxed text-muted scrollbar-thin">{JSON.stringify(raw, null, 2)}</pre>
      ) : (
        <div className="p-3.5">
          <p className="text-[13px] leading-relaxed whitespace-pre-line">{raw.message}</p>
          <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-[12px]">
            {fields.map(([label, value]) => (
              <div key={label} className="min-w-0 bg-surface px-2.5 py-1.5">
                <dt className="text-[11px] text-subtle">{label}</dt>
                <dd className={cn("truncate", !value && "text-subtle")}>{value ?? "Not given"}</dd>
              </div>
            ))}
          </dl>
          {raw.extra && Object.keys(raw.extra).length > 0 && <p className="mt-2 text-[11.5px] text-subtle">{Object.keys(raw.extra).length} extra field(s) kept. See JSON.</p>}
          <p className="num mt-2.5 text-[11px] text-subtle">
            {SOURCE_META[raw.source].label.toLowerCase()} · <LocalDateTime iso={raw.receivedAt} />
          </p>
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- timeline */

function TimelinePanel({ lead }: { lead: Lead }) {
  const [now] = useState(() => Date.now());
  const events = [...lead.timeline].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline</CardTitle>
        <span className="num text-[11px] text-subtle">{events.length} events</span>
      </CardHeader>
      <ol className="py-1.5">
        {events.map((event) => {
          const scheduled = new Date(event.at).getTime() > now;
          return (
            <li key={event.id} className="grid grid-cols-[112px_12px_1fr] gap-2 px-3.5 py-1.5 text-[12.5px]">
              <span className="num whitespace-nowrap pt-px text-[11px] text-subtle"><LocalDateTime iso={event.at} /></span>
              <span className="pt-1.5">
                <span
                  className={cn(
                    "block size-1.5 rounded-full",
                    scheduled ? "border border-subtle" : event.actor === "ai" ? "bg-accent" : event.actor === "user" ? "bg-foreground" : "bg-subtle",
                  )}
                />
              </span>
              <span className="min-w-0">
                <span className="block">
                  {event.title}
                  {scheduled && <span className="ml-1.5 text-[11px] text-subtle">scheduled</span>}
                </span>
                {event.detail && <span className="block truncate text-[11.5px] text-subtle">{event.detail}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
