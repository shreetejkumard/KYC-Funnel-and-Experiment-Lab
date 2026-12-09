/**
 * Deterministic 32-bit Mulberry32 PRNG.
 * Ensures reproducible synthetic user cohorts without relying on Math.random().
 */
export class SeededRng {
  private state: number;

  constructor(seed: number) {
    const s = Math.floor(seed) >>> 0;
    this.state = s === 0 ? 0x9e3779b9 : s;
  }

  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
