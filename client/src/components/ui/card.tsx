import * as React from "react"
import { motion } from "framer-motion"
import { useHoverAnimation } from "@/hooks/use-animations"
import { extraSmoothSpring } from "@/lib/motion-presets"
import { cn } from "@/lib/utils"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { enableHover?: boolean; glassMaterial?: "primary" | "secondary" | "accent" }
>(({ className, enableHover = false, glassMaterial, onMouseEnter, onMouseLeave, ...props }, ref) => {
  const hoverAnimation = enableHover ? useHoverAnimation(1.02) : null
  
  const cardClasses = cn(
    "shadcn-card rounded-2xl border bg-card border-card-border/50 text-card-foreground shadow-sm",
    "texture-paper transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]",
    glassMaterial && `liquidglass-${glassMaterial} glass-caustics`,
    enableHover && "hover:shadow-md hover:border-card-border",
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
        {...props}
      />
    )
  }
  
  return (
    <div
      ref={ref}
      className={cardClasses}
      {...props}
    />
  )
});
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "text-2xl font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
}
