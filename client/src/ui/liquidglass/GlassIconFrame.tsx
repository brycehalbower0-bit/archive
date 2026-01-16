import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassIconFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg";
  gradient?: string; // CSS gradient class or style
}

const GlassIconFrame = React.forwardRef<HTMLDivElement, GlassIconFrameProps>(
  ({ className, size = "md", gradient, children, style, ...props }, ref) => {
    const sizeClasses = {
      sm: "w-12 h-12",
      md: "w-16 h-16",
      lg: "w-20 h-20",
    };

    const combinedStyle: React.CSSProperties = {
      ...style,
      ...(gradient && !gradient.startsWith("from-") 
        ? { background: gradient } 
        : {}),
    };

    return (
      <div
        ref={ref}
        className={cn(
          "lg-icon-frame",
          sizeClasses[size],
          gradient && gradient.startsWith("from-") && gradient,
          className
        )}
        style={combinedStyle}
        {...props}
      >
        {children}
      </div>
    );
  }
);
GlassIconFrame.displayName = "GlassIconFrame";

export { GlassIconFrame };
