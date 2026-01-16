/**
 * Base abstract class for all theme effects
 * Provides common lifecycle: mount, start, stop, resize, destroy
 * Handles reduced motion detection and container management
 */
export abstract class Effect {
  protected container: HTMLElement | null = null;
  protected isRunning: boolean = false;
  protected reducedMotion: boolean = false;

  constructor() {
    this.detectReducedMotion();
    // Listen for changes to reduced motion preference
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      const handler = () => {
        this.reducedMotion = mediaQuery.matches;
        if (this.reducedMotion && this.isRunning) {
          this.stop();
        }
      };
      mediaQuery.addEventListener('change', handler);
      // Store handler for cleanup if needed
      (this as any)._reducedMotionHandler = handler;
    }
  }

  /**
   * Detect if user prefers reduced motion
   */
  private detectReducedMotion(): void {
    if (typeof window === 'undefined' || !window.matchMedia) {
      this.reducedMotion = false;
      return;
    }
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Mount the effect to a container element
   */
  abstract mount(containerEl: HTMLElement): void;

  /**
   * Start the effect
   */
  abstract start(): void;

  /**
   * Stop the effect
   */
  abstract stop(): void;

  /**
   * Handle container resize
   */
  abstract resize(): void;

  /**
   * Clean up and destroy the effect
   */
  destroy(): void {
    this.stop();
    this.container = null;
    
    // Cleanup reduced motion listener
    if (typeof window !== 'undefined' && window.matchMedia) {
      const handler = (this as any)._reducedMotionHandler;
      if (handler) {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        mediaQuery.removeEventListener('change', handler);
        delete (this as any)._reducedMotionHandler;
      }
    }
  }

  /**
   * Get current reduced motion state
   */
  protected getReducedMotion(): boolean {
    return this.reducedMotion;
  }

  /**
   * Check if effect should run (not in reduced motion mode)
   */
  protected shouldRun(): boolean {
    return !this.reducedMotion;
  }
}