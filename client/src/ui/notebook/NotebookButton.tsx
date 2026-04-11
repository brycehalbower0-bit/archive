import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface NotebookButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ink" | "paper" | "ghost";
  children: ReactNode;
}

export function NotebookButton({ 
  variant = "default", 
  className, 
  children, 
  disabled,
  ...props 
}: NotebookButtonProps) {
  return (
    <button
      className={cn(
        "nb-paper nb-hover nb-focus nb-active",
        "px-4 py-2 rounded-[calc(var(--nb-radius)*0.75)]",
        "font-medium transition-all duration-200",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "default" && "nb-elev-1 bg-[var(--nb-surface)]",
        variant === "outline" && "nb-elev-0 bg-transparent border-2",
        variant === "ink" && "nb-elev-0 bg-[var(--nb-ink)] text-[var(--nb-surface)] border-[var(--nb-ink)]",
        variant === "paper" && "nb-elev-1 bg-[var(--nb-surface-2)]",
        variant === "ghost" && "nb-elev-0 bg-transparent hover:bg-[var(--nb-surface-2)] border-transparent",
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
