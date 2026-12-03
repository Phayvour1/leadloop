import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PipelineBoard, type LeadCardData } from "@/components/app/pipeline-board";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getRepositories } from "@/lib/repo";
import type { Lead } from "@/lib/types";

export const metadata: Metadata = { title: "Pipeline" };

function toCard(lead: Lead): LeadCardData {
  return {
    id: lead.id,
    name: lead.raw.name,
    company: lead.raw.company,
    source: lead.raw.source,
    stage: lead.stage,
    score: lead.qualification?.score ?? 0,
    tier: lead.qualification?.tier ?? "cold",
    summary: lead.qualification?.summary ?? "Awaiting qualification…",
    createdAt: lead.createdAt,
    archived: Boolean(lead.archived),
    awaitingReview: Boolean(lead.draft && !lead.draft.sentAt && lead.stage === "qualified"),
    dealValue: lead.dealValue,
  };
}

async function PipelineData() {
  await connection();
  const leads = await getRepositories().leads.list();
  return <PipelineBoard initialLeads={leads.map(toCard)} />;
}

function BoardSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden px-5 py-5 lg:px-8">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-[520px] min-w-[236px] flex-1" />
      ))}
    </div>
  );
}

export default function PipelinePage() {
  return (
    <>
      <PageHeader title="Pipeline" description="Every inbound lead, scored by AI against Northwind Studio's ideal customer profile." />
      <Suspense fallback={<BoardSkeleton />}>
        <PipelineData />
      </Suspense>
    </>
  );
}
