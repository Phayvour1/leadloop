import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SettingsForm } from "@/components/app/settings-form";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { inboundUrlFor } from "@/lib/inbound-url";
import { getRepository } from "@/lib/repo";

export const metadata: Metadata = { title: "Settings" };

async function SettingsData() {
  const session = await getSession();
  if (!session) redirect("/login");
  const settings = await getRepository(session.workspace).getSettings();
  return <SettingsForm initialSettings={settings} inboundUrl={await inboundUrlFor(session.workspace)} />;
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Scoring profile, reply tone and the inbound URL." simulate={false} />
      <Suspense fallback={<Skeleton className="m-4 h-[640px]" />}>
        <SettingsData />
      </Suspense>
    </>
  );
}
