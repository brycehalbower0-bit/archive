import { cn } from "@/lib/utils";

interface NotebookAnnotationProps {
  text: string;
  className?: string;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "left" | "right";
  rotation?: number;
  color?: string;
}

const positionClasses = {
  "top-left": "top-2 left-2",
  "top-right": "top-2 right-2",
  "bottom-left": "bottom-2 left-2",
  "bottom-right": "bottom-2 right-2",
  "left": "top-1/2 left-2 -translate-y-1/2",
  "right": "top-1/2 right-2 -translate-y-1/2",
};

export function NotebookAnnotation({
  text,
  className,
  position = "top-right",
  rotation = 8,
  color = "hsl(48, 90%, 60%)",
}: NotebookAnnotationProps) {
  return (
    <span
      className={cn(
        "absolute pointer-events-none z-10",
        "font-handwriting text-sm font-medium",
        "text-shadow-sm",
        positionClasses[position],
        className
      )}
      style={{
        transform: `rotate(${rotation}deg)`,
        color,
        fontFamily: "'Kalam', 'Comic Sans MS', cursive",
        textShadow: "0 1px 2px rgba(0, 0, 0, 0.1)",
      }}
    >
      {text}
    </span>
  );
}
