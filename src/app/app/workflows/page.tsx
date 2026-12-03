import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/topbar";
import { WorkflowBuilder } from "@/components/app/workflow/workflow-builder";
import { Skeleton } from "@/components/ui/skeleton";
import { getRepositories } from "@/lib/repo";

export const metadata: Metadata = { title: "Workflows" };

async function WorkflowData() {
  await connection();
  const graph = await getRepositories().workflows.get();
  return <WorkflowBuilder initialGraph={graph} />;
}

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader title="Inbound lead routing" description="Trigger → AI qualify → branch by score → actions. Edit any step, then hit Test run." />
      <div className="flex min-h-0 flex-col lg:h-[calc(100dvh-89px)]">
        <Suspense fallback={<Skeleton className="m-5 h-[600px] rounded-2xl" />}>
          <WorkflowData />
        </Suspense>
      </div>
    </>
  );
}
