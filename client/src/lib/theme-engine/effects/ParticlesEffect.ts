/**
 * ParticlesEffect - Canvas-based particle system for seasonal ambient effects
 * Supports: Fall (leaves), Winter (snow), Spring (petals + pollen), Summer (light motes)
 */
import { Effect } from './Effect';

export type ParticleType = 'leaves' | 'snow' | 'petals' | 'light' | 'none';
export type DevicePerformance = 'low' | 'medium' | 'high';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  colorIndex: number;
}

interface ParticleConfig {
  type: ParticleType;
  density: 'low' | 'medium' | 'high';
  colors: string[];
  sizeRange: [number, number];
  speedRange: [number, number];
  rotationRange: [number, number];
}

export class ParticlesEffect extends Effect {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private particles: Particle[] = [];
  private animationFrame: number | null = null;
  private activeRAF: number | null = null; // Track RAF ID
  private particleConfig: ParticleConfig | null = null;
  private devicePerformance: DevicePerformance = 'medium';
  private isVisible: boolean = true;
  private lastFrameTime: number = 0;
  private fps: number = 60;
  private densityMultiplier: number = 1;

  constructor() {
    super();
    this.detectDevicePerformance();
    this.setupVisibilityHandler();
  }

  /**
   * Detect device performance based on hardware and frame timing
   */
  private detectDevicePerformance(): void {
    if (typeof navigator === 'undefined') {
      this.devicePerformance = 'medium';
      return;
    }

    const cores = navigator.hardwareConcurrency || 4;
    
    // Simple heuristic: cores + frame timing
    if (cores <= 2) {
      this.devicePerformance = 'low';
      this.densityMultiplier = 0.6;
    } else if (cores >= 8) {
      this.devicePerformance = 'high';
      this.densityMultiplier = 1.2;
    } else {
      this.devicePerformance = 'medium';
      this.densityMultiplier = 1.0;
    }
  }

  /**
   * Setup visibility change handler to pause animation
   */
  private setupVisibilityHandler(): void {
    if (typeof document === 'undefined') return;
    
    const handler = () => {
      this.isVisible = !document.hidden;
      if (!this.isVisible && this.isRunning) {
        // Pause animation (don't stop completely)
        if (this.animationFrame !== null) {
          cancelAnimationFrame(this.animationFrame);
          this.animationFrame = null;
        }
      } else if (this.isVisible && this.isRunning && !this.getReducedMotion()) {
        // Resume animation
        this.animate();
      }
    };

    document.addEventListener('visibilitychange', handler);
    (this as any)._visibilityHandler = handler;
  }

  /**
   * Get particle configuration for season type
   */
  private getParticleConfigForType(type: ParticleType): ParticleConfig {
    switch (type) {
      case 'leaves':
        return {
          type: 'leaves',
          density: 'medium',
          colors: ['#d97706', '#f59e0b', '#fbbf24', '#fcd34d'],
          sizeRange: [8, 16],
          speedRange: [0.5, 2],
          rotationRange: [0.5, 3],
        };
      case 'snow':
        return {
          type: 'snow',
          density: 'medium',
          colors: ['#ffffff', '#e0e7ff', '#c7d2fe'],
          sizeRange: [2, 6],
          speedRange: [0.3, 1.5],
          rotationRange: [0, 0.5],
        };
      case 'petals':
        return {
          type: 'petals',
          density: 'medium',
          colors: ['#f472b6', '#fda4af', '#fce7f3', '#a7f3d0', '#d1fae5'],
          sizeRange: [6, 12],
          speedRange: [0.4, 1.8],
          rotationRange: [0.5, 2],
        };
      case 'light':
        return {
          type: 'light',
          density: 'medium',
          colors: ['#ffffff', '#64ffff', '#ffff96'],
          sizeRange: [2, 5],
          speedRange: [0.2, 1.2],
          rotationRange: [0, 0.3],
        };
      default:
        return {
          type: 'none',
          density: 'low',
          colors: [],
          sizeRange: [0, 0],
          speedRange: [0, 0],
          rotationRange: [0, 0],
        };
    }
  }

