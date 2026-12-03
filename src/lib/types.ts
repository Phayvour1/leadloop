/**
 * Core domain types for Leadloop.
 * Everything the UI, the AI layer and the workflow engine exchange lives here.
 */

export const LEAD_SOURCES = [
  "website_form",
  "email",
  "csv_import",
  "typeform",
  "zapier",
  "n8n",
  "webhook",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STAGES = ["new", "qualified", "contacted", "meeting", "won", "lost"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const TIERS = ["hot", "warm", "cold"] as const;
export type Tier = (typeof TIERS)[number];

export type Intent = "high" | "medium" | "low";

/** The untouched submission, exactly as it arrived (after field normalisation). */
export interface RawSubmission {
  name: string;
  email: string;
  company?: string;
  website?: string;
  role?: string;
  budget?: string;
  timeline?: string;
  phone?: string;
  message: string;
  source: LeadSource;
  receivedAt: string;
  /** Any extra fields the form sent that we did not map (kept for transparency). */
  extra?: Record<string, string>;
}

export interface Enrichment {
  companySizeGuess: string;
  industry: string;
  intent: Intent;
  intentSignals: string[];
  budgetSignal: string;
  timelineSignal: string;
  projectType: string;
  region?: string;
  confidence: number; // 0..1
}

export interface CriterionScore {
  criterionId: string;
  label: string;
  weight: number;
  /** 0..10 — how well the lead matches this criterion. */
  score: number;
  reason: string;
}

export type NextActionType = "book_call" | "nurture" | "archive";

export interface Qualification {
  score: number; // 0..100
  tier: Tier;
  /** One-line, human-readable reason shown on cards. */
  summary: string;
  criteria: CriterionScore[];
  enrichment: Enrichment;
  nextAction: { type: NextActionType; label: string };
  engine: "claude" | "heuristic";
  model: string;
  qualifiedAt: string;
  latencyMs: number;
}

export interface EmailDraft {
  subject: string;
  body: string;
  generatedBy: "claude" | "template" | "user";
  model?: string;
  version: number;
  updatedAt: string;
  sentAt?: string;
}

export type TimelineKind =
  | "received"
  | "qualified"
  | "email_drafted"
  | "email_sent"
  | "slack_alert"
  | "crm_deal"
  | "sequence"
  | "wait"
  | "meeting_booked"
  | "archived"
  | "stage_changed"
  | "won"
  | "lost";

export interface TimelineEvent {
  id: string;
  at: string;
  kind: TimelineKind;
  title: string;
  detail?: string;
  actor: "ai" | "automation" | "user";
}

export interface Lead {
  id: string;
  raw: RawSubmission;
  stage: LeadStage;
  qualification?: Qualification;
  draft?: EmailDraft;
  timeline: TimelineEvent[];
  /** Seconds from receipt to first automated reply (for insights). */
  firstResponseSeconds?: number;
  dealValue?: number;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ---------- Settings ---------- */

export interface IcpCriterion {
  id: string;
  label: string;
  description: string;
  weight: number; // 0..100, relative
}

export interface IcpProfile {
  businessName: string;
  businessDescription: string;
  offer: string;
  criteria: IcpCriterion[];
  hotThreshold: number;
  warmThreshold: number;
}

export type TonePreset = "warm" | "direct" | "formal" | "playful";

export interface ToneSettings {
  preset: TonePreset;
  notes: string;
  signature: string;
  bookingLink: string;
}

export const INTEGRATION_IDS = [
  "hubspot",
  "pipedrive",
  "gmail",
  "slack",
  "calendly",
  "zapier",
  "n8n",
  "make",
  "typeform",
] as const;
export type IntegrationId = (typeof INTEGRATION_IDS)[number];

export interface Settings {
  icp: IcpProfile;
  tone: ToneSettings;
  integrations: Record<IntegrationId, boolean>;
}
