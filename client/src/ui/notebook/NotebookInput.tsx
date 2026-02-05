import * as React from "react";
import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

export interface NotebookInputProps extends InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export const NotebookInput = React.forwardRef<HTMLInputElement, NotebookInputProps>(function NotebookInput({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "nb-paper nb-focus",
        "px-3 py-2 rounded-[calc(var(--nb-radius)*0.75)]",
        "bg-[var(--nb-surface)] text-[var(--nb-ink)]",
        "border-2 border-[var(--nb-border)]",
        "focus:border-[var(--nb-accent-2)]",
        "transition-all duration-200",
        "placeholder:text-[var(--nb-ink-muted)]",
        className
      )}
      {...props}
    />
  );
});