  /**
   * Mount canvas to container
   */
  mount(containerEl: HTMLElement): void {
    this.container = containerEl;

    // Create canvas
    this.canvas = document.createElement('canvas');
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = '1';
    this.canvas.className = 'lg-particles-canvas';

    // Get context
    this.ctx = this.canvas.getContext('2d', { alpha: true });
    if (!this.ctx) {
      console.error('ParticlesEffect: Failed to get canvas context');
      return;
    }

    // Append to container
    containerEl.appendChild(this.canvas);
    
    // Set initial size
    this.resize();
  }

  /**
   * Resize canvas based on container and devicePixelRatio
   */
  resize(): void {
    if (!this.canvas || !this.ctx || !this.container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = this.container.getBoundingClientRect();
    
    // Set display size
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
    
    // Set actual size (accounting for devicePixelRatio)
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    
    // Reset transform before scaling (prevents compounding scale issues)
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
  }

  /**
   * Initialize particles based on type and density
   */
  initializeParticles(type: ParticleType, density: 'low' | 'medium' | 'high' = 'medium'): void {
    if (type === 'none') {
      this.particles = [];
      return;
    }

    this.particleConfig = this.getParticleConfigForType(type);
    this.particleConfig.density = density;

    if (!this.canvas || !this.ctx || !this.container) return;

    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);

    // Calculate particle count based on density and performance
    const densityMap: Record<string, number> = {
      low: 15,
      medium: 30,
      high: 50,
    };

    const baseCount = densityMap[density] || 30;
    const count = Math.floor(baseCount * this.densityMultiplier);

    this.particles = [];

    for (let i = 0; i < count; i++) {
      this.particles.push(this.createParticle(width, height));
    }
  }

  /**
   * Create a single particle
   */
  private createParticle(width: number, height: number): Particle {
    if (!this.particleConfig) {
      throw new Error('ParticleConfig not set');
    }

    const [minSize, maxSize] = this.particleConfig.sizeRange;
    const [minSpeed, maxSpeed] = this.particleConfig.speedRange;
    const [minRot, maxRot] = this.particleConfig.rotationRange;

    const size = minSize + Math.random() * (maxSize - minSize);
    const vx = (Math.random() - 0.5) * (maxSpeed + minSpeed);
    const vy = minSpeed + Math.random() * (maxSpeed - minSpeed);
    const rotationSpeed = minRot + Math.random() * (maxRot - minRot);

    return {
      x: Math.random() * width,
      y: -maxSize - Math.random() * 100, // Start above viewport
      vx,
      vy,
      size,
      rotation: Math.random() * 360,
      rotationSpeed: Math.random() > 0.5 ? rotationSpeed : -rotationSpeed,
      opacity: 0.3 + Math.random() * 0.5,
      colorIndex: Math.floor(Math.random() * this.particleConfig.colors.length),
    };
  }

  /**
   * Start particle animation
   */
  start(): void {
    if (this.isRunning || this.getReducedMotion() || !this.particleConfig || this.particleConfig.type === 'none') {
      // In reduced motion mode, show static subtle overlay if needed
      if (this.getReducedMotion() && this.canvas && this.ctx) {
        this.renderStaticOverlay();
      }
      return;
    }

    if (!this.canvas || !this.ctx) return;

    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.activeRAF = requestAnimationFrame(this.animate);
  }

  /**
   * Stop particle animation
   */
  stop(): void {
    this.isRunning = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    if (this.activeRAF !== null) {
      cancelAnimationFrame(this.activeRAF);
      this.activeRAF = null;
    }
    // Clear canvas
    if (this.canvas && this.ctx) {
      this.clearCanvas();
    }
  }

  /**
   * Animation loop using requestAnimationFrame
   */
  private animate = (): void => {
    if (!this.isRunning || !this.isVisible || this.getReducedMotion()) {
      this.activeRAF = null;
      return;
    }

    if (!this.canvas || !this.ctx || !this.particleConfig) {
      this.activeRAF = null;
      return;
    }

    const now = performance.now();
    const deltaTime = now - this.lastFrameTime;
    this.lastFrameTime = now;

    // Calculate FPS
    this.fps = deltaTime > 0 ? 1000 / deltaTime : 60;

    // Monitor FPS - if FPS drops below 10, disable particles
    if (this.fps < 10 && this.fps > 0) {
      console.warn("[THEME] Particles FPS too low, disabling:", this.fps);
      this.stop();
      this.activeRAF = null;
      return;
    }

    try {
      // Clear canvas
      this.clearCanvas();

      // Update and render particles
      this.updateParticles(deltaTime / 16.67); // Normalize to ~60fps
      this.renderParticles();

      // Continue animation
      this.activeRAF = requestAnimationFrame(this.animate);
    } catch (error) {
      console.error("[THEME] Particles animation error, stopping:", error);
      this.stop();
      this.activeRAF = null;
    }
  };

