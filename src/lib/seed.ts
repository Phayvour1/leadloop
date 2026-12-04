import { heuristicQualify, parseBudget } from "@/lib/ai/heuristic";
import { templateDraft } from "@/lib/ai/templates";
import { SAMPLE_SETTINGS, starterSettings } from "@/lib/defaults";
import type { WorkspaceData } from "@/lib/repo/types";
import { DATA_VERSION } from "@/lib/repo/workspace-repository";
import { DEFAULT_WORKFLOW } from "@/lib/workflow/default-workflow";
import { SEED_LEADS, type SeedLead } from "@/lib/seed-data";
import type { Lead, TimelineEvent } from "@/lib/types";

/** Small deterministic PRNG (mulberry32) so seeded data is stable across runs. */
function prng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAGE_ORDER = ["new", "qualified", "contacted", "meeting", "won"] as const;

function reached(stage: Lead["stage"], target: (typeof STAGE_ORDER)[number]) {
  if (stage === "lost") return target === "new" || target === "qualified" || target === "contacted";
  return STAGE_ORDER.indexOf(stage as (typeof STAGE_ORDER)[number]) >= STAGE_ORDER.indexOf(target);
}

function buildLead(seed: SeedLead, index: number, now: number): Lead {
  const random = prng(index + 7);
  const receivedAt = new Date(now - seed.hoursAgo * 3_600_000);
  const at = (minutes: number) => new Date(receivedAt.getTime() + minutes * 60_000).toISOString();

  const raw = {
    name: seed.name,
    email: seed.email,
    company: seed.company,
    role: seed.role,
    website: seed.website,
    budget: seed.budget,
    timeline: seed.timeline,
    message: seed.message,
    source: seed.source,
    receivedAt: receivedAt.toISOString(),
  };

  const qualification = {
    ...heuristicQualify(raw, SAMPLE_SETTINGS.icp),
    qualifiedAt: at(0.3),
    latencyMs: 900 + Math.round(random() * 2200),
  };
  const isNew = seed.stage === "new";

  const lead: Lead = {
    id: `lead_${(index + 1).toString().padStart(3, "0")}`,
    raw,
    stage: seed.stage,
    qualification,
    timeline: [],
    createdAt: raw.receivedAt,
    updatedAt: raw.receivedAt,
  };

  const events: Omit<TimelineEvent, "id">[] = [
    {
      at: raw.receivedAt,
      kind: "received",
      title: `Received via ${seed.source.replace("_", " ")}`,
      detail: seed.company ?? seed.email,
      actor: "automation",
    },
    {
      at: at(0.3),
      kind: "qualified",
      title: `Scored ${qualification.score} · ${qualification.tier}`,
      detail: qualification.summary,
      actor: "ai",
    },
  ];

  if (!isNew) {
    lead.draft = { ...templateDraft(lead, SAMPLE_SETTINGS), updatedAt: at(0.5) };
    events.push({ at: at(0.5), kind: "email_drafted", title: "Reply drafted", detail: lead.draft.subject, actor: "ai" });

    if (qualification.tier === "hot") {
      events.push({ at: at(0.6), kind: "slack_alert", title: "Slack alert for #sales-hot", actor: "automation" });
    }
  }

  const contacted = reached(seed.stage, "contacted") && !isNew && seed.stage !== "qualified";
  if (contacted && lead.draft) {
    const responseMinutes = qualification.tier === "hot" ? 4 + random() * 40 : 0.8 + random() * 1.5;
    lead.firstResponseSeconds = Math.round(responseMinutes * 60);
    lead.draft.sentAt = at(responseMinutes);
    events.push({
      at: at(responseMinutes),
      kind: "email_sent",
      title: qualification.tier === "hot" ? "Reply approved" : "Auto-reply marked sent",
      detail: lead.draft.subject,
      actor: qualification.tier === "hot" ? "user" : "automation",
    });
    if (qualification.tier === "warm") {
      events.push({ at: at(responseMinutes + 1), kind: "sequence", title: "Added to “Warm nurture” sequence", detail: "3 emails over 14 days", actor: "automation" });
    }
  }

  if (seed.stage === "lost" && qualification.tier === "cold") {
    lead.archived = true;
    events.push({ at: at(1.2), kind: "archived", title: "Auto-archived", detail: "Below warm threshold", actor: "automation" });
  }

  const budget = parseBudget(`${seed.budget ?? ""} ${seed.message}`);
  if (reached(seed.stage, "meeting") || seed.stage === "won") {
    lead.dealValue = budget ?? 15000;
    events.push({ at: at(60 * (2 + random() * 20)), kind: "crm_deal", title: "Deal logged for HubSpot", detail: `Discovery · $${Math.round(lead.dealValue / 1000)}k`, actor: "automation" });
    events.push({ at: at(60 * (24 + random() * 24)), kind: "meeting_booked", title: "Discovery call booked via Calendly", actor: "automation" });
  }
  if (seed.stage === "won") {
    events.push({ at: at(60 * (24 * 6 + random() * 48)), kind: "won", title: "Marked as won", detail: "Proposal signed", actor: "user" });
  }
  if (seed.stage === "lost" && !lead.archived) {
    events.push({ at: at(60 * 30), kind: "lost", title: "Marked as lost", detail: "Not a fit after reply", actor: "user" });
  }

  lead.timeline = events
    .filter((e) => new Date(e.at).getTime() <= now)
    .map((e, i) => ({ ...e, id: `${lead.id}_ev${i}` }));
  lead.updatedAt = lead.timeline.at(-1)?.at ?? lead.createdAt;
  return lead;
}

/** Build the sample dataset relative to `now`. */
export function buildSeedLeads(now: number = Date.now()): Lead[] {
  return SEED_LEADS.map((seed, index) => buildLead(seed, index, now));
}

/* ---------- workspace starting states ---------- */


/** A visitor's private copy of the sample agency: 40 leads, its scoring profile and routing. */
export function sampleWorkspaceData(now: number = Date.now()): WorkspaceData {
  return {
    version: DATA_VERSION,
    leads: buildSeedLeads(now),
    settings: structuredClone(SAMPLE_SETTINGS),
    workflow: { ...structuredClone(DEFAULT_WORKFLOW), updatedAt: new Date(now).toISOString() },
  };
}

/** A new account: no leads, a starter profile in the company's name, the default routing. */
export function starterWorkspaceData(company?: string): WorkspaceData {
  return {
    version: DATA_VERSION,
    leads: [],
    settings: starterSettings(company),
    workflow: { ...structuredClone(DEFAULT_WORKFLOW), updatedAt: new Date().toISOString() },
  };
}
