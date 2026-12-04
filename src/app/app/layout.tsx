import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Sidebar } from "@/components/app/sidebar";
import { isLiveAI } from "@/lib/ai";
import { CLAUDE_MODEL } from "@/lib/ai/claude";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pipeline" };

async function Nav() {
  const session = await getSession();
  if (!session) redirect("/login");
  const engine = isLiveAI() ? CLAUDE_MODEL : "rules v1";
  return <Sidebar user={{ name: session.name, company: session.company, sample: Boolean(session.sample), engine }} />;
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-[216px] shrink-0 border-r border-border bg-surface lg:block" />}>
        <Nav />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
