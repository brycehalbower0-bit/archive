/**
 * HeatHazeEffect - Summer-only effect
 * Creates subtle heat shimmer illusion using CSS filter layers and animated gradients
 * Does NOT distort text - only affects background layers
 */
import { Effect } from './Effect';

export class HeatHazeEffect extends Effect {
  private overlay: HTMLElement | null = null;
  private animationFrame: number | null = null;
  private offset: number = 0;

  /**
   * Mount heat haze overlay to container
   */
  mount(containerEl: HTMLElement): void {
    this.container = containerEl;

    // Create overlay element (behind content, only affects background)
    this.overlay = document.createElement('div');
    this.overlay.className = 'lg-heat-haze-overlay';
    this.overlay.style.position = 'fixed';
    this.overlay.style.inset = '0';
    this.overlay.style.pointerEvents = 'none';
    this.overlay.style.zIndex = '0'; // Behind all content
    this.overlay.style.opacity = '0';
    this.overlay.style.willChange = 'transform, opacity';

    // Apply shimmer gradient (animated)
    this.applyShimmerStyles();

    containerEl.appendChild(this.overlay);
  }

  /**
   * Apply shimmer styles with animated gradients
   */
  private applyShimmerStyles(): void {
    if (!this.overlay) return;

    // Create multiple gradient layers for depth
    this.overlay.style.background = `
      radial-gradient(
        ellipse at 25% 35%,
        rgba(100, 255, 255, 0.2) 0%,
        transparent 50%
      ),
      radial-gradient(
        ellipse at 75% 65%,
        rgba(255, 255, 150, 0.15) 0%,
        transparent 50%
      ),
      radial-gradient(
        circle at 50% 50%,
        rgba(255, 200, 100, 0.1) 0%,
        transparent 60%
      )
    `;

    // Use filter for subtle distortion (doesn't affect text)
    this.overlay.style.filter = 'blur(0.5px)';
    this.overlay.style.mixBlendMode = 'normal';
  }

  /**
   * Start heat shimmer animation
   */
  start(): void {
    if (this.isRunning || this.getReducedMotion()) {
      // In reduced motion, just show static overlay
      if (this.overlay && this.getReducedMotion()) {
        this.overlay.style.opacity = '0.3';
      }
      return;
    }

    if (!this.overlay) return;

    this.isRunning = true;
    this.offset = 0;

    // Fade in overlay
    this.overlay.style.transition = 'opacity 1s ease-in-out';
    this.overlay.style.opacity = '1';

    // Start animation
    this.animate();
  }

  /**
   * Stop heat shimmer
   */
  stop(): void {
    this.isRunning = false;

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (this.overlay) {
      this.overlay.style.opacity = '0';
    }
  }

  /**
   * Animate shimmer effect using subtle transform and opacity changes
   */
  private animate = (): void => {
    if (!this.isRunning || !this.overlay || this.getReducedMotion()) {
      return;
    }

    // Increment offset for continuous animation
    this.offset += 0.5;

    // Apply subtle shimmer using transform and opacity
    const shimmerX = Math.sin(this.offset * 0.01) * 2;
    const shimmerY = Math.cos(this.offset * 0.015) * 2;
    const opacity = 0.9 + Math.sin(this.offset * 0.02) * 0.1;

    this.overlay.style.transform = `translate(${shimmerX}px, ${shimmerY}px) scale(1.001)`;
    this.overlay.style.opacity = String(opacity);

    // Update background gradient positions for shimmer effect
    const gradientX1 = 25 + Math.sin(this.offset * 0.01) * 2;
    const gradientY1 = 35 + Math.cos(this.offset * 0.01) * 2;
    const gradientX2 = 75 + Math.cos(this.offset * 0.015) * 2;
    const gradientY2 = 65 + Math.sin(this.offset * 0.015) * 2;

    this.overlay.style.background = `
      radial-gradient(
        ellipse at ${gradientX1}% ${gradientY1}%,
        rgba(100, 255, 255, 0.2) 0%,
        transparent 50%
      ),
      radial-gradient(
        ellipse at ${gradientX2}% ${gradientY2}%,
        rgba(255, 255, 150, 0.15) 0%,
        transparent 50%
      ),
      radial-gradient(
        circle at 50% 50%,
        rgba(255, 200, 100, 0.1) 0%,
        transparent 60%
      )
    `;

    this.animationFrame = requestAnimationFrame(this.animate);
  };

  /**
   * Resize (no-op for this effect as it uses fixed positioning)
   */
  resize(): void {
    // Overlay is fixed positioned, no resize needed
  }

  /**
   * Destroy effect and cleanup
   */
  destroy(): void {
    this.stop();

    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
    }

    this.overlay = null;

    super.destroy();
  }
}