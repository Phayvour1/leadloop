import { Suspense, type ReactNode } from "react";

import { ThemeToggle } from "@/components/theme";
import { ModeBadge } from "./mode-badge";
import { SimulateLeadButton } from "./simulate-button";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <div className="min-w-0">
        <h1 className="font-display text-[22px] font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 text-[13.5px] text-muted">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Suspense fallback={null}>
          <ModeBadge />
        </Suspense>
        <ThemeToggle />
        <SimulateLeadButton />
      </div>
    </div>
  );
}
