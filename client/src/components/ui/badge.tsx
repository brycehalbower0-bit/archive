import * as React from "react"
import { cn } from "@/lib/utils"
import "./ui.css"

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn("badge", "hover-elevate", className)}
      data-variant={variant}
      {...props}
    />
  )
}

// Compat shim for callers that use badgeVariants({ variant })
export function badgeVariants(opts?: { variant?: BadgeVariant; className?: string }): string {
  return cn("badge", opts?.className)
}

export { Badge }
