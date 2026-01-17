import { cn } from "@/lib/utils";

// Import all SVG assets
import stickmanWaving from "@/assets/patterns/stickman-waving.svg";
import stickmanRunning from "@/assets/patterns/stickman-running.svg";
import stickmanJumping from "@/assets/patterns/stickman-jumping.svg";
import stickmanDancing from "@/assets/patterns/stickman-dancing.svg";
import stickmanSitting from "@/assets/patterns/stickman-sitting.svg";
import stickmanPointing from "@/assets/patterns/stickman-pointing.svg";
import stickmanThinking from "@/assets/patterns/stickman-thinking.svg";
import stickmanReading from "@/assets/patterns/stickman-reading.svg";
import stickmanCelebrating from "@/assets/patterns/stickman-celebrating.svg";
import stickmanWorking from "@/assets/patterns/stickman-working.svg";
import stickerRainbow from "@/assets/patterns/sticker-rainbow.svg";
import stickerSunshine from "@/assets/patterns/sticker-sunshine.svg";
import stickerMoonStars from "@/assets/patterns/sticker-moon-stars.svg";
import stickerHeartEyes from "@/assets/patterns/sticker-heart-eyes.svg";
import stickerLightning from "@/assets/patterns/sticker-lightning.svg";
import stickerFlower from "@/assets/patterns/sticker-flower.svg";
import stickerCat from "@/assets/patterns/sticker-cat.svg";
import stickerButterfly from "@/assets/patterns/sticker-butterfly.svg";
import stickerRocket from "@/assets/patterns/sticker-rocket.svg";
import stickerDonut from "@/assets/patterns/sticker-donut.svg";

type DoodleType = 
  | "star" | "heart" | "checkmark" | "arrow" | "circle"
  | "stickman-waving" | "stickman-running" | "stickman-jumping" | "stickman-dancing" | "stickman-sitting"
  | "stickman-pointing" | "stickman-thinking" | "stickman-reading" | "stickman-celebrating" | "stickman-working"
  | "sticker-rainbow" | "sticker-sunshine" | "sticker-moon-stars" | "sticker-heart-eyes" | "sticker-lightning"
  | "sticker-flower" | "sticker-cat" | "sticker-butterfly" | "sticker-rocket" | "sticker-donut";

const assetMap: Record<string, string> = {
  "stickman-waving": stickmanWaving,
  "stickman-running": stickmanRunning,
  "stickman-jumping": stickmanJumping,
  "stickman-dancing": stickmanDancing,
  "stickman-sitting": stickmanSitting,
  "stickman-pointing": stickmanPointing,
  "stickman-thinking": stickmanThinking,
  "stickman-reading": stickmanReading,
  "stickman-celebrating": stickmanCelebrating,
  "stickman-working": stickmanWorking,
  "sticker-rainbow": stickerRainbow,
  "sticker-sunshine": stickerSunshine,
  "sticker-moon-stars": stickerMoonStars,
  "sticker-heart-eyes": stickerHeartEyes,
  "sticker-lightning": stickerLightning,
  "sticker-flower": stickerFlower,
  "sticker-cat": stickerCat,
  "sticker-butterfly": stickerButterfly,
  "sticker-rocket": stickerRocket,
  "sticker-donut": stickerDonut,
};

interface NotebookDoodleProps {
  type: DoodleType;
  className?: string;
  size?: "sm" | "md" | "lg";
  rotation?: number;
  opacity?: number;
}

const doodleSizes = {
  sm: 20,
  md: 30,
  lg: 40,
};

const stickmanSizes = {
  sm: { width: 30, height: 45 },
  md: { width: 40, height: 60 },
  lg: { width: 50, height: 75 },
};

const stickerSizes = {
  sm: 30,
  md: 40,
  lg: 50,
};

export function NotebookDoodle({ 
  type, 
  className, 
  size = "md",
  rotation = 0,
  opacity = 0.4 
}: NotebookDoodleProps) {
  const isStickman = type.startsWith("stickman-");
  const isSticker = type.startsWith("sticker-");

  // Render inline SVG for simple shapes
  const renderInlineDoodle = () => {
    switch (type) {
      case "star":
        return (
          <path 
            d="M20,5 L22,15 L32,15 L24,21 L26,31 L20,25 L14,31 L16,21 L8,15 L18,15 Z"
            fill="hsl(48, 90%, 60%)"
            stroke="hsl(48, 80%, 50%)"
            strokeWidth="0.5"
          />
        );
      case "heart":
        return (
          <path 
            d="M20,12 C20,10 18,8 16,8 C14,8 12,10 12,12 C12,14 16,18 20,22 C24,18 28,14 28,12 C28,10 26,8 24,8 C22,8 20,10 20,12 Z"
            fill="hsl(355, 65%, 65%)"
            stroke="hsl(355, 60%, 55%)"
            strokeWidth="0.5"
          />
        );
      case "checkmark":
        return (
          <path 
            d="M8,20 L15,27 L32,10"
            stroke="hsl(142, 71%, 45%)"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case "arrow":
        return (
          <path 
            d="M5,20 L30,20 M25,15 L30,20 L25,25"
            stroke="hsl(210, 90%, 60%)"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case "circle":
        return (
          <circle 
            cx="20" 
            cy="20" 
            r="8"
            stroke="hsl(48, 90%, 75%)"
            strokeWidth="1.5"
            fill="none"
          />
        );
      default:
        return null;
    }
  };

  // Render using image for complex assets
  if (isStickman || isSticker) {
    const dimensions = isStickman ? stickmanSizes[size] : { width: stickerSizes[size], height: stickerSizes[size] };
    const assetPath = assetMap[type];
    
    if (!assetPath) {
      console.warn(`Asset not found for type: ${type}`);
      return null;
    }
    
    return (
      <img
        src={assetPath}
        alt={type}
        className={cn("pointer-events-none", className)}
        style={{
          width: dimensions.width,
          height: dimensions.height,
          transform: `rotate(${rotation}deg)`,
          opacity,
        }}
      />
    );
  }

  // Render inline SVG for simple shapes
  const sizePx = doodleSizes[size];
  const viewBox = "0 0 40 40";

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={viewBox}
      className={cn("pointer-events-none", className)}
      style={{
        transform: `rotate(${rotation}deg)`,
        opacity,
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {renderInlineDoodle()}
    </svg>
  );
}
