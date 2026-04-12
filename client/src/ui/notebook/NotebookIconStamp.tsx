import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface NotebookIconStampProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
}

export function NotebookIconStamp({ size = "md", className, children }: NotebookIconStampProps) {
  const sizeClasses = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-20 h-20"
  };

  return (
    <div
      className={cn(
        "nb-paper nb-hover nb-elev-0",
        "rounded-full",
        "flex items-center justify-center",
        "border-2 border-[var(--nb-ink)]",
        "transition-all duration-200",
        sizeClasses[size],
        className
      )}
      style={{
        boxShadow: "var(--nb-shadow-0), inset 0 2px 4px rgba(0, 0, 0, 0.1)",
        background: "radial-gradient(circle at 30% 30%, var(--nb-surface-2), var(--nb-surface))"
      }}
    >
      <div className="relative z-10 text-[var(--nb-ink)]">{children}</div>
    </div>
  );
}
