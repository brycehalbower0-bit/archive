/**
 * Summer Theme - Solar Wave
 * Mood: Bright, energetic, vibrant
 */
import { SeasonalVariant } from "./SeasonalVariant";
import type { ColorPalette, ParticleConfig, LightingConfig } from "../types";

export class SolarWave extends SeasonalVariant {
  constructor() {
    super({
      name: "solar-wave",
      displayName: "Summer - Solar Wave",
      mood: "bright, energetic, vibrant",
      cssClass: "solar-wave"
    });
  }

  getColorPalette(): ColorPalette {
    return {
      primary: "180 80% 65%",   // Aqua blue
      secondary: "190 90% 70%", // Turquoise
      accent: "0 0% 100%",      // Bright white
      muted: "45 90% 75%",      // Sun yellow
      highlight: "10 85% 70%",  // Coral
      background: "180 40% 95%" // Bright background
    };
  }


  getParticleConfig(): ParticleConfig {
    return {
      type: "light",
      density: "high",
      animation: "float",
      blurBehind: true
    };
  }

  getLightingConfig(): LightingConfig {
    return {
      type: "bright",
      godRays: true,
      bloom: true,
      contrast: "high",
      shadowIntensity: 0.7
    };
  }

  applyStyle(root: HTMLElement, isDark?: boolean): void {
    super.applyStyle(root, isDark);
    this.applySeasonalOverrides(root, isDark);
    this.initializeParticles(root);

    // Apply high clarity summer glass properties
    const glassVars: Record<string, string> = {
      "--glass-tint": "180 70% 70%",
      "--glass-highlight-color": "45 90% 85%", // Bright highlights
      "--glass-animation-speed": "1.3",
      "--glass-caustics-opacity": "0.5", // Strong caustics
      "--glass-bloom-radius": "60px" // Stronger bloom
    };

    this.applyCSSVariables(root, glassVars);
  }
}
