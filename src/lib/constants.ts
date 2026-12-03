import type { IntegrationId, LeadSource, LeadStage, Tier } from "@/lib/types";

export const STAGE_META: Record<LeadStage, { label: string; description: string }> = {
  new: { label: "New", description: "Arrived, awaiting qualification" },
  qualified: { label: "Qualified", description: "Scored — reply drafted for review" },
  contacted: { label: "Contacted", description: "First reply sent" },
  meeting: { label: "Meeting booked", description: "Discovery call on the calendar" },
  won: { label: "Won", description: "Signed" },
  lost: { label: "Lost", description: "Closed or auto-archived" },
};

export const TIER_META: Record<Tier, { label: string; description: string }> = {
  hot: { label: "Hot", description: "Book a call + Slack alert" },
  warm: { label: "Warm", description: "Personal reply + nurture sequence" },
  cold: { label: "Cold", description: "Polite reply, then archive" },
};

export const SOURCE_META: Record<LeadSource, { label: string; short: string }> = {
  website_form: { label: "Website form", short: "Form" },
  email: { label: "Email inbox", short: "Email" },
  csv_import: { label: "CSV import", short: "CSV" },
  typeform: { label: "Typeform", short: "Typeform" },
  zapier: { label: "Zapier", short: "Zapier" },
  n8n: { label: "n8n", short: "n8n" },
  webhook: { label: "Webhook", short: "Webhook" },
};

export const INTEGRATION_META: Record<
  IntegrationId,
  { name: string; category: string; description: string }
> = {
  hubspot: { name: "HubSpot", category: "CRM", description: "Create deals and contacts for qualified leads." },
  pipedrive: { name: "Pipedrive", category: "CRM", description: "Push deals into a pipeline stage of your choice." },
  gmail: { name: "Gmail", category: "Email", description: "Send replies from your own inbox and read inbound enquiries." },
  slack: { name: "Slack", category: "Alerts", description: "Post hot-lead alerts with score and reason to a channel." },
  calendly: { name: "Calendly", category: "Scheduling", description: "Insert booking links and detect booked meetings." },
  zapier: { name: "Zapier", category: "Automation", description: "Send leads in from any of 7,000+ apps via a Zap." },
  n8n: { name: "n8n", category: "Automation", description: "Self-hosted workflows — POST to the Leadloop webhook." },
  make: { name: "Make", category: "Automation", description: "Use an HTTP module to forward scenario data." },
  typeform: { name: "Typeform", category: "Forms", description: "Map form answers to lead fields automatically." },
};

export const DEMO_COMPANY = "Northwind Studio";
