import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface NotebookCardProps {
  className?: string;
  elevation?: 0 | 1 | 2;
  children: ReactNode;
}

export function NotebookCard({ className, elevation = 1, children }: NotebookCardProps) {
  return (
    <div className={cn("nb-paper nb-paper-wavy", `nb-elev-${elevation}`, className)}>
      {children}
    </div>
  );
}
