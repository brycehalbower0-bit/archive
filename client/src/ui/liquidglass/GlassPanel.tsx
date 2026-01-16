import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 0 | 1 | 2;
}

const GlassPanel = React.forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, elevation = 1, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "lg-panel",
          elevation === 0 && "lg-elev-0",
          elevation === 1 && "lg-elev-1",
          elevation === 2 && "lg-elev-2",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
GlassPanel.displayName = "GlassPanel";

export { GlassPanel };
