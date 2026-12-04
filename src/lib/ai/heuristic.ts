import type {
  CriterionScore,
  Enrichment,
  IcpProfile,
  Intent,
  Qualification,
  RawSubmission,
  Tier,
} from "@/lib/types";
import { clamp } from "@/lib/utils";

/**
 * Deterministic, dependency-free lead scorer.
 *
 * Used when no ANTHROPIC_API_KEY is configured, as a fallback when the API
 * call fails, and to seed the sample workspace. Same input, same output.
 */

export const HEURISTIC_MODEL = "leadloop-heuristic-v1";

const POSITIVE_INTENT = [
  "redesign",
  "rebrand",
  "new website",
  "new site",
  "launch",
  "refresh",
  "revamp",
  "quote",
  "proposal",
  "rfp",
  "migrate",
  "migration",
  "webflow",
  "shopify",
  "next.js",
  "landing page",
  "brand identity",
  "visual identity",
  "logo",
  "rebuild",
  "agency",
  "budget",
  "pricing",
  "call",
];

const NEGATIVE_INTENT = [
  "job opening",
  "looking for a job",
  "open position",
  "apply for",
  "internship",
  "my resume",
  "my cv",
  "my portfolio",
  "partnership opportunity",
  "seo services",
  "backlink",
  "guest post",
  "we offer",
  "white label",
  "white-label",
  "outsourc",
  "student",
  "school project",
  "for free",
  "free website",
  "lead list",
  "crypto",
];

const INDUSTRIES: Array<{ industry: string; keywords: string[]; fit: number }> = [
  { industry: "B2B SaaS", keywords: ["saas", "platform", "b2b", "software", "api", "dashboard", "app"], fit: 10 },
  { industry: "DTC / e-commerce", keywords: ["dtc", "e-commerce", "ecommerce", "shopify", "store", "skincare", "coffee", "apparel", "brand of"], fit: 10 },
  { industry: "Professional services", keywords: ["law firm", "legal", "accounting", "consultancy", "consulting", "architect", "financial advis"], fit: 9 },
  { industry: "Hospitality", keywords: ["restaurant", "hotel", "bakery", "café", "cafe", "bar ", "hospitality", "winery"], fit: 9 },
  { industry: "Climate tech", keywords: ["climate", "solar", "carbon", "energy", "battery", "ev "], fit: 10 },
  { industry: "Healthcare", keywords: ["clinic", "health", "dental", "therapy", "medical", "wellness"], fit: 6 },
  { industry: "Non-profit", keywords: ["non-profit", "nonprofit", "charity", "foundation"], fit: 5 },
  { industry: "Education", keywords: ["school", "university", "course", "edtech", "academy"], fit: 5 },
  { industry: "Real estate", keywords: ["real estate", "property", "realtor", "homes"], fit: 6 },
  { industry: "Marketing services", keywords: ["seo", "marketing agency", "lead gen", "outsourc"], fit: 1 },
];

function textOf(raw: RawSubmission): string {
  return [raw.company, raw.role, raw.budget, raw.timeline, raw.message, ...Object.values(raw.extra ?? {})]
    .filter(Boolean)
    .join(" \n ")
    .toLowerCase();
}

/* ---------- budget ---------- */

export function parseBudget(text: string): number | null {
  const amounts: number[] = [];
  const re = /(?:[$£€]\s?)?(\d{1,3}(?:[,.]\d{3})+|\d+(?:\.\d+)?)\s?(k|K|000)?\b/g;
  for (const match of text.matchAll(re)) {
    const [full, numStr, suffix] = match;
    const hasCurrency = /[$£€]/.test(full);
    const hasK = suffix?.toLowerCase() === "k";
    if (!hasCurrency && !hasK) continue;
    let value = Number(numStr.replace(/[,.](?=\d{3}\b)/g, ""));
    if (Number.isNaN(value)) continue;
    if (hasK) value *= 1000;
    if (value >= 300 && value <= 2_000_000) amounts.push(value);
  }
  return amounts.length ? Math.max(...amounts) : null;
}

/** Entry and premium price points, read from the offer text ("from $8,000 ... from $15,000"). */
export function pricePoints(offer: string) {
  const amounts: number[] = [];
  const re = /[$£€]\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k|K)?/g;
  for (const [, num, k] of offer.matchAll(re)) {
    const value = Number(num.replace(/,/g, "")) * (k ? 1000 : 1);
    if (value >= 100) amounts.push(value);
  }
  const floor = amounts.length ? Math.min(...amounts) : 8000;
  const premium = amounts.length > 1 ? Math.max(...amounts) : floor * 2;
  return { floor, premium };
}

