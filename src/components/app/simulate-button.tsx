"use client";

import { Check, Clock, Loader2, Plus, SkipForward, UserRoundPen } from "lucide-react";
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

function RunToast({ run, onOpen }: { run: WorkflowRun; onOpen: () => void }) {
  const q = run.lead.qualification;
  return (
    <div className="w-[360px] rounded-xl border border-border bg-surface p-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-subtle">New lead · {run.lead.raw.source.replace("_", " ")}</p>
          <p className="mt-0.5 truncate text-sm font-semibold">
            {run.lead.raw.name}
            {run.lead.raw.company ? ` · ${run.lead.raw.company}` : ""}
          </p>
        </div>
        {q && (
          <div className="flex items-center gap-2">
            <TierChip tier={q.tier} />
            <span className="font-display text-xl font-semibold tabular-nums">{q.score}</span>
          </div>
        )}
      </div>
      <ol className="mt-3 space-y-1.5">
        {run.steps.map((step, i) => {
          const Icon = STATUS_ICON[step.status];
          return (
            <motion.li
              key={step.nodeId}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.18 }}
              className="flex items-start gap-2 text-[12.5px]"
            >
              <Icon className="mt-0.5 size-3.5 shrink-0 text-moss" />
              <span className="min-w-0">
                <span className="font-medium">{step.label}</span>
                <span className="block truncate text-muted">{step.message}</span>
              </span>
            </motion.li>
          );
        })}
      </ol>
      <Button size="sm" variant="outline" className="mt-3 w-full" onClick={onOpen}>
        Open lead
      </Button>
    </div>
  );
}

export function SimulateLeadButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function simulate() {
    setPending(true);
    try {
      const response = await fetch("/api/simulate", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Request failed (${response.status})`);
      }
      const { run } = (await response.json()) as { run: WorkflowRun };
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
    } catch (error) {
      toast.error("Couldn't simulate a lead", { description: (error as Error).message });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="lime" size={compact ? "sm" : "md"} onClick={simulate} disabled={pending} data-testid="simulate-lead">
      {pending ? <Loader2 className="animate-spin" /> : <Plus />}
      {compact ? "Simulate" : "Simulate incoming lead"}
    </Button>
  );
}
