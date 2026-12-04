import type { ReactNode } from "react";

import { SimulateLeadButton } from "./simulate-button";

export function PageHeader({ title, description, actions, simulate = true }: { title: string; description?: string; actions?: ReactNode; simulate?: boolean }) {
  return (
    <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:h-12 lg:px-5 lg:py-0">
      <div className="flex min-w-0 items-baseline gap-3">
        <h1 className="text-[14px] font-semibold tracking-[-0.01em]">{title}</h1>
        {description && <p className="hidden truncate text-[12.5px] text-subtle md:block">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {actions}
        {simulate && <SimulateLeadButton />}
      </div>
    </div>
  );
}
