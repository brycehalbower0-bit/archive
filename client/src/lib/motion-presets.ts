/**
 * Motion Presets
 * Physics-based easing functions and natural animation presets for Framer Motion
 */

import type { Spring, Transition } from "framer-motion";

/**
 * Gentle bounce animation - perfect for buttons and interactive elements
 * Natural spring with slight overshoot
 */
export const gentleBounce: Spring = {
  type: "spring",
  stiffness: 300,
  damping: 20,
  mass: 0.5,
};

/**
 * Smooth spring - ideal for modals and large elements
 * More controlled, less bouncy
 */
export const smoothSpring: Spring = {
  type: "spring",
  stiffness: 200,
  damping: 25,
  mass: 0.8,
};

/**
 * Ultra smooth transition - longer duration with refined easing
 * Perfect for major transitions and page changes
 */
export const ultraSmoothTransition: Transition = {
  type: "tween",
  ease: [0.25, 0.1, 0.25, 1], // Custom cubic bezier for ultra smooth feel
  duration: 0.6,
};

/**
 * Fluid transition - very smooth and gentle
 * Ideal for page transitions and large movements
 */
export const fluidTransition: Transition = {
  type: "tween",
  ease: [0.4, 0, 0.2, 1], // Smooth ease-in-out curve
  duration: 0.8,
};

/**
 * Natural ease-in-out - for transitions and page changes
 * Human-like timing curve
 */
export const naturalEase: Transition = {
  type: "tween",
  ease: [0.4, 0, 0.2, 1], // Custom cubic bezier for natural feel
  duration: 0.5, // Increased from 0.4s for smoother feel
};

/**
 * Quick snap - for micro-interactions
 * Fast, responsive feel
 */
export const quickSnap: Spring = {
  type: "spring",
  stiffness: 400,
  damping: 25,
  mass: 0.3,
};

/**
 * Slow and smooth - for large movements
 * Gentle, deliberate motion
 */
export const slowSmooth: Spring = {
  type: "spring",
  stiffness: 100,
  damping: 20,
  mass: 1.2,
};

/**
 * Extra smooth spring - very low stiffness for ultra-smooth animations
 * Perfect for subtle movements and organic feel
 */
export const extraSmoothSpring: Spring = {
  type: "spring",
  stiffness: 150,
  damping: 28,
  mass: 1.0,
};

/**
 * Organic stagger delay generator
 * Creates natural variation in stagger timing
 */
export function getStaggerDelay(index: number, baseDelay: number = 0.05): number {
  // Add slight randomness for more organic feel (±20% variation)
  const variation = (Math.random() - 0.5) * 0.2;
  return index * baseDelay * (1 + variation);
}

/**
 * Natural stagger preset for list animations
 */
export const naturalStagger = {
  delayChildren: 0.1,
  staggerChildren: 0.08,
};

/**
 * Fast stagger for quick interactions
 */
export const quickStagger = {
  delayChildren: 0.05,
  staggerChildren: 0.03,
};

/**
 * Page transition variants
 */
export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: naturalEase,
};

/**
 * Smooth page transition - longer duration with gentler motion
 * Enhanced version for smoother page changes
 */
export const smoothPageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: fluidTransition,
};

/**
 * Paper turn transition - realistic 3D page turning effect
 * Optimized for notebook-style UI with natural easing curve
 */
export const paperTurnTransition: Transition = {
  type: "tween",
  ease: [0.34, 1.56, 0.64, 1], // Enhanced ease-out-back for natural page turn
  duration: 0.7,
};

/**
 * Paper turn transition variants - complete animation config
 * For use with Framer Motion page transitions
 */
export const paperTurnTransitionVariants = {
  initial: { 
    opacity: 0,
    rotateY: -90,
    scale: 0.98,
    transformOrigin: "left center",
  },
  animate: { 
    opacity: 1,
    rotateY: 0,
    scale: 1,
    transformOrigin: "left center",
  },
  exit: { 
    opacity: 0,
    rotateY: 90,
    scale: 0.98,
    transformOrigin: "right center",
  },
  transition: paperTurnTransition,
};

/**
 * Fade transition variants
 */
export const fadeTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: naturalEase,
};

/**
 * Slide up transition variants
 */
export const slideUpTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: smoothSpring,
};

/**
 * Scale transition variants (for modals)
 */
export const scaleTransition = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: smoothSpring,
};

/**
 * Custom easing curves for natural motion
 */
export const easingCurves = {
  // Natural ease (most common)
  natural: [0.4, 0, 0.2, 1],
  // Ease out (for entrances)
  easeOut: [0, 0, 0.2, 1],
  // Ease in (for exits)
  easeIn: [0.4, 0, 1, 1],
  // Ease in-out (for transitions)
  easeInOut: [0.4, 0, 0.6, 1],
  // Gentle bounce
  gentleBounce: [0.68, -0.55, 0.265, 1.55],
};

/**
 * Get transition with custom duration
 */
export function getTransition(duration: number = 0.4): Transition {
  return {
    ...naturalEase,
    duration,
  };
}

/**
 * Get spring with custom stiffness
 */
export function getSpring(stiffness: number = 300, damping: number = 20): Spring {
  return {
    type: "spring",
    stiffness,
    damping,
    mass: 0.5,
  };
}
