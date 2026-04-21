export class MathUtils {
  static distance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  }

  static lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }

  static randomRange(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
  
  static rotatePoint(x: number, y: number, angle: number): { x: number, y: number } {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: x * cos - y * sin,
      y: x * sin + y * cos
    };
  }
}

/** Deterministic pseudo-random number generator (LCG).
 *  All clients using the same seed get the same sequence. */
export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0; // Ensure unsigned 32-bit
  }

  next(): number {
    // LCG parameters (Numerical Recipes)
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 0xFFFFFFFF;
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  intRange(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
}