const money = (n: number) => (n >= 1000 ? `$${Math.round(n / 100) / 10}k`.replace(".0k", "k") : `$${n}`);

function scoreBudget(raw: RawSubmission, text: string, offer: string) {
  const { floor, premium } = pricePoints(offer);
  const amount = parseBudget(`${raw.budget ?? ""} ${raw.message}`);
  if (amount !== null) {
    const label = money(amount);
    if (amount >= premium * 1.6) return { score: 10, signal: `${label} stated`, reason: `${label} comfortably covers the ${money(premium)} package.` };
    if (amount >= premium) return { score: 9, signal: `${label} stated`, reason: `${label} covers the ${money(premium)} package.` };
    if (amount >= floor * 1.25) return { score: 7, signal: `${label} stated`, reason: `${label} fits the entry package; the larger one would be tight.` };
    if (amount >= floor) return { score: 6, signal: `${label} stated`, reason: `${label} meets the ${money(floor)} minimum.` };
    if (amount >= floor * 0.5) return { score: 3, signal: `${label} stated`, reason: `${label} is below the ${money(floor)} entry price.` };
    return { score: 1, signal: `${label} stated`, reason: `${label} is well below the minimum engagement.` };
  }
  if (/(no budget|tiny budget|small budget|cheap|lowest price|for free|unpaid)/.test(text))
    return { score: 1, signal: "Very low / none", reason: "Signals a minimal or no budget." };
  if (/(series [abc]|raised|funded|seed round|investors)/.test(text))
    return { score: 7, signal: "Implied (funded)", reason: "Recently funded. Budget likely available but unstated." };
  if (/(flexible|depends|open to|whatever it takes)/.test(text))
    return { score: 6, signal: "Flexible", reason: "Budget described as flexible; needs confirming on a call." };
  return { score: 4, signal: "Not stated", reason: "No budget mentioned." };
}

/* ---------- timeline ---------- */

function scoreTimeline(raw: RawSubmission, text: string) {
  const t = `${raw.timeline ?? ""} ${text}`.toLowerCase();
  if (/(asap|urgent|immediately|this month|right away|next week)/.test(t))
    return { score: 10, signal: "ASAP", reason: "Wants to start immediately." };
  const weeks = t.match(/(\d+)\s*(?:-\s*\d+\s*)?weeks?/);
  if (weeks && Number(weeks[1]) <= 12)
    return { score: 9, signal: `${weeks[1]} weeks`, reason: `A target of about ${weeks[1]} weeks is inside the window.` };
  if (/(next month|within (a|one|two|2|3|three) months?|1-3 months|q1|q2|before (spring|summer)|by (january|february|march|april|may|june))/.test(t))
    return { score: 8, signal: "1–3 months", reason: "Timeline inside the next quarter." };
  if (/(next quarter|3-6 months|this year|later this year|q3|q4)/.test(t))
    return { score: 5, signal: "3–6 months", reason: "Timeline is a quarter or two out." };
  if (/(next year|no rush|someday|eventually|just exploring|just researching|not sure when)/.test(t))
    return { score: 2, signal: "No near-term date", reason: "No near-term timeline. Exploratory." };
  return { score: 4, signal: "Not stated", reason: "Timeline not mentioned." };
}

/* ---------- intent ---------- */

function scoreIntent(text: string) {
  const positives = POSITIVE_INTENT.filter((k) => text.includes(k));
  const negatives = NEGATIVE_INTENT.filter((k) => text.includes(k));
  let intent: Intent = "medium";
  let score = clamp(2.5 + positives.length * 1.25, 0, 10);
  if (negatives.length) {
    score = clamp(2 - negatives.length, 0, 2);
    intent = "low";
  } else if (score >= 7) {
    intent = "high";
  } else if (score <= 3) {
    intent = "low";
  }
  const signals = negatives.length ? negatives.map((n) => `"${n.trim()}"`) : positives.slice(0, 4).map((p) => `"${p}"`);
  const reason = negatives.length
    ? `Not a buying enquiry (mentions ${signals.slice(0, 2).join(", ")}).`
    : positives.length >= 3
      ? `Concrete project with ${positives.length} buying signals (${signals.slice(0, 2).join(", ")}).`
      : positives.length
        ? `Some project intent (${signals.slice(0, 2).join(", ")}), details thin.`
        : "Vague enquiry with no clear project.";
  return { score: Math.round(score), intent, signals, reason, isNotABuyer: negatives.length > 0 };
}

