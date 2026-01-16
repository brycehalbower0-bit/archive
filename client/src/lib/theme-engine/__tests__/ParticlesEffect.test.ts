/**
 * Unit tests for ParticlesEffect
 */
import { describe, it, expect, beforeEach, afterEach } from 'tsx/test/test';
import { ParticlesEffect } from '../effects/ParticlesEffect';

describe('ParticlesEffect', () => {
  let effect: ParticlesEffect;
  let container: HTMLElement;

  beforeEach(() => {
    effect = new ParticlesEffect();
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '600px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (effect) {
      effect.destroy();
    }
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  });

  it('should create ParticlesEffect instance', () => {
    expect(effect).toBeInstanceOf(ParticlesEffect);
  });

  it('should mount canvas to container', () => {
    effect.mount(container);
    
    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(canvas?.className).toBe('lg-particles-canvas');
  });

  it('should initialize particles for different types', () => {
    effect.mount(container);
    
    const types: Array<'leaves' | 'snow' | 'petals' | 'light'> = ['leaves', 'snow', 'petals', 'light'];
    
    types.forEach((type) => {
      effect.initializeParticles(type, 'medium');
      // Particles should be initialized
      expect(effect['particles'].length).toBeGreaterThan(0);
    });
  });

  it('should handle reduced motion by not starting animation', () => {
    // Mock reduced motion
    if (typeof window !== 'undefined' && window.matchMedia) {
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = (query: string) => {
        if (query === '(prefers-reduced-motion: reduce)') {
          return {
            matches: true,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            dispatchEvent: () => true,
          } as MediaQueryList;
        }
        return originalMatchMedia(query);
      };
    }
    
    const reducedMotionEffect = new ParticlesEffect();
    reducedMotionEffect.mount(container);
    reducedMotionEffect.initializeParticles('snow', 'medium');
    
    // Start should not start animation in reduced motion
    reducedMotionEffect.start();
    expect(reducedMotionEffect['animationFrame']).toBeNull();
    
    reducedMotionEffect.destroy();
  });

  it('should resize canvas on container resize', () => {
    effect.mount(container);
    
    const canvas = container.querySelector('canvas');
    const initialWidth = canvas?.width || 0;
    
    // Simulate resize
    container.style.width = '1200px';
    container.style.height = '800px';
    effect.resize();
    
    const newWidth = canvas?.width || 0;
    // Width should have changed (accounting for devicePixelRatio)
    expect(newWidth).not.toBe(initialWidth);
  });

  it('should stop animation when stopped', () => {
    effect.mount(container);
    effect.initializeParticles('leaves', 'medium');
    effect.start();
    
    // Animation should be running
    expect(effect['isRunning']).toBe(true);
    
    effect.stop();
    
    // Animation should be stopped
    expect(effect['isRunning']).toBe(false);
    expect(effect['animationFrame']).toBeNull();
  });

  it('should get FPS for debug panel', () => {
    effect.mount(container);
    const fps = effect.getFPS();
    
    // Should return a number (initial FPS is 60)
    expect(typeof fps).toBe('number');
    expect(fps).toBeGreaterThanOrEqual(0);
  });

  it('should destroy and cleanup canvas', () => {
    effect.mount(container);
    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();
    
    effect.destroy();
    
    // Canvas should be removed
    const canvasAfterDestroy = container.querySelector('canvas');
    expect(canvasAfterDestroy).toBeNull();
  });
});