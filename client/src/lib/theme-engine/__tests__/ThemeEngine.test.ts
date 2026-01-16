/**
 * Unit tests for ThemeEngine
 */
import { describe, it, expect, beforeEach, afterEach } from 'tsx/test/test';
import { LiquidGlassThemeEngine, resetThemeEngine, type Season } from '../ThemeEngine';

describe('LiquidGlassThemeEngine', () => {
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
  });

  it('should create ThemeEngine instance', () => {
    expect(engine).toBeInstanceOf(LiquidGlassThemeEngine);
  });

  it('should initialize engine', () => {
    engine.init();
    expect(engine.getCurrentSeason()).toBeNull(); // No season set yet
  });

  it('should set season and update dataset', () => {
    engine.init();
    engine.setSeason('fall');
    
    expect(engine.getCurrentSeason()).toBe('fall');
    
    // Check that data attributes are set on documentElement
    if (typeof document !== 'undefined') {
      expect(document.documentElement.dataset.lgSeason).toBe('fall');
      expect(document.documentElement.dataset.lgMode).toBe('magic');
    }
  });

  it('should set all four seasons correctly', () => {
    engine.init();
    
    const seasons: Season[] = ['fall', 'winter', 'spring', 'summer'];
    
    seasons.forEach((season) => {
      engine.setSeason(season);
      expect(engine.getCurrentSeason()).toBe(season);
      
      if (typeof document !== 'undefined') {
        expect(document.documentElement.dataset.lgSeason).toBe(season);
      }
    });
  });

  it('should set theme mode', () => {
    engine.init();
    engine.setMode('magic');
    expect(engine.getCurrentMode()).toBe('magic');
    
    engine.setMode('realistic');
    expect(engine.getCurrentMode()).toBe('realistic');
  });

  it('should persist season to localStorage', () => {
    engine.init();
    engine.setSeason('winter');
    
    // Check localStorage
    if (typeof window !== 'undefined' && window.localStorage) {
      expect(localStorage.getItem('lg-season')).toBe('winter');
      expect(localStorage.getItem('lg-mode')).toBe('magic');
    }
  });

  it('should load persisted season from localStorage', () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('lg-season', 'spring');
      localStorage.setItem('lg-mode', 'magic');
      
      const loadedSeason = engine.loadPersistedSeason();
      expect(loadedSeason).toBe('spring');
      expect(engine.getCurrentMode()).toBe('magic');
    }
  });

  it('should get effect instances', () => {
    engine.init();
    
    const particlesEffect = engine.getParticlesEffect();
    expect(particlesEffect).not.toBeNull();
    
    const frostEffect = engine.getEffect('frost');
    expect(frostEffect).not.toBeUndefined();
    
    const heatEffect = engine.getEffect('heat');
    expect(heatEffect).not.toBeUndefined();
  });

  it('should destroy engine and cleanup', () => {
    engine.init();
    engine.setSeason('summer');
    engine.destroy();
    
    // Engine should be destroyed
    expect(engine.getCurrentSeason()).toBeNull();
  });

  it('should throw error for unknown season', () => {
    engine.init();
    
    expect(() => {
      (engine as any).setSeason('unknown' as Season);
    }).toThrow('Unknown season');
  });
});