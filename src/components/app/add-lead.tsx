"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { SOURCE_META } from "@/lib/constants";
import { LEAD_SOURCES } from "@/lib/types";
import type { WorkflowRun } from "@/lib/workflow/types";
import { useRunToast } from "./simulate-button";

function Field({ label, name, type = "text", required, placeholder }: { label: string; name: string; type?: string; required?: boolean; placeholder?: string }) {
  const id = useId();
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-subtle"> *</span>}
      </Label>
      <Input id={id} name={name} type={type} required={required} placeholder={placeholder} />
    </div>
  );
}

/** Log an enquiry that came in by phone, DM or a form Leadloop isn't connected to. */
export function AddLeadButton({ variant = "primary" }: { variant?: "primary" | "outline" }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const showRun = useRunToast();
  const router = useRouter();
  const messageId = useId();
  const sourceId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await response.json().catch(() => ({}))) as { run?: WorkflowRun; error?: string; details?: Array<{ path: string; message: string }> };
      if (response.status === 401) return router.push("/login");
      if (!response.ok || !body.run) throw new Error(body.details?.[0] ? `${body.details[0].path}: ${body.details[0].message}` : (body.error ?? `Request failed (${response.status})`));
      setOpen(false);
      showRun(body.run);
    } catch (e) {
      setError((e as Error).message);
      toast.error("Couldn't add the lead");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant={variant} size="sm" onClick={() => setOpen(true)} data-testid="add-lead">
        <Plus /> Add lead
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={submit} role="dialog" aria-modal="true" aria-label="Add lead" className="w-full max-w-[520px] rounded-lg border border-border-strong bg-raised shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <p className="text-[13.5px] font-semibold">Add lead</p>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid size-6 place-items-center rounded-sm text-subtle hover:bg-surface-3 hover:text-foreground">
                <X className="size-3.5" />
              </button>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Name" name="name" required />
              <Field label="Email" name="email" type="email" required />
              <Field label="Company" name="company" />
              <Field label="Role" name="role" />
              <Field label="Budget" name="budget" placeholder="$20k" />
              <Field label="Timeline" name="timeline" placeholder="Next 6 weeks" />
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor={messageId}>
                  What they asked for <span className="text-subtle">*</span>
                </Label>
                <Textarea id={messageId} name="message" required rows={4} placeholder="Paste the enquiry as they wrote it." />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor={sourceId}>Source</Label>
                <Select id={sourceId} name="source" defaultValue="email">
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {SOURCE_META[s].label}
                    </option>
                  ))}
                </Select>
              </div>
              {error && (
                <p role="alert" className="rounded-md border border-hot/25 bg-hot/10 px-3 py-2 text-[12.5px] text-hot sm:col-span-2">
                  {error}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
              <p className="text-[11.5px] text-subtle">It runs through your routing like any inbound lead.</p>
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : null} Add and score
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
