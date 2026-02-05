import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import tapeTexture from "@/assets/patterns/tape-texture.svg";

interface NotebookTapeStripProps {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "top" | "bottom" | "left" | "right";
  size?: "sm" | "md" | "lg";
  rotation?: number;
  className?: string;
  peeled?: boolean;
}

const positionStyles: Record<NonNullable<NotebookTapeStripProps["position"]>, CSSProperties> = {
  "top-left": { top: "-4px", left: "-4px" },
  "top-right": { top: "-4px", right: "-4px" },
  "bottom-left": { bottom: "-4px", left: "-4px" },
  "bottom-right": { bottom: "-4px", right: "-4px" },
  "top": { top: "-4px", left: "50%", transform: "translateX(-50%)" },
  "bottom": { bottom: "-4px", left: "50%", transform: "translateX(-50%)" },
  "left": { left: "-4px", top: "50%", transform: "translateY(-50%)" },
  "right": { right: "-4px", top: "50%", transform: "translateY(-50%)" },
};

const sizes = {
  sm: { width: "20px", height: "8px" },
  md: { width: "30px", height: "12px" },
  lg: { width: "40px", height: "16px" },
};

export function NotebookTapeStrip({
  position = "top-left",
  size = "md",
  rotation = -15,
  className,
  peeled = false,
}: NotebookTapeStripProps) {
  const sizeStyle = sizes[size];
  const posStyle = positionStyles[position];
  
  // Adjust transform for positions that already have transform
  const transform = position === "top" || position === "bottom" || position === "left" || position === "right"
    ? `${posStyle.transform || ""} rotate(${rotation}deg)`
    : `rotate(${rotation}deg)`;

  return (
    <div
      className={cn(
        "absolute pointer-events-none z-10",
        peeled && "opacity-60",
        className
      )}
      style={{
        ...posStyle,
        ...sizeStyle,
        transform,
        backgroundImage: `url("${tapeTexture}")`,
        backgroundSize: "100% 100%",
        backgroundRepeat: "no-repeat",
        filter: "drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))",
      }}
    />
  );
}
