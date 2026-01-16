/**
 * Particle system manager for environmental effects
 * This class manages particle creation, animation, and rendering
 */
export interface Particle {
  element: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  opacity: number;
  size: number;
  rotation?: number;
  rotationSpeed?: number;
}

export interface ParticleConfig {
  type: "leaves" | "snow" | "petals" | "light" | "none";
  density: "low" | "medium" | "high";
  animation: string;
  blurBehind?: boolean;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private container: HTMLElement | null = null;
  private config: ParticleConfig;
  private animationFrame: number | null = null;
  private isRunning: boolean = false;

  constructor(config: ParticleConfig) {
    this.config = config;
  }

  /**
   * Initialize the particle system with a container
   */
  initialize(container: HTMLElement): void {
    this.container = container;
    this.createParticles();
  }

  /**
   * Start the particle animation loop
   */
  start(): void {
    if (this.isRunning || this.config.type === "none") {
      return;
    }

    this.isRunning = true;
    this.animate();
  }

  /**
   * Stop the particle animation
   */
  stop(): void {
    this.isRunning = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.cleanup();
  }

  /**
   * Create initial particles based on density
   */
  private createParticles(): void {
    if (this.config.type === "none" || !this.container) {
      return;
    }

    const densityMap = {
      low: 5,
      medium: 15,
      high: 30
    };

    const count = densityMap[this.config.density] || 15;

    for (let i = 0; i < count; i++) {
      const particle = this.createParticle();
      if (particle) {
        this.particles.push(particle);
        this.container.appendChild(particle.element);
      }
    }
  }

  /**
   * Create a single particle based on type
   */
  private createParticle(): Particle | null {
    if (!this.container) {
      return null;
    }

    const element = document.createElement("div");
    element.className = `particle particle-${this.config.type}`;
    element.style.position = "fixed";
    element.style.pointerEvents = "none";
    element.style.zIndex = "1";

    const size = Math.random() * 8 + 4;
    const x = Math.random() * (this.container.clientWidth || window.innerWidth);
    const y = -10;
    const vx = (Math.random() - 0.5) * 2;
    const vy = Math.random() * 2 + 1;

    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    element.style.opacity = String(Math.random() * 0.5 + 0.3);

    return {
      element,
      x,
      y,
      vx,
      vy,
      opacity: parseFloat(element.style.opacity),
      size,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 4
    };
  }

  /**
   * Animation loop
   */
  private animate(): void {
    if (!this.isRunning || !this.container) {
      return;
    }

    this.updateParticles();
    this.renderParticles();

    this.animationFrame = requestAnimationFrame(() => this.animate());
  }

  /**
   * Update particle positions and properties
   */
  private updateParticles(): void {
    const width = this.container?.clientWidth || window.innerWidth;
    const height = this.container?.clientHeight || window.innerHeight;

    this.particles.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.rotation !== undefined && particle.rotationSpeed !== undefined) {
        particle.rotation += particle.rotationSpeed;
      }

      // Reset particle if it goes off screen
      if (particle.y > height + 20 || particle.x < -20 || particle.x > width + 20) {
        particle.x = Math.random() * width;
        particle.y = -20;
        particle.vx = (Math.random() - 0.5) * 2;
        particle.vy = Math.random() * 2 + 1;
      }
    });
  }

  /**
   * Render particles to DOM
   */
  private renderParticles(): void {
    this.particles.forEach((particle) => {
      particle.element.style.left = `${particle.x}px`;
      particle.element.style.top = `${particle.y}px`;
      
      if (particle.rotation !== undefined) {
        particle.element.style.transform = `rotate(${particle.rotation}deg)`;
      }
      
      particle.element.style.opacity = String(particle.opacity);
    });
  }

  /**
   * Cleanup particles
   */
  private cleanup(): void {
    this.particles.forEach((particle) => {
      if (particle.element.parentNode) {
        particle.element.parentNode.removeChild(particle.element);
      }
    });
    this.particles = [];
  }
}
