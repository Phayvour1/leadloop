import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AddLeadButton } from "@/components/app/add-lead";
import { FirstRun } from "@/components/app/first-run";
import { PipelineBoard, type LeadCardData } from "@/components/app/pipeline-board";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { inboundUrlFor } from "@/lib/inbound-url";
import { getRepository } from "@/lib/repo";
import type { Lead } from "@/lib/types";

export const metadata: Metadata = { title: "Pipeline" };

function toCard(lead: Lead): LeadCardData {
  return {
    id: lead.id,
    name: lead.raw.name,
    company: lead.raw.company,
    email: lead.raw.email,
    source: lead.raw.source,
    stage: lead.stage,
    score: lead.qualification?.score ?? 0,
    tier: lead.qualification?.tier ?? "cold",
    summary: lead.qualification?.summary ?? "Not scored yet",
    createdAt: lead.createdAt,
    archived: Boolean(lead.archived),
    awaitingReview: Boolean(lead.draft && !lead.draft.sentAt && lead.stage === "qualified"),
    dealValue: lead.dealValue,
    firstResponseSeconds: lead.firstResponseSeconds,
  };
}

async function PipelineData({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const leads = await getRepository(session.workspace).listLeads();
  if (leads.length === 0) {
    const welcome = (await searchParams).welcome === "1";
    return <FirstRun company={session.company} inboundUrl={await inboundUrlFor(session.workspace)} welcome={welcome} />;
  }
  return <PipelineBoard initialLeads={leads.map(toCard)} />;
}

function BoardSkeleton() {
  return (
    <div className="space-y-px p-4 lg:px-5">
      <Skeleton className="h-14" />
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton key={i} className="h-9 opacity-60" />
      ))}
    </div>
  );
}

export default function PipelinePage({ searchParams }: PageProps<"/app">) {
  return (
    <>
      <PageHeader title="Pipeline" description="Every inbound lead, scored against your profile." actions={<AddLeadButton variant="outline" />} />
      <Suspense fallback={<BoardSkeleton />}>
        <PipelineData searchParams={searchParams} />
      </Suspense>
    </>
  );
}
