import * as React from "react"
import { motion } from "framer-motion"
import { useHoverAnimation } from "@/hooks/use-animations"
import { extraSmoothSpring } from "@/lib/motion-presets"
import { cn } from "@/lib/utils"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { enableHover?: boolean }
>(({ className, enableHover = false, onMouseEnter, onMouseLeave, onDrag, onDragStart, onDragEnd, ...props }, ref) => {
  const hoverAnimation = enableHover ? useHoverAnimation(1.02) : null
  
  const cardClasses = cn(
    "shadcn-card rounded-2xl border bg-card border-card-border/50 text-card-foreground shadow-sm",
    "texture-paper transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]",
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
});
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...(props as any)}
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
    {...(props as any)}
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
    {...(props as any)}
  />
));
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...(props as any)} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...(props as any)}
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
