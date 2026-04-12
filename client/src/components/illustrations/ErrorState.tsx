/**
 * Error State Illustrations
 * Custom illustrations for error states with organic styling
 */

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { BlobBackground } from "@/components/ui/organic-shapes";
import { ErrorIcon } from "@/components/icons/FeatureIcons";
import { smoothSpring, gentleBounce } from "@/lib/motion-presets";
import { prefersReducedMotion } from "@/lib/animations";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  className?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/**
 * ErrorState - Organic error state illustration
 */
export function ErrorState({
  title = "Something went wrong",
  description = "We encountered an error. Please try again.",
  className,
  onRetry,
  retryLabel = "Try Again",
}: ErrorStateProps) {
  const shouldReduceMotion = prefersReducedMotion();

  return (
    <motion.div
      className={cn(
        "relative flex flex-col items-center justify-center p-12 text-center",
        "texture-paper rounded-2xl border border-destructive/20",
        className
      )}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : smoothSpring}
    >
      {/* Decorative organic blob backgrounds */}
      <BlobBackground
        width={300}
        height={300}
        color="hsl(var(--destructive))"
        opacity={0.03}
        className="absolute -left-20 -top-20"
      />
      <BlobBackground
        width={250}
        height={250}
        color="hsl(var(--muted-foreground))"
        opacity={0.02}
        className="absolute -right-16 -bottom-16"
      />

      <motion.div
        className="relative mb-6 text-destructive"
        animate={{
          scale: shouldReduceMotion ? 1 : [1, 1.1, 1],
        }}
        transition={shouldReduceMotion ? { duration: 0.01 } : {
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <ErrorIcon size={64} />
      </motion.div>

      <motion.h3
        className="text-xl font-semibold mb-2 font-display text-destructive"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={shouldReduceMotion ? { duration: 0.01 } : { delay: 0.1, ...smoothSpring }}
      >
        {title}
      </motion.h3>

      {description && (
        <motion.p
          className="text-sm text-muted-foreground max-w-md mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={shouldReduceMotion ? { duration: 0.01 } : { delay: 0.2, ...smoothSpring }}
        >
          {description}
        </motion.p>
      )}

      {onRetry && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={shouldReduceMotion ? { duration: 0.01 } : { delay: 0.3, ...smoothSpring }}
        >
          <Button
            variant="outline"
            onClick={onRetry}
            className="border-destructive/20 hover:border-destructive/40 hover:bg-destructive/5"
          >
            {retryLabel}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
