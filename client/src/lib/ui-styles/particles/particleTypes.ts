/**
 * Specific particle type implementations
 * These extend the base Particle interface with type-specific behaviors
 */
import type { Particle } from "./ParticleSystem";

export class LeafParticle implements Partial<Particle> {
  rotation: number;
  rotationSpeed: number;

  constructor() {
    this.rotation = Math.random() * 360;
    this.rotationSpeed = (Math.random() - 0.5) * 3; // Slower, more natural rotation
  }
}

export class SnowParticle implements Partial<Particle> {
  vx: number;
  vy: number;
  opacity: number;

  constructor() {
    this.vx = (Math.random() - 0.5) * 1.5; // Slower horizontal movement
    this.vy = Math.random() * 1.5 + 0.5; // Slower fall
    this.opacity = Math.random() * 0.6 + 0.4; // More visible
  }
}

export class PetalParticle implements Partial<Particle> {
  rotation: number;
  rotationSpeed: number;
  vx: number;
  vy: number;

  constructor() {
    this.rotation = Math.random() * 360;
    this.rotationSpeed = (Math.random() - 0.5) * 2;
    this.vx = (Math.random() - 0.5) * 1.5;
    this.vy = Math.random() * 1.2 + 0.3; // Gentle drift
  }
}

export class LightParticle implements Partial<Particle> {
  size: number;
  opacity: number;
  vx: number;
  vy: number;

  constructor() {
    this.size = Math.random() * 4 + 2; // Smaller particles
    this.opacity = Math.random() * 0.8 + 0.2;
    this.vx = (Math.random() - 0.5) * 3;
    this.vy = Math.random() * 2 + 1;
  }
}
