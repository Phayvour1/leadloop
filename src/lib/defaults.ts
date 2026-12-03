import type { Settings } from "@/lib/types";

/** Default configuration for the fictional demo business, Northwind Studio. */
export const DEFAULT_SETTINGS: Settings = {
  icp: {
    businessName: "Northwind Studio",
    businessDescription:
      "Northwind Studio is a 12-person web design & branding agency. We design and build marketing websites (Next.js, Webflow) and brand identities for growing companies.",
    offer: "Website + branding packages from $8,000 (website) and $15,000 (website + brand identity).",
    criteria: [
      {
        id: "budget",
        label: "Budget fit",
        description: "Stated or implied budget of at least $8k for a website, ideally $15k+ for website + branding.",
        weight: 30,
      },
      {
        id: "intent",
        label: "Buying intent",
        description: "A concrete project (redesign, rebrand, launch) rather than browsing, job seeking or selling to us.",
        weight: 25,
      },
      {
        id: "company",
        label: "Company fit",
        description: "Funded startups and SMBs with roughly 5–200 employees.",
        weight: 20,
      },
      {
        id: "timeline",
        label: "Timeline",
        description: "Wants to start within the next 3 months.",
        weight: 15,
      },
      {
        id: "industry",
        label: "Industry match",
        description: "SaaS, DTC / e-commerce, professional services, hospitality and climate tech.",
        weight: 10,
      },
    ],
    hotThreshold: 75,
    warmThreshold: 45,
  },
  tone: {
    preset: "warm",
    notes: "Plain English, no buzzwords. Reference one specific detail from their message. Keep it under 140 words.",
    signature: "Maya Okafor\nNew business, Northwind Studio",
    bookingLink: "https://cal.example.com/northwind/discovery",
  },
  integrations: {
    hubspot: true,
    pipedrive: false,
    gmail: true,
    slack: true,
    calendly: true,
    zapier: true,
    n8n: false,
    make: false,
    typeform: true,
  },
};
