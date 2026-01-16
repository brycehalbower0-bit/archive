import * as React from "react";
import { cn } from "@/lib/utils";
import { GlassIconFrame } from "./GlassIconFrame";

export interface GlassHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  gradient?: string; // For icon frame gradient
}

const GlassHeader = React.forwardRef<HTMLDivElement, GlassHeaderProps>(
  ({ className, icon, title, subtitle, gradient, ...props }, ref) => {
    return (
      <header
        ref={ref}
        className={cn("lg-header space-y-6", className)}
        {...props}
      >
        <div className="flex items-center gap-4">
          {icon && (
            <GlassIconFrame size="lg" gradient={gradient}>
              {icon}
            </GlassIconFrame>
          )}
          <div className="space-y-2">
            <h1 className="lg-header-title">{title}</h1>
            {subtitle && (
              <p className="lg-header-subtitle">{subtitle}</p>
            )}
          </div>
        </div>
      </header>
    );
  }
);
GlassHeader.displayName = "GlassHeader";

export { GlassHeader };
