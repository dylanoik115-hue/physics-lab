// SHM test + four-graphs core. SI units throughout.
//
// Station 1 integrates each CANDIDATE law numerically and records the (x, a)
// locus it actually visits — nothing about the shape of that locus is assumed.
// Candidates are normalised so every one of them (except the pendulum, whose
// point is the small-angle limit) reaches the SAME acceleration at the SAME
// extreme: a(x0) = −ω²x0. So all the loci share their two end points and only
// the shape between them can differ — which is exactly the SHM test.

export const TWO_PI = Math.PI * 2;
export const SUB = 1 / 600; // integrator substep, s

export type ModelId = "shm" | "cubic" | "sign" | "absx" | "sine";

export interface ModelSpec {
  id: ModelId;
  short: string; // button label
  eq: string; // law as displayed, k already substituted
  xSym: string;
  aSym: string;
  xUnit: string;
  aUnit: string;
  ampLabel: string;
  ampMin: number;
  ampMax: number;
  ampStep: number;
  exactShm: boolean;
  real: string; // what physical system this is
}

export const MODELS: ModelSpec[] = [
  {
    id: "shm",
    short: "a = −ω²x",
    eq: "a = −ω²x",
    xSym: "x",
    aSym: "a",
    xUnit: "m",
    aUnit: "m s⁻²",
    ampLabel: "amplitude x₀",
    ampMin: 0.2,
    ampMax: 1.5,
    ampStep: 0.01,
    exactShm: true,
    real: "mass on an ideal spring: F = −kx exactly, so a = −(k/m)x.",
  },
  {
    id: "cubic",
    short: "a = −k x³",
    eq: "a = −(ω²/x₀²) x³",
    xSym: "x",
    aSym: "a",
    xUnit: "m",
    aUnit: "m s⁻²",
    ampLabel: "amplitude x₀",
    ampMin: 0.2,
    ampMax: 1.5,
    ampStep: 0.01,
    exactShm: false,
    real: "a hardening spring — the restoring force still points inward, but grows far faster than x.",
  },
  {
    id: "sign",
    short: "a = −k sign(x)",
    eq: "a = −ω²x₀ · sign(x)",
    xSym: "x",
    aSym: "a",
    xUnit: "m",
    aUnit: "m s⁻²",
    ampLabel: "amplitude x₀",
    ampMin: 0.2,
    ampMax: 1.5,
    ampStep: 0.01,
    exactShm: false,
    real: "constant restoring force of fixed size — a ball bouncing between two walls, or dry (Coulomb) friction.",
  },
  {
    id: "absx",
    short: "a = −k|x|x",
    eq: "a = −(ω²/x₀) |x| x",
    xSym: "x",
    aSym: "a",
    xUnit: "m",
    aUnit: "m s⁻²",
    ampLabel: "amplitude x₀",
    ampMin: 0.2,
    ampMax: 1.5,
    ampStep: 0.01,
    exactShm: false,
    real: "a quadratic restoring law — inward-pointing and odd in x, but still not proportional to x.",
  },
  {
    id: "sine",
    short: "α = −k sin θ",
    eq: "α = −ω² sin θ   (ω² = g/L)",
    xSym: "θ",
    aSym: "α",
    xUnit: "rad",
    aUnit: "rad s⁻²",
    ampLabel: "amplitude θ₀",
    ampMin: 0.05,
    ampMax: 2.6,
    ampStep: 0.01,
    exactShm: false,
    real: "the REAL simple pendulum: the exact equation of motion is α = −(g/L) sin θ, not −(g/L)θ.",
  },
];

export const MODEL_BY_ID: Record<ModelId, ModelSpec> = MODELS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<ModelId, ModelSpec>,
);

/** Acceleration of the selected candidate law at displacement x. */
export function accelOf(id: ModelId, x: number, w: number, x0: number): number {
  const w2 = w * w;
  switch (id) {
    case "shm":
      return -w2 * x;
    case "cubic":
      return (-w2 / (x0 * x0)) * x * x * x;
    case "sign":
      return -w2 * x0 * Math.sign(x);
    case "absx":
      return (-w2 / x0) * Math.abs(x) * x;
    case "sine":
      return -w2 * Math.sin(x);
    default:
      return 0;
  }
}

