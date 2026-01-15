/**
 * Page Transition Component
 * Wraps page content with smooth fade and slide animations
 */

import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { smoothPageTransition } from "@/lib/motion-presets";
import { getAccessibleTransition } from "@/lib/animations";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const [location] = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        initial={smoothPageTransition.initial}
        animate={smoothPageTransition.animate}
        exit={smoothPageTransition.exit}
        transition={getAccessibleTransition(smoothPageTransition.transition)}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
