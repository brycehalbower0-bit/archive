/**
 * Stagger Container Component
 * Animates children with staggered timing for organic feel
 */

import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/animations";
import { getAccessibleTransition } from "@/lib/animations";
import { naturalStagger, smoothSpring } from "@/lib/motion-presets";

interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerContainer({ 
  children, 
  className,
  staggerDelay = 0.08 
}: StaggerContainerProps) {
  const containerVariants = {
    ...staggerContainer,
    visible: {
      ...staggerContainer.visible,
      transition: {
        delayChildren: naturalStagger.delayChildren,
        staggerChildren: staggerDelay,
      },
    },
  };
  
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      transition={getAccessibleTransition(naturalStagger)}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  return (
    <motion.div
      variants={staggerItem}
      transition={getAccessibleTransition(smoothSpring)}
      className={className}
    >
      {children}
    </motion.div>
  );
}