/* ---------- company ---------- */

function scoreCompany(raw: RawSubmission, text: string) {
  const stated =
    text.match(/team of (\d+)/) ??
    text.match(/(\d{1,3}(?:,\d{3})*|\d+)\s*(?:-|to)?\s*(?:\d+\s*)?(?:people|employees|staff|person team|strong|of us)/);
  if (stated) {
    const n = Number(stated[1].replace(/,/g, ""));
    if (n >= 10 && n <= 200) return { score: 10, size: `~${n} employees (stated)`, reason: `${n} people, inside the 5 to 200 range.` };
    if (n >= 5 && n < 10) return { score: 7, size: `~${n} employees (stated)`, reason: `${n} people. Small, but within range.` };
    if (n > 200 && n <= 1000) return { score: 6, size: `~${n} employees (stated)`, reason: `${n} people. Larger than typical; procurement may be slow.` };
    if (n > 1000) return { score: 4, size: `${n}+ employees (stated)`, reason: "Enterprise-sized. Usually wants a bigger supplier." };
    return { score: 4, size: `${n} employee${n === 1 ? "" : "s"} (stated)`, reason: "Very small team. Budget is often limited." };
  }
  if (/(solo|freelancer|just me|side project|my own|personal (site|website|brand|blog)|hobby)/.test(text))
    return { score: 2, size: "1 (solo)", reason: "Solo founder or personal project." };
  if (/(series b|series c)/.test(text)) return { score: 9, size: "50–200 (inferred)", reason: "Series B or later suggests 50 to 200 staff." };
  if (/(series a|seed|raised|funded|startup)/.test(text)) return { score: 8, size: "10–50 (inferred)", reason: "Funded startup, likely 10 to 50 people." };
  if (/(enterprise|fortune 500|global|multinational)/.test(text))
    return { score: 4, size: "1,000+ (inferred)", reason: "Enterprise signals. Outside the core fit." };
  if (raw.company && raw.email && !/@(gmail|yahoo|hotmail|outlook|icloud|proton)\./.test(raw.email))
    return { score: 6, size: "Unknown (company domain)", reason: "Uses a company domain. Size unknown." };
  return { score: 3, size: "Unknown (personal email)", reason: "Personal email address and no company details." };
}

/* ---------- industry ---------- */

function scoreIndustry(text: string) {
  for (const entry of INDUSTRIES) {
    if (entry.keywords.some((k) => new RegExp(`\\b${escapeRegExp(k.trim())}\\b`).test(text))) {
      return {
        score: entry.fit,
        industry: entry.industry,
        reason: entry.fit >= 9 ? `${entry.industry} is a core vertical.` : `${entry.industry} is outside the core verticals.`,
      };
    }
  }
  return { score: 5, industry: "Unclear", reason: "Industry not obvious from the message." };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function projectTypeOf(text: string, isNotABuyer: boolean) {
  if (isNotABuyer) return "Not a project enquiry";
  const site = /(website|site|webflow|next\.js|landing page|rebuild|redesign|shopify|store)/.test(text);
  const brand = /(brand|logo|identity|rebrand)/.test(text);
  if (site && brand) return "Website + branding";
  if (/shopify|store|e-commerce|ecommerce/.test(text)) return "E-commerce build";
  if (/landing page/.test(text)) return "Landing page";
  if (brand) return "Brand identity";
  if (site) return "Website redesign";
  return "Unspecified";
}

function regionOf(email: string): string | undefined {
  const tld = email.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    uk: "United Kingdom",
    de: "Germany",
    ca: "Canada",
    au: "Australia",
    nl: "Netherlands",
    fr: "France",
    ie: "Ireland",
    se: "Sweden",
    es: "Spain",
    nz: "New Zealand",
  };
  return tld ? map[tld] : undefined;
}

export function tierFor(score: number, icp: Pick<IcpProfile, "hotThreshold" | "warmThreshold">): Tier {
  if (score >= icp.hotThreshold) return "hot";
  if (score >= icp.warmThreshold) return "warm";
  return "cold";
}

