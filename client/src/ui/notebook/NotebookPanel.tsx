import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface NotebookPanelProps {
  className?: string;
  elevation?: 1 | 2;
  children: ReactNode;
}

export function NotebookPanel({ className, elevation = 2, children }: NotebookPanelProps) {
  return (
    <div className={cn("nb-paper nb-paper-wavy", `nb-elev-${elevation}`, "p-8", className)}>
      {children}
    </div>
  );
}