// ---------------------------------------------------------------- station 1

export interface TestPoint {
  x: number;
  a: number;
}

export interface TesterRuntime {
  model: ModelId;
  w: number;
  x0: number;
  x: number;
  v: number;
  a: number;
  t: number;
  paused: boolean;
  pts: TestPoint[];
  xMin: number;
  xMax: number;
  lastUp: number; // sim time of the last upward zero crossing, −1 if none yet
  period: number; // measured period, s (−1 until two crossings seen)
  acc: number;
  lastReadout: number;
}

const MAX_PTS = 1500;

export function resetTester(rt: TesterRuntime): void {
  rt.x = rt.x0;
  rt.v = 0;
  rt.a = accelOf(rt.model, rt.x0, rt.w, rt.x0);
  rt.t = 0;
  rt.pts = [];
  rt.xMin = rt.x0;
  rt.xMax = rt.x0;
  rt.lastUp = -1;
  rt.period = -1;
  rt.acc = 0;
  rt.lastReadout = -1;
}

export function makeTester(model: ModelId, w: number, x0: number): TesterRuntime {
  const rt: TesterRuntime = {
    model,
    w,
    x0,
    x: x0,
    v: 0,
    a: 0,
    t: 0,
    paused: false,
    pts: [],
    xMin: x0,
    xMax: x0,
    lastUp: -1,
    period: -1,
    acc: 0,
    lastReadout: -1,
  };
  resetTester(rt);
  return rt;
}

/**
 * Velocity-Verlet: exact-order-2 and symplectic for a = f(x) with no damping,
 * so the amplitude does not creep even over long runs.
 */
export function stepTester(rt: TesterRuntime, dt: number): void {
  if (rt.paused) return;
  rt.acc += Math.min(dt, 0.1);
  const f = (x: number) => accelOf(rt.model, x, rt.w, rt.x0);
  while (rt.acc >= SUB) {
    rt.acc -= SUB;
    const prevX = rt.x;
    const xNew = rt.x + rt.v * SUB + 0.5 * rt.a * SUB * SUB;
    const aNew = f(xNew);
    rt.v += 0.5 * (rt.a + aNew) * SUB;
    rt.x = xNew;
    rt.a = aNew;
    rt.t += SUB;
    if (rt.x > rt.xMax) rt.xMax = rt.x;
    if (rt.x < rt.xMin) rt.xMin = rt.x;
    // upward zero crossing → one full period between consecutive ones
    if (prevX < 0 && rt.x >= 0) {
      const frac = -prevX / (rt.x - prevX);
      const tc = rt.t - SUB + frac * SUB;
      if (rt.lastUp >= 0) rt.period = tc - rt.lastUp;
      rt.lastUp = tc;
    }
  }
}

/** Record the point the oscillator is at right now onto the a–x locus. */
export function recordPoint(rt: TesterRuntime): void {
  if (rt.paused) return;
  rt.pts.push({ x: rt.x, a: rt.a });
  if (rt.pts.length > MAX_PTS) rt.pts.shift();
}

export interface Fit {
  m: number; // gradient, s⁻²
  c: number; // intercept
  r2: number;
  maxDev: number; // largest vertical distance of a point from the fitted line
  n: number;
}

export const EMPTY_FIT: Fit = { m: 0, c: 0, r2: 0, maxDev: 0, n: 0 };

