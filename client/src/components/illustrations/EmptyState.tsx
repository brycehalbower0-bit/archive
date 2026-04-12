/**
 * Empty State Illustrations
 * Custom illustrations for empty states
 */

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { BlobBackground } from "@/components/ui/organic-shapes";
import { smoothSpring, gentleBounce } from "@/lib/motion-presets";
import { prefersReducedMotion } from "@/lib/animations";
import "./EmptyState.css";

interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
  icon?: React.ReactNode;
}

/**
 * EmptyState - Hand-drawn style empty state illustration with organic elements
 */
export function EmptyState({ title, description, className, icon }: EmptyStateProps) {
  const shouldReduceMotion = prefersReducedMotion();

  return (
    <motion.div
      className={cn("empty-state texture-paper", className)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : smoothSpring}
    >
      {/* Decorative organic blob backgrounds */}
      <BlobBackground
        width={300}
        height={300}
        color="hsl(var(--primary))"
        opacity={0.03}
        className="empty-state__blob-left"
      />
      <BlobBackground
        width={250}
        height={250}
        color="hsl(var(--muted-foreground))"
        opacity={0.02}
        className="empty-state__blob-right"
      />

      <motion.div
        className="empty-state__icon-wrapper"
        animate={{
          y: shouldReduceMotion ? 0 : [0, -4, 0],
          rotate: shouldReduceMotion ? 0 : [0, 1, -1, 0],
        }}
        transition={shouldReduceMotion ? { duration: 0.01 } : {
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {icon ? (
          <div className="empty-state__icon-muted">{icon}</div>
        ) : (
          <svg
            width="200"
            height="200"
            viewBox="0 0 200 200"
            fill="none"
            className="empty-state__svg"
          >
            {/* Hand-drawn style box */}
            <path
              d="M40 60 L160 60 L160 140 L40 140 Z"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Hand-drawn style lines inside */}
            <path
              d="M60 80 L140 80 M60 100 L140 100 M60 120 L100 120"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.5"
            />
          </svg>
        )}
      </motion.div>

      <motion.h3
        className="empty-state__title font-display"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
      >
        {title}
      </motion.h3>
      {description && (
        <motion.p
          className="empty-state__description"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        >
          {description}
        </motion.p>
      )}
    </motion.div>
  );
}

/**
 * LoadingState - Organic loading illustration
 */
export function LoadingState({ className }: { className?: string }) {
  return (
    <div className={cn("loading-state", className)}>
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        className="loading-state__spinner"
      >
        <circle
          cx="40"
          cy="40"
          r="30"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          strokeDasharray="60 20"
          strokeLinecap="round"
          opacity="0.3"
        />
        <circle
          cx="40"
          cy="40"
          r="30"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          strokeDasharray="20 60"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * ErrorState - Hand-drawn style error illustration
 */
export function ErrorState({
  title = "Something went wrong",
  description,
  className
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("error-state", className)}>
      <svg
        width="200"
        height="200"
        viewBox="0 0 200 200"
        fill="none"
        className="error-state__svg"
      >
        {/* Hand-drawn style warning triangle */}
        <path
          d="M100 40 L160 160 L40 160 Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Exclamation mark */}
        <path
          d="M100 80 L100 120"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle
          cx="100"
          cy="140"
          r="4"
          fill="currentColor"
        />
        {/* Decorative wavy lines for organic feel */}
        <path
          d="M30 50 Q40 45 50 50 T70 50"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.3"
        />
        <path
          d="M150 50 Q140 45 130 50 T110 50"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.3"
        />
      </svg>
      <h3 className="error-state__title">{title}</h3>
      {description && <p className="error-state__description">{description}</p>}
    </div>
  );
}
