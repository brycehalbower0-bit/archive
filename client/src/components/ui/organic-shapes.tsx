/**
 * Organic Shape Components
 */

import React from "react"
import { generateBlobPath, generateHandDrawnBorder } from "@/lib/organic-utils"
import { cn } from "@/lib/utils"
import "./ui.css"

interface BlobBackgroundProps {
  width?: number
  height?: number
  points?: number
  variance?: number
  className?: string
  color?: string
  opacity?: number
  style?: React.CSSProperties
}

export function BlobBackground({
  width = 200,
  height = 200,
  points = 8,
  variance = 0.3,
  className,
  color = "currentColor",
  opacity = 0.1,
  style,
}: BlobBackgroundProps) {
  const path = React.useMemo(
    () => generateBlobPath(width, height, points, variance),
    [width, height, points, variance]
  )

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("blob-bg", className)}
      style={{ opacity, ...style }}
    >
      <path d={path} fill={color} />
    </svg>
  )
}

interface HandDrawnBorderProps {
  width: number
  height: number
  roughness?: number
  className?: string
  strokeColor?: string
  strokeWidth?: number
  fill?: string
  style?: React.CSSProperties
}

export function HandDrawnBorder({
  width,
  height,
  roughness = 0.02,
  className,
  strokeColor = "currentColor",
  strokeWidth = 1,
  fill = "none",
  style,
}: HandDrawnBorderProps) {
  const path = React.useMemo(
    () => generateHandDrawnBorder(width, height, roughness),
    [width, height, roughness]
  )

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("hand-drawn-border", className)}
      style={style}
    >
      <path
        d={path}
        fill={fill}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

interface OrganicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  showBlob?: boolean
  showBorder?: boolean
  blobColor?: string
}

export function OrganicCard({
  children,
  className,
  showBlob = true,
  showBorder = false,
  blobColor = "hsl(var(--primary))",
  ...props
}: OrganicCardProps) {
  return (
    <div className={cn("organic-card", className)} {...props}>
      {showBlob && (
        <BlobBackground
          width={300}
          height={300}
          color={blobColor}
          opacity={0.05}
          style={{ position: "absolute", right: "-5rem", bottom: "-5rem" }}
        />
      )}
      {showBorder && (
        <HandDrawnBorder
          width={400}
          height={200}
          strokeColor="hsl(var(--border))"
          strokeWidth={1}
          style={{ opacity: 0.3 }}
        />
      )}
      <div className="organic-card-inner">{children}</div>
    </div>
  )
}

interface OrganicButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost"
  size?: "sm" | "md" | "lg"
}

export function OrganicButton({
  children,
  className,
  variant = "default",
  size = "md",
  ...props
}: OrganicButtonProps) {
  return (
    <button
      className={cn("organic-btn", className)}
      data-variant={variant}
      data-size={size}
      style={{ borderRadius: "0.5rem 0.6rem 0.4rem 0.55rem" }}
      {...props}
    >
      {children}
    </button>
  )
}
