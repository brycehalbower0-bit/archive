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
        "magic-glass magic-hover magic-focus magic-elev-1 magic-tool-tile",
        !available && "magic-tool-tile--unavailable",
        className
      )}
      onClick={available ? onOpen : undefined}
      role={available ? "button" : undefined}
      tabIndex={available ? 0 : undefined}
    >
      <div className="magic-tool-tile__icon-row">
        <MagicIconFrame size="lg">
          {icon}
        </MagicIconFrame>
      </div>

      <div className="magic-tool-tile__body">
        <div className="magic-tool-tile__title-row">
          <h3 className="magic-tool-tile__title">
            {title}
          </h3>
          {!available && (
            <span className="magic-tool-tile__coming-soon">
              Coming Soon
            </span>
          )}
        </div>
        <p className="magic-tool-tile__subtitle">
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
          className="magic-tool-tile__open-btn"
        >
          Open Tool
        </MagicButton>
      )}
    </div>
  );
}
