/**
 * Fall Theme - Amber Drift
 * Mood: Warm, cozy, cinematic
 */
import { SeasonalVariant } from "./SeasonalVariant";
import type { ColorPalette, ParticleConfig, LightingConfig } from "../types";

export class AmberDrift extends SeasonalVariant {
  constructor() {
    super({
      name: "amber-drift",
      displayName: "Fall - Amber Drift",
      mood: "warm, cozy, cinematic",
      cssClass: "amber-drift"
    });
  }

  getColorPalette(): ColorPalette {
    return {
      primary: "30 90% 60%",    // Amber gold
      secondary: "15 95% 55%",  // Deep orange
      accent: "0 85% 50%",      // Warm reds
      muted: "25 40% 40%",      // Smoky browns
      highlight: "350 70% 75%", // Soft sunset pink
      background: "25 35% 95%"  // Warm background
    };
  }


  getParticleConfig(): ParticleConfig {
    return {
      type: "leaves",
      density: "medium",
      animation: "fall",
      blurBehind: true
    };
  }

  getLightingConfig(): LightingConfig {
    return {
      type: "warm",
      godRays: true,
      bloom: true,
      contrast: "medium",
      shadowIntensity: 0.6
    };
  }

  applyStyle(root: HTMLElement, isDark?: boolean): void {
    super.applyStyle(root, isDark);
    this.applySeasonalOverrides(root, isDark);
    this.initializeParticles(root);

    // Apply warm glass properties
    const glassVars: Record<string, string> = {
      "--glass-tint": "30 90% 60%",
      "--glass-highlight-color": "45 85% 70%", // Golden highlights
      "--glass-animation-speed": "0.8", // Slower animation
      "--glass-density": "1.1" // Honey-like density
    };

    this.applyCSSVariables(root, glassVars);
  }
}
