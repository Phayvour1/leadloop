import { cn } from "@/lib/utils";

/** Three ranked bars narrowing to the one lead worth a call. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-[22px] shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-accent" />
      <path d="M8 10.5h16M8 16h10.5M8 21.5h5" stroke="#09090b" strokeWidth="2.6" strokeLinecap="square" />
      <circle cx="21.5" cy="21.5" r="2.6" fill="#09090b" />
    </svg>
  );
}

export function Logo({ className, wordmarkClassName }: { className?: string; wordmarkClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className={cn("text-[15.5px] font-semibold tracking-[-0.025em]", wordmarkClassName)}>Leadloop</span>
    </span>
  );
}
