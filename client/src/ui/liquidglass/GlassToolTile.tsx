import * as React from "react";
import { cn } from "@/lib/utils";
import { GlassIconFrame } from "./GlassIconFrame";
import { GlassButton } from "./GlassButton";
import { ArrowRight } from "lucide-react";

export interface GlassToolTileProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  color?: string; // Gradient class like "from-blue-500 to-cyan-500"
  available?: boolean;
  onOpen?: () => void;
}

const GlassToolTile = React.forwardRef<HTMLDivElement, GlassToolTileProps>(
  ({ 
    className, 
    icon, 
    title, 
    subtitle, 
    color = "from-primary to-primary/80",
    available = true,
    onOpen,
    onClick,
    ...props 
  }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!available) return;
      if (onClick) onClick(e);
      if (onOpen && !e.isPropagationStopped()) {
        onOpen();
      }
    };

    return (
      <div
        ref={ref}
        className={cn(
          "lg-tool-tile cursor-pointer",
          !available && "opacity-60 cursor-not-allowed",
          className
        )}
        onClick={handleClick}
        {...props}
      >
        <div className="lg-tool-tile-header">
          <GlassIconFrame size="lg" gradient={color ? `bg-gradient-to-br ${color}` : undefined}>
            <div className="text-white">
              {icon}
            </div>
          </GlassIconFrame>
        </div>
        
        <div className="lg-tool-tile-content">
          <h3 className="lg-tool-tile-title">{title}</h3>
          <p className="lg-tool-tile-subtitle">{subtitle}</p>
        </div>
        
        {available && (
          <GlassButton
            variant="accent"
            size="md"
            className="mt-auto"
            onClick={(e) => {
              e.stopPropagation();
              onOpen?.();
            }}
          >
            Open Tool
            <ArrowRight className="ml-2 h-4 w-4" />
          </GlassButton>
        )}
        
        {!available && (
          <div className="lg-badge mt-auto">
            Coming Soon
          </div>
        )}
      </div>
    );
  }
);
GlassToolTile.displayName = "GlassToolTile";

export { GlassToolTile };
