/**
 * Factory functions for UI style utilities
 */
import type { UIStyle } from "./types";

/**
 * Get display name for a UI style
 */
export function getUIStyleDisplayName(style: UIStyle): string {
  const displayNames: Record<UIStyle, string> = {
    default: "Default",
    notebook: "Notebook",
    "magic-amber": "Magic Amber Crystal"
  };
  
  return displayNames[style] || style;
}

/**
 * Get all available UI styles
 */
export function getAllUIStyles(): UIStyle[] {
  return [
    "default",
    "notebook",
    "magic-amber"
  ];
}
