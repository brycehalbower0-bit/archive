import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useHoverAnimation } from "@/hooks/use-animations";
import { smoothSpring } from "@/lib/motion-presets";
import { BlobBackground } from "@/components/ui/organic-shapes";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  className?: string;
}

export function StatCard({ label, value, icon, trend, className }: StatCardProps) {
  const hoverAnimation = useHoverAnimation(1.02);
  
  return (
    <motion.div
      className={cn(
        "glass-card rounded-2xl p-6 flex items-start justify-between relative overflow-hidden group",
        "texture-paper",
        className
      )}
      style={{ scale: hoverAnimation.scale }}
      transition={smoothSpring}
      {...hoverAnimation}
    >
      <div className="z-10 relative">
        <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
        <h3 className="text-3xl font-display font-bold tracking-tight text-foreground">{value}</h3>
        {trend && (
          <motion.p
            className="text-xs font-medium text-emerald-500 mt-2 bg-emerald-500/10 inline-block px-2 py-0.5 rounded-full"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={smoothSpring}
          >
            {trend}
          </motion.p>
        )}
      </div>
      <motion.div
        className="p-3 bg-primary/5 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-colors duration-300"
        whileHover={{ rotate: 5, scale: 1.1 }}
        transition={smoothSpring}
      >
        {icon}
      </motion.div>
      
      {/* Decorative organic blob */}
      <BlobBackground
        width={200}
        height={200}
        color="hsl(var(--primary))"
        opacity={0.05}
        className="absolute -right-12 -bottom-12 group-hover:opacity-10 transition-opacity duration-500"
      />
    </motion.div>
  );
}
