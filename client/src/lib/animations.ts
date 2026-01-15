/**
 * Animation Utilities
 * Helper functions and constants for consistent animations across the app
 */

import { gentleBounce, smoothSpring, naturalEase, quickSnap } from "./motion-presets";

/**
 * Common animation variants for reusable patterns
 */
export const animationVariants = {
  // Button press animation
  buttonPress: {
    scale: 0.98,
    transition: quickSnap,
  },
  buttonRelease: {
    scale: 1,
    transition: gentleBounce,
  },
  
  // Card hover animation
  cardHover: {
    y: -4,
    rotate: 0.5,
    transition: smoothSpring,
  },
  cardRest: {
    y: 0,
    rotate: 0,
    transition: smoothSpring,
  },
  
  // Icon bounce
  iconBounce: {
    scale: [1, 1.2, 1],
    transition: gentleBounce,
  },
  
  // Fade in
  fadeIn: {
    opacity: 1,
    transition: naturalEase,
  },
  fadeOut: {
    opacity: 0,
    transition: naturalEase,
  },
  
  // Slide in from bottom
  slideInBottom: {
    y: 0,
    opacity: 1,
    transition: smoothSpring,
  },
  slideOutBottom: {
    y: 20,
    opacity: 0,
    transition: naturalEase,
  },
  
  // Scale in
  scaleIn: {
    scale: 1,
    opacity: 1,
    transition: smoothSpring,
  },
  scaleOut: {
    scale: 0.9,
    opacity: 0,
    transition: naturalEase,
  },
};

/**
 * Initial states for animations
 */
export const initialStates = {
  hidden: { opacity: 0 },
  hiddenBottom: { opacity: 0, y: 20 },
  hiddenTop: { opacity: 0, y: -20 },
  hiddenLeft: { opacity: 0, x: -20 },
  hiddenRight: { opacity: 0, x: 20 },
  hiddenScale: { opacity: 0, scale: 0.9 },
};

/**
 * Animate states for animations
 */
export const animateStates = {
  visible: { opacity: 1 },
  visibleBottom: { opacity: 1, y: 0 },
  visibleTop: { opacity: 1, y: 0 },
  visibleLeft: { opacity: 1, x: 0 },
  visibleRight: { opacity: 1, x: 0 },
  visibleScale: { opacity: 1, scale: 1 },
};

/**
 * Exit states for animations
 */
export const exitStates = {
  exit: { opacity: 0 },
  exitBottom: { opacity: 0, y: 20 },
  exitTop: { opacity: 0, y: -20 },
  exitLeft: { opacity: 0, x: -20 },
  exitRight: { opacity: 0, x: 20 },
  exitScale: { opacity: 0, scale: 0.9 },
};

/**
 * Stagger container variants
 */
export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.1,
      staggerChildren: 0.08,
    },
  },
};

/**
 * Stagger item variants
 */
export const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: smoothSpring,
  },
};

/**
 * Get animation props for a component
 */
export function getAnimationProps(
  variant: keyof typeof animationVariants,
  initial?: keyof typeof initialStates,
  animate?: keyof typeof animateStates
) {
  return {
    initial: initial ? initialStates[initial] : initialStates.hidden,
    animate: animate ? animateStates[animate] : animationVariants[variant],
    transition: naturalEase,
  };
}

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Get transition respecting reduced motion preference
 */
export function getAccessibleTransition(defaultTransition: any) {
  if (prefersReducedMotion()) {
    return { duration: 0.01 };
  }
  return defaultTransition;
}
