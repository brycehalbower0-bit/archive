import type { UIStyle } from "@/contexts/PreferencesContext";

export const LIQUIDGLASS_STYLES: UIStyle[] = [
  "amber-drift",
  "frosted-silence", 
  "petal-bloom",
  "solar-wave",
  "liquidglass" // legacy base
];

export function isLiquidGlassMode(uiStyle: UIStyle): boolean {
  return LIQUIDGLASS_STYLES.includes(uiStyle);
}