/** Ordinary least-squares straight line a = m·x + c through the traced points. */
export function fitLine(pts: TestPoint[]): Fit {
  const n = pts.length;
  if (n < 3) return EMPTY_FIT;
  let sx = 0;
  let sa = 0;
  let sxx = 0;
  let sxa = 0;
  for (const p of pts) {
    sx += p.x;
    sa += p.a;
    sxx += p.x * p.x;
    sxa += p.x * p.a;
  }
  const den = n * sxx - sx * sx;
  if (Math.abs(den) < 1e-12) return EMPTY_FIT;
  const m = (n * sxa - sx * sa) / den;
  const c = (sa - m * sx) / n;
  const aBar = sa / n;
  let ssRes = 0;
  let ssTot = 0;
  let maxDev = 0;
  for (const p of pts) {
    const d = p.a - (m * p.x + c);
    ssRes += d * d;
    ssTot += (p.a - aBar) * (p.a - aBar);
    if (Math.abs(d) > maxDev) maxDev = Math.abs(d);
  }
  return { m, c, r2: ssTot > 0 ? 1 - ssRes / ssTot : 0, maxDev, n };
}

/** True once the trace has visited both extremes, so the fit covers the whole range. */
export function fullyTraced(rt: TesterRuntime): boolean {
  return rt.xMax >= 0.97 * rt.x0 && rt.xMin <= -0.97 * rt.x0 && rt.pts.length >= 60;
}

export interface TestVerdict {
  shm: boolean;
  headline: string;
  detail: string;
}

/**
 * The verdict is read off the DATA only: how far the traced points stray from
 * their own best-fit line, and whether that line passes through the origin.
 */
export function verdictOf(fit: Fit, aScale: number, traced: boolean): TestVerdict {
  if (!traced)
    return {
      shm: false,
      headline: "TRACING…",
      detail: "let the oscillator cover one full swing, from +x₀ to −x₀",
    };
  const straight = fit.maxDev / aScale;
  const throughO = Math.abs(fit.c) / aScale;
  if (straight < 0.02 && throughO < 0.02 && fit.m < 0) {
    const w = Math.sqrt(-fit.m);
    return {
      shm: true,
      headline: `SHM ✓ — gradient = −ω² = ${fit.m.toFixed(1)} s⁻² ⇒ ω = ${w.toFixed(2)} rad s⁻¹`,
      detail: `straight line through the origin, negative gradient: points stray at most ${(straight * 100).toFixed(2)}% of a_max from the line`,
    };
  }
  const why =
    throughO >= 0.02
      ? "the best-fit line misses the origin"
      : `the points stray up to ${(straight * 100).toFixed(0)}% of a_max from their own best-fit line`;
  return {
    shm: false,
    headline: "NOT SHM ✗ — a is not proportional to x",
    detail: `${why}, so a ∝ x fails even though a still points back at the centre`,
  };
}

// ---------------------------------------------------------------- station 2

export function xOfT(t: number, x0: number, w: number, sinStart: boolean): number {
  return sinStart ? x0 * Math.sin(w * t) : x0 * Math.cos(w * t);
}

/** Central-difference gradient — the numerical "take the tangent" operation. */
export function gradAt(f: (t: number) => number, t: number, h = 2e-4): number {
  return (f(t + h) - f(t - h)) / (2 * h);
}

/** Interior local maxima of f on (t0, t1), refined by parabolic interpolation. */
export function localMaxima(
  f: (t: number) => number,
  t0: number,
  t1: number,
  n = 3000,
): number[] {
  const out: number[] = [];
  const h = (t1 - t0) / n;
  let fm1 = f(t0);
  let f0 = f(t0 + h);
  for (let i = 1; i < n; i++) {
    const tc = t0 + i * h;
    const f1 = f(tc + h);
    if (f0 > fm1 && f0 >= f1) {
      const den = fm1 - 2 * f0 + f1;
      const shift = Math.abs(den) > 1e-15 ? (0.5 * (fm1 - f1)) / den : 0;
      out.push(tc + shift * h);
    }
    fm1 = f0;
    f0 = f1;
  }
  return out;
}

/** Reduce a phase difference into [0, 2π). */
export function reducePhase(p: number): number {
  let q = p % TWO_PI;
  if (q < 0) q += TWO_PI;
  return q;
}

// ---------------------------------------------------------------- station 3

export interface PhasePoint {
  x: number;
  v: number;
}

