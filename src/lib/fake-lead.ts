import type { LeadSource, RawSubmission, Tier } from "@/lib/types";

/**
 * Generates realistic, clearly fictional inbound leads for the
 * "Simulate incoming lead" button and workflow test runs.
 */

const FIRST = ["Maya", "Elliot", "Rosa", "Theo", "Ines", "Kai", "Lucia", "Felix", "Amina", "Jonah", "Sara", "Rahul", "Clara", "Dev", "Noor", "Owen", "Lea", "Mateus"];
const LAST = ["Lindgren", "Okafor", "Castell", "Brennan", "Haddad", "Novak", "Sato", "Delgado", "Whitmore", "Kowalski", "Ferreira", "Ahmed", "Moreau", "Quinn"];

interface Template {
  tier: Tier;
  company: string[];
  domain: string;
  role: string;
  budget?: string[];
  timeline?: string[];
  messages: string[];
}

const TEMPLATES: Template[] = [
  {
    tier: "hot",
    company: ["Cobalt Metrics", "Fernway", "Northpeak Labs", "Tidewater AI", "Arclight Health"],
    domain: "io",
    role: "Head of Marketing",
    budget: ["$25k", "$30k", "$40k"],
    timeline: ["6 weeks", "ASAP", "8 weeks"],
    messages: [
      "We're a B2B SaaS platform, Series A, around {size} people. Our website and brand haven't kept up with the product — we need a rebrand and a new Next.js marketing site before our launch. Budget is {budget}, timeline {timeline}. Could you send a proposal?",
      "Climate software startup, just raised our seed round, team of {size}. Need a new website and visual identity for an investor + customer launch in {timeline}. We have about {budget}. Can we book a call this week?",
    ],
  },
  {
    tier: "warm",
    company: ["Hearth & Field", "Oakline Dental", "Copperleaf Coffee", "Bramble Studio Hotels", "Meridian Advisory"],
    domain: "com",
    role: "Owner",
    budget: ["$9k", "$10k", "$12k"],
    timeline: ["3-6 months", "later this year", "next quarter"],
    messages: [
      "We're a {size}-person business and our website feels dated. Thinking about a redesign and maybe a logo refresh — budget roughly {budget}, probably {timeline}. What would you recommend?",
      "Hi, we run a small e-commerce brand (team of {size}). Considering moving to a new Shopify store with better product pages, {timeline}. Budget around {budget}, flexible.",
    ],
  },
  {
    tier: "cold",
    company: ["", "Growthly SEO", ""],
    domain: "com",
    role: "",
    messages: [
      "Hello, we offer SEO services and backlink packages for agencies. White label available — can we discuss a partnership opportunity?",
      "Hi! I'm a student and would love an internship. Please see my portfolio, I'd like to apply for any open position.",
      "How much is a basic website? Just exploring options for my personal blog, no rush at all.",
    ],
  },
];

const SOURCES: LeadSource[] = ["website_form", "typeform", "zapier", "n8n", "email", "webhook"];

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function slug(value: string) {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
}

export function generateFakeLead(options: { tier?: Tier; random?: () => number } = {}): RawSubmission {
  const random = options.random ?? Math.random;
  const tier: Tier = options.tier ?? (random() < 0.45 ? "hot" : random() < 0.6 ? "warm" : "cold");
  const template = pick(
    TEMPLATES.filter((t) => t.tier === tier),
    random,
  );
  const first = pick(FIRST, random);
  const last = pick(LAST, random);
  const company = pick(template.company, random);
  const budget = template.budget ? pick(template.budget, random) : undefined;
  const timeline = template.timeline ? pick(template.timeline, random) : undefined;
  const size = String(tier === "hot" ? 18 + Math.floor(random() * 60) : 6 + Math.floor(random() * 14));
  const message = pick(template.messages, random)
    .replaceAll("{size}", size)
    .replaceAll("{budget}", budget ?? "")
    .replaceAll("{timeline}", timeline ?? "");

  const email = company
    ? `${first.toLowerCase()}@${slug(company)}.${template.domain}`
    : `${first.toLowerCase()}.${last.toLowerCase()}@gmail.com`;

  return {
    name: `${first} ${last}`,
    email,
    company: company || undefined,
    role: template.role || undefined,
    budget,
    timeline,
    message,
    source: pick(SOURCES, random),
    receivedAt: new Date().toISOString(),
  };
}
