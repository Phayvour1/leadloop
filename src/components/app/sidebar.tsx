"use client";

import { BarChart3, BookOpen, Kanban, LogOut, RotateCcw, Settings2, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { cn, initials } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/app", label: "Pipeline", icon: Kanban, key: "G P" },
  { href: "/app/workflows", label: "Routing", icon: Workflow, key: "G R" },
  { href: "/app/insights", label: "Insights", icon: BarChart3, key: "G I" },
  { href: "/app/settings", label: "Settings", icon: Settings2, key: "G S" },
] as const;

export type NavUser = { name: string; company: string; sample: boolean; engine: string };

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app" || pathname.startsWith("/app/leads");
  return pathname.startsWith(href);
}

function ResetSample() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function reset() {
    if (!confirm("Put the sample workspace back to how it started? Your changes will be cleared.")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/workspace/reset", { method: "POST" });
      if (!response.ok) throw new Error();
      toast.success("Sample workspace reset");
      router.refresh();
    } catch {
      toast.error("Couldn't reset the sample workspace");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button onClick={reset} disabled={busy} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent-ink hover:underline disabled:opacity-50">
      <RotateCcw className={cn("size-3", busy && "animate-spin")} /> Reset data
    </button>
  );
}

export function Sidebar({ user }: { user: NavUser }) {
  const pathname = usePathname();
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-[216px] shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-12 items-center px-3.5">
          <Link href="/app" aria-label="Leadloop">
            <Logo />
          </Link>
        </div>

        <div className="px-2">
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-foreground text-[10px] font-semibold text-background">{initials(user.company).slice(0, 1)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium">{user.company}</span>
            </span>
            <span className="text-[10.5px] text-subtle">{user.sample ? "Sample" : "Free"}</span>
          </div>
        </div>

        <nav className="mt-3 space-y-px px-2" aria-label="App">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors",
                  active ? "bg-surface-3 text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                <Icon className={cn("size-3.5", active ? "text-accent" : "text-subtle")} />
                {label}
              </Link>
            );
          })}
          <Link href="/docs" className="flex h-7 items-center gap-2 rounded-md px-2 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground">
            <BookOpen className="size-3.5 text-subtle" />
            Docs
          </Link>
        </nav>

        <div className="mt-auto border-t border-border p-2">
          {user.sample && (
            <div className="mb-2 rounded-md border border-border bg-surface-2 p-2.5">
              <p className="text-[12px] font-medium">Sample workspace</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">Your own copy. Edit, route and send freely.</p>
              <div className="mt-1.5 flex items-center gap-3">
                <ResetSample />
                <Link href="/signup" className="text-[11.5px] font-medium text-foreground hover:underline">
                  Create account
                </Link>
              </div>
            </div>
          )}
          <p className="num px-2 pb-2 text-[10.5px] text-subtle" title="Scoring engine for this deployment">
            engine · {user.engine}
          </p>
          <div className="flex items-center gap-2 px-1">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent-ink">{initials(user.name)}</span>
            <span className="min-w-0 flex-1 truncate text-[12.5px]">{user.name}</span>
            <form action={logout}>
              <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-6 place-items-center rounded-md text-subtle hover:bg-surface-3 hover:text-foreground">
                <LogOut className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur lg:hidden">
        <div className="flex h-12 items-center justify-between gap-3 px-4">
          <Link href="/app" aria-label="Leadloop">
            <Logo />
          </Link>
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate text-[12px] text-muted">{user.company}</span>
            <form action={logout}>
              <button type="submit" aria-label="Sign out" className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-2">
                <LogOut className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 scrollbar-thin" aria-label="App">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn("flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px]", active ? "bg-surface-3 text-foreground" : "text-muted")}
              >
                <Icon className={cn("size-3.5", active && "text-accent")} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
