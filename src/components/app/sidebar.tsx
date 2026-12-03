"use client";

import { BarChart3, Kanban, Settings2, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/app", label: "Pipeline", icon: Kanban },
  { href: "/app/workflows", label: "Workflows", icon: Workflow },
  { href: "/app/insights", label: "Insights", icon: BarChart3 },
  { href: "/app/settings", label: "Settings", icon: Settings2 },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app" || pathname.startsWith("/app/leads");
  return pathname.startsWith(href);
}

export function Sidebar() {
  return <SidebarView pathname={usePathname()} />;
}

/** Pure view, also used as the Suspense fallback while the pathname resolves. */
export function SidebarView({ pathname }: { pathname: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface/60 px-3 py-4 lg:flex">
      <Link href="/" className="px-2" aria-label="Leadloop home">
        <Logo />
      </Link>

      <div className="mt-6 rounded-xl border border-border bg-background px-3 py-2.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-subtle">Workspace</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-md bg-moss text-[11px] font-bold text-white">N</span>
          <span className="text-[13.5px] font-medium">Northwind Studio</span>
          <span className="ml-auto rounded bg-lime px-1.5 text-[10px] font-semibold text-lime-foreground">DEMO</span>
        </div>
      </div>

      <nav className="mt-5 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] transition",
                active ? "bg-ink text-ink-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <Icon className={cn("size-4", active && "text-lime dark:text-ink-foreground")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-dashed border-border-strong p-3 text-[12px] leading-relaxed text-muted">
        Fictional demo data. Every lead, company and metric here is made up.
      </div>
    </aside>
  );
}

export function MobileNav() {
  return <MobileNavView pathname={usePathname()} />;
}

export function MobileNavView({ pathname }: { pathname: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 lg:hidden scrollbar-thin">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px]",
              active ? "bg-ink text-ink-foreground" : "text-muted",
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
