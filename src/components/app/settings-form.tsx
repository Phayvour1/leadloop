"use client";

import { Check, Copy, Loader2, Mail, Plus, RotateCcw, Save, Trash2, Webhook } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { INTEGRATION_META } from "@/lib/constants";
import { INTEGRATION_IDS, type IcpCriterion, type Settings, type TonePreset } from "@/lib/types";
import { cn, createId } from "@/lib/utils";

const TONES: Array<{ id: TonePreset; label: string; sample: string }> = [
  { id: "warm", label: "Warm", sample: "Thanks so much for getting in touch!" },
  { id: "direct", label: "Direct", sample: "Thanks for the note." },
  { id: "formal", label: "Formal", sample: "Thank you for your enquiry." },
  { id: "playful", label: "Playful", sample: "You had us at ‘redesign’." },
];

// Categorical series colours in fixed order (identity per criterion, never cycled past 6).
const WEIGHT_COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--series-${n})`);

export function SettingsForm({ initialSettings, webhookUrl }: { initialSettings: Settings; webhookUrl: string }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const dirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(initialSettings), [settings, initialSettings]);
  const { icp, tone, integrations } = settings;
  const totalWeight = icp.criteria.reduce((s, c) => s + c.weight, 0) || 1;

  function setIcp(patch: Partial<Settings["icp"]>) {
    setSettings((s) => ({ ...s, icp: { ...s.icp, ...patch } }));
  }
  function setCriterion(id: string, patch: Partial<IcpCriterion>) {
    setIcp({ criteria: icp.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  }
  function setTone(patch: Partial<Settings["tone"]>) {
    setSettings((s) => ({ ...s, tone: { ...s.tone, ...patch } }));
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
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

  async function resetDemo() {
    const response = await fetch("/api/reset", { method: "POST" });
    if (response.ok) {
      toast.success("Demo data restored", { description: "40 seeded leads, default ICP and workflow." });
      router.refresh();
    } else {
      toast.error("Couldn't reset demo data");
    }
  }

  return (
    <div className="px-5 py-5 lg:px-8">
      <div className="sticky top-0 z-20 -mx-5 mb-5 flex items-center gap-3 border-b border-border bg-background/85 px-5 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <p className="text-[13px] text-muted">{dirty ? "You have unsaved changes." : "All changes saved."}</p>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setSettings(initialSettings)} disabled={!dirty}>
            Discard
          </Button>
          <Button size="sm" onClick={save} disabled={!dirty || saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} Save settings
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        {/* ICP */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Ideal customer profile</CardTitle>
              <CardDescription className="mt-1">The AI scores every lead 0–10 per criterion; weights decide how much each one counts.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="biz-name">Business name</Label>
                <Input id="biz-name" value={icp.businessName} onChange={(e) => setIcp({ businessName: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="biz-offer">Offer & pricing</Label>
                <Input id="biz-offer" value={icp.offer} onChange={(e) => setIcp({ offer: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="biz-desc">What you do</Label>
                <Textarea id="biz-desc" rows={2} value={icp.businessDescription} onChange={(e) => setIcp({ businessDescription: e.target.value })} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Weight distribution</Label>
                <span className="font-mono text-[11px] text-subtle">normalised to 100%</span>
              </div>
              <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full">
                {icp.criteria.map((c, i) => (
                  <div
                    key={c.id}
                    title={`${c.label}: ${Math.round((c.weight / totalWeight) * 100)}%`}
                    className="h-full transition-all first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${(c.weight / totalWeight) * 100}%`, background: WEIGHT_COLORS[i % WEIGHT_COLORS.length] }}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
                {icp.criteria.map((c, i) => (
                  <span key={c.id} className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-sm" style={{ background: WEIGHT_COLORS[i % WEIGHT_COLORS.length] }} />
                    {c.label} <span className="font-mono text-foreground">{Math.round((c.weight / totalWeight) * 100)}%</span>
                  </span>
                ))}
              </div>
            </div>

            <ul className="space-y-2.5">
              {icp.criteria.map((c) => (
                <li key={c.id} className="rounded-xl border border-border bg-background p-3.5">
                  <div className="flex items-center gap-2">
                    <Input value={c.label} onChange={(e) => setCriterion(c.id, { label: e.target.value })} className="h-8 max-w-[220px] font-medium" aria-label="Criterion name" />
                    <div className="ml-auto flex w-48 items-center gap-3">
                      <Slider value={[c.weight]} min={0} max={50} step={1} onValueChange={([v]) => setCriterion(c.id, { weight: v })} aria-label={`${c.label} weight`} />
                      <span className="w-6 text-right font-mono text-[12px] tabular-nums">{c.weight}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${c.label}`}
                      disabled={icp.criteria.length <= 1}
                      onClick={() => setIcp({ criteria: icp.criteria.filter((x) => x.id !== c.id) })}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Textarea
                    rows={1}
                    value={c.description}
                    onChange={(e) => setCriterion(c.id, { description: e.target.value })}
                    className="mt-2 min-h-0 resize-none border-transparent bg-transparent px-0 py-0 text-[13px] text-muted focus:ring-0"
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

            <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Hot at or above · {icp.hotThreshold}</Label>
                <Slider value={[icp.hotThreshold]} min={icp.warmThreshold + 1} max={100} onValueChange={([v]) => setIcp({ hotThreshold: v })} />
              </div>
              <div className="space-y-2">
                <Label>Warm at or above · {icp.warmThreshold}</Label>
                <Slider value={[icp.warmThreshold]} min={0} max={icp.hotThreshold - 1} onValueChange={([v]) => setIcp({ warmThreshold: v })} />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          {/* Tone */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Tone of voice</CardTitle>
                <CardDescription className="mt-1">How AI-drafted replies should sound.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2 2xl:grid-cols-4">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTone({ preset: t.id })}
                    className={cn(
                      "rounded-xl border p-2.5 text-left transition",
                      tone.preset === t.id ? "border-ink bg-ink text-ink-foreground" : "border-border bg-background hover:border-border-strong",
                    )}
                    aria-pressed={tone.preset === t.id}
                  >
                    <span className="block text-[13px] font-semibold">{t.label}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug opacity-70">“{t.sample}”</span>
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tone-notes">Style notes for the AI</Label>
                <Textarea id="tone-notes" rows={3} value={tone.notes} onChange={(e) => setTone({ notes: e.target.value })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tone-sig">Signature</Label>
                  <Textarea id="tone-sig" rows={3} value={tone.signature} onChange={(e) => setTone({ signature: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tone-link">Booking link</Label>
                  <Input id="tone-link" value={tone.bookingLink} onChange={(e) => setTone({ bookingLink: e.target.value })} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inbox & webhook */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Inbox & webhook</CardTitle>
                <CardDescription className="mt-1">Send leads in from any form or automation tool.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <CopyField icon={Webhook} label="Webhook URL (POST JSON)" value={webhookUrl} testId="webhook-url" />
              <CopyField icon={Mail} label="Forwarding inbox (stub)" value="leads+northwind@inbound.leadloop.example" />
              <div className="rounded-xl border border-border bg-background p-3 font-mono text-[11.5px] leading-relaxed text-muted">
                <p className="mb-1 font-sans text-[12px] font-medium text-foreground">Accepted fields</p>
                name, email, company, website, role, budget, timeline, phone, message, source
                <p className="mt-1 font-sans text-[12px]">
                  Aliases like <code>full_name</code>, <code>first_name</code>/<code>last_name</code>, <code>work_email</code>, <code>project_details</code> are mapped automatically. Set <code>LEADLOOP_WEBHOOK_SECRET</code> to require an <code>x-leadloop-secret</code> header.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={resetDemo}>
                <RotateCcw /> Reset demo data
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Integrations */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Integrations</CardTitle>
              <CardDescription className="mt-1">
                Documented stubs: toggles decide which simulated actions the workflow runs and logs. See the README for wiring the real APIs.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {INTEGRATION_IDS.map((id) => {
                const meta = INTEGRATION_META[id];
                const on = integrations[id];
                return (
                  <div key={id} className={cn("flex items-start gap-3 rounded-xl border p-3.5 transition", on ? "border-border-strong bg-background" : "border-border bg-surface")}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface font-display text-[15px] font-bold">
                      {meta.name.slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold">{meta.name}</p>
                        <span className="rounded bg-surface-2 px-1.5 text-[10.5px] text-muted">{meta.category}</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{meta.description}</p>
                      <p className={cn("mt-1.5 flex items-center gap-1 text-[11.5px] font-medium", on ? "text-moss" : "text-subtle")}>
                        {on ? <Check className="size-3" /> : null}
                        {on ? "Connected (simulated)" : "Not connected"}
                      </p>
                    </div>
                    <Switch
                      checked={on}
                      onCheckedChange={(checked) => setSettings((s) => ({ ...s, integrations: { ...s.integrations, [id]: checked } }))}
                      aria-label={`Toggle ${meta.name}`}
                    />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function CopyField({ icon: Icon, label, value, testId }: { icon: typeof Mail; label: string; value: string; testId?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard unavailable — select and copy manually.");
    }
  }
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5">
        <Icon className="size-3.5 text-moss" /> {label}
      </Label>
      <div className="flex gap-2">
        <Input readOnly value={value} className="font-mono text-[12.5px]" onFocus={(e) => e.currentTarget.select()} data-testid={testId} />
        <Button variant="outline" size="icon" onClick={copy} aria-label={`Copy ${label}`}>
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
    </div>
  );
}
