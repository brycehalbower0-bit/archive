import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export interface NotebookBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "outline";
  className?: string;
  children: ReactNode;
}

export function NotebookBadge({ variant = "default", className, children, ...props }: NotebookBadgeProps) {
  return (
    <span
      {...props}
      className={cn(
        "nb-paper nb-elev-0",
        "px-2 py-1 rounded-[calc(var(--nb-radius)*0.5)]",
        "text-xs font-medium",
        "inline-flex items-center",
        variant === "default" && "bg-[var(--nb-surface)]",
        variant === "accent" && "bg-[var(--nb-accent)] text-[var(--nb-ink)] border-[var(--nb-accent)]",
        variant === "outline" && "bg-transparent border-2",
        "nb-badge-rotate",
        className
      )}
    >
      {children}
    </span>
  );
}
