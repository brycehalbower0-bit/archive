/**
 * Factory functions for creating glass style managers
 */
import type { UIStyle } from "./types";
import { GlassStyleManager } from "./glass/GlassStyleManager";
import { LiquidGlassBase } from "./glass/LiquidGlassBase";

// Import seasonal variants
import { AmberDrift } from "./seasonal/AmberDrift";
import { FrostedSilence } from "./seasonal/FrostedSilence";
import { PetalBloom } from "./seasonal/PetalBloom";
import { SolarWave } from "./seasonal/SolarWave";

/**
 * Create a glass style manager instance for the given style
 */
export function createGlassStyleManager(style: UIStyle): GlassStyleManager | null {
  switch (style) {
    case "liquidglass":
      return new LiquidGlassBase();
    
    case "amber-drift":
      return new AmberDrift();
    
    case "frosted-silence":
      return new FrostedSilence();
    
    case "petal-bloom":
      return new PetalBloom();
    
    case "solar-wave":
      return new SolarWave();
    
    default:
      return null;
  }
}

/**
 * Get display name for a UI style
 */
export function getUIStyleDisplayName(style: UIStyle): string {
  const manager = createGlassStyleManager(style);
  if (manager) {
    return manager.getDisplayName();
  }

  // Fallback for default/notebook styles
  const defaultNames: Record<"default" | "notebook", string> = {
    default: "Default",
    notebook: "Notebook"
  };
  
  return defaultNames[style as "default" | "notebook"] || style;
}

/**
 * Get all available UI styles
 */
export function getAllUIStyles(): UIStyle[] {
  return [
    "default",
    "notebook",
    "liquidglass",
    "amber-drift",
    "frosted-silence",
    "petal-bloom",
    "solar-wave"
  ];
}
