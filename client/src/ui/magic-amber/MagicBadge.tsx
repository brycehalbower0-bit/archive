import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MagicBadgeProps {
  variant?: "default" | "accent" | "outline";
  className?: string;
  children: ReactNode;
}

export function MagicBadge({ variant = "default", className, children }: MagicBadgeProps) {
  return (
    <span
      className={cn(
        "magic-glass magic-elev-0",
        "px-2 py-1 rounded-[calc(var(--magic-radius)*0.5)]",
        "text-xs font-medium",
        "inline-flex items-center",
        variant === "default" && "bg-[var(--magic-surface-weak)]",
        variant === "accent" && "bg-[hsla(30,90%,60%,0.2)] border-[var(--magic-accent)] text-[var(--magic-accent)]",
        variant === "outline" && "bg-transparent",
        className
      )}
    >
      {children}
    </span>
  );
}
