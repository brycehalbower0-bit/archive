import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { MagicIconFrame } from "./MagicIconFrame";
import { MagicButton } from "./MagicButton";

interface MagicToolTileProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  available: boolean;
  onOpen: () => void;
  className?: string;
}

export function MagicToolTile({
  icon,
  title,
  subtitle,
  available,
  onOpen,
  className
}: MagicToolTileProps) {
  return (
    <div
      className={cn(
        "magic-glass magic-hover magic-focus magic-elev-1",
        "p-8 cursor-pointer",
        "flex flex-col gap-6",
        "transition-all duration-200",
        !available && "opacity-60 cursor-not-allowed",
        className
      )}
      onClick={available ? onOpen : undefined}
      role={available ? "button" : undefined}
      tabIndex={available ? 0 : undefined}
    >
      <div className="flex items-start justify-between">
        <MagicIconFrame size="lg">
          {icon}
        </MagicIconFrame>
      </div>
      
      <div className="flex-1 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold text-[var(--magic-text)]">
            {title}
          </h3>
          {!available && (
            <span className="text-xs px-2 py-1 rounded-full bg-[var(--magic-surface-weak)] text-[var(--magic-text-muted)]">
              Coming Soon
            </span>
          )}
        </div>
        <p className="text-base text-[var(--magic-text-muted)] leading-relaxed">
          {subtitle}
        </p>
      </div>
      
      {available && (
        <MagicButton
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="mt-auto"
        >
          Open Tool
        </MagicButton>
      )}
    </div>
  );
}
