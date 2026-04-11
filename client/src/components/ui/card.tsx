import * as React from "react"
import { motion } from "framer-motion"
import { useHoverAnimation } from "@/hooks/use-animations"
import { extraSmoothSpring } from "@/lib/motion-presets"
import { cn } from "@/lib/utils"
import "./ui.css"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { enableHover?: boolean }
>(({ className, enableHover = false, onMouseEnter, onMouseLeave, onDrag, onDragStart, onDragEnd, ...props }, ref) => {
  const hoverAnimation = enableHover ? useHoverAnimation(1.02) : null

  const cardClasses = cn(
    "shadcn-card",
    "texture-paper",
    enableHover && "card-hover",
    className
  )

  if (enableHover && hoverAnimation) {
    return (
      <motion.div
        ref={ref}
        className={cardClasses}
        style={{ scale: hoverAnimation.scale }}
        transition={extraSmoothSpring}
        onMouseEnter={onMouseEnter || hoverAnimation.onMouseEnter}
        onMouseLeave={onMouseLeave || hoverAnimation.onMouseLeave}
        {...(props as any)}
      />
    )
  }

  return (
    <div
      ref={ref}
      className={cardClasses}
      {...(props as any)}
    />
  )
})
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("card-header", className)} {...(props as any)} />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("card-title", className)} {...(props as any)} />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("card-description", className)} {...(props as any)} />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("card-content", className)} {...(props as any)} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("card-footer", className)} {...(props as any)} />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
