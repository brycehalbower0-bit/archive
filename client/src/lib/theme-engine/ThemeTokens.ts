/**
 * ThemeTokens - Data model for liquid glass theme CSS variables
 * Encapsulates palette, blur strength, glass tint, highlight intensity, border glow, etc.
 */
export interface ThemeTokensConfig {
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    muted: string;
    highlight: string;
    background?: string;
  };
  blur: string;
  opacity: string;
  tint: string;
  borderGlow: string;
  highlightIntensity: string;
  shadowIntensity: string;
  animationSpeed: string;
  density?: string;
  causticsOpacity?: string;
  bloomRadius?: string;
}

export class ThemeTokens {
  private config: ThemeTokensConfig;

  constructor(config: ThemeTokensConfig) {
    this.config = config;
  }

  /**
   * Apply tokens to root element as CSS variables
   */
  applyToRoot(rootEl: HTMLElement): void {
    const vars: Record<string, string> = {
      // Glass properties
      '--lg-blur': this.config.blur,
      '--lg-opacity': this.config.opacity,
      '--lg-tint': this.config.tint,
      '--lg-border-glow': this.config.borderGlow,
      '--lg-highlight-intensity': this.config.highlightIntensity,
      '--lg-shadow-intensity': this.config.shadowIntensity,
      '--lg-animation-speed': this.config.animationSpeed,
      
      // Color palette (backward compatibility with existing --glass-* vars)
      '--glass-primary': this.config.palette.primary,
      '--glass-secondary': this.config.palette.secondary,
      '--glass-accent': this.config.palette.accent,
      '--glass-muted': this.config.palette.muted,
      '--glass-highlight': this.config.palette.highlight,
      
      // Also set as --lg-* for new system
      '--lg-primary': this.config.palette.primary,
      '--lg-secondary': this.config.palette.secondary,
      '--lg-accent': this.config.palette.accent,
      '--lg-muted': this.config.palette.muted,
      '--lg-highlight': this.config.palette.highlight,
    };

    // Optional properties
    if (this.config.density) {
      vars['--lg-density'] = this.config.density;
    }
    if (this.config.causticsOpacity) {
      vars['--lg-caustics-opacity'] = this.config.causticsOpacity;
    }
    if (this.config.bloomRadius) {
      vars['--lg-bloom-radius'] = this.config.bloomRadius;
    }
    if (this.config.palette.background) {
      vars['--lg-background'] = this.config.palette.background;
    }

    // Apply all variables
    Object.entries(vars).forEach(([key, value]) => {
      rootEl.style.setProperty(key, value);
    });
  }

  /**
   * Get the configuration (read-only)
   */
  getConfig(): Readonly<ThemeTokensConfig> {
    return { ...this.config };
  }
}