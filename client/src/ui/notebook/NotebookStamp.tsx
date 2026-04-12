import { cn } from "@/lib/utils";

interface NotebookStampProps {
  text: string;
  variant?: "default" | "approved" | "new" | "featured" | "date";
  className?: string;
  rotation?: number;
  date?: string;
}

const variantStyles = {
  default: {
    borderColor: "hsl(0, 0%, 40%)",
    textColor: "hsl(0, 0%, 30%)",
    bgColor: "hsl(0, 0%, 95%)",
  },
  approved: {
    borderColor: "hsl(142, 71%, 45%)",
    textColor: "hsl(142, 71%, 35%)",
    bgColor: "hsl(142, 30%, 90%)",
  },
  new: {
    borderColor: "hsl(48, 90%, 60%)",
    textColor: "hsl(48, 90%, 50%)",
    bgColor: "hsl(48, 50%, 95%)",
  },
  featured: {
    borderColor: "hsl(355, 65%, 65%)",
    textColor: "hsl(355, 65%, 55%)",
    bgColor: "hsl(355, 30%, 95%)",
  },
  date: {
    borderColor: "hsl(210, 90%, 60%)",
    textColor: "hsl(210, 90%, 50%)",
    bgColor: "hsl(210, 30%, 95%)",
  },
};

export function NotebookStamp({
  text,
  variant = "default",
  className,
  rotation = -2,
  date,
}: NotebookStampProps) {
  const style = variantStyles[variant];

  return (
    <div
      className={cn(
        "inline-block px-3 py-1 rounded-sm",
        "border-2 border-dashed",
        "font-handwriting font-bold text-xs uppercase",
        "pointer-events-none",
        "opacity-90",
        className
      )}
      style={{
        transform: `rotate(${rotation}deg)`,
        borderColor: style.borderColor,
        color: style.textColor,
        backgroundColor: style.bgColor,
        fontFamily: "'Kalam', 'Comic Sans MS', cursive",
        textShadow: "0 1px 1px rgba(0, 0, 0, 0.1)",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.3)",
      }}
    >
      {text}
      {date && (
        <div className="text-[0.65rem] mt-0.5 opacity-80">
          {date}
        </div>
      )}
    </div>
  );
}
