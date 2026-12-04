import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { InsightsCharts } from "@/components/app/insights-charts";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { computeInsights } from "@/lib/insights";
import { getRepository } from "@/lib/repo";

export const metadata: Metadata = { title: "Insights" };

async function InsightsData() {
  await connection();
  const session = await getSession();
  if (!session) redirect("/login");
  const repo = getRepository(session.workspace);
  const [leads, { icp }] = await Promise.all([repo.listLeads(), repo.getSettings()]);
  if (leads.length === 0) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-[13.5px] font-medium">Nothing to measure yet</p>
        <p className="mt-1 text-[12.5px] text-subtle">Insights fill in once leads arrive.</p>
        <Link href="/app" className="mt-3 inline-block text-[12.5px] font-medium text-accent-ink hover:underline">
          Go to the pipeline
        </Link>
      </div>
    );
  }
  return <InsightsCharts data={computeInsights(leads, { hot: icp.hotThreshold, warm: icp.warmThreshold })} />;
}

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Insights" description="Speed to lead, lead quality and conversion." />
      <Suspense fallback={<Skeleton className="m-4 h-[600px]" />}>
        <InsightsData />
      </Suspense>
    </>
  );
}
