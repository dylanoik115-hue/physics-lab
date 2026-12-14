export const TWO_PI = Math.PI * 2;

/** fixed RK4 substep size, s */
export const H = 1 / 1000;

export type DampingPreset = "light" | "medium" | "heavy";
export type FreePreset = "light" | "critical" | "heavy";

/** damping ratios ζ for the forced-mode presets (b = ζ · 2√(mk)) */
export const FORCED_ZETA: Record<DampingPreset, number> = {
  light: 0.05,
  medium: 0.15,
  heavy: 0.35,
};

/** damping ratios ζ for the free-mode presets */
export const FREE_ZETA: Record<FreePreset, number> = {
  light: 0.08,
  critical: 1,
  heavy: 2.5,
};

export function naturalFreqHz(m: number, k: number): number {
  return Math.sqrt(k / m) / TWO_PI;
}

/** critical damping coefficient b_c = 2√(mk) */
export function criticalDamping(m: number, k: number): number {
  return 2 * Math.sqrt(m * k);
}

export function dampingLabel(b: number, m: number, k: number): string {
  const zeta = b / criticalDamping(m, k);
  if (zeta < 0.08) return "light";
  if (zeta < 0.25) return "medium";
  return "heavy";
}

/** steady-state phase lag of the mass behind the driver, rad, in (0, π) */
export function phaseLag(m: number, k: number, b: number, fdHz: number): number {
  const w = TWO_PI * fdHz;
  return Math.atan2(b * w, k - m * w * w);
}

/**
 * f_d/f₀ ratios for the auto sweep — denser around the peak so the
 * "lower, broader, slightly below f₀" shape resolves cleanly.
 */
export function sweepRatios(): number[] {
  const r: number[] = [];
  for (let f = 0.1; f < 0.695; f += 0.06) r.push(f);
  for (let f = 0.7; f < 1.305; f += 0.025) r.push(f);
  for (let f = 1.35; f <= 3.001; f += 0.11) r.push(f);
  return r.map((v) => Math.round(v * 1000) / 1000);
}

type Accel = (t: number, x: number, v: number) => number;

function rk4(
  t: number,
  x: number,
  v: number,
  accel: Accel,
): { x: number; v: number } {
  const k1x = v;
  const k1v = accel(t, x, v);
  const k2x = v + 0.5 * H * k1v;
  const k2v = accel(t + H / 2, x + 0.5 * H * k1x, v + 0.5 * H * k1v);
  const k3x = v + 0.5 * H * k2v;
  const k3v = accel(t + H / 2, x + 0.5 * H * k2x, v + 0.5 * H * k2v);
  const k4x = v + H * k3v;
  const k4v = accel(t + H, x + H * k3x, v + H * k3v);
  return {
    x: x + (H / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    v: v + (H / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
  };
}

/**
 * m·x″ = −k(x − A_d·sin(2πf_d·t)) − b·x′
 * x measured upward from equilibrium; the driver's displacement is the
 * moving end of the spring.
 */
export class ForcedOscillator {
  m = 1;
  k = 25;
  b: number;
  /** driving frequency, Hz */
  fd: number;
  readonly driveAmp = 0.02;

  t = 0;
  x = 0;
  v = 0;

  /** latest full-cycle amplitude, m */
  amp = 0;
  steady = false;

  private cycleStart = 0;
  private cycleMax = 0;
  private history: number[] = [];
  private changedAt = 0;

  constructor() {
    this.b = FORCED_ZETA.medium * criticalDamping(this.m, this.k);
    this.fd = 0.6 * naturalFreqHz(this.m, this.k);
  }

  drive(t: number): number {
    return this.driveAmp * Math.sin(TWO_PI * this.fd * t);
  }

  setParams(p: { m?: number; k?: number; b?: number; fd?: number }): void {
    if (p.m !== undefined) this.m = p.m;
    if (p.k !== undefined) this.k = p.k;
    if (p.b !== undefined) this.b = p.b;
    if (p.fd !== undefined) this.fd = p.fd;
    this.invalidate();
  }

  reset(): void {
    this.t = 0;
    this.x = 0;
    this.v = 0;
    this.amp = 0;
    this.invalidate();
  }

  private invalidate(): void {
    this.history.length = 0;
    this.steady = false;
    this.cycleMax = 0;
    this.cycleStart = this.t;
    this.changedAt = this.t;
  }

  private accel = (t: number, x: number, v: number): number =>
    (-this.k * (x - this.drive(t)) - this.b * v) / this.m;

  substep(): void {
    const next = rk4(this.t, this.x, this.v, this.accel);
    this.x = next.x;
    this.v = next.v;
    this.t += H;
    this.trackCycle();
  }

  advance(dt: number): void {
    let n = Math.round(dt / H);
    while (n-- > 0) this.substep();
  }

  /**
   * Sim-time the transient needs to decay below ~5 % of its initial size
   * (envelope e^(−bt/2m); 3 time constants). Guards against beat plateaus
   * near resonance being mistaken for steady state.
   */
  settleTime(): number {
    return Math.min(3 * ((2 * this.m) / this.b), 90);
  }

  private trackCycle(): void {
    const a = Math.abs(this.x);
    if (a > this.cycleMax) this.cycleMax = a;
    const Td = 1 / this.fd;
    if (this.t - this.cycleStart < Td) return;

    this.amp = this.cycleMax;
    this.history.push(this.cycleMax);
    if (this.history.length > 6) this.history.shift();
    this.cycleMax = 0;
    this.cycleStart += Td;

    const hist = this.history;
    if (hist.length < 3) return;
    if (this.t - this.changedAt < this.settleTime()) return;
    const a0 = hist[hist.length - 1];
    const a1 = hist[hist.length - 2];
    const a2 = hist[hist.length - 3];
    const ref = Math.max(a0, this.driveAmp * 0.02);
    this.steady =
      Math.abs(a0 - a1) / ref < 0.02 && Math.abs(a0 - a2) / ref < 0.02;
  }
}

/** m·x″ = −k·x − b·x′, released from rest at x₀ */
export class FreeOscillator {
  m = 1;
  k = 25;
  b = 1;
  t = 0;
  x = 0;
  v = 0;

  release(x0: number, m: number, k: number, b: number): void {
    this.m = m;
    this.k = k;
    this.b = b;
    this.t = 0;
    this.x = x0;
    this.v = 0;
  }

  reset(): void {
    this.t = 0;
    this.x = 0;
    this.v = 0;
  }

  private accel = (_t: number, x: number, v: number): number =>
    (-this.k * x - this.b * v) / this.m;

  substep(): void {
    const next = rk4(this.t, this.x, this.v, this.accel);
    this.x = next.x;
    this.v = next.v;
    this.t += H;
  }
}
