/**
 * ThemeEngine - Core coordinator for liquid glass seasonal themes
 * Manages current season, applies CSS variables, enables/disables effects
 * Integrates with PreferencesContext and maintains effect registry
 */
import { ThemeTokens } from './ThemeTokens';
import { createFallMagicTokens } from './seasons/fall.magic';
import { createWinterMagicTokens } from './seasons/winter.magic';
import { createSpringMagicTokens } from './seasons/spring.magic';
import { createSummerMagicTokens } from './seasons/summer.magic';
import { ParticlesEffect } from './effects/ParticlesEffect';
import { FrostOverlayEffect } from './effects/FrostOverlayEffect';
import { HeatHazeEffect } from './effects/HeatHazeEffect';
import type { Effect } from './effects/Effect';

export type Season = 'fall' | 'winter' | 'spring' | 'summer';
export type ThemeMode = 'magic' | 'realistic';

export interface ThemeEngineConfig {
  container?: HTMLElement;
  defaultSeason?: Season;
  mode?: ThemeMode;
  reducedMotion?: boolean;
}

export class LiquidGlassThemeEngine {
  private currentSeason: Season | null = null;
  private currentMode: ThemeMode = 'magic';
  private container: HTMLElement;
  private effects: Map<string, Effect> = new Map();
  private tokens: ThemeTokens | null = null;
  private isInitialized: boolean = false;
  private resizeObserver: ResizeObserver | null = null;
  private effectsRoot: HTMLElement | null = null;
  private activeRAFCount: number = 0; // Track active RAF loops
  private particlesDisabled: boolean = false; // Panic flag
  private effectInstanceCount: number = 0; // Track effect instances

  // Effect instances
  private particlesEffect: ParticlesEffect | null = null;
  private frostOverlayEffect: FrostOverlayEffect | null = null;
  private heatHazeEffect: HeatHazeEffect | null = null;

  constructor(config: ThemeEngineConfig = {}) {
    this.container = config.container || (typeof document !== 'undefined' ? document.documentElement : null as any);
    if (config.defaultSeason) {
      this.currentSeason = config.defaultSeason;
    }
    if (config.mode) {
      this.currentMode = config.mode;
    }
  }

  /**
   * Initialize the theme engine
   */
  init(): void {
    if (this.isInitialized) {
      return;
    }

    if (import.meta.env?.DEV) {
      console.info("[THEME] ThemeEngine init");
    }

    // Create effects root container
    if (typeof document !== 'undefined') {
      this.effectsRoot = document.createElement('div');
      this.effectsRoot.id = 'lg-effects-root';
      this.effectsRoot.style.position = 'fixed';
      this.effectsRoot.style.inset = '0';
      this.effectsRoot.style.pointerEvents = 'none';
      this.effectsRoot.style.zIndex = '1';
      document.body.appendChild(this.effectsRoot);
      
      if (import.meta.env?.DEV) {
        console.info("[THEME] effects root created", { exists: !!document.getElementById('lg-effects-root') });
      }
    }

    // Create effect instances
    this.particlesEffect = new ParticlesEffect();
    this.frostOverlayEffect = new FrostOverlayEffect();
    this.heatHazeEffect = new HeatHazeEffect();

    // Register effects
    this.effects.set('particles', this.particlesEffect);
    this.effects.set('frost', this.frostOverlayEffect);
    this.effects.set('heat', this.heatHazeEffect);
    this.effectInstanceCount = this.effects.size;

    // Mount all effects to effectsRoot instead of container
    this.effects.forEach((effect) => {
      if (this.effectsRoot) {
        effect.mount(this.effectsRoot);
      }
    });

    // Setup resize observer
    this.setupResizeObserver();

    // Apply initial season if set
    if (this.currentSeason) {
      this.setSeason(this.currentSeason);
    }

    if (import.meta.env?.DEV) {
      console.info("[THEME] ThemeEngine initialized", {
        effectsRoot: !!this.effectsRoot,
        effectCount: this.effectInstanceCount
      });
    }

    this.isInitialized = true;
  }

