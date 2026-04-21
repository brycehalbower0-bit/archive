/**
 * Page Transition Component
 * Wraps page content with smooth fade and slide animations
 */

import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { smoothPageTransition } from "@/lib/motion-presets";
import { getAccessibleTransition } from "@/lib/animations";
import { usePreferences } from "@/contexts/PreferencesContext";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const [location] = useLocation();
  const { transitionsEnabled } = usePreferences();

  // Standard transition
  const standardTransition = smoothPageTransition;

  // Select transition based on enabled state
  const transitionConfig = transitionsEnabled
    ? standardTransition
    : { initial: {}, animate: {}, exit: {}, transition: { duration: 0 } };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location}
        initial={transitionConfig.initial}
        animate={transitionConfig.animate}
        exit={transitionConfig.exit}
        transition={getAccessibleTransition(transitionConfig.transition)}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
