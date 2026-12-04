import "server-only";

import { draftReply, qualifyLead } from "@/lib/ai";
import { tierFor } from "@/lib/ai/heuristic";
import type { Lead, Settings, TimelineEvent } from "@/lib/types";
import { createId } from "@/lib/utils";
import type {
  ActionConfig,
  WorkflowEdge,
  WorkflowGraph,
  WorkflowNode,
  WorkflowRun,
  WorkflowStep,
} from "./types";

/**
 * Server-side workflow executor.
 *
 * Walks the graph from the trigger node, executing each node against the lead.
 * Branch nodes pick an outgoing edge by tier. Wait nodes don't block the request:
 * they push later steps into the future and mark them "scheduled" (a production
 * build would enqueue them on a job queue such as Inngest, QStash or BullMQ).
 */

const MAX_STEPS = 50;

interface ExecuteOptions {
  settings: Settings;
}

export async function executeWorkflow(
  graph: WorkflowGraph,
  input: Lead,
  { settings }: ExecuteOptions,
): Promise<WorkflowRun> {
  const runStart = Date.now();
  let lead = structuredClone(input);
  const steps: WorkflowStep[] = [];
  const nodesById = new Map(graph.nodes.map((n) => [n.id, n]));
  const outgoing = (nodeId: string) => graph.edges.filter((e) => e.source === nodeId);

  const trigger = graph.nodes.find((n) => n.config.kind === "trigger");
  if (!trigger) throw new Error("Workflow has no trigger node");

  let offsetMinutes = 0;
  let current: WorkflowNode | undefined = trigger;
  let viaEdge: WorkflowEdge | undefined;
  const visited = new Set<string>();

  const addEvent = (event: Omit<TimelineEvent, "id" | "at">) => {
    lead.timeline.push({
      ...event,
      id: createId("ev_"),
      at: new Date(Date.now() + offsetMinutes * 60_000).toISOString(),
    });
  };

  while (current && steps.length < MAX_STEPS) {
    if (visited.has(current.id)) break; // guard against cycles drawn in the editor
    visited.add(current.id);

    const stepStart = Date.now();
    const deferred = offsetMinutes > 0;
    const config = current.config;
    let status: WorkflowStep["status"] = deferred ? "scheduled" : "done";
    let message = "";
    let nextEdge: WorkflowEdge | undefined = outgoing(current.id)[0];

    switch (config.kind) {
      case "trigger": {
        message = `Lead received from ${lead.raw.source.replace("_", " ")}: ${lead.raw.name}${lead.raw.company ? `, ${lead.raw.company}` : ""}`;
        break;
      }
      case "qualify": {
        const qualification = await qualifyLead(lead.raw, settings.icp, { engine: config.engine });
        lead.qualification = qualification;
        lead.stage = "qualified";
        message = `Scored ${qualification.score}/100 (${qualification.tier}) via ${qualification.engine === "claude" ? qualification.model : "rules engine"}. ${qualification.summary}`;
        addEvent({ kind: "qualified", title: `Scored ${qualification.score} · ${qualification.tier}`, detail: qualification.summary, actor: "ai" });
        break;
      }
      case "branch": {
        const score = lead.qualification?.score ?? 0;
        const tier = tierFor(score, { hotThreshold: config.hotThreshold, warmThreshold: config.warmThreshold });
        if (lead.qualification) lead.qualification.tier = tier;
        nextEdge = outgoing(current.id).find((e) => e.sourceHandle === tier);
        message = nextEdge
          ? `Score ${score} → ${tier} path (hot ≥ ${config.hotThreshold}, warm ≥ ${config.warmThreshold})`
          : `Score ${score} → ${tier}, but no ${tier} path is connected`;
        if (!nextEdge) status = "skipped";
        break;
      }
      case "wait": {
        offsetMinutes += config.days * 24 * 60;
        status = "scheduled";
        message = `Pausing ${config.days} day${config.days === 1 ? "" : "s"}. Later steps are scheduled.`;
        addEvent({ kind: "wait", title: `Waiting ${config.days} days`, actor: "automation" });
        break;
      }
      case "action": {
        const result = await runAction(config, lead, settings, deferred);
        lead = result.lead;
        status = result.status ?? status;
        message = result.message;
        if (result.event) addEvent(result.event);
        break;
      }
    }

    steps.push({
      nodeId: current.id,
      edgeId: viaEdge?.id,
      kind: config.kind,
      label: config.label,
      status,
      message,
      offsetMinutes,
      durationMs: Date.now() - stepStart,
    });

    viaEdge = nextEdge;
    current = nextEdge ? nodesById.get(nextEdge.target) : undefined;
  }

  if (lead.draft?.sentAt && lead.firstResponseSeconds === undefined) {
    lead.firstResponseSeconds = Math.max(1, Math.round((Date.now() - runStart) / 1000));
  }

  return {
    id: createId("run_"),
    workflowId: graph.id,
    leadId: lead.id,
    startedAt: new Date(runStart).toISOString(),
    steps,
    lead,
  };
}

