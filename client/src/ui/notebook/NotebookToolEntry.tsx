import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { NotebookIconStamp } from "./NotebookIconStamp";

interface NotebookToolEntryProps {
  icon: ReactNode;
  title: string;
  description: string;
  available: boolean;
  onOpen: () => void;
  stickyNote?: boolean;
  className?: string;
}

export function NotebookToolEntry({
  icon,
  title,
  description,
  available,
  onOpen,
  stickyNote = false,
  className
}: NotebookToolEntryProps) {
  return (
    <div 
      className={cn(
        "p-6 space-y-4",
        stickyNote ? "nb-sticky-note" : "nb-paper nb-paper-wavy nb-elev-1",
        available && "nb-hover cursor-pointer",
        !available && "opacity-60 cursor-not-allowed",
        className
      )}
      onClick={available ? onOpen : undefined}
    >
      <div className="flex items-start gap-4">
        <NotebookIconStamp size="md">
          {icon}
        </NotebookIconStamp>
        <div className="flex-1 space-y-2">
          <h3 className="text-xl font-bold text-[var(--nb-ink)]">{title}</h3>
          <p className="text-sm text-[var(--nb-ink-muted)] leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {!available && (
        <div className="text-xs text-[var(--nb-ink-muted)] italic text-center py-2">
          Coming Soon
        </div>
      )}
    </div>
  );
}
