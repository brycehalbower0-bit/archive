import * as React from "react"
import { motion } from "framer-motion"
import { smoothSpring } from "@/lib/motion-presets"
import { getAccessibleTransition } from "@/lib/animations"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false)
    
    // h-9 to match icon buttons and default buttons.
    return (
      <motion.div
        className="relative"
        animate={{
          scale: isFocused ? 1.01 : 1,
        }}
        transition={getAccessibleTransition(smoothSpring)}
      >
        <input
          type={type}
          className={cn(
            "flex h-9 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background",
            "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
            "placeholder:text-muted-foreground",
            "texture-input",
            "transition-all duration-300 ease-out",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "focus-visible:border-ring focus-visible:shadow-sm",
            "hover:border-input/80",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "md:text-sm",
            className
          )}
          ref={ref}
          onFocus={(e) => {
            setIsFocused(true)
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            props.onBlur?.(e)
          }}
          {...props}
        />
        {isFocused && (
          <motion.div
            className="absolute inset-0 rounded-lg border-2 border-ring/30 pointer-events-none"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={getAccessibleTransition(smoothSpring)}
          />
        )}
      </motion.div>
    )
  }
)
Input.displayName = "Input"

export { Input }
