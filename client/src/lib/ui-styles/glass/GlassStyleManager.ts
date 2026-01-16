/**
 * Abstract base class for managing glass UI styles
 */
import type { GlassStyleConfig } from "../types";

export abstract class GlassStyleManager {
  protected config: GlassStyleConfig;

  constructor(config: GlassStyleConfig) {
    this.config = config;
  }

  /**
   * Apply the style to the root element
   */
  abstract applyStyle(root: HTMLElement, isDark?: boolean): void;

  /**
   * Remove the style from the root element
   */
  abstract removeStyle(root: HTMLElement): void;

  /**
   * Get the display name for this style
   */
  abstract getDisplayName(): string;

  /**
   * Get the CSS class name for this style
   */
  abstract getCSSClass(): string;

  /**
   * Apply CSS custom properties to root element
   */
  protected applyCSSVariables(root: HTMLElement, vars: Record<string, string>): void {
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }

  /**
   * Add a CSS class to root element
   */
  protected addCSSClass(root: HTMLElement, className: string): void {
    root.classList.add(className);
  }

  /**
   * Remove a CSS class from root element
   */
  protected removeCSSClass(root: HTMLElement, className: string): void {
    root.classList.remove(className);
  }

  /**
   * Remove all glass-related CSS classes
   */
  protected removeAllGlassClasses(root: HTMLElement): void {
    const glassClasses = [
      "liquidglass-style",
      "amber-drift",
      "frosted-silence",
      "petal-bloom",
      "solar-wave"
    ];
    glassClasses.forEach(className => {
      root.classList.remove(className);
    });
  }
}
