import * as React from "react"
import { motion } from "framer-motion"

import { cn } from "@/lib/utils"
import { smoothSpring } from "@/lib/motion-presets"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);
    
    // h-9 to match icon buttons and default buttons.
    return (
      <motion.div
        className="relative"
        animate={{
          scale: isFocused ? 1.01 : 1,
        }}
        transition={smoothSpring}
      >
        <input
          type={type}
          className={cn(
            "flex h-9 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background",
            "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
            "placeholder:text-muted-foreground",
            "texture-input",
            "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "focus-visible:border-ring focus-visible:shadow-md focus-visible:shadow-ring/20",
            "hover:border-input/80 hover:shadow-sm",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "md:text-sm",
            className
          )}
          ref={ref}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          {...props}
        />
        {isFocused && (
          <motion.div
            className="absolute inset-0 rounded-lg pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              background: `radial-gradient(circle at center, hsl(var(--ring)) 0%, transparent 70%)`,
            }}
          />
        )}
      </motion.div>
    )
  }
)
Input.displayName = "Input"

export { Input }
