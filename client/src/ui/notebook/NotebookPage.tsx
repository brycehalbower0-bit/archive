import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface NotebookPageProps {
  className?: string;
  children: ReactNode;
}

export function NotebookPage({ className, children }: NotebookPageProps) {
  return (
    <div className={cn("nb-page", className)}>
      {children}
    </div>
  );
}
