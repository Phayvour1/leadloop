import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LeadDetail } from "@/components/app/lead-detail";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getRepositories } from "@/lib/repo";

export const metadata: Metadata = { title: "Lead" };

async function LeadData({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await getRepositories().leads.get(id);
  if (!lead) notFound();
  return <LeadDetail lead={lead} />;
}

function DetailSkeleton() {
  return (
    <div className="space-y-4 px-5 py-5 lg:px-8">
      <Skeleton className="h-24" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-[460px]" />
        <Skeleton className="h-[460px]" />
      </div>
    </div>
  );
}

export default function LeadPage({ params }: PageProps<"/app/leads/[id]">) {
  return (
    <>
      <PageHeader title="Lead" description="Raw submission, AI enrichment, score reasoning and every automated action." />
      <Suspense fallback={<DetailSkeleton />}>
        <LeadData params={params} />
      </Suspense>
    </>
  );
}
