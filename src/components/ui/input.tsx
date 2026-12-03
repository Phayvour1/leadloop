import * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm outline-none transition placeholder:text-subtle focus:border-lime-strong focus:ring-2 focus:ring-lime/30",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm leading-relaxed outline-none transition placeholder:text-subtle focus:border-lime-strong focus:ring-2 focus:ring-lime/30",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-[13px] font-medium text-foreground", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-sm outline-none focus:border-lime-strong focus:ring-2 focus:ring-lime/30",
        className,
      )}
      {...props}
    />
  );
}
