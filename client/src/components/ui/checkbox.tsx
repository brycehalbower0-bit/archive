import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { motion } from "framer-motion"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { gentleBounce } from "@/lib/motion-presets"
import "./ui.css"

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn("checkbox", "texture-button", className)}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="checkbox-indicator" asChild>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={gentleBounce}
      >
        <Check style={{ width: "1rem", height: "1rem" }} />
      </motion.div>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
