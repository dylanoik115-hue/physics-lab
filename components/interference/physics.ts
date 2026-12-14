// Two-source interference — exact geometry, SI internally.
// S1 = (0, +a/2), S2 = (0, -a/2). Screen is the line x = D.
// Path difference at P = (x, y):  Δ = S2P − S1P  (positive for y > 0).

export const TWO_PI = Math.PI * 2;

/* ── presets ─────────────────────────────────────────────────────────────── */

export type PresetId = "water" | "microwave" | "sound" | "light";

export interface Preset {
  id: PresetId;
  name: string;
  /** one short line — the real experiment this is */
  context: string;
  /** display unit for λ, and metres per display unit */
  lamUnit: string;
  lamSI: number;
  lamDp: number;
  /** display unit for a and for positions along the screen */
  aUnit: string;
  aSI: number;
  aDp: number;
  /** display unit for D and for distances from the sources */
  dUnit: string;
  dSI: number;
  dDp: number;
  /** [min, max, step] in display units */
  lamRange: [number, number, number];
  aRange: [number, number, number];
  dRange: [number, number, number];
  def: { lam: number; a: number; d: number };
  /** field view box, SI metres */
  xMaxSI: number;
  yHalfSI: number;
  /** draw expanding crest rings? */
  rings: boolean;
  /** colour the pattern by wavelength (visible band only) */
  spectral: boolean;
  /** wave speed, m/s — only used for the frequency readout */
  speed: number | null;
}

export const PRESETS: Record<PresetId, Preset> = {
  water: {
    id: "water",
    name: "Ripple tank",
    context: "two dippers on one bar, water waves",
    lamUnit: "mm",
    lamSI: 1e-3,
    lamDp: 1,
    aUnit: "mm",
    aSI: 1e-3,
    aDp: 0,
    dUnit: "mm",
    dSI: 1e-3,
    dDp: 0,
    lamRange: [3, 15, 0.5],
    aRange: [15, 120, 1],
    dRange: [200, 800, 10],
    def: { lam: 5, a: 50, d: 600 },
    xMaxSI: 0.8,
    yHalfSI: 0.26,
    rings: true,
    spectral: false,
    speed: null,
  },
  microwave: {
    id: "microwave",
    name: "Microwaves",
    context: "one transmitter, two slits in a metal plate",
    lamUnit: "mm",
    lamSI: 1e-3,
    lamDp: 1,
    aUnit: "mm",
    aSI: 1e-3,
    aDp: 0,
    dUnit: "mm",
    dSI: 1e-3,
    dDp: 0,
    lamRange: [15, 45, 0.5],
    aRange: [80, 400, 2],
    dRange: [300, 1000, 10],
    def: { lam: 28.5, a: 250, d: 800 },
    xMaxSI: 1.0,
    yHalfSI: 0.33,
    rings: true,
    spectral: false,
    speed: 3.0e8,
  },
  sound: {
    id: "sound",
    name: "Two speakers",
    context: "one signal generator driving both speakers",
    lamUnit: "m",
    lamSI: 1,
    lamDp: 2,
    aUnit: "m",
    aSI: 1,
    aDp: 2,
    dUnit: "m",
    dSI: 1,
    dDp: 1,
    lamRange: [0.1, 1.0, 0.01],
    aRange: [1.0, 4.0, 0.05],
    dRange: [3, 7, 0.1],
    def: { lam: 0.34, a: 3.0, d: 6.0 },
    xMaxSI: 7,
    yHalfSI: 2.0,
    rings: true,
    spectral: false,
    speed: 340,
  },
  light: {
    id: "light",
    name: "Young's double slit",
    context: "one laser, two slits — a is tiny, D is metres",
    lamUnit: "nm",
    lamSI: 1e-9,
    lamDp: 0,
    aUnit: "mm",
    aSI: 1e-3,
    aDp: 2,
    dUnit: "m",
    dSI: 1,
    dDp: 2,
    lamRange: [400, 700, 5],
    aRange: [0.1, 1.0, 0.01],
    dRange: [0.5, 2.5, 0.05],
    def: { lam: 550, a: 0.4, d: 2.0 },
    xMaxSI: 2.5,
    yHalfSI: 0.009,
    rings: false,
    spectral: true,
    speed: 3.0e8,
  },
};

export const PRESET_ORDER: PresetId[] = ["water", "microwave", "sound", "light"];

/* ── exact geometry ──────────────────────────────────────────────────────── */

/** [S1P, S2P] for sources at (0, ±a/2) */
export function pathLengths(a: number, x: number, y: number): [number, number] {
  const h = a / 2;
  const d1 = y - h;
  const d2 = y + h;
  return [Math.sqrt(x * x + d1 * d1), Math.sqrt(x * x + d2 * d2)];
}

/** Δ = S2P − S1P, exact (no small-angle assumption) */
export function pathDifference(a: number, x: number, y: number): number {
  const h = a / 2;
  const d1 = y - h;
  const d2 = y + h;
  return Math.sqrt(x * x + d2 * d2) - Math.sqrt(x * x + d1 * d1);
}

/**
 * Locus of constant path difference Δ = mλ is a hyperbola with foci S1, S2.
 * Returns its y at the given x, or null if |m|λ ≥ a (no such locus).
 */
export function hyperbolaY(x: number, a: number, lam: number, m: number): number | null {
  const A = (Math.abs(m) * lam) / 2;
  const c = a / 2;
  const b2 = c * c - A * A;
  if (b2 <= 1e-20) return null;
  const y = A * Math.sqrt(1 + (x * x) / b2);
  return m < 0 ? -y : y;
}

