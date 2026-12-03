import { Flame, Snowflake, Sun } from "lucide-react";

import { SOURCE_META, TIER_META } from "@/lib/constants";
import type { LeadSource, Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

const TIER_STYLES: Record<Tier, string> = {
  hot: "text-hot bg-hot/10 border-hot/25",
  warm: "text-warm bg-warm/10 border-warm/30",
  cold: "text-cold bg-cold/10 border-cold/25",
};
const TIER_ICONS = { hot: Flame, warm: Sun, cold: Snowflake } as const;

/** Tier chip — always icon + label, never colour alone. */
export function TierChip({ tier, className, size = "sm" }: { tier: Tier; className?: string; size?: "sm" | "md" }) {
  const Icon = TIER_ICONS[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-semibold",
        size === "sm" ? "px-1.5 py-px text-[11px]" : "px-2.5 py-0.5 text-xs",
        TIER_STYLES[tier],
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={2.4} />
      {TIER_META[tier].label}
    </span>
  );
}

export function tierColorVar(tier: Tier) {
  return `var(--${tier})`;
}

export function SourceBadge({ source, className }: { source: LeadSource; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md border border-border bg-surface-2 px-1.5 py-px font-mono text-[10.5px] text-muted", className)}>
      {SOURCE_META[source].short}
    </span>
  );
}

/** Circular score gauge, coloured by tier. */
export function ScoreRing({ score, tier, size = 40, stroke = 4, className }: { score: number; tier: Tier; size?: number; stroke?: number; className?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }} aria-label={`AI score ${score} of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tierColorVar(tier)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-display font-semibold tabular-nums" style={{ fontSize: size * 0.34 }}>
        {score}
      </span>
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const hue = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 360;
  const initialsText = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white", className)}
      style={{ background: `oklch(0.55 0.09 ${hue})` }}
      aria-hidden="true"
    >
      {initialsText}
    </span>
  );
}
