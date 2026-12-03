import { cn } from "@/lib/utils";

/** Leadloop mark: a loop that closes into an arrow — leads in, qualified out. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-[#121412] stroke-transparent dark:fill-[#1c201c] dark:stroke-white/15" strokeWidth="1" />
      <path
        d="M10.5 20.5a5.5 5.5 0 1 1 5.5-5.5v1.5a3.5 3.5 0 1 0 3.5-3.5H23"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="stroke-lime"
      />
      <path d="M20.5 9.8 23.4 13l-2.9 3.2" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="stroke-lime" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-[19px] font-semibold tracking-tight">leadloop</span>
    </span>
  );
}