function nextActionFor(tier: Tier): Qualification["nextAction"] {
  if (tier === "hot") return { type: "book_call", label: "Send booking link and alert the team" };
  if (tier === "warm") return { type: "nurture", label: "Personal reply, then 3-email nurture sequence" };
  return { type: "archive", label: "Polite reply and archive" };
}

/** Score a submission against the ICP without calling any external service. */
export function heuristicQualify(raw: RawSubmission, icp: IcpProfile): Qualification {
  const started = Date.now();
  const text = textOf(raw);

  const budget = scoreBudget(raw, text, icp.offer);
  const timeline = scoreTimeline(raw, text);
  const intent = scoreIntent(text);
  const company = scoreCompany(raw, text);
  const industry = scoreIndustry(text);

  const byId: Record<string, { score: number; reason: string }> = {
    budget,
    timeline,
    intent,
    company,
    industry,
  };

  const criteria: CriterionScore[] = icp.criteria.map((criterion) => {
    const known = byId[criterion.id];
    if (known) {
      // A non-buyer (job seeker, vendor pitch) shouldn't score on secondary criteria.
      const score = intent.isNotABuyer && criterion.id !== "intent" ? Math.min(known.score, 2) : known.score;
      return { criterionId: criterion.id, label: criterion.label, weight: criterion.weight, score, reason: known.reason };
    }
    // Custom criteria: simple keyword overlap with the criterion description.
    const words = criterion.description.toLowerCase().match(/[a-z]{5,}/g) ?? [];
    const hits = words.filter((w) => text.includes(w)).length;
    const score = clamp(4 + hits * 2, 0, 10);
    return {
      criterionId: criterion.id,
      label: criterion.label,
      weight: criterion.weight,
      score,
      reason: hits ? `Matches ${hits} keyword${hits > 1 ? "s" : ""} from this criterion.` : "No direct evidence either way.",
    };
  });

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0) || 1;
  const weighted = criteria.reduce((sum, c) => sum + c.weight * c.score, 0);
  const score = Math.round((weighted / (totalWeight * 10)) * 100);
  const tier = tierFor(score, icp);

  const enrichment: Enrichment = {
    companySizeGuess: company.size,
    industry: industry.industry,
    intent: intent.intent,
    intentSignals: intent.signals,
    budgetSignal: budget.signal,
    timelineSignal: timeline.signal,
    projectType: projectTypeOf(text, intent.isNotABuyer),
    region: regionOf(raw.email),
    confidence: Number((0.55 + Math.min(intent.signals.length, 4) * 0.08).toFixed(2)),
  };

  return {
    score,
    tier,
    summary: summarise(tier, criteria, enrichment),
    criteria,
    enrichment,
    nextAction: nextActionFor(tier),
    engine: "heuristic",
    model: HEURISTIC_MODEL,
    qualifiedAt: new Date().toISOString(),
    latencyMs: Date.now() - started,
  };
}

function summarise(tier: Tier, criteria: CriterionScore[], enrichment: Enrichment): string {
  if (enrichment.projectType === "Not a project enquiry") {
    return "Not a buyer. Reads like a job, vendor or spam enquiry.";
  }
  const sorted = [...criteria].sort((a, b) => b.score * b.weight - a.score * a.weight);
  const best = sorted[0];
  const worst = [...criteria].sort((a, b) => a.score - b.score)[0];
  const pieces: string[] = [];
  if (enrichment.budgetSignal !== "Not stated") pieces.push(`${enrichment.budgetSignal} budget`);
  if (enrichment.timelineSignal !== "Not stated") pieces.push(timelineAdjective(enrichment.timelineSignal));
  if (enrichment.industry !== "Unclear") pieces.push(enrichment.industry);
  const lead = pieces.length ? pieces.join(", ") : enrichment.projectType;
  if (tier === "hot") return `${capitalise(lead)}. Strong ${best.label.toLowerCase()}.`;
  if (tier === "warm") return `${capitalise(lead)}; ${worst.label.toLowerCase()} needs confirming.`;
  return `${capitalise(lead)}. Weak ${worst.label.toLowerCase()}.`;
}

/** "6 weeks" → "6-week timeline", "ASAP" → "ASAP start", "No near-term date" → "no near-term date". */
function timelineAdjective(signal: string): string {
  if (signal === "ASAP") return "ASAP start";
  if (signal === "No near-term date") return "no near-term date";
  return `${signal.replace(/ weeks?$/, "-week").replace(/ months?$/, "-month")} timeline`;
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
