import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MagicCardProps {
  className?: string;
  elevation?: 0 | 1 | 2;
  children: ReactNode;
}

export function MagicCard({ className, elevation = 1, children }: MagicCardProps) {
  return (
    <div className={cn("magic-glass", `magic-elev-${elevation}`, className)}>
      {children}
    </div>
  );
}
