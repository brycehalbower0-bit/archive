import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MagicHeaderProps {
  icon?: ReactNode;
  title: string;
  subtitle: string;
  className?: string;
}

export function MagicHeader({ icon, title, subtitle, className }: MagicHeaderProps) {
  return (
    <header className={cn("mb-8", className)}>
      <div className="flex items-center justify-center gap-4 mb-4">
        {icon && (
          <div className="text-[var(--magic-accent)]">
            {icon}
          </div>
        )}
        <h1 className="text-5xl font-bold text-[var(--magic-text)] tracking-tight">
          {title}
        </h1>
      </div>
      <p className="text-xl text-[var(--magic-text-muted)] text-center max-w-2xl mx-auto leading-relaxed">
        {subtitle}
      </p>
    </header>
  );
}
