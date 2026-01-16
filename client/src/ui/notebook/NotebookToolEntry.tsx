import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { NotebookIconStamp } from "./NotebookIconStamp";
import { NotebookButton } from "./NotebookButton";
import { ArrowRight } from "lucide-react";

interface NotebookToolEntryProps {
  icon: ReactNode;
  title: string;
  description: string;
  available: boolean;
  onOpen: () => void;
  className?: string;
}

export function NotebookToolEntry({
  icon,
  title,
  description,
  available,
  onOpen,
  className
}: NotebookToolEntryProps) {
  return (
    <div className={cn("nb-paper nb-paper-wavy nb-elev-1 nb-hover p-6 space-y-4", className)}>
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
      {available ? (
        <NotebookButton
          variant="ink"
          onClick={onOpen}
          className="w-full justify-center"
        >
          Open
          <ArrowRight className="ml-2 h-4 w-4" />
        </NotebookButton>
      ) : (
        <div className="text-xs text-[var(--nb-ink-muted)] italic text-center py-2">
          Coming Soon
        </div>
      )}
    </div>
  );
}
