import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { NotebookIconStamp } from "./NotebookIconStamp";
import { NotebookDoodle } from "./NotebookDoodle";
import { NotebookAnnotation } from "./NotebookAnnotation";
import { NotebookTapeStrip } from "./NotebookTapeStrip";
import { useMemo } from "react";

interface NotebookToolEntryProps {
  icon: ReactNode;
  title: string;
  description: string;
  available: boolean;
  onOpen: () => void;
  stickyNote?: boolean;
  className?: string;
  index?: number; // For rotation variation
}

export function NotebookToolEntry({
  icon,
  title,
  description,
  available,
  onOpen,
  stickyNote = false,
  className,
  index = 0
}: NotebookToolEntryProps) {
  // Generate rotation variation based on index
  const rotation = useMemo(() => index % 10, [index]);
  
  // Determine decorative elements based on title/description
  const hasAnnotation = useMemo(() => {
    const lowerTitle = title.toLowerCase();
    return lowerTitle.includes("budget") || lowerTitle.includes("calendar") || lowerTitle.includes("todo");
  }, [title]);
  
  const annotationText = useMemo(() => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes("budget")) return "💰";
    if (lowerTitle.includes("calendar")) return "📅";
    if (lowerTitle.includes("todo")) return "✓";
    if (lowerTitle.includes("wordle") || lowerTitle.includes("word search")) return "⭐";
    return null;
  }, [title]);
  
  const hasTape = useMemo(() => index % 3 === 0, [index]);
  const hasDoodle = useMemo(() => index % 4 === 0, [index]);
  const doodleType = useMemo(() => {
    const allTypes: Array<"star" | "heart" | "checkmark" | "arrow" | "circle" | "stickman-waving" | "stickman-running" | "stickman-jumping" | "stickman-dancing" | "stickman-sitting" | "stickman-pointing" | "stickman-thinking" | "stickman-reading" | "stickman-celebrating" | "stickman-working" | "sticker-rainbow" | "sticker-sunshine" | "sticker-moon-stars" | "sticker-heart-eyes" | "sticker-lightning" | "sticker-flower" | "sticker-cat" | "sticker-butterfly" | "sticker-rocket" | "sticker-donut"> = [
      "star", "heart", "checkmark", "arrow", "circle",
      "stickman-waving", "stickman-running", "stickman-jumping", "stickman-dancing", "stickman-sitting",
      "stickman-pointing", "stickman-thinking", "stickman-reading", "stickman-celebrating", "stickman-working",
      "sticker-rainbow", "sticker-sunshine", "sticker-moon-stars", "sticker-heart-eyes", "sticker-lightning",
      "sticker-flower", "sticker-cat", "sticker-butterfly", "sticker-rocket", "sticker-donut"
    ];
    return allTypes[index % allTypes.length];
  }, [index]);

  return (
    <div 
      className={cn(
        "p-6 space-y-4 relative",
        stickyNote ? "nb-sticky-note" : "nb-paper nb-paper-wavy nb-elev-1",
        available && "nb-hover cursor-pointer",
        !available && "opacity-60 cursor-not-allowed",
        className
      )}
      data-rotate={stickyNote ? rotation : undefined}
      data-annotation={stickyNote && annotationText ? annotationText : undefined}
      data-tape={stickyNote && hasTape ? "top-left" : undefined}
      data-doodle={stickyNote && hasDoodle ? "true" : undefined}
      onClick={available ? onOpen : undefined}
    >
      {/* Tape strip decoration */}
      {stickyNote && hasTape && (
        <NotebookTapeStrip 
          position="top-left" 
          size="sm" 
          rotation={-15 + (index % 10)}
        />
      )}
      
      {/* Doodle decoration */}
      {stickyNote && hasDoodle && (
        <div className="absolute top-2 right-2 z-5">
          <NotebookDoodle 
            type={doodleType} 
            size="sm" 
            rotation={index * 15}
            opacity={0.5}
          />
        </div>
      )}
      
      {/* Annotation */}
      {stickyNote && annotationText && (
        <NotebookAnnotation
          text={annotationText}
          position="top-right"
          rotation={5 + (index % 10)}
        />
      )}
      
      <div className="flex items-start gap-4 relative z-1">
        <NotebookIconStamp size="md">
          {icon}
        </NotebookIconStamp>
        <div className="flex-1 space-y-2">
          <h3 className="text-xl font-bold text-[var(--nb-ink)]">{title}</h3>
          <p className="text-sm text-[var(--nb-ink-muted)] leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {!available && (
        <div className="text-xs text-[var(--nb-ink-muted)] italic text-center py-2">
          Coming Soon
        </div>
      )}
    </div>
  );
}
