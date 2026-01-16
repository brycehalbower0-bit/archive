/**
 * Unit tests for Effect base class
 */
import { describe, it, expect, beforeEach, afterEach } from 'tsx/test/test';
import { Effect } from '../effects/Effect';

// Create a concrete implementation for testing
class TestEffect extends Effect {
  mountCalled = false;
  startCalled = false;
  stopCalled = false;
  resizeCalled = false;
  destroyCalled = false;

  mount(containerEl: HTMLElement): void {
    this.mountCalled = true;
    this.container = containerEl;
  }

  start(): void {
    this.startCalled = true;
    this.isRunning = true;
  }

  stop(): void {
    this.stopCalled = true;
    this.isRunning = false;
  }

  resize(): void {
    this.resizeCalled = true;
  }

  destroy(): void {
    this.destroyCalled = true;
    super.destroy();
  }
}

describe('Effect', () => {
  let effect: TestEffect;
  let container: HTMLElement;

  beforeEach(() => {
    effect = new TestEffect();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (effect.destroyCalled) {
      effect.destroy();
    }
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  });

  it('should create Effect instance', () => {
    expect(effect).toBeInstanceOf(Effect);
  });

  it('should mount to container', () => {
    effect.mount(container);
    expect(effect.mountCalled).toBe(true);
  });

  it('should start effect', () => {
    effect.mount(container);
    effect.start();
    expect(effect.startCalled).toBe(true);
    expect(effect.isRunning).toBe(true);
  });

  it('should stop effect', () => {
    effect.mount(container);
    effect.start();
    effect.stop();
    expect(effect.stopCalled).toBe(true);
    expect(effect.isRunning).toBe(false);
  });

  it('should handle resize', () => {
    effect.mount(container);
    effect.resize();
    expect(effect.resizeCalled).toBe(true);
  });

  it('should destroy effect and cleanup', () => {
    effect.mount(container);
    effect.destroy();
    expect(effect.destroyCalled).toBe(true);
  });

  it('should detect reduced motion preference', () => {
    // Mock matchMedia if needed
    if (typeof window !== 'undefined' && window.matchMedia) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Test that the effect can check reduced motion
      expect(typeof effect['getReducedMotion']).toBe('function');
    }
  });
});