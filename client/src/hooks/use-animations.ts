/**
 * Animation Hooks
 * Custom React hooks for consistent animation patterns
 */

import { useState, useCallback } from "react";
import { useMotionValue, useSpring, useTransform } from "framer-motion";
import { gentleBounce, smoothSpring } from "@/lib/motion-presets";
import { prefersReducedMotion } from "@/lib/animations";

/**
 * Hook for hover animations with consistent behavior
 */
export function useHoverAnimation(scale: number = 1.05) {
  const [isHovered, setIsHovered] = useState(false);
  const motionValue = useMotionValue(1);
  const spring = useSpring(motionValue, gentleBounce);
  const scaleValue = useTransform(spring, (value) => value);

  const handleMouseEnter = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsHovered(true);
      motionValue.set(scale);
    }
  }, [motionValue, scale]);

  const handleMouseLeave = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsHovered(false);
      motionValue.set(1);
    }
  }, [motionValue]);

  return {
    isHovered,
    scale: scaleValue,
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
  };
}

/**
 * Hook for stagger animations on children
 */
export function useStaggerAnimation(baseDelay: number = 0.08) {
  const getStaggerDelay = useCallback(
    (index: number) => {
      if (prefersReducedMotion()) return 0;
      // Add slight randomness for organic feel
      const variation = (Math.random() - 0.5) * 0.2;
      return index * baseDelay * (1 + variation);
    },
    [baseDelay]
  );

  return {
    getStaggerDelay,
    containerVariants: {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          delayChildren: 0.1,
          staggerChildren: baseDelay,
        },
      },
    },
    itemVariants: {
      hidden: { opacity: 0, y: 20 },
      visible: {
        opacity: 1,
        y: 0,
        transition: smoothSpring,
      },
    },
  };
}

/**
 * Hook for page transition management
 */
export function usePageTransition() {
  const [isTransitioning, setIsTransitioning] = useState(false);

  const startTransition = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsTransitioning(true);
    }
  }, []);

  const endTransition = useCallback(() => {
    setIsTransitioning(false);
  }, []);

  return {
    isTransitioning,
    startTransition,
    endTransition,
    pageVariants: {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -8 },
    },
  };
}

/**
 * Hook for micro-interactions (button clicks, etc.)
 */
export function useMicroInteraction() {
  const [isPressed, setIsPressed] = useState(false);
  const motionValue = useMotionValue(1);
  const spring = useSpring(motionValue, gentleBounce);
  const scale = useTransform(spring, (value) => value);

  const handlePressStart = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsPressed(true);
      motionValue.set(0.95);
    }
  }, [motionValue]);

  const handlePressEnd = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsPressed(false);
      motionValue.set(1);
    }
  }, [motionValue]);

  return {
    isPressed,
    scale,
    onMouseDown: handlePressStart,
    onMouseUp: handlePressEnd,
    onMouseLeave: handlePressEnd,
    onTouchStart: handlePressStart,
    onTouchEnd: handlePressEnd,
  };
}

/**
 * Hook for icon animations
 */
export function useIconAnimation() {
  const [isAnimating, setIsAnimating] = useState(false);
  const motionValue = useMotionValue(1);
  const spring = useSpring(motionValue, gentleBounce);
  const scale = useTransform(spring, (value) => value);

  const animate = useCallback(() => {
    if (!prefersReducedMotion()) {
      setIsAnimating(true);
      motionValue.set(1.2);
      setTimeout(() => {
        motionValue.set(1);
        setIsAnimating(false);
      }, 300);
    }
  }, [motionValue]);

  return {
    isAnimating,
    scale,
    animate,
  };
}
