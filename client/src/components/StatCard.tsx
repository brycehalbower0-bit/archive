import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useHoverAnimation } from "@/hooks/use-animations";
import { smoothSpring } from "@/lib/motion-presets";
import { BlobBackground } from "@/components/ui/organic-shapes";
import "./StatCard.css";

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
        "stat-card glass-card texture-paper group",
        className
      )}
      style={{ scale: hoverAnimation.scale }}
      transition={smoothSpring}
      {...hoverAnimation}
    >
      <div className="stat-card__body">
        <p className="stat-card__label">{label}</p>
        <h3 className="stat-card__value">{value}</h3>
        {trend && (
          <motion.p
            className="stat-card__trend"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={smoothSpring}
          >
            {trend}
          </motion.p>
        )}
      </div>
      <motion.div
        className="stat-card__icon-wrapper"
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
        className="stat-card__blob"
      />
    </motion.div>
  );
}
