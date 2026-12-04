import { Check, Minus } from "lucide-react";
import type { Metadata } from "next";

import { Faq, PricingTable } from "@/components/landing/sections";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { PreviewTag } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Pricing" };

type Cell = boolean | string;
const MATRIX: Array<[string, Cell, Cell, Cell, boolean?]> = [
  ["Leads a month", "100", "1,000", "5,000"],
  ["Leads kept in the pipeline", "500", "500", "500"],
  ["Scoring with written reasons", true, true, true],
  ["Reply drafts, four tones", true, true, true],
  ["Routing canvas and test runs", true, true, true],
  ["Inbound URL (JSON and form posts)", true, true, true],
  ["Insights", true, true, true],
  ["Gmail sending", false, true, true, true],
  ["Slack alerts", false, true, true, true],
  ["HubSpot and Pipedrive deals", false, true, true, true],
  ["Support", "Email", "Email", "Named contact"],
];

function Value({ value }: { value: Cell }) {
  if (value === true) return <Check className="mx-auto size-3.5 text-accent" strokeWidth={2.25} aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-3.5 text-subtle" aria-label="Not included" />;
  return <span className="num text-[12.5px]">{value}</span>;
}

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="pricing" title="Priced by leads, not seats.">
          Every plan scores, drafts and routes every lead the same way. Plans differ only by how many leads arrive each month.
        </PageIntro>
        <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
          <PricingTable />

          <h2 className="mt-16 text-[20px] font-semibold tracking-[-0.025em]">Compare plans</h2>
          <div className="mt-5 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface text-[12px] text-muted">
                  <th className="px-4 py-2.5 text-left font-medium" />
                  {["Free", "Team", "Scale"].map((plan) => (
                    <th key={plan} className="w-[150px] px-4 py-2.5 text-center font-medium text-foreground">
                      {plan}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX.map(([label, a, b, c, preview]) => (
                  <tr key={label} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-2">
                        {label} {preview && <PreviewTag />}
                      </span>
                    </td>
                    {[a, b, c].map((value, index) => (
                      <td key={index} className="px-4 py-2.5 text-center">
                        <Value value={value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12px] text-subtle">Preview: the step is logged on the lead&apos;s timeline but not yet delivered to the outside tool.</p>

          <h2 className="mt-16 text-[20px] font-semibold tracking-[-0.025em]">Questions</h2>
          <div className="mt-5">
            <Faq />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
