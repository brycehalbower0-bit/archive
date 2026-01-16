/**
 * UI Style type definitions for liquid glass system
 */

export type UIStyle = 
  | "default" 
  | "notebook" 
  | "liquidglass"
  | "amber-drift"
  | "frosted-silence"
  | "petal-bloom"
  | "solar-wave";

/**
 * Glass material types for different UI layers
 */
export enum GlassMaterial {
  Primary = "primary",    // Polished liquid glass with depth, soft internal glow, faint light ripples
  Secondary = "secondary", // Frosted glass with grain, diffusion, and blurred light bleed
  Accent = "accent"       // Crystal edges, prismatic borders, thin glowing outlines
}

/**
 * Color palette for glass styles
 */
export interface ColorPalette {
  primary: string;      // HSL format: "H S% L%"
  secondary: string;
  accent: string;
  muted: string;
  highlight: string;
  background?: string;
}

/**
 * Glass physical properties
 */
export interface GlassProperties {
  blur: string;                  // CSS blur value (e.g., "20px")
  opacity: number;               // 0-1 opacity value
  refraction?: string;           // Chromatic refraction type
  caustics?: boolean;            // Enable micro-caustics
  bloom?: boolean;               // Enable volumetric bloom
  density?: string;              // Density feel (e.g., "honey-like", "ultra-clear")
  tint?: string;                 // Color tint (e.g., "warm", "cool")
  highlightColor?: string;       // Highlight color (e.g., "golden", "white")
  animationSpeed?: number;       // Animation speed multiplier (0-1)
}

/**
 * Animation configuration
 */
export interface AnimationConfig {
  ripple?: boolean;
  specularSlide?: boolean;
  causticsShift?: boolean;
  particleFloat?: boolean;
  heatShimmer?: boolean;
  frostGrow?: boolean;
  leafFall?: boolean;
  petalDrift?: boolean;
  snowDrift?: boolean;
  [key: string]: boolean | undefined;
}

/**
 * Particle system configuration
 */
export interface ParticleConfig {
  type: "leaves" | "snow" | "petals" | "light" | "none";
  density: "low" | "medium" | "high";
  animation: string;
  blurBehind?: boolean;
}

/**
 * Lighting configuration
 */
export interface LightingConfig {
  type: "warm" | "cool" | "bright" | "dim";
  godRays?: boolean;
  bloom?: boolean;
  contrast?: "low" | "medium" | "high";
  shadowIntensity?: number;
}

/**
 * Season configuration for seasonal variants
 */
export interface SeasonConfig {
  name: string;
  displayName: string;
  mood: string;
  cssClass: string;
}

/**
 * Complete glass style configuration
 */
export interface GlassStyleConfig {
  name: string;
  displayName: string;
  cssClass: string;
  colorPalette: ColorPalette;
  glassProperties: GlassProperties;
  animations: AnimationConfig;
  particles?: ParticleConfig;
  lighting?: LightingConfig;
}
