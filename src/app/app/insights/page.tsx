import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { InsightsCharts } from "@/components/app/insights-charts";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { computeInsights } from "@/lib/insights";
import { getRepositories } from "@/lib/repo";

export const metadata: Metadata = { title: "Insights" };

async function InsightsData() {
  await connection();
  const { leads, settings } = getRepositories();
  const [allLeads, { icp }] = await Promise.all([leads.list(), settings.get()]);
  return <InsightsCharts data={computeInsights(allLeads, { hot: icp.hotThreshold, warm: icp.warmThreshold })} />;
}

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Insights" description="Speed-to-lead, lead quality and conversion across every source." />
      <Suspense fallback={<Skeleton className="m-5 h-[640px] rounded-2xl lg:m-8" />}>
        <InsightsData />
      </Suspense>
    </>
  );
}