  /**
   * Clear canvas
   */
  private clearCanvas(): void {
    if (!this.canvas || !this.ctx) return;
    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);
    this.ctx.clearRect(0, 0, width, height);
  }

  /**
   * Update particle positions and properties
   */
  private updateParticles(delta: number): void {
    if (!this.canvas || !this.particleConfig) return;

    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);

    this.particles.forEach((particle) => {
      // Update position
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.rotation += particle.rotationSpeed * delta;

      // Reset if out of bounds
      if (particle.y > height + particle.size || 
          particle.x < -particle.size || 
          particle.x > width + particle.size) {
        // Reuse particle - reset to top
        particle.x = Math.random() * width;
        particle.y = -particle.size - Math.random() * 50;
        particle.vx = (Math.random() - 0.5) * 2;
        particle.vy = 0.5 + Math.random() * 1.5;
        particle.opacity = 0.3 + Math.random() * 0.5;
      }
    });
  }

  /**
   * Render particles to canvas
   */
  private renderParticles(): void {
    if (!this.ctx || !this.particleConfig) return;

    const dpr = window.devicePixelRatio || 1;

    this.particles.forEach((particle) => {
      const color = this.particleConfig!.colors[particle.colorIndex] || '#ffffff';
      const size = particle.size;
      
      this.ctx!.save();
      this.ctx!.translate(particle.x, particle.y);
      this.ctx!.rotate((particle.rotation * Math.PI) / 180);
      
      // Draw particle based on type
      this.ctx!.globalAlpha = particle.opacity;
      
      if (this.particleConfig!.type === 'snow' || this.particleConfig!.type === 'light') {
        // Circular particles
        this.ctx!.fillStyle = color;
        this.ctx!.beginPath();
        this.ctx!.arc(0, 0, size / 2, 0, Math.PI * 2);
        this.ctx!.fill();
        
        // Add glow for light particles
        if (this.particleConfig!.type === 'light') {
          this.ctx!.shadowBlur = size * 2;
          this.ctx!.shadowColor = color;
          this.ctx!.fill();
        }
      } else {
        // Leaf/petal shape (simplified ellipse with rotation)
        this.ctx!.fillStyle = color;
        this.ctx!.beginPath();
        this.ctx!.ellipse(0, 0, size / 2, size / 3, 0, 0, Math.PI * 2);
        this.ctx!.fill();
      }
      
      this.ctx!.restore();
    });
  }

  /**
   * Render static overlay for reduced motion mode
   */
  private renderStaticOverlay(): void {
    if (!this.ctx || !this.canvas || !this.particleConfig || this.particleConfig.type === 'none') {
      return;
    }

    this.clearCanvas();
    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);

    // Draw subtle static particles at low opacity
    this.particles.slice(0, Math.floor(this.particles.length * 0.3)).forEach((particle) => {
      const color = this.particleConfig!.colors[particle.colorIndex] || '#ffffff';
      
      this.ctx!.save();
      this.ctx!.globalAlpha = particle.opacity * 0.2; // Very subtle
      this.ctx!.fillStyle = color;
      
      if (this.particleConfig!.type === 'snow' || this.particleConfig!.type === 'light') {
        this.ctx!.beginPath();
        this.ctx!.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
        this.ctx!.fill();
      } else {
        this.ctx!.beginPath();
        this.ctx!.ellipse(particle.x, particle.y, particle.size / 2, particle.size / 3, 0, 0, Math.PI * 2);
        this.ctx!.fill();
      }
      
      this.ctx!.restore();
    });
  }

  /**
   * Destroy effect and cleanup
   */
  destroy(): void {
    this.stop();
    
    // Cleanup visibility handler
    if (typeof document !== 'undefined') {
      const handler = (this as any)._visibilityHandler;
      if (handler) {
        document.removeEventListener('visibilitychange', handler);
        delete (this as any)._visibilityHandler;
      }
    }
    
    // Remove canvas
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.particleConfig = null;
    
    super.destroy();
  }

  /**
   * Get current FPS (for debug panel)
   */
  getFPS(): number {
    return this.fps;
  }
}