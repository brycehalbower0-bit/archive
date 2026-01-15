/**
 * Organic Shape Components
 * Reusable components for organic, hand-drawn style visual elements
 */

import React from "react";
import { generateBlobPath, generateHandDrawnBorder } from "@/lib/organic-utils";
import { cn } from "@/lib/utils";

interface BlobBackgroundProps {
  width?: number;
  height?: number;
  points?: number;
  variance?: number;
  className?: string;
  color?: string;
  opacity?: number;
}

/**
 * BlobBackground - Organic blob shape for decorative backgrounds
 */
export function BlobBackground({
  width = 200,
  height = 200,
  points = 8,
  variance = 0.3,
  className,
  color = "currentColor",
  opacity = 0.1,
}: BlobBackgroundProps) {
  const path = React.useMemo(
    () => generateBlobPath(width, height, points, variance),
    [width, height, points, variance]
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("absolute pointer-events-none", className)}
      style={{ opacity }}
    >
      <path d={path} fill={color} />
    </svg>
  );
}

interface HandDrawnBorderProps {
  width: number;
  height: number;
  roughness?: number;
  className?: string;
  strokeColor?: string;
  strokeWidth?: number;
  fill?: string;
}

/**
 * HandDrawnBorder - Hand-drawn style border using SVG path
 */
export function HandDrawnBorder({
  width,
  height,
  roughness = 0.02,
  className,
  strokeColor = "currentColor",
  strokeWidth = 1,
  fill = "none",
}: HandDrawnBorderProps) {
  const path = React.useMemo(
    () => generateHandDrawnBorder(width, height, roughness),
    [width, height, roughness]
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("absolute inset-0 pointer-events-none", className)}
    >
      <path
        d={path}
        fill={fill}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface OrganicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  showBlob?: boolean;
  showBorder?: boolean;
  blobColor?: string;
}

/**
 * OrganicCard - Card component with organic styling
 */
export function OrganicCard({
  children,
  className,
  showBlob = true,
  showBorder = false,
  blobColor = "hsl(var(--primary))",
  ...props
}: OrganicCardProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl p-6 overflow-hidden",
        "border border-border/50",
        className
      )}
      {...props}
    >
      {showBlob && (
        <BlobBackground
          width={300}
          height={300}
          color={blobColor}
          opacity={0.05}
          className="absolute -right-20 -bottom-20"
        />
      )}
      {showBorder && (
        <HandDrawnBorder
          width={400}
          height={200}
          strokeColor="hsl(var(--border))"
          strokeWidth={1}
          className="opacity-30"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

interface OrganicButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

/**
 * OrganicButton - Button with organic, irregular border radius
 */
export function OrganicButton({
  children,
  className,
  variant = "default",
  size = "md",
  ...props
}: OrganicButtonProps) {
  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg",
  };

  const variantClasses = {
    default: "bg-primary text-primary-foreground",
    outline: "border border-border bg-background",
    ghost: "bg-transparent hover:bg-accent",
  };

  return (
    <button
      className={cn(
        "relative inline-flex items-center justify-center",
        "font-medium transition-all duration-300",
        "hover:scale-105 active:scale-95",
        sizeClasses[size],
        variantClasses[variant],
        // Organic border radius - slightly irregular
        "rounded-[0.5rem_0.6rem_0.4rem_0.55rem]",
        className
      )}
      style={{
        borderRadius: "0.5rem 0.6rem 0.4rem 0.55rem",
      }}
      {...props}
    >
      {children}
    </button>
  );
}
