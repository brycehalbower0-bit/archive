/**
 * Custom Icon Component
 * Wrapper for custom SVG icons with consistent styling and animation support
 */

import React from "react";
import { motion, MotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { useIconAnimation } from "@/hooks/use-animations";
import { gentleBounce } from "@/lib/motion-presets";

interface CustomIconProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  children: React.ReactNode;
  animated?: boolean;
  size?: number | string;
  className?: string;
}

/**
 * CustomIcon - Wrapper for custom SVG icons
 */
export function CustomIcon({
  children,
  animated = false,
  size = 24,
  className,
  ...props
}: CustomIconProps) {
  const iconAnimation = animated ? useIconAnimation() : null;
  
  const iconContent = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("inline-block", className)}
      {...props}
    >
      {children}
    </svg>
  );
  
  if (animated && iconAnimation) {
    return (
      <motion.div
        style={{ scale: iconAnimation.scale }}
        transition={gentleBounce}
        onClick={iconAnimation.animate}
        className="custom-icon--clickable"
      >
        {iconContent}
      </motion.div>
    );
  }
  
  return iconContent;
}
