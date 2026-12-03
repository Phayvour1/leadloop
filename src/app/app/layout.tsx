import Link from "next/link";
import { Suspense } from "react";

import { MobileNav, MobileNavView, Sidebar, SidebarView } from "@/components/app/sidebar";
import { Logo } from "@/components/logo";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={<SidebarView pathname="" />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 lg:hidden">
          <Link href="/" aria-label="Leadloop home">
            <Logo />
          </Link>
          <span className="rounded bg-lime px-1.5 text-[10px] font-semibold text-lime-foreground">DEMO · Northwind Studio</span>
        </div>
        <Suspense fallback={<MobileNavView pathname="" />}>
          <MobileNav />
        </Suspense>
        {children}
      </div>
    </div>
  );
}