export interface EllipseRuntime {
  w: number;
  x0: number;
  gamma: number; // a = −ω²x − 2γv
  x: number;
  v: number;
  t: number;
  paused: boolean;
  trail: PhasePoint[];
  probeX: number;
  probeV: number; // last measured |v| as the mass crossed x = probeX (−1 = not yet)
  probeAge: number; // sim time of that measurement
  vAtZero: number; // last measured |v| at x = 0
  xAtRest: number; // last measured |x| when v passed through 0
  acc: number;
  lastReadout: number;
}

const MAX_TRAIL = 3200;

export function resetEllipse(rt: EllipseRuntime): void {
  rt.x = rt.x0;
  rt.v = 0;
  rt.t = 0;
  rt.trail = [];
  rt.probeV = -1;
  rt.probeAge = -1;
  rt.vAtZero = -1;
  rt.xAtRest = -1;
  rt.acc = 0;
  rt.lastReadout = -1;
}

export function makeEllipse(w: number, x0: number, gamma: number): EllipseRuntime {
  const rt: EllipseRuntime = {
    w,
    x0,
    gamma,
    x: x0,
    v: 0,
    t: 0,
    paused: false,
    trail: [],
    probeX: 0.5 * x0,
    probeV: -1,
    probeAge: -1,
    vAtZero: -1,
    xAtRest: -1,
    acc: 0,
    lastReadout: -1,
  };
  resetEllipse(rt);
  return rt;
}

function dampedAccel(x: number, v: number, w: number, gamma: number): number {
  return -w * w * x - 2 * gamma * v;
}

/** RK4 on x″ = −ω²x − 2γx′ (acceleration depends on v, so Verlet is not enough). */
function rk4(rt: EllipseRuntime, h: number): void {
  const { w, gamma } = rt;
  const x = rt.x;
  const v = rt.v;
  const k1x = v;
  const k1v = dampedAccel(x, v, w, gamma);
  const k2x = v + (h / 2) * k1v;
  const k2v = dampedAccel(x + (h / 2) * k1x, v + (h / 2) * k1v, w, gamma);
  const k3x = v + (h / 2) * k2v;
  const k3v = dampedAccel(x + (h / 2) * k2x, v + (h / 2) * k2v, w, gamma);
  const k4x = v + h * k3v;
  const k4v = dampedAccel(x + h * k3x, v + h * k3v, w, gamma);
  rt.x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
  rt.v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  rt.t += h;
}

/** Linear interpolation of q at the instant p crossed the level `level`. */
function crossValue(pPrev: number, pNow: number, qPrev: number, qNow: number, level: number) {
  const frac = (level - pPrev) / (pNow - pPrev);
  return qPrev + frac * (qNow - qPrev);
}

export function stepEllipse(rt: EllipseRuntime, dt: number): void {
  if (rt.paused) return;
  rt.acc += Math.min(dt, 0.1);
  while (rt.acc >= SUB) {
    rt.acc -= SUB;
    const xPrev = rt.x;
    const vPrev = rt.v;
    rk4(rt, SUB);
    // measure |v| as the mass sweeps past the probe position
    if ((xPrev - rt.probeX) * (rt.x - rt.probeX) < 0) {
      rt.probeV = Math.abs(crossValue(xPrev, rt.x, vPrev, rt.v, rt.probeX));
      rt.probeAge = rt.t;
    }
    // …and the two axis intercepts, measured the same way
    if (xPrev * rt.x < 0) rt.vAtZero = Math.abs(crossValue(xPrev, rt.x, vPrev, rt.v, 0));
    if (vPrev * rt.v < 0) rt.xAtRest = Math.abs(crossValue(vPrev, rt.v, xPrev, rt.x, 0));
  }
}

export function recordPhase(rt: EllipseRuntime): void {
  if (rt.paused) return;
  rt.trail.push({ x: rt.x, v: rt.v });
  if (rt.trail.length > MAX_TRAIL) rt.trail.shift();
}

/** v = ±ω√(x₀² − x²) — the equation under test. */
export function vFromX(x: number, x0: number, w: number): number {
  const s = x0 * x0 - x * x;
  return s <= 0 ? 0 : w * Math.sqrt(s);
}
