/**
 * Page Transition Component
 * Wraps page content with smooth fade and slide animations
 * Uses paper-turning effect when notebook style is active
 */

import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { smoothPageTransition, paperTurnTransitionVariants } from "@/lib/motion-presets";
import { getAccessibleTransition } from "@/lib/animations";
import { usePreferences } from "@/contexts/PreferencesContext";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const [location] = useLocation();
  const { uiStyle, transitionsEnabled } = usePreferences();

  // Enhanced paper turn transition for notebook style
  const paperTurnTransition = paperTurnTransitionVariants;

  // Standard transition for default style
  const standardTransition = smoothPageTransition;

  // Select transition based on style and enabled state
  const transitionConfig = uiStyle === "notebook" && transitionsEnabled 
    ? paperTurnTransition 
    : transitionsEnabled 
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
        style={{
          perspective: uiStyle === "notebook" && transitionsEnabled ? "1000px" : undefined,
          transformStyle: uiStyle === "notebook" && transitionsEnabled ? "preserve-3d" : undefined,
          backfaceVisibility: uiStyle === "notebook" && transitionsEnabled ? "hidden" : undefined,
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
