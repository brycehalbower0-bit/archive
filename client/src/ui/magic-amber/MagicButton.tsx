import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface MagicButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "accent";
  children: ReactNode;
}

export function MagicButton({ 
  variant = "default", 
  className, 
  children, 
  disabled,
  ...props 
}: MagicButtonProps) {
  return (
    <button
      className={cn(
        "magic-glass magic-hover magic-focus",
        "px-4 py-2 rounded-[calc(var(--magic-radius)*0.75)]",
        "font-medium transition-all duration-200",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "default" && "magic-elev-1",
        variant === "outline" && "magic-elev-0 bg-transparent",
        variant === "ghost" && "magic-elev-0 bg-transparent border-transparent",
        variant === "accent" && "magic-elev-1 text-white shadow-[0_0_20px_rgba(255,180,80,0.3)]",
        className
      )}
      style={variant === "accent" ? {
        background: `linear-gradient(135deg, var(--magic-accent), var(--magic-accent-2))`,
        borderColor: `var(--magic-accent)`
      } : undefined}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
