import { SOURCE_META, TIER_META } from "@/lib/constants";
import type { LeadSource, Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

const TIER_STYLES: Record<Tier, string> = {
  hot: "text-hot border-hot/25 bg-hot/10",
  warm: "text-warm border-warm/25 bg-warm/10",
  cold: "text-cold border-cold/25 bg-cold/10",
};
const TIER_GLYPH: Record<Tier, string> = { hot: "▲", warm: "■", cold: "▼" };

/** Tier chip: a shape and a label, never colour alone. */
export function TierChip({ tier, className }: { tier: Tier; className?: string }) {
  return (
    <span className={cn("inline-flex h-[18px] items-center gap-1 rounded-sm border px-1.5 text-[11px] font-medium", TIER_STYLES[tier], className)}>
      <span className="text-[7px] leading-none" aria-hidden>
        {TIER_GLYPH[tier]}
      </span>
      {TIER_META[tier].label}
    </span>
  );
}

export function tierColorVar(tier: Tier) {
  return `var(--${tier})`;
}

export function SourceBadge({ source, className }: { source: LeadSource; className?: string }) {
  return <span className={cn("num inline-flex h-[18px] items-center rounded-sm border border-border-strong px-1.5 text-[10.5px] text-muted", className)}>{SOURCE_META[source].short.toLowerCase()}</span>;
}

/** Score as a mono figure with a thin bar underneath, coloured by tier. */
export function ScoreCell({ score, tier, className }: { score: number; tier: Tier; className?: string }) {
  return (
    <span className={cn("inline-flex w-9 flex-col gap-[3px]", className)} aria-label={`Score ${score} of 100`}>
      <span className="num text-[12.5px] leading-none">{score}</span>
      <span className="h-[2px] w-full rounded-full bg-surface-3">
        <span className="block h-full rounded-full" style={{ width: `${score}%`, background: tierColorVar(tier) }} />
      </span>
    </span>
  );
}

/** Circular score gauge for the lead header. */
export function ScoreRing({ score, tier, size = 40, stroke = 3, className }: { score: number; tier: Tier; size?: number; stroke?: number; className?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }} aria-label={`Score ${score} of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={tierColorVar(tier)} strokeWidth={stroke} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - score / 100)} />
      </svg>
      <span className="num absolute" style={{ fontSize: size * 0.32 }}>
        {score}
      </span>
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const hue = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 360;
  const text = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[9.5px] font-semibold", className)}
      style={{ background: `oklch(0.32 0.05 ${hue})`, color: `oklch(0.88 0.05 ${hue})` }}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}
