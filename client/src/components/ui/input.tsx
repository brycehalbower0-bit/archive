import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { extraSmoothSpring } from "@/lib/motion-presets"
import "./ui.css"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false)

    return (
      <motion.div
        className="input-wrapper"
        style={{ position: "relative" }}
        animate={{ scale: isFocused ? 1.01 : 1 }}
        transition={extraSmoothSpring}
      >
        <input
          type={type}
          className={cn("input", "texture-input", className)}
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
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "var(--radius, 0.5rem)",
              pointerEvents: "none",
              background: `radial-gradient(circle at center, hsl(var(--ring)) 0%, transparent 70%)`,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          />
        )}
      </motion.div>
    )
  }
)
Input.displayName = "Input"

export { Input }
