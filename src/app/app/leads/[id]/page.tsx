import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { LeadDetail } from "@/components/app/lead-detail";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/repo";

export const metadata: Metadata = { title: "Lead" };

async function LeadData({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const repo = getRepository(session.workspace);
  const [lead, settings] = await Promise.all([repo.getLead(id), repo.getSettings()]);
  if (!lead) notFound();
  return <LeadDetail lead={lead} businessName={settings.icp.businessName} />;
}

function DetailSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <Skeleton className="h-12" />
      <div className="grid gap-3 xl:grid-cols-2">
        <Skeleton className="h-[420px]" />
        <Skeleton className="h-[420px]" />
      </div>
    </div>
  );
}

export default function LeadPage({ params }: PageProps<"/app/leads/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <LeadData params={params} />
    </Suspense>
  );
}
