"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function CopyField({ value, label, className, testId, multiline = false }: { value: string; label: string; className?: string; testId?: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard unavailable. Select the text and copy it.");
    }
  }
  return (
    <div className={cn("flex items-stretch overflow-hidden rounded-md border border-border-strong bg-background", className)}>
      {multiline ? (
        <pre className="num min-w-0 flex-1 overflow-x-auto px-3 py-2.5 text-[11.5px] leading-relaxed text-muted scrollbar-thin" data-testid={testId}>
          {value}
        </pre>
      ) : (
        <input readOnly value={value} aria-label={label} onFocus={(e) => e.currentTarget.select()} className="num min-w-0 flex-1 bg-transparent px-2.5 text-[11.5px] text-muted outline-none" data-testid={testId} />
      )}
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="grid w-8 shrink-0 place-items-center self-stretch border-l border-border-strong text-subtle transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        {copied ? <Check className="size-3.5 text-positive" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}