/** where order m (integer → bright, half-integer → dark) meets the screen */
export function yForOrder(m: number, a: number, lam: number, D: number): number | null {
  return hyperbolaY(D, a, lam, m);
}

/** highest order that physically exists: |m|λ < a */
export function maxOrder(a: number, lam: number): number {
  return a / lam;
}

/* ── intensity ───────────────────────────────────────────────────────────── */

/**
 * Time-averaged intensity of two superposed waves of amplitude A1, A2 whose
 * phase difference is ψ, with degree of coherence γ (γ = 0 → no steady fringes).
 * I ∝ A1² + A2² + 2·A1·A2·γ·cos ψ ;  equals (A1+A2)²cos²(ψ/2) when A1 = A2, γ = 1.
 */
export function combine(A1: number, A2: number, gamma: number, psi: number): number {
  return A1 * A1 + A2 * A2 + 2 * A1 * A2 * gamma * Math.cos(psi);
}

export function iMax(A1: number, A2: number): number {
  return (A1 + A2) * (A1 + A2);
}

export interface Profile {
  ys: Float64Array;
  /** exact — true path lengths */
  exact: Float64Array;
  /** small-angle formula: Δ ≈ ay/D, i.e. I ∝ cos²(πay/λD) */
  approx: Float64Array;
}

export function screenProfile(
  n: number,
  yHalf: number,
  a: number,
  lam: number,
  D: number,
  A1: number,
  A2: number,
  gamma: number,
): Profile {
  const ys = new Float64Array(n);
  const exact = new Float64Array(n);
  const approx = new Float64Array(n);
  const k = TWO_PI / lam;
  for (let i = 0; i < n; i++) {
    const y = -yHalf + (2 * yHalf * i) / (n - 1);
    ys[i] = y;
    exact[i] = combine(A1, A2, gamma, k * pathDifference(a, D, y));
    approx[i] = combine(A1, A2, gamma, k * ((a * y) / D));
  }
  return { ys, exact, approx };
}

export interface Peak {
  y: number;
  I: number;
}

/** local maxima with parabolic sub-sample refinement — a real measurement off the curve */
export function findPeaks(ys: Float64Array, Is: Float64Array): Peak[] {
  const out: Peak[] = [];
  for (let i = 1; i < Is.length - 1; i++) {
    const p = Is[i - 1];
    const c = Is[i];
    const q = Is[i + 1];
    if (c > p && c >= q) {
      const den = p - 2 * c + q;
      const shift = den !== 0 ? (0.5 * (p - q)) / den : 0;
      const step = ys[i + 1] - ys[i];
      out.push({ y: ys[i] + shift * step, I: c });
    }
  }
  return out;
}

export function visibility(Is: Float64Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < Is.length; i++) {
    if (Is[i] < lo) lo = Is[i];
    if (Is[i] > hi) hi = Is[i];
  }
  if (hi + lo <= 0) return 0;
  return (hi - lo) / (hi + lo);
}

/* ── rendering helpers ───────────────────────────────────────────────────── */

/** box-average of cos over a cell whose phase swings by w — kills aliasing honestly */
export function sincBox(w: number): number {
  const u = w / 2;
  const au = Math.abs(u);
  if (au < 1e-7) return 1;
  if (au > Math.PI) return 0; // fringes finer than one cell → unresolved → grey
  return Math.sin(u) / u;
}

/** approximate sRGB of a monochromatic wavelength (nm), Bruton's mapping */
export function wavelengthToRGB(nm: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else if (nm <= 780) {
    r = 1;
  }
  let f = 1;
  if (nm >= 380 && nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 700 && nm <= 780) f = 0.3 + (0.7 * (780 - nm)) / 80;
  const gam = 0.8;
  return [
    Math.round(255 * Math.pow(Math.max(0, r) * f, gam)),
    Math.round(255 * Math.pow(Math.max(0, g) * f, gam)),
    Math.round(255 * Math.pow(Math.max(0, b) * f, gam)),
  ];
}

const ROSE: [number, number, number] = [244, 63, 94];
const HI: [number, number, number] = [255, 232, 238];
const BG: [number, number, number] = [10, 14, 22];

/** u in 0..1 → rgb; spectral presets use the real wavelength colour */
export function shade(u: number, tint: [number, number, number] | null): [number, number, number] {
  const v = Math.pow(Math.min(1, Math.max(0, u)), 0.8);
  if (tint) {
    return [
      BG[0] + (tint[0] - BG[0]) * v,
      BG[1] + (tint[1] - BG[1]) * v,
      BG[2] + (tint[2] - BG[2]) * v,
    ];
  }
  if (v < 0.62) {
    const t = v / 0.62;
    return [
      BG[0] + (ROSE[0] - BG[0]) * t,
      BG[1] + (ROSE[1] - BG[1]) * t,
      BG[2] + (ROSE[2] - BG[2]) * t,
    ];
  }
  const t = (v - 0.62) / 0.38;
  return [
    ROSE[0] + (HI[0] - ROSE[0]) * t,
    ROSE[1] + (HI[1] - ROSE[1]) * t,
    ROSE[2] + (HI[2] - ROSE[2]) * t,
  ];
}

/** 1 / 2 / 5 × 10^k just below `target` */
export function niceLength(target: number): number {
  if (!(target > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(target)));
  const m = target / p;
  const s = m >= 5 ? 5 : m >= 2 ? 2 : 1;
  return s * p;
}

/** value in display units, with just enough decimals for the given step */
export function fmtUnit(valSI: number, unitSI: number, stepSI: number): string {
  const s = stepSI / unitSI;
  const dp = s > 0 ? Math.max(0, Math.min(4, -Math.floor(Math.log10(s)))) : 1;
  return (valSI / unitSI).toFixed(dp);
}
