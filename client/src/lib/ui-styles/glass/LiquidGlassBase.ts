/**
 * Base liquid glass style implementation
 */
import { GlassStyleManager } from "./GlassStyleManager";
import type { ColorPalette, GlassProperties, AnimationConfig } from "../types";

export class LiquidGlassBase extends GlassStyleManager {
  constructor() {
    const neutralPalette: ColorPalette = {
      primary: "220 90% 56%",
      secondary: "210 40% 96%",
      accent: "243 75% 59%",
      muted: "215 16% 47%",
      highlight: "210 40% 98%",
      background: "210 40% 98%"
    };

    const baseGlassProperties: GlassProperties = {
      blur: "20px",
      opacity: 0.85,
      refraction: "chromatic",
      caustics: true,
      bloom: true
    };

    const baseAnimations: AnimationConfig = {
      ripple: true,
      specularSlide: true,
      causticsShift: true,
      particleFloat: false // Base glass has no particles
    };

    super({
      name: "liquidglass",
      displayName: "Liquid Glass",
      cssClass: "liquidglass-style",
      colorPalette: neutralPalette,
      glassProperties: baseGlassProperties,
      animations: baseAnimations
    });
  }

  applyStyle(root: HTMLElement, isDark: boolean = false): void {
    // Remove any existing glass styles
    this.removeAllGlassClasses(root);

    // Add base glass class
    this.addCSSClass(root, this.config.cssClass);

    // Apply CSS variables for glass properties
    const glassVars: Record<string, string> = {
      "--glass-blur": this.config.glassProperties.blur,
      "--glass-opacity": String(this.config.glassProperties.opacity),
      "--glass-refraction-intensity": this.config.glassProperties.refraction ? "1" : "0",
      "--glass-caustics-opacity": this.config.glassProperties.caustics ? "0.3" : "0",
      "--glass-bloom-radius": this.config.glassProperties.bloom ? "40px" : "0px",
      "--glass-depth": "10px",
      "--glass-animation-speed": "1"
    };

    // Apply color palette
    const colorVars: Record<string, string> = {
      "--glass-primary": this.config.colorPalette.primary,
      "--glass-secondary": this.config.colorPalette.secondary,
      "--glass-accent": this.config.colorPalette.accent,
      "--glass-muted": this.config.colorPalette.muted,
      "--glass-highlight": this.config.colorPalette.highlight
    };

    this.applyCSSVariables(root, { ...glassVars, ...colorVars });

    // Apply dark mode class if needed
    if (isDark) {
      this.addCSSClass(root, "dark");
    }

    // Initialize interactions
    try {
      const { GlassInteractions } = require("@/lib/ui-styles/interactions/GlassInteractions");
      GlassInteractions.initializeButtons(root, this.config.name as any);
      GlassInteractions.initializeCards(root, this.config.name as any);
      GlassInteractions.handleScroll(root, this.config.name as any);
    } catch (error) {
      // Interactions are optional, fail silently
    }
  }

  removeStyle(root: HTMLElement): void {
    this.removeCSSClass(root, this.config.cssClass);
    
    // Cleanup interactions
    try {
      const { GlassInteractions } = require("@/lib/ui-styles/interactions/GlassInteractions");
      GlassInteractions.cleanup(root);
    } catch (error) {
      // Interactions cleanup is optional
    }

    // Cleanup particle container if exists
    const particleContainer = root.querySelector(".seasonal-particles");
    if (particleContainer) {
      particleContainer.remove();
    }

    // Remove particle data attributes
    root.removeAttribute("data-particles");
    root.removeAttribute("data-particle-density");
    
    // Remove glass-related CSS variables
    const varNames = [
      "--glass-blur",
      "--glass-opacity",
      "--glass-refraction-intensity",
      "--glass-caustics-opacity",
      "--glass-bloom-radius",
      "--glass-depth",
      "--glass-primary",
      "--glass-secondary",
      "--glass-accent",
      "--glass-muted",
      "--glass-highlight",
      "--glass-animation-speed",
      "--glass-tint",
      "--glass-highlight-color",
      "--glass-density",
      "--glass-frost-opacity",
      "--glass-caustics-opacity"
    ];
    
    varNames.forEach(varName => {
      root.style.removeProperty(varName);
    });
  }

  getDisplayName(): string {
    return this.config.displayName;
  }

  getCSSClass(): string {
    return this.config.cssClass;
  }
}
