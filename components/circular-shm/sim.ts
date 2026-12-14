export type StartMode = "sin" | "cos";

export interface SimParams {
  /** angular frequency, rad/s */
  omega: number;
  /** amplitude = turntable radius, m */
  x0: number;
  /** phase offset, rad */
  phi: number;
  /** start convention: sin (start at equilibrium) or cos (start at +x0) */
  mode: StartMode;
}

export interface Readout {
  t: number;
  /** ωt + φ (as written in the H2 formulas) */
  theta: number;
  x: number;
  v: number;
  a: number;
}

export const TWO_PI = Math.PI * 2;

const CAP = 4096;

/**
 * Ring buffer of (t, α) samples where α is the full phasor angle at sample
 * time. Storing the angle (not x/v/a) means history stays consistent when
 * ω or x0 sliders move: normalised values sin α, cos α, −sin α never clip.
 */
export class SampleBuffer {
  private ts = new Float64Array(CAP);
  private alphas = new Float64Array(CAP);
  private start = 0;
  private len = 0;

  push(t: number, alpha: number): void {
    const i = (this.start + this.len) % CAP;
    this.ts[i] = t;
    this.alphas[i] = alpha;
    if (this.len < CAP) this.len++;
    else this.start = (this.start + 1) % CAP;
  }

  pruneBefore(tMin: number): void {
    while (this.len > 0 && this.ts[this.start] < tMin) {
      this.start = (this.start + 1) % CAP;
      this.len--;
    }
  }

  /** iterates oldest → newest */
  forEach(cb: (t: number, alpha: number) => void): void {
    for (let i = 0; i < this.len; i++) {
      const j = (this.start + i) % CAP;
      cb(this.ts[j], this.alphas[j]);
    }
  }

  clear(): void {
    this.start = 0;
    this.len = 0;
  }
}

export interface Sim {
  params: SimParams;
  playing: boolean;
  /** sim time, s */
  t: number;
  /** ∫ω dt — accumulated so changing ω mid-run keeps phase continuous */
  wt: number;
  buffer: SampleBuffer;
  show: { v: boolean; a: boolean };
  /** called once per animation frame after time advances */
  subscribers: Set<(sim: Sim) => void>;
}

export function createSim(): Sim {
  const sim: Sim = {
    params: { omega: 2, x0: 0.7, phi: 0, mode: "sin" },
    playing: true,
    t: 0,
    wt: 0,
    buffer: new SampleBuffer(),
    show: { v: true, a: true },
    subscribers: new Set(),
  };
  pokeSample(sim);
  return sim;
}

/**
 * Full phasor angle. In cos convention the phasor starts 90° ahead so its
 * vertical projection still equals x: x0 cos(ωt+φ) = x0 sin(ωt+φ+π/2).
 */
export function alphaOf(sim: Sim): number {
  return sim.wt + sim.params.phi + (sim.params.mode === "cos" ? Math.PI / 2 : 0);
}

export function kinematics(sim: Sim): { x: number; v: number; a: number } {
  const { omega, x0 } = sim.params;
  const al = alphaOf(sim);
  const x = x0 * Math.sin(al);
  return { x, v: omega * x0 * Math.cos(al), a: -omega * omega * x };
}

export function readoutOf(sim: Sim): Readout {
  return { t: sim.t, theta: sim.wt + sim.params.phi, ...kinematics(sim) };
}

/** visible history window for the time traces: ~2.2 periods */
export function traceWindow(omega: number): number {
  return (2.2 * TWO_PI) / omega;
}

function keepWindow(sim: Sim): number {
  return Math.max(traceWindow(sim.params.omega), 14) + 2;
}

export function pokeSample(sim: Sim): void {
  sim.buffer.push(sim.t, alphaOf(sim));
}

export function advance(sim: Sim, dt: number): void {
  if (sim.playing) {
    sim.wt += sim.params.omega * dt;
    sim.t += dt;
    pokeSample(sim);
  }
  sim.buffer.pruneBefore(sim.t - keepWindow(sim));
}

/** Advance exactly π/4 of phase, paused, pushing intermediate samples so the traces stay continuous. */
export function stepQuarterTurn(sim: Sim): void {
  sim.playing = false;
  const n = 24;
  const dAlpha = Math.PI / 4 / n;
  for (let i = 0; i < n; i++) {
    sim.wt += dAlpha;
    sim.t += dAlpha / sim.params.omega;
    pokeSample(sim);
  }
}

export function resetSim(sim: Sim): void {
  sim.t = 0;
  sim.wt = 0;
  sim.buffer.clear();
  pokeSample(sim);
}

export function formulasFor(mode: StartMode): { x: string; v: string; a: string } {
  return mode === "sin"
    ? { x: "x₀ sin(ωt + φ)", v: "ωx₀ cos(ωt + φ)", a: "−ω²x₀ sin(ωt + φ)" }
    : { x: "x₀ cos(ωt + φ)", v: "−ωx₀ sin(ωt + φ)", a: "−ω²x₀ cos(ωt + φ)" };
}

export const COLORS = {
  x: "#a78bfa",
  v: "#34d399",
  a: "#f59e0b",
  accent: "#8b5cf6",
  label: "#94a3b8",
  dim: "#64748b",
  bg: "#0b0f17",
} as const;
