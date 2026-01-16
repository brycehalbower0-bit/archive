/**
 * Abstract base class for seasonal glass variants
 */
import { LiquidGlassBase } from "../glass/LiquidGlassBase";
import type { SeasonConfig, ColorPalette, ParticleConfig, LightingConfig } from "../types";

export abstract class SeasonalVariant extends LiquidGlassBase {
  protected seasonConfig: SeasonConfig;

  constructor(seasonConfig: SeasonConfig) {
    super();
    this.seasonConfig = seasonConfig;
  }

  /**
   * Get the color palette for this season
   */
  abstract getColorPalette(): ColorPalette;

  /**
   * Get the particle configuration for this season
   */
  abstract getParticleConfig(): ParticleConfig;

  /**
   * Get the lighting configuration for this season
   */
  abstract getLightingConfig(): LightingConfig;

  /**
   * Apply seasonal overrides to base glass style
   */
  protected applySeasonalOverrides(root: HTMLElement, isDark?: boolean): void {
    const palette = this.getColorPalette();
    const lighting = this.getLightingConfig();
    
    // Apply seasonal color variables
    const colorVars: Record<string, string> = {
      "--glass-primary": palette.primary,
      "--glass-secondary": palette.secondary,
      "--glass-accent": palette.accent,
      "--glass-muted": palette.muted,
      "--glass-highlight": palette.highlight
    };

    // Apply lighting variables
    if (lighting) {
      if (lighting.shadowIntensity !== undefined) {
        colorVars["--glass-shadow-intensity"] = String(lighting.shadowIntensity);
      }
      if (lighting.contrast) {
        const contrastMap: Record<string, string> = {
          low: "0.8",
          medium: "1.0",
          high: "1.3"
        };
        colorVars["--glass-contrast"] = contrastMap[lighting.contrast] || "1.0";
      }
    }

    this.applyCSSVariables(root, colorVars);

    // Add seasonal CSS class
    this.addCSSClass(root, this.seasonConfig.cssClass);
  }

  /**
   * Initialize particle system for this season
   */
  protected initializeParticles(root: HTMLElement): void {
    const particleConfig = this.getParticleConfig();
    
    if (particleConfig.type === "none") {
      return;
    }

    // Cleanup any existing particle container first
    const existingContainer = root.querySelector(".seasonal-particles");
    if (existingContainer) {
      existingContainer.remove();
    }

    // Set data attributes for CSS particle animations
    root.setAttribute("data-particles", particleConfig.type);
    root.setAttribute("data-particle-density", particleConfig.density);

    // Create new particle container
    const particleContainer = document.createElement("div");
    particleContainer.className = "seasonal-particles";
    particleContainer.style.position = "fixed";
    particleContainer.style.inset = "0";
    particleContainer.style.pointerEvents = "none";
    particleContainer.style.zIndex = "1";
    root.appendChild(particleContainer);

    // Create particles based on density
    const densityMap = {
      low: 5,
      medium: 15,
      high: 30
    };

    const count = densityMap[particleConfig.density] || 15;

    // Create particles with staggered animation delays
    for (let i = 0; i < count; i++) {
      const particle = document.createElement("div");
      particle.className = `particle particle-${particleConfig.type}`;
      particle.style.position = "fixed";
      particle.style.left = `${Math.random() * 100}%`;
      particle.style.top = `${Math.random() * 100}%`;
      particle.style.animationDelay = `${Math.random() * 10}s`;
      particle.style.opacity = String(0.3 + Math.random() * 0.4); // Varying opacity
      particleContainer.appendChild(particle);
    }
  }

  getDisplayName(): string {
    return this.seasonConfig.displayName;
  }

  getCSSClass(): string {
    return this.seasonConfig.cssClass;
  }
}
