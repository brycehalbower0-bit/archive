import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

interface MagicInputProps extends InputHTMLAttributes<HTMLInputElement> {}

export function MagicInput({ className, ...props }: MagicInputProps) {
  return (
    <input
      className={cn(
        "magic-glass magic-focus magic-elev-0",
        "px-3 py-2 rounded-[calc(var(--magic-radius)*0.75)]",
        "bg-[var(--magic-surface-weak)]",
        "text-[var(--magic-text)]",
        "placeholder:text-[var(--magic-text-muted)]",
        "transition-all duration-200",
        "focus:bg-[var(--magic-surface)]",
        "focus:border-[var(--magic-accent)]",
        className
      )}
      {...props}
    />
  );
}
