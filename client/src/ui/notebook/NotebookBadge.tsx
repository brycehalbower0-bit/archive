import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface NotebookBadgeProps {
  variant?: "default" | "accent" | "outline";
  className?: string;
  children: ReactNode;
}

export function NotebookBadge({ variant = "default", className, children }: NotebookBadgeProps) {
  return (
    <span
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
