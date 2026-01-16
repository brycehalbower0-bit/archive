/**
 * Spring Theme - Petal Bloom
 * Mood: Fresh, hopeful, light, alive
 */
import { SeasonalVariant } from "./SeasonalVariant";
import type { ColorPalette, ParticleConfig, LightingConfig } from "../types";

export class PetalBloom extends SeasonalVariant {
  constructor() {
    super({
      name: "petal-bloom",
      displayName: "Spring - Petal Bloom",
      mood: "fresh, hopeful, light, alive",
      cssClass: "petal-bloom"
    });
  }

  getColorPalette(): ColorPalette {
    return {
      primary: "140 50% 60%",   // Soft green
      secondary: "200 80% 75%", // Sky blue
      accent: "340 70% 75%",    // Blush pink
      muted: "50 30% 92%",      // Cream white
      highlight: "45 80% 70%",  // Light gold
      background: "140 30% 97%" // Fresh background
    };
  }


  getParticleConfig(): ParticleConfig {
    return {
      type: "petals",
      density: "medium",
      animation: "drift",
      blurBehind: false
    };
  }

  getLightingConfig(): LightingConfig {
    return {
      type: "bright",
      godRays: true,
      bloom: true,
      contrast: "low",
      shadowIntensity: 0.4
    };
  }

  applyStyle(root: HTMLElement, isDark?: boolean): void {
    super.applyStyle(root, isDark);
    this.applySeasonalOverrides(root, isDark);
    this.initializeParticles(root);

    // Apply ultra-clear spring glass properties
    const glassVars: Record<string, string> = {
      "--glass-tint": "140 40% 75%",
      "--glass-highlight-color": "50 60% 90%", // Pearlescent
      "--glass-animation-speed": "1.1",
      "--glass-opacity": "0.9", // Lighter, thinner
      "--glass-density": "0.9" // Ultra-clear
    };

    this.applyCSSVariables(root, glassVars);
  }
}
