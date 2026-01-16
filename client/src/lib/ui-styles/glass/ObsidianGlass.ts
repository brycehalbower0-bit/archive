/**
 * Dark mode wrapper for glass styles - Obsidian Glass
 * Deep black glass with subtle internal glow and neon seasonal accent colors
 */
import { GlassStyleManager } from "./GlassStyleManager";
import type { GlassStyleConfig } from "../types";

export class ObsidianGlass extends GlassStyleManager {
  private baseStyle: GlassStyleManager;

  constructor(baseStyle: GlassStyleManager) {
    // Create a dark variant config
    const darkConfig: GlassStyleConfig = {
      ...baseStyle['config'],
      displayName: `Obsidian ${baseStyle.getDisplayName()}`
    };
    
    super(darkConfig);
    this.baseStyle = baseStyle;
  }

  applyStyle(root: HTMLElement, isDark: boolean = true): void {
    // Apply base style first
    this.baseStyle.applyStyle(root, isDark);
    
    // Apply obsidian overrides
    this.applyObsidianOverrides(root);
  }

  private applyObsidianOverrides(root: HTMLElement): void {
    // Deep black glass base
    const obsidianVars: Record<string, string> = {
      "--glass-base": "220 15% 8%",
      "--glass-base-opacity": "0.95",
      "--glass-glow-intensity": "0.3"
    };

    this.applyCSSVariables(root, obsidianVars);
    
    // Ensure dark class is added
    this.addCSSClass(root, "dark");
  }

  removeStyle(root: HTMLElement): void {
    this.baseStyle.removeStyle(root);
    this.removeCSSClass(root, "dark");
    
    // Remove obsidian-specific variables
    const obsidianVars = [
      "--glass-base",
      "--glass-base-opacity",
      "--glass-glow-intensity"
    ];
    
    obsidianVars.forEach(varName => {
      root.style.removeProperty(varName);
    });
  }

  getDisplayName(): string {
    return `Obsidian ${this.baseStyle.getDisplayName()}`;
  }

  getCSSClass(): string {
    return `${this.baseStyle.getCSSClass()}-obsidian`;
  }
}
