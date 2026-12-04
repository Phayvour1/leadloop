import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/topbar";
import { WorkflowBuilder } from "@/components/app/workflow/workflow-builder";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/repo";

export const metadata: Metadata = { title: "Routing" };

async function WorkflowData() {
  const session = await getSession();
  if (!session) redirect("/login");
  const graph = await getRepository(session.workspace).getWorkflow();
  return <WorkflowBuilder initialGraph={graph} />;
}

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader title="Routing" description="Qualify, branch by score, then act. Edit a step and test it." simulate={false} />
      <div className="flex min-h-0 flex-col lg:h-[calc(100dvh-48px)]">
        <Suspense fallback={<Skeleton className="m-4 h-[560px]" />}>
          <WorkflowData />
        </Suspense>
      </div>
    </>
  );
}
