"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { PreviewTag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { INTEGRATION_META } from "@/lib/constants";
import { INTEGRATION_IDS, type IcpCriterion, type Settings, type TonePreset } from "@/lib/types";
import { cn, createId } from "@/lib/utils";
import { CopyField } from "./copy-field";

const TONES: Array<{ id: TonePreset; label: string; sample: string }> = [
  { id: "warm", label: "Warm", sample: "Thanks so much for getting in touch!" },
  { id: "direct", label: "Direct", sample: "Thanks for the note." },
  { id: "formal", label: "Formal", sample: "Thank you for your enquiry." },
  { id: "playful", label: "Playful", sample: "This made our morning!" },
];

/** Tools Leadloop acts on. Inbound tools (Zapier, n8n, Make, Typeform) just post to the inbound URL. */
const OUTBOUND = INTEGRATION_IDS.filter((id) => ["hubspot", "pipedrive", "gmail", "slack", "calendly"].includes(id));

const WEIGHT_COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--series-${n})`);

function Field({ label, children, className }: { label: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("space-y-1", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

export function SettingsForm({ initialSettings, inboundUrl }: { initialSettings: Settings; inboundUrl: string }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const dirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(initialSettings), [settings, initialSettings]);
  const { icp, tone, integrations } = settings;
  const totalWeight = icp.criteria.reduce((s, c) => s + c.weight, 0) || 1;

  const setIcp = (patch: Partial<Settings["icp"]>) => setSettings((s) => ({ ...s, icp: { ...s.icp, ...patch } }));
  const setCriterion = (id: string, patch: Partial<IcpCriterion>) => setIcp({ criteria: icp.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const setTone = (patch: Partial<Settings["tone"]>) => setSettings((s) => ({ ...s, tone: { ...s.tone, ...patch } }));

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { details?: Array<{ path: string; message: string }> };
        throw new Error(body.details?.[0] ? `${body.details[0].path}: ${body.details[0].message}` : `HTTP ${response.status}`);
      }
      toast.success("Settings saved", { description: "New leads are scored with the updated profile." });
      router.refresh();
    } catch (error) {
      toast.error("Couldn't save settings", { description: (error as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex-1">
      <div className="sticky top-0 z-20 flex h-10 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:px-5">
        <p className={cn("text-[12px]", dirty ? "text-warm" : "text-subtle")}>{dirty ? "Unsaved changes" : "All changes saved"}</p>
        <div className="ml-auto flex gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => setSettings(initialSettings)} disabled={!dirty}>
            Discard
          </Button>
          <Button size="sm" onClick={save} disabled={!dirty || saving} data-testid="save-settings">
            {saving && <Loader2 className="animate-spin" />} Save
          </Button>
        </div>
      </div>

      <div className="grid gap-3 p-3 lg:p-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Scoring profile</CardTitle>
              <CardDescription>Each lead is scored 0 to 10 per criterion; weights decide how much each counts.</CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-4 p-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Business name">{(id) => <Input id={id} value={icp.businessName} onChange={(e) => setIcp({ businessName: e.target.value })} />}</Field>
              <Field label="Offer and entry price">{(id) => <Input id={id} value={icp.offer} onChange={(e) => setIcp({ offer: e.target.value })} />}</Field>
              <Field label="What you do" className="sm:col-span-2">
                {(id) => <Textarea id={id} rows={2} value={icp.businessDescription} onChange={(e) => setIcp({ businessDescription: e.target.value })} />}
              </Field>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-muted">Weight split</span>
                <span className="num text-[11px] text-subtle">normalised to 100</span>
              </div>
              <div className="mt-1.5 flex h-1.5 gap-px overflow-hidden rounded-full">
                {icp.criteria.map((c, i) => (
                  <div key={c.id} title={`${c.label}: ${Math.round((c.weight / totalWeight) * 100)}%`} className="h-full transition-all" style={{ width: `${(c.weight / totalWeight) * 100}%`, background: WEIGHT_COLORS[i % 6] }} />
                ))}
              </div>
            </div>

            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
              {icp.criteria.map((c, i) => (
                <li key={c.id} className="bg-surface-2/40 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: WEIGHT_COLORS[i % 6] }} />
                    <Input value={c.label} onChange={(e) => setCriterion(c.id, { label: e.target.value })} className="h-7 max-w-[200px] font-medium" aria-label="Criterion name" />
                    <div className="ml-auto flex w-40 items-center gap-2.5 sm:w-48">
                      <Slider value={[c.weight]} min={0} max={50} step={1} onValueChange={([v]) => setCriterion(c.id, { weight: v })} aria-label={`${c.label} weight`} />
                      <span className="num w-5 text-right text-[12px]">{c.weight}</span>
                    </div>
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${c.label}`} disabled={icp.criteria.length <= 1} onClick={() => setIcp({ criteria: icp.criteria.filter((x) => x.id !== c.id) })}>
                      <Trash2 />
                    </Button>
                  </div>
                  <Textarea
                    rows={1}
                    value={c.description}
                    onChange={(e) => setCriterion(c.id, { description: e.target.value })}
                    className="mt-1.5 min-h-0 resize-none border-transparent bg-transparent px-0 py-0 pl-4 text-[12.5px] text-muted hover:border-transparent focus:ring-0"
                    aria-label={`${c.label} description`}
                  />
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              size="sm"
              disabled={icp.criteria.length >= 6}
              onClick={() => setIcp({ criteria: [...icp.criteria, { id: createId("c_"), label: "New criterion", description: "Describe what a good fit looks like.", weight: 10 }] })}
            >
              <Plus /> Add criterion
            </Button>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="flex justify-between text-[12px] text-muted">
                  Hot at or above <span className="num text-foreground">{icp.hotThreshold}</span>
                </p>
                <Slider value={[icp.hotThreshold]} min={icp.warmThreshold + 1} max={100} onValueChange={([v]) => setIcp({ hotThreshold: v })} aria-label="Hot threshold" />
              </div>
              <div className="space-y-2">
                <p className="flex justify-between text-[12px] text-muted">
                  Warm at or above <span className="num text-foreground">{icp.warmThreshold}</span>
                </p>
                <Slider value={[icp.warmThreshold]} min={0} max={icp.hotThreshold - 1} onValueChange={([v]) => setIcp({ warmThreshold: v })} aria-label="Warm threshold" />
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Inbound URL</CardTitle>
                <CardDescription>POST JSON or a plain form. The key routes leads to this workspace only.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-2.5 p-3.5">
              <CopyField value={inboundUrl} label="inbound URL" className="h-8" testId="inbound-url" />
              <p className="text-[12px] leading-relaxed text-subtle">
                Fields: <span className="num text-muted">name, email, company, website, role, budget, timeline, phone, message, source</span>. Common aliases such as{" "}
                <span className="num text-muted">full_name</span>, <span className="num text-muted">work_email</span> and{" "}
                <span className="num text-muted">project_details</span> are mapped for you. Zapier, n8n, Make and Typeform webhooks work with it as-is. Treat the URL like a password.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Reply tone</CardTitle>
                <CardDescription>How drafted replies should sound.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3 p-3.5">
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4" role="group" aria-label="Tone preset">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTone({ preset: t.id })}
                    className={cn("px-2.5 py-2 text-left transition-colors", tone.preset === t.id ? "bg-surface-3" : "bg-surface hover:bg-surface-2")}
                    aria-pressed={tone.preset === t.id}
                  >
                    <span className={cn("block text-[12.5px] font-medium", tone.preset === t.id && "text-accent-ink")}>{t.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-subtle">{t.sample}</span>
                  </button>
                ))}
              </div>
              <Field label="Style notes">{(id) => <Textarea id={id} rows={3} value={tone.notes} onChange={(e) => setTone({ notes: e.target.value })} />}</Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Signature">{(id) => <Textarea id={id} rows={2} value={tone.signature} onChange={(e) => setTone({ signature: e.target.value })} />}</Field>
                <Field label="Booking link">{(id) => <Input id={id} value={tone.bookingLink} placeholder="https://cal.com/you/intro" onChange={(e) => setTone({ bookingLink: e.target.value })} />}</Field>
              </div>
            </div>
          </Card>
        </div>

        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                Integrations <PreviewTag />
              </CardTitle>
              <CardDescription>Switched on, routing logs the action on the lead&apos;s timeline. Delivery to the tool itself isn&apos;t live yet.</CardDescription>
            </div>
          </CardHeader>
          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-5">
            {OUTBOUND.map((id) => {
              const meta = INTEGRATION_META[id];
              const on = integrations[id];
              return (
                <div key={id} className="flex items-start gap-3 bg-surface px-3.5 py-3">
                  <span className="num grid size-7 shrink-0 place-items-center rounded-md border border-border-strong bg-surface-2 text-[11px]">{meta.name.slice(0, 2)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">
                      {meta.name} <span className="ml-1 text-[11px] font-normal text-subtle">{meta.category}</span>
                    </p>
                    <p className="mt-0.5 text-[12px] leading-snug text-subtle">{meta.description}</p>
                  </div>
                  <Switch checked={on} onCheckedChange={(checked) => setSettings((s) => ({ ...s, integrations: { ...s.integrations, [id]: checked } }))} aria-label={`Use ${meta.name} in routing`} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
