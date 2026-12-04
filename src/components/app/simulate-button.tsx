"use client";

import { Check, Clock, FlaskConical, Loader2, SkipForward, UserRoundPen } from "lucide-react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { TierChip } from "@/components/lead-badges";
import { Button } from "@/components/ui/button";
import type { WorkflowRun, WorkflowStep } from "@/lib/workflow/types";

export const LEAD_INGESTED_EVENT = "leadloop:lead-ingested";

const STATUS_ICON: Record<WorkflowStep["status"], typeof Check> = {
  done: Check,
  scheduled: Clock,
  skipped: SkipForward,
  pending_review: UserRoundPen,
  error: SkipForward,
};

export function RunToast({ run, onOpen }: { run: WorkflowRun; onOpen: () => void }) {
  const q = run.lead.qualification;
  return (
    <div className="w-[356px] rounded-md border border-border-strong bg-raised shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-border px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="num text-[10.5px] text-subtle">new lead · {run.lead.raw.source.replace("_", " ")}</p>
          <p className="mt-0.5 truncate text-[13px] font-semibold">
            {run.lead.raw.name}
            {run.lead.raw.company ? <span className="font-normal text-muted"> · {run.lead.raw.company}</span> : null}
          </p>
        </div>
        {q && (
          <div className="flex items-center gap-2">
            <TierChip tier={q.tier} />
            <span className="num text-[18px]">{q.score}</span>
          </div>
        )}
      </div>
      <ol className="space-y-1 px-3.5 py-2.5">
        {run.steps.map((step, i) => {
          const Icon = STATUS_ICON[step.status];
          return (
            <motion.li
              key={step.nodeId}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.12 }}
              className="flex items-start gap-2 text-[12px]"
            >
              <Icon className="mt-0.5 size-3 shrink-0 text-positive" />
              <span className="min-w-0">
                <span className="font-medium">{step.label}</span>
                <span className="block truncate text-subtle">{step.message}</span>
              </span>
            </motion.li>
          );
        })}
      </ol>
      <div className="border-t border-border p-2">
        <Button size="sm" variant="outline" className="w-full" onClick={onOpen}>
          Open lead
        </Button>
      </div>
    </div>
  );
}

export function useRunToast() {
  const router = useRouter();
  return (run: WorkflowRun) => {
    window.dispatchEvent(new CustomEvent(LEAD_INGESTED_EVENT, { detail: run.lead.id }));
    router.refresh();
    toast.custom(
      (id) => (
        <RunToast
          run={run}
          onOpen={() => {
            toast.dismiss(id);
            router.push(`/app/leads/${run.lead.id}`);
          }}
        />
      ),
      { duration: 9000 },
    );
  };
}

export function SimulateLeadButton({ variant = "outline", label = "Send test lead" }: { variant?: "outline" | "primary"; label?: string }) {
  const [pending, setPending] = useState(false);
  const showRun = useRunToast();
  const router = useRouter();

  async function simulate() {
    setPending(true);
    try {
      const response = await fetch("/api/simulate", { method: "POST" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Request failed (${response.status})`);
      }
      const { run } = (await response.json()) as { run: WorkflowRun };
      showRun(run);
    } catch (error) {
      toast.error("Couldn't send a test lead", { description: (error as Error).message });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant={variant} size="sm" onClick={simulate} disabled={pending} data-testid="simulate-lead" title="Generate a realistic enquiry and run it through your routing">
      {pending ? <Loader2 className="animate-spin" /> : <FlaskConical />}
      {label}
    </Button>
  );
}
