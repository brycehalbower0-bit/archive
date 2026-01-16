/**
 * Unit tests for ThemeEngine class management and effects root
 */
import { describe, it, expect, beforeEach, afterEach } from 'tsx/test/test';
import { LiquidGlassThemeEngine, resetThemeEngine, type Season } from '../ThemeEngine';

describe('ThemeEngine class management', () => {
  let engine: LiquidGlassThemeEngine;
  let container: HTMLElement;

  beforeEach(() => {
    resetThemeEngine(); // Reset singleton
    container = document.createElement('div');
    document.body.appendChild(container);
    engine = new LiquidGlassThemeEngine({ container });
  });

  afterEach(() => {
    if (engine) {
      engine.destroy();
    }
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
    resetThemeEngine();
    
    // Clean up document root classes
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.remove('liquidglass-style');
      ['amber-drift', 'frosted-silence', 'petal-bloom', 'solar-wave'].forEach(cls => {
        root.classList.remove(cls);
      });
      delete root.dataset.lgSeason;
      delete root.dataset.lgMode;
    }
  });

  it('should add liquidglass-style and season class when setting season', () => {
    engine.init();
    engine.setSeason('fall');
    
    const root = document.documentElement;
    expect(root.classList.contains('liquidglass-style')).toBe(true);
    expect(root.classList.contains('amber-drift')).toBe(true);
    expect(root.dataset.lgSeason).toBe('fall');
  });

  it('should add correct season class for each season', () => {
    engine.init();
    
    const seasonClassMap: Record<Season, string> = {
      fall: 'amber-drift',
      winter: 'frosted-silence',
      spring: 'petal-bloom',
      summer: 'solar-wave'
    };
    
    const seasons: Season[] = ['fall', 'winter', 'spring', 'summer'];
    
    seasons.forEach((season) => {
      engine.setSeason(season);
      const root = document.documentElement;
      expect(root.classList.contains('liquidglass-style')).toBe(true);
      expect(root.classList.contains(seasonClassMap[season])).toBe(true);
      
      // Ensure previous season classes are removed
      seasons.forEach(otherSeason => {
        if (otherSeason !== season) {
          expect(root.classList.contains(seasonClassMap[otherSeason])).toBe(false);
        }
      });
    });
  });

  it('should remove all classes when switching seasons', () => {
    engine.init();
    engine.setSeason('fall');
    
    const root = document.documentElement;
    expect(root.classList.contains('liquidglass-style')).toBe(true);
    expect(root.classList.contains('amber-drift')).toBe(true);
    
    // Switch to winter
    engine.setSeason('winter');
    expect(root.classList.contains('liquidglass-style')).toBe(true);
    expect(root.classList.contains('frosted-silence')).toBe(true);
    expect(root.classList.contains('amber-drift')).toBe(false);
  });

  it('should remove classes and data attributes when destroyed', () => {
    engine.init();
    engine.setSeason('spring');
    
    const root = document.documentElement;
    expect(root.classList.contains('liquidglass-style')).toBe(true);
    expect(root.classList.contains('petal-bloom')).toBe(true);
    expect(root.dataset.lgSeason).toBe('spring');
    expect(root.dataset.lgMode).toBe('magic');
    
    engine.destroy();
    
    expect(root.classList.contains('liquidglass-style')).toBe(false);
    expect(root.classList.contains('petal-bloom')).toBe(false);
    expect(root.dataset.lgSeason).toBeUndefined();
    expect(root.dataset.lgMode).toBeUndefined();
  });

  it('should create effects root container on init', () => {
    engine.init();
    
    const effectsRoot = document.getElementById('lg-effects-root');
    expect(effectsRoot).not.toBeNull();
    expect(effectsRoot).toBeInstanceOf(HTMLElement);
    
    if (effectsRoot) {
      expect(effectsRoot.style.position).toBe('fixed');
      expect(effectsRoot.style.pointerEvents).toBe('none');
      expect(effectsRoot.style.zIndex).toBe('1');
      expect(effectsRoot.parentNode).toBe(document.body);
    }
  });

  it('should remove effects root container on destroy', () => {
    engine.init();
    
    let effectsRoot = document.getElementById('lg-effects-root');
    expect(effectsRoot).not.toBeNull();
    
    engine.destroy();
    
    effectsRoot = document.getElementById('lg-effects-root');
    expect(effectsRoot).toBeNull();
  });

  it('should mount effects to effectsRoot not documentElement', () => {
    engine.init();
    
    const effectsRoot = document.getElementById('lg-effects-root');
    expect(effectsRoot).not.toBeNull();
    
    // Check that effects are mounted to effectsRoot
    // ParticlesEffect creates a canvas with class 'lg-particles-canvas'
    const particlesCanvas = effectsRoot?.querySelector('.lg-particles-canvas');
    expect(particlesCanvas).not.toBeNull();
    
    // Ensure it's not on documentElement directly
    const particlesOnDocElement = document.documentElement.querySelector('.lg-particles-canvas');
    expect(particlesOnDocElement).toBeNull();
  });

  it('should handle multiple init/destroy cycles without errors', () => {
    engine.init();
    engine.setSeason('summer');
    engine.destroy();
    
    // Re-initialize
    engine.init();
    engine.setSeason('fall');
    
    const root = document.documentElement;
    expect(root.classList.contains('liquidglass-style')).toBe(true);
    expect(root.classList.contains('amber-drift')).toBe(true);
    
    const effectsRoot = document.getElementById('lg-effects-root');
    expect(effectsRoot).not.toBeNull();
    
    engine.destroy();
    
    expect(root.classList.contains('liquidglass-style')).toBe(false);
    expect(document.getElementById('lg-effects-root')).toBeNull();
  });
});
