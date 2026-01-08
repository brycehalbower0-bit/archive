import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  className?: string;
}

export function StatCard({ label, value, icon, trend, className }: StatCardProps) {
  return (
    <div className={cn(
      "glass-card rounded-2xl p-6 flex items-start justify-between relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300",
      className
    )}>
      <div className="z-10 relative">
        <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
        <h3 className="text-3xl font-display font-bold tracking-tight text-foreground">{value}</h3>
        {trend && (
          <p className="text-xs font-medium text-emerald-500 mt-2 bg-emerald-500/10 inline-block px-2 py-0.5 rounded-full">
            {trend}
          </p>
        )}
      </div>
      <div className="p-3 bg-primary/5 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-colors duration-300">
        {icon}
      </div>
      
      {/* Decorative gradient blob */}
      <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors duration-500" />
    </div>
  );
}
