import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassBadgeProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "accent" | "outline";
}

const GlassBadge = React.forwardRef<HTMLDivElement, GlassBadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const variantClasses = {
      default: "lg-badge-default",
      accent: "lg-badge-accent",
      outline: "lg-badge-outline",
    };

    return (
      <div
        ref={ref}
        className={cn("lg-badge", variantClasses[variant], className)}
        {...props}
      />
    );
  }
);
GlassBadge.displayName = "GlassBadge";

export { GlassBadge };
