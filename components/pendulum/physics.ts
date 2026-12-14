export const TWO_PI = Math.PI * 2;

export const deg2rad = (d: number): number => (d * Math.PI) / 180;
export const rad2deg = (r: number): number => (r * 180) / Math.PI;

/** θ″ = −(g/L)·sin θ — exact, no small-angle shortcut. */
function deriv(theta: number, omega: number, g: number, L: number): [number, number] {
  return [omega, -(g / L) * Math.sin(theta)];
}

function rk4(
  theta: number,
  omega: number,
  h: number,
  g: number,
  L: number,
): [number, number] {
  const [k1t, k1w] = deriv(theta, omega, g, L);
  const [k2t, k2w] = deriv(theta + 0.5 * h * k1t, omega + 0.5 * h * k1w, g, L);
  const [k3t, k3w] = deriv(theta + 0.5 * h * k2t, omega + 0.5 * h * k2w, g, L);
  const [k4t, k4w] = deriv(theta + h * k3t, omega + h * k3w, g, L);
  return [
    theta + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
    omega + (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w),
  ];
}

export type SampleVisitor = (
  t: number,
  theta: number,
  shm: number,
  ghost: number,
) => void;

/**
 * Mutable simulation engine held in a ref and stepped from useFrame.
 * React never subscribes to per-frame state; readouts poll at ~5 Hz.
 */
export class SimEngine {
  L = 1.0;
  g = 9.81;
  theta0 = deg2rad(30);
  mass = 1.0;
  compare = false;
  paused = false;

  t = 0;
  theta = this.theta0;
  omega = 0;

  /** Small-angle twin used by comparison mode. */
  readonly ghostTheta0 = deg2rad(5);
  ghostTheta = this.ghostTheta0;
  ghostOmega = 0;

  /** Ring buffer of graph samples (~1 per rendered frame). */
  readonly capacity = 4096;
  private readonly bufT = new Float32Array(this.capacity);
  private readonly bufTheta = new Float32Array(this.capacity);
  private readonly bufShm = new Float32Array(this.capacity);
  private readonly bufGhost = new Float32Array(this.capacity);
  private head = 0;
  private count = 0;

  /** Times of successive positive-going zero crossings of θ. */
  private crossings: number[] = [];
  measuredT = Number.NaN;

  get shmPeriod(): number {
    return TWO_PI * Math.sqrt(this.L / this.g);
  }

  get cycleCount(): number {
    return Math.max(0, this.crossings.length - 1);
  }

  reset(): void {
    this.t = 0;
    this.theta = this.theta0;
    this.omega = 0;
    this.ghostTheta = this.ghostTheta0;
    this.ghostOmega = 0;
    this.head = 0;
    this.count = 0;
    this.crossings.length = 0;
    this.measuredT = Number.NaN;
  }

  step(dtRaw: number): void {
    if (this.paused) return;
    // Clamp so a backgrounded tab doesn't fire a huge catch-up step.
    const dt = Math.min(Math.max(dtRaw, 0), 0.05);
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt * 480));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const prev = this.theta;
      [this.theta, this.omega] = rk4(this.theta, this.omega, h, this.g, this.L);
      if (this.compare) {
        [this.ghostTheta, this.ghostOmega] = rk4(
          this.ghostTheta,
          this.ghostOmega,
          h,
          this.g,
          this.L,
        );
      }
      const tPrev = this.t;
      this.t += h;
      if (prev < 0 && this.theta >= 0) {
        // Linear interpolation inside the substep for sub-h crossing time.
        const frac = prev / (prev - this.theta);
        this.recordCrossing(tPrev + frac * h);
      }
    }
    this.pushSample();
  }

  private recordCrossing(tc: number): void {
    this.crossings.push(tc);
    if (this.crossings.length > 17) this.crossings.shift();
    const c = this.crossings;
    if (c.length >= 2) {
      const nDiff = Math.min(8, c.length - 1);
      let sum = 0;
      for (let i = c.length - nDiff; i < c.length; i++) sum += c[i] - c[i - 1];
      this.measuredT = sum / nDiff;
    }
  }

  private pushSample(): void {
    const i = this.head;
    this.bufT[i] = this.t;
    this.bufTheta[i] = this.theta;
    this.bufShm[i] = this.theta0 * Math.cos(Math.sqrt(this.g / this.L) * this.t);
    this.bufGhost[i] = this.ghostTheta;
    this.head = (i + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
  }

  /** Visit samples oldest → newest. */
  forEachSample(visit: SampleVisitor): void {
    const start = this.count < this.capacity ? 0 : this.head;
    for (let k = 0; k < this.count; k++) {
      const i = (start + k) % this.capacity;
      visit(this.bufT[i], this.bufTheta[i], this.bufShm[i], this.bufGhost[i]);
    }
  }
}
