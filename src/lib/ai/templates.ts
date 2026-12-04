import type { EmailDraft, Lead, Settings } from "@/lib/types";

/**
 * Templated email drafts, used when Claude isn't configured or a call fails.
 * Deterministic, so the same lead always gets the same sensible reply.
 */

export type DraftVariant = "initial" | "regenerate" | "shorter" | "formal";

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "there";
}

function detailLine(lead: Lead): string {
  const q = lead.qualification;
  const company = lead.raw.company ?? "your team";
  if (!q) return `Thanks for reaching out about ${company}.`;
  const { projectType, timelineSignal, budgetSignal } = q.enrichment;
  if (projectType === "Website + branding")
    return `A combined website and brand refresh for ${company} is exactly the kind of project we do best.`;
  if (projectType === "E-commerce build")
    return `We've shipped a handful of storefronts recently, so the ${company} build sounds right up our street.`;
  if (timelineSignal && timelineSignal !== "Not stated" && timelineSignal !== "No near-term date")
    return `${timelinePhrase(timelineSignal)} for ${company} is workable on our side.`;
  if (budgetSignal && budgetSignal !== "Not stated")
    return `Thanks for sharing the budget up front. It makes scoping ${company}'s project much easier.`;
  return `Thanks for telling us about ${company}. It sounds like an interesting brief.`;
}

function timelinePhrase(signal: string): string {
  if (/asap/i.test(signal)) return "Starting right away";
  const weeks = signal.match(/(\d+) weeks?/);
  if (weeks) {
    const n = weeks[1];
    const article = n.startsWith("8") || n === "11" || n === "18" ? "An" : "A";
    return `${article} ${n}-week timeline`;
  }
  // "1–3 months" → "A 1–3 month timeline"
  return `A ${signal.toLowerCase().replace(/months?$/, "month")} timeline`;
}

const OPENERS: Record<Settings["tone"]["preset"], string[]> = {
  warm: ["Thanks so much for getting in touch!", "Lovely to hear from you.", "Really appreciate you reaching out."],
  direct: ["Thanks for the note.", "Got your message, thanks.", "Thanks for reaching out."],
  formal: ["Thank you for getting in touch.", "Thank you for your enquiry.", "We appreciate your interest in working with us."],
  playful: ["You had us at 'redesign'.", "This made our morning!", "Ooh, a fresh brief. Thank you!"],
};

export function templateDraft(
  lead: Lead,
  settings: Settings,
  variant: DraftVariant = "initial",
  current?: EmailDraft,
): EmailDraft {
  const name = firstName(lead.raw.name);
  const tier = lead.qualification?.tier ?? "warm";
  const tone = variant === "formal" ? "formal" : settings.tone.preset;
  const version = (current?.version ?? 0) + 1;
  const openerIndex = variant === "regenerate" ? version % 3 : 0;
  const opener = OPENERS[tone][openerIndex];
  const greeting = tone === "formal" ? `Dear ${name},` : `Hi ${name},`;
  const detail = detailLine(lead);
  const { signature, bookingLink } = settings.tone;

  let subject: string;
  let paragraphs: string[];

  if (tier === "hot") {
    subject = `${lead.raw.company ?? "Your project"} × ${settings.icp.businessName}: next steps`;
    paragraphs = [
      `${opener} ${detail}`,
      "The best next step is a 30-minute discovery call where we walk through goals, scope and a rough plan. You'll leave with a ballpark estimate either way.",
      bookingLink ? `Grab any slot that suits you here: ${bookingLink}` : "Reply with a couple of times that suit you this week and I'll send an invite.",
    ];
  } else if (tier === "warm") {
    subject = `Re: your ${lead.qualification?.enrichment.projectType.toLowerCase() ?? "project"} enquiry`;
    paragraphs = [
      `${opener} ${detail}`,
      `To point you in the right direction, could you share roughly what budget range and start date you have in mind? For reference: ${settings.icp.offer}`,
      bookingLink ? `If it's easier to talk it through, you can book a short call here: ${bookingLink}` : "If it's easier to talk it through, just reply and we'll find a time.",
    ];
  } else {
    subject = "Thanks for reaching out";
    paragraphs = [
      `${opener} We read every message personally.`,
      "Right now we don't think we're the best fit for this one, but we've noted your details and will reach out if that changes. Wishing you the best with it.",
    ];
  }

  if (variant === "shorter") {
    paragraphs = paragraphs.slice(0, 1).concat(tier === "cold" || !bookingLink ? [] : [`Book a quick call: ${bookingLink}`]);
  }

  const closing = tone === "formal" ? "Kind regards," : tone === "playful" ? "Cheers," : "Best,";
  const body = [greeting, "", paragraphs.join("\n\n"), "", closing, signature].join("\n");

  return {
    subject: variant === "formal" ? subject.replace("×", "and") : subject,
    body,
    generatedBy: "template",
    version,
    updatedAt: new Date().toISOString(),
  };
}
