import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { motion } from "framer-motion"
import { useMicroInteraction } from "@/hooks/use-animations"
import { extraSmoothSpring } from "@/lib/motion-presets"
import { getOrganicRadius } from "@/lib/organic-utils"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0" +
  " transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)] texture-button" +
  " hover:shadow-md hover:-translate-y-0.5 active:translate-y-0",
  {
      variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground border border-primary-border",
        destructive:
          "bg-destructive text-destructive-foreground border border-destructive-border",
        outline:
          // Shows the background color of whatever card / sidebar / accent background it is inside of.
          // Inherits the current text color.
          " border [border-color:var(--button-outline)]  shadow-xs active:shadow-none ",
        secondary: "border bg-secondary text-secondary-foreground border border-secondary-border ",
        // Add a transparent border so that when someone toggles a border on later, it doesn't shift layout/size.
        ghost: "border border-transparent",
        organic:
          "bg-primary text-primary-foreground border border-primary-border",
      },
      // Heights are set as "min" heights, because sometimes Ai will place large amount of content
      // inside buttons. With a min-height they will look appropriate with small amounts of content,
      // but will expand to fit large amounts of content.
      size: {
        default: "min-h-9 px-4 py-2",
        sm: "min-h-8 rounded-md px-3 text-xs",
        lg: "min-h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, onMouseDown, onMouseUp, onMouseLeave, onTouchStart, onTouchEnd, onDrag, onDragStart, onDragEnd, ...props }, ref) => {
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
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          style={organicRadius ? { borderRadius: organicRadius } : undefined}
          {...(props as any)}
        />
      )
    }
    
    return (
      <motion.button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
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

export { Button, buttonVariants }