  /**
   * Setup resize observer for effects
   */
  private setupResizeObserver(): void {
    if (typeof window === 'undefined' || !window.ResizeObserver) {
      return;
    }

    // Debounced resize handler (150ms)
    let resizeTimeout: number | null = null;
    const debouncedResize = () => {
      if (resizeTimeout !== null) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        this.effects.forEach((effect) => {
          effect.resize();
        });
        resizeTimeout = null;
      }, 150); // 150ms debounce
    };

    this.resizeObserver = new ResizeObserver(debouncedResize);

    // Observe effectsRoot instead of container for better layering
    if (this.effectsRoot) {
      this.resizeObserver.observe(this.effectsRoot);
    } else if (this.container) {
      this.resizeObserver.observe(this.container);
    }

    // Also listen to window resize for canvas effects (debounced)
    if (typeof window !== 'undefined') {
      const resizeHandler = debouncedResize;
      window.addEventListener('resize', resizeHandler);
      (this as any)._resizeHandler = resizeHandler;
      (this as any)._resizeDebounceTimer = resizeTimeout;
    }
  }

  /**
   * Set the current season (fall, winter, spring, summer)
   */
  setSeason(seasonName: Season): void {
    if (import.meta.env?.DEV) {
      console.info("[THEME] setSeason called", { seasonName });
    }
    
    this.currentSeason = seasonName;

    // Get tokens for season
    let tokens: ThemeTokens;
    switch (seasonName) {
      case 'fall':
        tokens = createFallMagicTokens();
        break;
      case 'winter':
        tokens = createWinterMagicTokens();
        break;
      case 'spring':
        tokens = createSpringMagicTokens();
        break;
      case 'summer':
        tokens = createSummerMagicTokens();
        break;
      default:
        throw new Error(`Unknown season: ${seasonName}`);
    }

    this.tokens = tokens;

    // Apply tokens to root element
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (root) {
      // Add base liquid glass class
      root.classList.add('liquidglass-style');
      
      // Remove all season classes
      const seasonClasses = ['amber-drift', 'frosted-silence', 'petal-bloom', 'solar-wave'];
      seasonClasses.forEach(cls => root.classList.remove(cls));
      
      // Add current season class
      const seasonClassMap: Record<Season, string> = {
        fall: 'amber-drift',
        winter: 'frosted-silence',
        spring: 'petal-bloom',
        summer: 'solar-wave'
      };
      root.classList.add(seasonClassMap[seasonName]);

      // Apply tokens and data attributes
      tokens.applyToRoot(root);
      root.dataset.lgSeason = seasonName;
      root.dataset.lgMode = this.currentMode;
      
      if (import.meta.env?.DEV) {
        const computedStyle = getComputedStyle(root);
        const lgBlur = computedStyle.getPropertyValue('--lg-blur').trim() || computedStyle.getPropertyValue('--glass-blur').trim();
        const lgOpacity = computedStyle.getPropertyValue('--lg-opacity').trim() || computedStyle.getPropertyValue('--glass-opacity').trim();
        
        console.info("[THEME] set dataset", { 
          lgSeason: root.dataset.lgSeason, 
          lgMode: root.dataset.lgMode,
          hasLiquidGlassClass: root.classList.contains('liquidglass-style'),
          seasonClass: seasonClassMap[seasonName]
        });
        
        console.info("[THEME] set vars", { 
          blur: lgBlur || 'not set', 
          opacity: lgOpacity || 'not set'
        });
        
        console.info("[THEME] effects root", { 
          exists: !!document.getElementById('lg-effects-root') 
        });
      }
    }

    // Stop all effects first
    this.stopAllEffects();

    // Start appropriate effects for season
    this.startSeasonalEffects(seasonName);

    // Persist to localStorage
    this.persistSeason();
  }

  /**
   * Start effects appropriate for the season
   */
  private startSeasonalEffects(season: Season): void {
    if (!this.isInitialized) {
      this.init();
    }

    // Stop all effects first to prevent double RAF loops
    this.stopAllEffects();

    // Start particles (only if not disabled)
    if (this.particlesEffect && !this.particlesDisabled) {
      let particleType: 'leaves' | 'snow' | 'petals' | 'light' | 'none';
      let density: 'low' | 'medium' | 'high' = 'medium';

      switch (season) {
        case 'fall':
          particleType = 'leaves';
          break;
        case 'winter':
          particleType = 'snow';
          density = 'medium';
          break;
        case 'spring':
          particleType = 'petals';
          break;
        case 'summer':
          particleType = 'light';
          break;
        default:
          particleType = 'none';
      }

      try {
        this.particlesEffect.initializeParticles(particleType, density);
        this.particlesEffect.start();
        this.activeRAFCount++; // Track RAF loop
      } catch (error) {
        console.error("[THEME] Particles effect failed, disabling for session:", error);
        this.particlesDisabled = true;
      }
    }

    // Start winter-specific effects
    if (season === 'winter' && this.frostOverlayEffect) {
      try {
        this.frostOverlayEffect.start();
        this.activeRAFCount++; // Track RAF loop
      } catch (error) {
        console.error("[THEME] Frost effect failed:", error);
      }
    }

    // Start summer-specific effects
    if (season === 'summer' && this.heatHazeEffect) {
      try {
        this.heatHazeEffect.start();
        this.activeRAFCount++; // Track RAF loop
      } catch (error) {
        console.error("[THEME] Heat haze effect failed:", error);
      }
    }
  }

  /**
   * Stop all effects
   */
  private stopAllEffects(): void {
    this.activeRAFCount = 0; // Reset RAF count when stopping
    this.effects.forEach((effect) => {
      effect.stop();
    });
  }

  /**
   * Get active RAF count (for instrumentation)
   */
  getActiveRAFCount(): number {
    return this.activeRAFCount;
  }

  /**
   * Get effect instance count (for instrumentation)
   */
  getEffectInstanceCount(): number {
    return this.effectInstanceCount;
  }

  /**
   * Disable particles (panic fallback)
   */
  disableParticles(): void {
    this.particlesDisabled = true;
    if (this.particlesEffect) {
      this.particlesEffect.stop();
    }
  }

  /**
   * Set theme mode (magic or realistic)
   */
  setMode(mode: ThemeMode): void {
    this.currentMode = mode;

    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (root) {
      root.dataset.lgMode = mode;
    }

    // Re-apply season to update mode
    if (this.currentSeason) {
      this.setSeason(this.currentSeason);
    }
  }

  /**
   * Get current season
   */
  getCurrentSeason(): Season | null {
    return this.currentSeason;
  }

  /**
   * Get current mode
   */
  getCurrentMode(): ThemeMode {
    return this.currentMode;
  }

  /**
   * Get effect instance by name
   */
  getEffect(name: string): Effect | undefined {
    return this.effects.get(name);
  }

  /**
   * Get particles effect (for FPS monitoring)
   */
  getParticlesEffect(): ParticlesEffect | null {
    return this.particlesEffect;
  }

  /**
   * Check if engine is initialized
   */
  getIsInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Persist season to localStorage
   */
  private persistSeason(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      localStorage.setItem('lg-season', this.currentSeason || '');
      localStorage.setItem('lg-mode', this.currentMode);
    } catch (e) {
      // Ignore localStorage errors
    }
  }

  /**
   * Load season from localStorage
   */
  loadPersistedSeason(): Season | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const season = localStorage.getItem('lg-season') as Season | null;
      const mode = localStorage.getItem('lg-mode') as ThemeMode | null;

      if (season && ['fall', 'winter', 'spring', 'summer'].includes(season)) {
        this.currentSeason = season;
      }
      if (mode && ['magic', 'realistic'].includes(mode)) {
        this.currentMode = mode;
      }

      return this.currentSeason;
    } catch (e) {
      return null;
    }
  }

  /**
   * Destroy the theme engine and cleanup
   */
  destroy(): void {
    // Stop all effects
    this.stopAllEffects();

    // Destroy all effects
    this.effects.forEach((effect) => {
      effect.destroy();
    });
    this.effects.clear();

    // Cleanup resize observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    // Cleanup resize handler
    if (typeof window !== 'undefined') {
      const handler = (this as any)._resizeHandler;
      if (handler) {
        window.removeEventListener('resize', handler);
        delete (this as any)._resizeHandler;
      }
      // Cleanup debounce timer if exists
      if ((this as any)._resizeDebounceTimer) {
        clearTimeout((this as any)._resizeDebounceTimer);
        delete (this as any)._resizeDebounceTimer;
      }
    }

    // Remove effects root container
    if (this.effectsRoot && this.effectsRoot.parentNode) {
      this.effectsRoot.parentNode.removeChild(this.effectsRoot);
    }
    this.effectsRoot = null;

    // Remove CSS classes and data attributes from root
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (root) {
      root.classList.remove('liquidglass-style');
      const seasonClasses = ['amber-drift', 'frosted-silence', 'petal-bloom', 'solar-wave'];
      seasonClasses.forEach(cls => root.classList.remove(cls));
      delete root.dataset.lgSeason;
      delete root.dataset.lgMode;
    }

    // Clear effects references
    this.particlesEffect = null;
    this.frostOverlayEffect = null;
    this.heatHazeEffect = null;
    this.tokens = null;
    this.isInitialized = false;
  }
}

// Singleton instance (optional - can be created per-application)
let themeEngineInstance: LiquidGlassThemeEngine | null = null;

/**
 * Get or create singleton theme engine instance
 */
export function getThemeEngine(config?: ThemeEngineConfig): LiquidGlassThemeEngine {
  if (!themeEngineInstance) {
    themeEngineInstance = new LiquidGlassThemeEngine(config);
  } else if (config) {
    // If instance exists but config provided, ignore config (singleton is already initialized)
    if (import.meta.env?.DEV) {
      console.warn("[THEME] ThemeEngine singleton already exists, ignoring config");
    }
  }
  return themeEngineInstance;
}

/**
 * Reset singleton instance (useful for testing)
 */
export function resetThemeEngine(): void {
  if (themeEngineInstance) {
    themeEngineInstance.destroy();
    themeEngineInstance = null;
  }
}