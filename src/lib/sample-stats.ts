import { computeInsights, type InsightsData } from "@/lib/insights";
import { SAMPLE_SETTINGS } from "@/lib/defaults";
import { buildSeedLeads } from "@/lib/seed";
import type { Lead } from "@/lib/types";

/**
 * The marketing pages show figures from the sample workspace, built against a fixed
 * clock so the numbers are stable and the pages can be prerendered.
 */
export const SAMPLE_EPOCH = Date.UTC(2026, 10, 30, 15, 0);

let cached: { leads: Lead[]; insights: InsightsData } | undefined;

export function sampleSnapshot() {
  if (!cached) {
    const leads = buildSeedLeads(SAMPLE_EPOCH);
    const { hotThreshold: hot, warmThreshold: warm } = SAMPLE_SETTINGS.icp;
    cached = { leads, insights: computeInsights(leads, { hot, warm }, SAMPLE_EPOCH) };
  }
  return cached;
}
