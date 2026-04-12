import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MagicIconFrameProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
}

export function MagicIconFrame({ size = "md", className, children }: MagicIconFrameProps) {
  const sizeClasses = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-20 h-20"
  };

  return (
    <div
      className={cn(
        "magic-glass magic-hover magic-elev-0",
        "rounded-2xl",
        "flex items-center justify-center",
        "border-2",
        "transition-all duration-200",
        sizeClasses[size],
        className
      )}
      style={{
        boxShadow: "var(--magic-shadow-0), inset 0 1px 0 rgba(255, 220, 140, 0.2)"
      }}
    >
      <div className="magic-icon-frame__inner">{children}</div>
    </div>
  );
}
