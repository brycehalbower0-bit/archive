/**
 * Seeded random number generator for deterministic randomness.
 * Uses a linear congruential generator (LCG) algorithm.
 * 
 * This ensures that the same seed produces the same sequence of random numbers,
 * which is essential for deterministic puzzle generation (e.g., daily puzzles).
 */
export class SeededRandomGenerator {
  private seedValue: number;

  /**
   * Create a new seeded random generator.
   * @param seed - Initial seed (number or string). If string, it will be hashed to a number.
   */
  constructor(seed: number | string) {
    if (typeof seed === 'string') {
      this.seedValue = SeededRandomGenerator.hashStringToNumber(seed);
    } else {
      this.seedValue = seed;
    }
  }

  /**
   * Hash a string to a number for use as a seed.
   * Uses a simple hash algorithm that produces consistent results.
   */
  static hashStringToNumber(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Generate the next random number in the sequence (0.0 to 1.0).
   */
  next(): number {
    this.seedValue = (this.seedValue * 9301 + 49297) % 233280;
    return this.seedValue / 233280;
  }

  /**
   * Generate a random integer between 0 (inclusive) and max (exclusive).
   * @param max - Maximum value (exclusive)
   */
  nextInt(max: number): number {
    return Math.floor(this.next() * max);
  }

  /**
   * Generate a random integer between min (inclusive) and max (inclusive).
   * @param min - Minimum value (inclusive)
   * @param max - Maximum value (inclusive)
   */
  nextIntRange(min: number, max: number): number {
    return min + this.nextInt(max - min + 1);
  }

  /**
   * Shuffle an array using Fisher-Yates algorithm with the seeded random generator.
   * Returns a new shuffled array (does not modify the original).
   * @param array - Array to shuffle
   */
  shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = this.nextInt(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Get the current seed value (useful for debugging or creating new generators from a checkpoint).
   */
  getSeed(): number {
    return this.seedValue;
  }

  /**
   * Reset the generator to a new seed.
   */
  reset(seed: number | string): void {
    if (typeof seed === 'string') {
      this.seedValue = SeededRandomGenerator.hashStringToNumber(seed);
    } else {
      this.seedValue = seed;
    }
  }
}
