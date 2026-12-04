import { cn } from "@/lib/utils";

export function CodeBlock({ title, children, className }: { title?: string; children: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-surface", className)}>
      {title && <div className="num border-b border-border px-3.5 py-2 text-[11px] text-subtle">{title}</div>}
      <pre className="num overflow-x-auto p-3.5 text-[12px] leading-relaxed text-muted scrollbar-thin">{children}</pre>
    </div>
  );
}