interface ActionResult {
  lead: Lead;
  message: string;
  status?: WorkflowStep["status"];
  event?: Omit<TimelineEvent, "id" | "at">;
}

async function runAction(config: ActionConfig, lead: Lead, settings: Settings, deferred: boolean): Promise<ActionResult> {
  const { integrations } = settings;
  const scheduledPrefix = deferred ? "Scheduled: " : "";

  switch (config.action) {
    case "send_email": {
      const draft = await draftReply(lead, settings, "initial", lead.draft);
      lead.draft = draft;
      const via = integrations.gmail ? "Gmail" : "the built-in mailer";
      if (config.mode === "review") {
        return {
          lead,
          status: "pending_review",
          message: `Draft “${draft.subject}” ready for human review`,
          event: { kind: "email_drafted", title: "Reply drafted, awaiting approval", detail: draft.subject, actor: "ai" },
        };
      }
      if (!deferred) {
        lead.draft = { ...draft, sentAt: new Date().toISOString() };
        lead.stage = lead.stage === "qualified" || lead.stage === "new" ? "contacted" : lead.stage;
      }
      return {
        lead,
        message: `${scheduledPrefix}Reply “${draft.subject}” marked sent via ${via}. Delivery is in preview.`,
        event: { kind: "email_sent", title: `${scheduledPrefix}Auto-reply marked sent`, detail: draft.subject, actor: "automation" },
      };
    }
    case "slack_alert": {
      if (!integrations.slack) return { lead, status: "skipped", message: "Slack not enabled, skipped" };
      const q = lead.qualification;
      return {
        lead,
        message: `Alert for ${config.target ?? "#sales"} logged: ${lead.raw.name} (${lead.raw.company ?? "no company"}) scored ${q?.score ?? "?"}. Slack delivery is in preview.`,
        event: { kind: "slack_alert", title: `Slack alert for ${config.target ?? "#sales"}`, detail: q?.summary, actor: "automation" },
      };
    }
    case "create_crm_deal": {
      const crm = integrations.hubspot ? "HubSpot" : integrations.pipedrive ? "Pipedrive" : null;
      if (!crm) return { lead, status: "skipped", message: "No CRM enabled, skipped" };
      return {
        lead,
        message: `${scheduledPrefix}Deal logged for ${crm}, ${config.target ?? "Discovery stage"}. CRM sync is in preview.`,
        event: { kind: "crm_deal", title: `${scheduledPrefix}Deal logged for ${crm}`, detail: config.target, actor: "automation" },
      };
    }
    case "add_to_sequence": {
      return {
        lead,
        message: `${scheduledPrefix}Enrolled in “${config.target ?? "Nurture"}”`,
        event: { kind: "sequence", title: `${scheduledPrefix}Added to “${config.target ?? "Nurture"}”`, actor: "automation" },
      };
    }
    case "book_call": {
      return {
        lead,
        message: `${scheduledPrefix}Booking link ${settings.tone.bookingLink} attached`,
        event: { kind: "meeting_booked", title: `${scheduledPrefix}Booking link sent`, actor: "automation" },
      };
    }
    case "archive": {
      if (!deferred) {
        lead.archived = true;
        lead.stage = "lost";
      }
      return {
        lead,
        message: `${scheduledPrefix}Archived: below the warm threshold`,
        event: { kind: "archived", title: `${scheduledPrefix}Auto-archived`, detail: "Below warm threshold", actor: "automation" },
      };
    }
  }
}
