// Principle of superposition — H2 Physics 9749 Topic 12.
// SI units throughout. Every "resultant" in this lab is a genuine algebraic sum
// of the component displacements evaluated at the same x and the same t:
//     y_res(x, t) = y₁(x, t) + y₂(x, t)
// Nothing is pre-rendered or canned; the pulses are rigid translations of a
// closed-form shape f(x − x_c(t)) with x_c(t) = x₀ ± ct, which is an exact
// solution of the 1-D wave equation ∂²y/∂t² = c² ∂²y/∂x².

// ────────────────────────────────────────────────────────────────────────────
// Station 1 — two pulses on one string
// ────────────────────────────────────────────────────────────────────────────

export type PulseShape = "gaussian" | "square" | "triangle";

export interface PulseSpec {
  shape: PulseShape;
  A: number; // peak displacement magnitude, m
  w: number; // half-width, m
  x0: number; // launch centre, m
  dir: 1 | -1; // +1 → travels toward +x
  inverted: boolean; // flips the sign of the displacement
}

export const L = 10; // length of string shown, m
export const C = 1.5; // pulse speed, m/s — one medium, so BOTH pulses use it
export const X0_A = 2; // left pulse launch centre, m
export const X0_B = 8; // right pulse launch centre, m
/** Centres coincide when x₀ᴀ + ct = x₀ʙ − ct  ⇒  t = (x₀ʙ − x₀ᴀ)/2c = 2.000 s */
export const T_MEET = (X0_B - X0_A) / (2 * C);
/** By t = 4 s the pulses have exactly swapped positions (2 ↔ 8). */
export const T_END = 4;
/** Crossing always happens at the midpoint of the launch centres. */
export const X_CROSS = (X0_A + X0_B) / 2;

export const N_BEADS = 81;
export const DX_BEAD = L / (N_BEADS - 1);

const LN2 = Math.LN2;

/** Unit-height shape f(u); w is the half-width (gaussian: half-width at half max). */
export function shapeAt(shape: PulseShape, u: number, w: number): number {
  const a = Math.abs(u);
  switch (shape) {
    case "gaussian":
      return Math.exp(-LN2 * (u / w) * (u / w));
    case "square":
      return a <= w ? 1 : 0;
    case "triangle":
      return a <= w ? 1 - a / w : 0;
  }
}

/** df/du. A true square pulse has vertical sides — slope undefined at the edges. */
export function shapeSlope(shape: PulseShape, u: number, w: number): number {
  const a = Math.abs(u);
  switch (shape) {
    case "gaussian":
      return ((-2 * LN2 * u) / (w * w)) * Math.exp(-LN2 * (u / w) * (u / w));
    case "square":
      return 0; // valid everywhere except the two discontinuities
    case "triangle":
      return a < w ? -Math.sign(u) / w : 0;
  }
}

export const slopeIsDefined = (s: PulseShape) => s !== "square";

export const signedAmp = (p: PulseSpec) => (p.inverted ? -p.A : p.A);

/** Pulse centre at time t — rigid translation at the medium's speed c. */
export const pulseCentre = (p: PulseSpec, t: number) => p.x0 + p.dir * C * t;

/** Displacement contributed by ONE pulse. */
export function pulseY(p: PulseSpec, x: number, t: number): number {
  return signedAmp(p) * shapeAt(p.shape, x - pulseCentre(p, t), p.w);
}

/** THE principle of superposition — literally the sum, no other rule applied. */
export function resultantY(a: PulseSpec, b: PulseSpec, x: number, t: number): number {
  return pulseY(a, x, t) + pulseY(b, x, t);
}

/**
 * Transverse particle velocity of the resultant.
 * y = f(x − x_c(t)) with x_c = x₀ + dir·ct ⇒ ∂y/∂t = −dir·c·f′(u).
 */
export function resultantVy(a: PulseSpec, b: PulseSpec, x: number, t: number): number {
  const va =
    -a.dir * C * signedAmp(a) * shapeSlope(a.shape, x - pulseCentre(a, t), a.w);
  const vb =
    -b.dir * C * signedAmp(b) * shapeSlope(b.shape, x - pulseCentre(b, t), b.w);
  return va + vb;
}

/** Largest |y| anywhere on the string right now — 0 ⇒ the string is flat. */
export function maxAbsDisplacement(
  a: PulseSpec,
  b: PulseSpec,
  t: number,
  n = 801,
): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * L;
    const v = Math.abs(resultantY(a, b, x, t));
    if (v > m) m = v;
  }
  return m;
}

/** Largest |∂y/∂t| anywhere on the string right now. */
export function maxAbsVelocity(
  a: PulseSpec,
  b: PulseSpec,
  t: number,
  n = 801,
): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * L;
    const v = Math.abs(resultantVy(a, b, x, t));
    if (v > m) m = v;
  }
  return m;
}

/**
 * Peak of the RESULTANT measured inside a window centred on one pulse.
 * Before/after the crossing this reads that pulse's own amplitude exactly;
 * during the overlap it does not — which is the point.
 */
