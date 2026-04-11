import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { motion } from "framer-motion"
import { useMicroInteraction } from "@/hooks/use-animations"
import { extraSmoothSpring } from "@/lib/motion-presets"
import { getOrganicRadius } from "@/lib/organic-utils"
import { cn } from "@/lib/utils"
import "./ui.css"

export type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "organic"
export type ButtonSize = "default" | "sm" | "lg" | "icon"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", asChild = false, onMouseDown, onMouseUp, onMouseLeave, onTouchStart, onTouchEnd, onDrag, onDragStart, onDragEnd, ...props }, ref) => {
    const microInteraction = useMicroInteraction()
    const organicRadius = React.useMemo(() => {
      if (variant === "organic") {
        return getOrganicRadius(size === "sm" ? "sm" : size === "lg" ? "lg" : "md")
      }
      return undefined
    }, [variant, size])

    if (asChild) {
      return (
        <Slot
          className={cn("btn", className)}
          data-variant={variant}
          data-size={size}
          ref={ref}
          style={organicRadius ? { borderRadius: organicRadius } : undefined}
          {...(props as any)}
        />
      )
    }

    return (
      <motion.button
        ref={ref}
        className={cn("btn", className)}
        data-variant={variant}
        data-size={size}
        style={{
          scale: microInteraction.scale,
          ...(organicRadius ? { borderRadius: organicRadius } : {})
        }}
        transition={extraSmoothSpring}
        onMouseDown={onMouseDown || microInteraction.onMouseDown}
        onMouseUp={onMouseUp || microInteraction.onMouseUp}
        onMouseLeave={onMouseLeave || microInteraction.onMouseLeave}
        onTouchStart={onTouchStart || microInteraction.onTouchStart}
        onTouchEnd={onTouchEnd || microInteraction.onTouchEnd}
        {...(props as any)}
      />
    )
  },
)
Button.displayName = "Button"

// Compatibility shim: callers that use buttonVariants({ variant }) can still
// get a className string. Now just returns "btn" since data-* drives styles.
export function buttonVariants(opts?: { variant?: ButtonVariant; size?: ButtonSize; className?: string }): string {
  return cn("btn", opts?.className)
}

export { Button }
