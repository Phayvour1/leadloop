import { z } from "zod";

import { LEAD_SOURCES, LEAD_STAGES, TIERS, type RawSubmission } from "@/lib/types";

/** Hard cap on incoming request bodies (bytes). */
export const MAX_BODY_BYTES = 16 * 1024;

const str = (max: number) => z.string().trim().max(max);

/**
 * Canonical webhook payload. Forms, Zapier, n8n and Make can post this shape
 * directly; `normalizeWebhookPayload` also maps common alternative field names.
 */
export const LeadWebhookSchema = z.object({
  name: str(120).min(1, "name is required"),
  email: z.email().max(200),
  company: str(160).optional(),
  website: str(300).optional(),
  role: str(120).optional(),
  budget: str(80).optional(),
  timeline: str(80).optional(),
  phone: str(40).optional(),
  message: str(4000).min(1, "message is required"),
  source: z.enum(LEAD_SOURCES).default("webhook"),
  extra: z.record(z.string().max(60), z.string().max(500)).optional(),
});

export type LeadWebhookInput = z.infer<typeof LeadWebhookSchema>;

const ALIASES: Record<string, keyof LeadWebhookInput> = {
  full_name: "name",
  fullname: "name",
  your_name: "name",
  email_address: "email",
  work_email: "email",
  company_name: "company",
  organization: "company",
  organisation: "company",
  url: "website",
  company_website: "website",
  job_title: "role",
  title: "role",
  project_budget: "budget",
  budget_range: "budget",
  start_date: "timeline",
  when: "timeline",
  phone_number: "phone",
  details: "message",
  project_details: "message",
  enquiry: "message",
  inquiry: "message",
  comments: "message",
  body: "message",
};

/**
 * Accepts loosely-shaped JSON (Typeform/Zapier/n8n flattening) and maps it onto
 * the canonical shape. Unknown string fields are preserved in `extra`.
 */
export function normalizeWebhookPayload(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const record = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const extra: Record<string, string> = {};
  const canonical = new Set(Object.keys(LeadWebhookSchema.shape));

  for (const [rawKey, value] of Object.entries(record)) {
    const key = rawKey.trim().toLowerCase().replace(/[\s-]+/g, "_");
    const target = canonical.has(key) ? key : ALIASES[key];
    if (target) {
      if (out[target] === undefined) out[target] = value;
    } else if (key === "first_name" || key === "last_name") {
      out[key] = value;
    } else if (typeof value === "string" || typeof value === "number") {
      if (Object.keys(extra).length < 20) extra[rawKey.slice(0, 60)] = String(value).slice(0, 500);
    }
  }

  if (!out.name && (out.first_name || out.last_name)) {
    out.name = [out.first_name, out.last_name].filter(Boolean).join(" ");
  }
  delete out.first_name;
  delete out.last_name;
  if (Object.keys(extra).length && !out.extra) out.extra = extra;
  return out;
}

export function toRawSubmission(input: LeadWebhookInput): RawSubmission {
  const clean = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== "" && v !== undefined));
  return { ...(clean as LeadWebhookInput), receivedAt: new Date().toISOString() };
}

export const StagePatchSchema = z.object({ stage: z.enum(LEAD_STAGES) });

export const DraftRequestSchema = z.object({
  variant: z.enum(["initial", "regenerate", "shorter", "formal"]),
  current: z.object({ subject: str(300), body: str(6000) }).optional(),
});

export const SendRequestSchema = z.object({ subject: str(300).min(1), body: str(6000).min(1) });

export const SettingsSchema = z.object({
  icp: z.object({
    businessName: str(120).min(1),
    businessDescription: str(1000),
    offer: str(500),
    criteria: z
      .array(z.object({ id: str(40).min(1), label: str(80).min(1), description: str(400), weight: z.number().min(0).max(100) }))
      .min(1)
      .max(6),
    hotThreshold: z.number().min(1).max(100),
    warmThreshold: z.number().min(0).max(99),
  }),
  tone: z.object({
    preset: z.enum(["warm", "direct", "formal", "playful"]),
    notes: str(600),
    signature: str(300),
    bookingLink: str(300),
  }),
  integrations: z.record(z.string(), z.boolean()),
});

const NodeConfigSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("trigger"), label: str(80), sources: z.union([z.literal("all"), z.array(z.string())]) }),
  z.object({ kind: z.literal("qualify"), label: str(80), engine: z.enum(["auto", "heuristic"]) }),
  z.object({ kind: z.literal("branch"), label: str(80), hotThreshold: z.number().min(1).max(100), warmThreshold: z.number().min(0).max(99) }),
  z.object({ kind: z.literal("wait"), label: str(80), days: z.number().min(0).max(60) }),
  z.object({
    kind: z.literal("action"),
    action: z.enum(["send_email", "slack_alert", "create_crm_deal", "add_to_sequence", "book_call", "archive"]),
    label: str(80),
    target: str(120).optional(),
    mode: z.enum(["auto", "review"]).optional(),
  }),
]);

export const WorkflowGraphSchema = z.object({
  id: str(60),
  name: str(120),
  updatedAt: z.string(),
  nodes: z
    .array(z.object({ id: str(60), position: z.object({ x: z.number(), y: z.number() }), config: NodeConfigSchema }))
    .max(40),
  edges: z
    .array(z.object({ id: str(80), source: str(60), target: str(60), sourceHandle: z.enum(TIERS).nullable().optional() }))
    .max(80),
});

export const TestRunSchema = z.object({
  graph: WorkflowGraphSchema,
  sampleTier: z.enum(["hot", "warm", "cold", "random"]).default("random"),
});
