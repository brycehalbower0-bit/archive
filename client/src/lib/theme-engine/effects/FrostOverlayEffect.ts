/**
 * FrostOverlayEffect - Winter-only effect
 * Creates frosted edges, crystalline noise overlay, and subtle vignette
 */
import { Effect } from './Effect';

export class FrostOverlayEffect extends Effect {
  private overlay: HTMLElement | null = null;
  private noiseCanvas: HTMLCanvasElement | null = null;
  private noiseCtx: CanvasRenderingContext2D | null = null;
  private animationFrame: number | null = null;

  /**
   * Mount frost overlay to container
   */
  mount(containerEl: HTMLElement): void {
    this.container = containerEl;

    // Create overlay element
    this.overlay = document.createElement('div');
    this.overlay.className = 'lg-frost-overlay';
    this.overlay.style.position = 'fixed';
    this.overlay.style.inset = '0';
    this.overlay.style.pointerEvents = 'none';
    this.overlay.style.zIndex = '2';
    this.overlay.style.opacity = '0';

    // Create noise canvas for crystalline texture
    this.noiseCanvas = document.createElement('canvas');
    this.noiseCanvas.className = 'lg-frost-noise';
    this.noiseCanvas.style.position = 'absolute';
    this.noiseCanvas.style.inset = '0';
    this.noiseCanvas.style.width = '100%';
    this.noiseCanvas.style.height = '100%';
    this.noiseCanvas.style.opacity = '0.25';
    this.noiseCanvas.style.mixBlendMode = 'overlay';
    this.noiseCanvas.style.pointerEvents = 'none';

    this.noiseCtx = this.noiseCanvas.getContext('2d', { alpha: true });
    if (!this.noiseCtx) {
      console.error('FrostOverlayEffect: Failed to get canvas context');
      return;
    }

    this.overlay.appendChild(this.noiseCanvas);
    containerEl.appendChild(this.overlay);

    // Initialize styles
    this.applyFrostStyles();
    this.generateNoise();

    // Resize noise canvas
    this.resize();
  }

  /**
   * Apply CSS frost styles (frosted edges, vignette)
   */
  private applyFrostStyles(): void {
    if (!this.overlay) return;

    // Vignette effect
    this.overlay.style.background = `
      radial-gradient(
        circle at center,
        transparent 0%,
        transparent 50%,
        rgba(200, 220, 255, 0.15) 100%
      )
    `;

    // Frosted edges using border gradient
    this.overlay.style.border = '1px solid transparent';
    this.overlay.style.backgroundImage = `
      ${this.overlay.style.background},
      linear-gradient(
        rgba(255, 255, 255, 0.1) 0%,
        transparent 5%,
        transparent 95%,
        rgba(200, 220, 255, 0.1) 100%
      ),
      linear-gradient(
        90deg,
        rgba(255, 255, 255, 0.1) 0%,
        transparent 5%,
        transparent 95%,
        rgba(200, 220, 255, 0.1) 100%
      )
    `;
  }

  /**
   * Generate crystalline noise texture
   */
  private generateNoise(): void {
    if (!this.noiseCanvas || !this.noiseCtx) return;

    const width = this.noiseCanvas.width;
    const height = this.noiseCanvas.height;

    // Create noise pattern using Perlin-like approach (simplified)
    const imageData = this.noiseCtx.createImageData(width, height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      // Generate noise value
      const noise = Math.random() * 255;
      
      // Crystalline pattern (more structured than random)
      const x = (i / 4) % width;
      const y = Math.floor((i / 4) / width);
      const pattern = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 128 + 128;
      const final = (noise * 0.3 + pattern * 0.7);

      data[i] = final;     // R
      data[i + 1] = final; // G
      data[i + 2] = final; // B
      data[i + 3] = 255;   // A
    }

    this.noiseCtx.putImageData(imageData, 0, 0);
  }

  /**
   * Start frost effect
   */
  start(): void {
    if (this.isRunning || this.getReducedMotion()) {
      return;
    }

    if (!this.overlay) return;

    this.isRunning = true;
    
    // Fade in overlay
    this.overlay.style.transition = 'opacity 1s ease-in-out';
    this.overlay.style.opacity = '1';

    // Animate noise if not in reduced motion
    if (!this.getReducedMotion()) {
      this.animateNoise();
    }
  }

  /**
   * Stop frost effect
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
   * Animate noise (subtle shifting)
   */
  private animateNoise = (): void => {
    if (!this.isRunning || this.getReducedMotion()) {
      return;
    }

    // Periodically regenerate noise for subtle animation
    if (Math.random() > 0.95) {
      this.generateNoise();
    }

    this.animationFrame = requestAnimationFrame(this.animateNoise);
  };

  /**
   * Resize noise canvas
   */
  resize(): void {
    if (!this.noiseCanvas || !this.noiseCtx || !this.container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = this.container.getBoundingClientRect();

    // Set display size
    this.noiseCanvas.style.width = `${rect.width}px`;
    this.noiseCanvas.style.height = `${rect.height}px`;

    // Set actual size
    this.noiseCanvas.width = rect.width * dpr;
    this.noiseCanvas.height = rect.height * dpr;

    // Regenerate noise for new size
    this.generateNoise();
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
    this.noiseCanvas = null;
    this.noiseCtx = null;

    super.destroy();
  }
}