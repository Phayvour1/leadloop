import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { SettingsForm } from "@/components/app/settings-form";
import { PageHeader } from "@/components/app/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { getRepositories } from "@/lib/repo";

export const metadata: Metadata = { title: "Inbox & settings" };

async function SettingsData() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const settings = await getRepositories().settings.get();
  return <SettingsForm initialSettings={settings} webhookUrl={`${protocol}://${host}/api/leads`} />;
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Inbox & settings" description="Ideal customer profile, reply tone, integrations and the inbound webhook." />
      <Suspense fallback={<Skeleton className="m-5 h-[700px] rounded-2xl lg:m-8" />}>
        <SettingsData />
      </Suspense>
    </>
  );
}
