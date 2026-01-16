/**
 * Winter Theme - Frosted Silence
 * Mood: Quiet, clean, ethereal, premium
 */
import { SeasonalVariant } from "./SeasonalVariant";
import type { ColorPalette, ParticleConfig, LightingConfig } from "../types";

export class FrostedSilence extends SeasonalVariant {
  constructor() {
    super({
      name: "frosted-silence",
      displayName: "Winter - Frosted Silence",
      mood: "quiet, clean, ethereal, premium",
      cssClass: "frosted-silence"
    });
  }

  getColorPalette(): ColorPalette {
    return {
      primary: "200 90% 85%",   // Ice blue
      secondary: "0 0% 98%",    // Pearl white
      accent: "190 70% 70%",    // Pale cyan
      muted: "220 15% 75%",     // Silver-gray
      highlight: "210 50% 45%", // Deep arctic blue
      background: "210 30% 96%" // Cool background
    };
  }


  getParticleConfig(): ParticleConfig {
    return {
      type: "snow",
      density: "medium",
      animation: "drift",
      blurBehind: false
    };
  }

  getLightingConfig(): LightingConfig {
    return {
      type: "cool",
      godRays: false,
      bloom: true,
      contrast: "high",
      shadowIntensity: 0.3
    };
  }

  applyStyle(root: HTMLElement, isDark?: boolean): void {
    super.applyStyle(root, isDark);
    this.applySeasonalOverrides(root, isDark);
    this.initializeParticles(root);

    // Apply cool frosted glass properties
    const glassVars: Record<string, string> = {
      "--glass-tint": "200 50% 85%",
      "--glass-highlight-color": "0 0% 100%", // White highlights
      "--glass-animation-speed": "1.2",
      "--glass-frost-opacity": "0.3" // Frosted effect
    };

    this.applyCSSVariables(root, glassVars);
  }
}
