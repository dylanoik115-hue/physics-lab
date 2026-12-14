// Energy in SHM — exact closed-form model. SI units throughout.
//
// Motion:  s(θ) = x₀ cos θ ,  θ = ωt ,  ω = 2πf
//   s = displacement from the EQUILIBRIUM position.
//   horizontal mode: +s = away from the wall.  vertical mode: +s = downward.
//
// Energies (undamped, so E is exactly constant):
//   KE = ½mv² = ½mω²(x₀² − s²)
//   PE = ½ks² = ½mω²s²          (k = mω²)
//   E  = KE + PE = ½mω²x₀²

export const G = 9.81;

export type Mode = "horizontal" | "vertical";

export interface Params {
  m: number; // mass, kg
  f: number; // frequency, Hz
  x0: number; // amplitude, m
}

export interface Derived {
  omega: number; // rad s⁻¹
  k: number; // N m⁻¹  (k = mω²)
  T: number; // s
  E: number; // J      (total energy ½mω²x₀²)
  v0: number; // m s⁻¹ (max speed x₀ω)
  e: number; // m      (static extension of a vertical spring, mg/k = g/ω²)
}

export const DEFAULTS: Params = { m: 0.5, f: 1.0, x0: 0.2 };

export const LIMITS = {
  m: { min: 0.1, max: 2.0, step: 0.01 },
  f: { min: 0.25, max: 2.0, step: 0.01 },
  x0: { min: 0.05, max: 0.4, step: 0.005 },
};

export function derive(p: Params): Derived {
  const omega = 2 * Math.PI * p.f;
  const k = p.m * omega * omega;
  return {
    omega,
    k,
    T: 1 / p.f,
    E: 0.5 * p.m * omega * omega * p.x0 * p.x0,
    v0: p.x0 * omega,
    e: G / (omega * omega),
  };
}

export function dispAt(p: Params, theta: number): number {
  return p.x0 * Math.cos(theta);
}

export function velAt(p: Params, d: Derived, theta: number): number {
  return -p.x0 * d.omega * Math.sin(theta);
}

/** KE = ½mω²(x₀² − s²) — clamped at 0 so rounding can never print a negative. */
export function keAt(p: Params, d: Derived, s: number): number {
  return Math.max(0, 0.5 * p.m * d.omega * d.omega * (p.x0 * p.x0 - s * s));
}

/** PE = ½mω²s² = ½ks² */
export function peAt(p: Params, d: Derived, s: number): number {
  return 0.5 * p.m * d.omega * d.omega * s * s;
}

/** The plotted time window is exactly two full oscillations: θ ∈ [0, 4π). */
export const WINDOW = 4 * Math.PI;

export interface Runtime {
  params: Params;
  d: Derived;
  mode: Mode;
  theta: number; // phase, rad — the single animated state
  paused: boolean;
  timeScale: number;
  readoutAcc: number;
}

export function createRuntime(params: Params): Runtime {
  return {
    params: { ...params },
    d: derive(params),
    mode: "horizontal",
    theta: 0,
    paused: false,
    timeScale: 1,
    readoutAcc: 0,
  };
}

export interface Snap {
  id: string;
  label: string;
  theta: number;
  claim: string;
}

/** Phases chosen so x lands exactly on each standard fraction of x₀. */
export const SNAPS: Snap[] = [
  { id: "max", label: "x = x₀", theta: 0, claim: "all PE" },
  { id: "root2", label: "x = x₀/√2", theta: Math.PI / 4, claim: "KE = PE" },
  { id: "half", label: "x = x₀/2", theta: Math.PI / 3, claim: "KE = ¾E" },
  { id: "zero", label: "x = 0", theta: Math.PI / 2, claim: "all KE" },
  { id: "min", label: "x = −x₀", theta: Math.PI, claim: "all PE" },
];
