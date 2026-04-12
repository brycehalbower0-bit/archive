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
    <header className={cn("magic-header", className)}>
      <div className="magic-header__title-row">
        {icon && (
          <div className="magic-header__icon">
            {icon}
          </div>
        )}
        <h1 className="magic-header__title">
          {title}
        </h1>
      </div>
      <p className="magic-header__subtitle">
        {subtitle}
      </p>
    </header>
  );
}
