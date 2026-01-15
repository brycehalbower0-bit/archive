/**
 * Loading Components
 * Organic loading states with natural animations
 */

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { smoothSpring, gentleBounce } from "@/lib/motion-presets";
import { prefersReducedMotion } from "@/lib/animations";

interface OrganicSpinnerProps {
  className?: string;
  size?: number;
  color?: string;
}

/**
 * OrganicSpinner - Natural, organic loading spinner
 */
export function OrganicSpinner({ 
  className, 
  size = 32,
  color = "currentColor"
}: OrganicSpinnerProps) {
  const shouldReduceMotion = prefersReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div
        className={cn("inline-block", className)}
        style={{ width: size, height: size }}
      >
        <div
          className="border-2 border-current border-t-transparent rounded-full animate-spin"
          style={{ width: size, height: size }}
        />
      </div>
    );
  }

  return (
    <div className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.circle
          cx="12"
          cy="12"
          r="10"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="31.416"
          strokeDashoffset="31.416"
          initial={{ rotate: 0 }}
          animate={{ 
            rotate: 360,
            strokeDashoffset: [31.416, 0, 31.416],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          opacity={0.3}
        />
        <motion.circle
          cx="12"
          cy="12"
          r="8"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="25.133"
          strokeDashoffset="25.133"
          initial={{ rotate: 180 }}
          animate={{ 
            rotate: 540,
            strokeDashoffset: [25.133, 0, 25.133],
          }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          opacity={0.5}
        />
      </motion.svg>
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        animate={{
          scale: [1, 1.1, 1],
          rotate: [0, 180, 360],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <div
          className="rounded-full"
          style={{
            width: size * 0.3,
            height: size * 0.3,
            background: color,
            opacity: 0.6,
          }}
        />
      </motion.div>
    </div>
  );
}

interface SkeletonCardProps {
  className?: string;
  lines?: number;
  showShimmer?: boolean;
}

/**
 * SkeletonCard - Loading skeleton with organic shimmer effect
 */
export function SkeletonCard({ 
  className, 
  lines = 3,
  showShimmer = true 
}: SkeletonCardProps) {
  const shouldReduceMotion = prefersReducedMotion();

  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4 space-y-3",
        "texture-paper",
        showShimmer && !shouldReduceMotion && "animate-shimmer-organic",
        className
      )}
      style={
        showShimmer && !shouldReduceMotion
          ? {
              backgroundImage:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 50%, transparent 100%)",
              backgroundSize: "200% 100%",
            }
          : undefined
      }
    >
      <div className="h-4 bg-muted rounded-md w-3/4 animate-organic-pulse" />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 bg-muted/60 rounded-md"
          style={{
            width: `${100 - i * 10}%`,
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
}

interface LoadingDotsProps {
  className?: string;
  count?: number;
  size?: number;
  color?: string;
}

/**
 * LoadingDots - Organic loading dots with natural timing
 */
export function LoadingDots({ 
  className, 
  count = 3,
  size = 8,
  color = "currentColor"
}: LoadingDotsProps) {
  const shouldReduceMotion = prefersReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="rounded-full bg-current animate-pulse"
            style={{
              width: size,
              height: size,
              backgroundColor: color,
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="rounded-full"
          style={{
            width: size,
            height: size,
            backgroundColor: color,
          }}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.5, 1, 0.5],
            y: [0, -4, 0],
          }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.15,
            ease: [0.4, 0, 0.6, 1],
          }}
        />
      ))}
    </div>
  );
}
