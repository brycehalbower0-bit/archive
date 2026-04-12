import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MagicPanelProps {
  className?: string;
  elevation?: 1 | 2;
  children: ReactNode;
}

export function MagicPanel({ className, elevation = 2, children }: MagicPanelProps) {
  return (
    <div className={cn("magic-glass", `magic-elev-${elevation}`, "magic-panel", className)}>
      {children}
    </div>
  );
}
