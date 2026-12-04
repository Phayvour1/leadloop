import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border px-1.5 text-[11px] font-medium leading-[18px] whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-border-strong bg-surface-2 text-muted",
        accent: "border-accent/25 bg-accent-soft text-accent-ink",
        positive: "border-positive/25 bg-positive/10 text-positive",
        warm: "border-warm/25 bg-warm/10 text-warm",
        preview: "border-border-strong bg-transparent text-subtle uppercase tracking-[0.06em] text-[10px]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

/** Marks a feature whose last step (delivery to an outside tool) isn't wired up yet. */
export function PreviewTag({ className }: { className?: string }) {
  return (
    <Badge variant="preview" className={className} title="Logged in Leadloop. Delivery to the outside tool is not live yet.">
      Preview
    </Badge>
  );
}
