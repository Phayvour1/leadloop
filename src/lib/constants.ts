import type { IntegrationId, LeadSource, LeadStage, Tier } from "@/lib/types";

export const STAGE_META: Record<LeadStage, { label: string; description: string }> = {
  new: { label: "New", description: "Arrived, awaiting qualification" },
  qualified: { label: "Qualified", description: "Scored, reply drafted for review" },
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
  hubspot: { name: "HubSpot", category: "CRM", description: "Create a deal for qualified leads." },
  pipedrive: { name: "Pipedrive", category: "CRM", description: "Push deals into a pipeline stage of your choice." },
  gmail: { name: "Gmail", category: "Email", description: "Send approved replies from your own inbox." },
  slack: { name: "Slack", category: "Alerts", description: "Alert a channel when a hot lead arrives." },
  calendly: { name: "Calendly", category: "Scheduling", description: "Put your booking link in replies." },
  zapier: { name: "Zapier", category: "Automation", description: "Forward leads from any Zap to your inbound URL." },
  n8n: { name: "n8n", category: "Automation", description: "Self-hosted workflows that POST to your inbound URL." },
  make: { name: "Make", category: "Automation", description: "Forward scenario data with an HTTP module." },
  typeform: { name: "Typeform", category: "Forms", description: "Point a webhook at your inbound URL." },
};