export function measuredPeakNear(
  a: PulseSpec,
  b: PulseSpec,
  target: PulseSpec,
  t: number,
  n = 401,
): number {
  const xc = pulseCentre(target, t);
  const lo = Math.max(0, xc - 1.5 * target.w);
  const hi = Math.min(L, xc + 1.5 * target.w);
  if (hi <= lo) return 0;
  let best = 0;
  for (let i = 0; i < n; i++) {
    const x = lo + ((hi - lo) * i) / (n - 1);
    const v = resultantY(a, b, x, t);
    if (Math.abs(v) > Math.abs(best)) best = v;
  }
  return best;
}

export interface PulseRuntime {
  a: PulseSpec;
  b: PulseSpec;
  t: number;
  playing: boolean;
  slow: boolean;
  showComponents: boolean;
  lastReadout: number;
}

// ────────────────────────────────────────────────────────────────────────────
// Station 2 — two sine waves of the same frequency
//   y₁ = A₁ sin(2πx/λ),  y₂ = A₂ sin(2πx/λ + Δφ)
// ────────────────────────────────────────────────────────────────────────────

export const TWO_PI = 2 * Math.PI;

export const y1At = (xOverLam: number, A1: number) => A1 * Math.sin(TWO_PI * xOverLam);
export const y2At = (xOverLam: number, A2: number, dphi: number) =>
  A2 * Math.sin(TWO_PI * xOverLam + dphi);

/** Phasor (general) result: R = √(A₁² + A₂² + 2A₁A₂cos Δφ). */
export function phasorAmp(A1: number, A2: number, dphi: number): number {
  return Math.sqrt(A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(dphi));
}

/** Equal-amplitude special case: R = |2A cos(Δφ/2)|. */
export function equalAmpFormula(A: number, dphi: number): number {
  return Math.abs(2 * A * Math.cos(dphi / 2));
}

/** Honest brute-force scan of the SUMMED wave — no formula used. */
export function measuredPeak(A1: number, A2: number, dphi: number, n = 6001): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const xOverLam = i / (n - 1); // one full wavelength is enough
    const v = Math.abs(y1At(xOverLam, A1) + y2At(xOverLam, A2, dphi));
    if (v > m) m = v;
  }
  return m;
}

/** Phase of the resultant relative to wave 1 (for the phasor diagram). */
export function resultantPhase(A1: number, A2: number, dphi: number): number {
  return Math.atan2(A2 * Math.sin(dphi), A1 + A2 * Math.cos(dphi));
}

export type PathVerdict = "constructive" | "destructive" | "partial";

/** Δφ = 2πΔx/λ ⇒ Δx/λ = Δφ/2π. Classify against nλ and (n + ½)λ. */
export function pathVerdict(dxOverLam: number, tol = 0.01): PathVerdict {
  const frac = ((dxOverLam % 1) + 1) % 1;
  if (Math.min(frac, 1 - frac) <= tol) return "constructive";
  if (Math.abs(frac - 0.5) <= tol) return "destructive";
  return "partial";
}

// ────────────────────────────────────────────────────────────────────────────
// Station 3 — coherence
// Two equal-amplitude sources, unit single-source intensity I₀ = A².
//   I(x) = A₁² + A₂² + 2A₁A₂ cos(2πΔx/λ + φ_rel)   with A₁ = A₂ = A
//        = 2I₀ [1 + cos(2πΔx/λ + φ_rel)]
// Incoherent ⇒ φ_rel jumps at random ⇒ ⟨cos⟩ = 0 ⇒ ⟨I⟩ = 2I₀ everywhere.
// ────────────────────────────────────────────────────────────────────────────

export const N_SCREEN = 241; // odd ⇒ index 120 sits exactly on Δx = 0
export const SCREEN_SPAN = 2.5; // plotted screen covers Δx/λ ∈ [−2.5, +2.5]

/** Path difference (in wavelengths) at screen sample i. */
export const screenDelta = (i: number) =>
  ((i / (N_SCREEN - 1)) * 2 - 1) * SCREEN_SPAN;

/** Instantaneous intensity in units of the single-source intensity I₀. */
export function intensityAt(dxOverLam: number, phiRel: number): number {
  return 2 * (1 + Math.cos(TWO_PI * dxOverLam + phiRel));
}

/** Fringe visibility V = (I_max − I_min)/(I_max + I_min). 1 = crisp, 0 = washed out. */
export function visibility(pattern: Float64Array): number {
  let mx = -Infinity;
  let mn = Infinity;
  for (let i = 0; i < pattern.length; i++) {
    const v = pattern[i];
    if (v > mx) mx = v;
    if (v < mn) mn = v;
  }
  const s = mx + mn;
  return s > 1e-12 ? (mx - mn) / s : 0;
}

// ────────────────────────────────────────────────────────────────────────────

export function fmt(v: number, dp = 2): string {
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(dp);
}

export function fmtSig(v: number): string {
  const a = Math.abs(v);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  if (a >= 1) return v.toFixed(2);
  return v.toFixed(3);
}

/** Δφ printed in units of π, e.g. "0.50π". */
export function inPi(dphi: number): string {
  return `${(dphi / Math.PI).toFixed(2)}π`;
}
