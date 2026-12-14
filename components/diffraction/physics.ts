/**
 * Diffraction & resolving power — exact maths.
 * Every number the lab shows comes from these functions; nothing is faked.
 */

/* ────────────────────────── single slit ────────────────────────── */

/** sinc²(x) with sinc(x) = sin x / x. Exact limit 1 at x = 0. */
export function sinc2(x: number): number {
  const ax = Math.abs(x);
  if (ax < 1e-8) {
    // 2-term series keeps the peak smooth without a discontinuity
    const s = 1 - (x * x) / 6;
    return s * s;
  }
  const s = Math.sin(x) / x;
  return s * s;
}

/**
 * Single-slit relative intensity I/I₀ at angle θ (rad).
 * I = I₀ sinc²(π b sinθ / λ)  —  b and λ in the SAME length unit.
 */
export function slitIntensity(theta: number, b: number, lambda: number): number {
  return sinc2((Math.PI * b * Math.sin(theta)) / lambda);
}

/**
 * Angle of the n-th single-slit minimum: sinθ = nλ/b.
 * Returns null when nλ/b > 1 — that order simply does not exist.
 */
export function slitMinAngle(n: number, b: number, lambda: number): number | null {
  const s = (n * lambda) / b;
  if (s > 1) return null;
  return Math.asin(s);
}

/**
 * Find the first minimum of the *computed* sinc² curve by scanning and refining —
 * deliberately NOT by using λ/b, so the readout is an independent check on the formula.
 * Returns sinθ at that minimum, or null if the curve never reaches one within sinθ ≤ 1.
 */
export function measureFirstMinSin(b: number, lambda: number): number | null {
  const N = 4000;
  let prev = slitFromSin(0, b, lambda);
  let best = -1;
  for (let i = 1; i <= N; i++) {
    const s = i / N;
    const cur = slitFromSin(s, b, lambda);
    if (cur > prev && best < 0) {
      best = (i - 1) / N; // first turning point: a minimum sits just below here
      break;
    }
    prev = cur;
  }
  if (best < 0) return null;
  // ternary refine on the bracket around the turning point
  let lo = Math.max(0, best - 1 / N);
  let hi = Math.min(1, best + 2 / N);
  for (let it = 0; it < 80; it++) {
    const a = lo + (hi - lo) / 3;
    const c = hi - (hi - lo) / 3;
    if (slitFromSin(a, b, lambda) < slitFromSin(c, b, lambda)) hi = c;
    else lo = a;
  }
  return (lo + hi) / 2;
}

/** sinc² written directly in terms of sinθ — the variable the minima are evenly spaced in. */
export function slitFromSin(sinTheta: number, b: number, lambda: number): number {
  return sinc2((Math.PI * b * sinTheta) / lambda);
}

/** Intensity of the m-th secondary maximum, found numerically (not quoted). */
export function secondaryMaxRatio(m: number): number {
  // sinc² peaks between (m + ½)π and (m + 1)π; golden-section is overkill — scan + refine.
  let lo = (m + 0.4) * Math.PI;
  let hi = (m + 0.9) * Math.PI;
  for (let it = 0; it < 60; it++) {
    const a = lo + (hi - lo) / 3;
    const c = hi - (hi - lo) / 3;
    if (sinc2(a) < sinc2(c)) lo = a;
    else hi = c;
  }
  return sinc2((lo + hi) / 2);
}

/* ────────────────────────── circular aperture ────────────────────────── */

/** Bessel J₁ — Numerical-Recipes rational approximation, |err| < 1e-7. */
export function besselJ1(x: number): number {
  const ax = Math.abs(x);
  let ans: number;
  if (ax < 8) {
    const y = x * x;
    const a1 =
      x *
      (72362614232 +
        y *
          (-7895059235 +
            y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 + y * -30.16036606)))));
    const a2 =
      144725228442 +
      y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y * 1))));
    ans = a1 / a2;
  } else {
    const z = 8 / ax;
    const y = z * z;
    const xx = ax - 2.356194491;
    const a1 =
      1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6)));
    const a2 =
      0.04687499995 +
      y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a1 - z * Math.sin(xx) * a2);
    if (x < 0) ans = -ans;
  }
  return ans;
}

/** First zero of J₁ — the edge of the Airy disc. */
export const AIRY_FIRST_ZERO = 3.8317059702075125;
/** sinθ of the first Airy minimum = 1.2197 λ/D (the syllabus rounds it to 1.22). */
export const AIRY_FACTOR = AIRY_FIRST_ZERO / Math.PI;

/** Airy relative intensity I/I₀ at angle θ (rad) for a circular aperture of diameter b. */
export function airyIntensity(theta: number, b: number, lambda: number): number {
  const v = (Math.PI * b * Math.sin(theta)) / lambda;
  if (Math.abs(v) < 1e-6) return 1;
  const t = (2 * besselJ1(v)) / v;
  return t * t;
}

/* ────────────────────────── aperture shapes ────────────────────────── */

export type Aperture = "slit" | "circle";

export const APERTURES: Record<
  Aperture,
  {
    name: string;
    /** Rayleigh angle written the syllabus way (small-angle). */
    formula: string;
    /** small-angle limit θ_min */
    factor: number;
    /** exact sinθ of the first minimum, as a multiple of λ/b */
    sinFactor: number;
    intensity: (theta: number, b: number, lambda: number) => number;
    note: string;
  }
> = {
  slit: {
    name: "Slit (width b)",
    formula: "θ_min = λ / b",
    factor: 1,
    sinFactor: 1,
    intensity: slitIntensity,
    note: "Syllabus case. Image of a point is a streak, spread only across the slit.",
  },
  circle: {
    name: "Circular (diameter b)",
    formula: "θ_min = 1.22 λ / b",
    factor: AIRY_FACTOR,
    sinFactor: AIRY_FACTOR,
    intensity: airyIntensity,
    note: "Real lenses, eyes and telescopes. Airy disc — same idea, extra factor 1.22.",
  },
};

/** Exact angle of the first minimum for the chosen aperture (rad), or null if none exists. */
export function firstMinAngle(ap: Aperture, b: number, lambda: number): number | null {
  const s = (APERTURES[ap].sinFactor * lambda) / b;
  if (s > 1) return null;
  return Math.asin(s);
}

/**
 * Sample the summed pattern of two incoherent sources and measure how deep the
 * central dip is. Nothing here is quoted from a book — it is read off the curve.
 */
export function measureDip(
  ap: Aperture,
  b: number,
  lambda: number,
  sep: number,
  theta1: number,
): { peak: number; dip: number; contrast: number } {
  const I = APERTURES[ap].intensity;
  const span = 3 * theta1;
  const N = 1600;
  let peak = 0;
  let dip = Infinity;
  for (let i = 0; i <= N; i++) {
    const t = -span + (2 * span * i) / N;
    const v = I(t + sep / 2, b, lambda) + I(t - sep / 2, b, lambda);
    if (v > peak) peak = v;
    if (Math.abs(t) < span / N) dip = Math.min(dip, v);
  }
  if (!Number.isFinite(dip)) dip = peak;
  return { peak, dip, contrast: peak > 0 ? (peak - dip) / peak : 0 };
}

/* ────────────────────────── Rayleigh verdicts ────────────────────────── */

export type Verdict = { label: string; tone: "good" | "edge" | "bad"; detail: string };

export function resolveVerdict(ratio: number): Verdict {
  if (ratio >= 1.06)
    return {
      label: "WELL RESOLVED",
      tone: "good",
      detail: "θ > θ_min — two separate peaks, deep dip between them.",
    };
  if (ratio > 0.94)
    return {
      label: "JUST RESOLVED",
      tone: "edge",
      detail: "θ ≈ θ_min — central max of one sits on the first minimum of the other.",
    };
  return {
    label: "NOT RESOLVED",
    tone: "bad",
    detail: "θ < θ_min — the two patterns merge into one blob.",
  };
}

export function spreadVerdict(bOverLambda: number): Verdict {
  if (bOverLambda >= 4)
    return {
      label: "b ≫ λ — little spreading",
      tone: "good",
      detail: "Wavefronts pass almost straight through; only the edges curl.",
    };
  if (bOverLambda > 1.5)
    return {
      label: "b > λ — clear spreading",
      tone: "edge",
      detail: "Edges curl strongly; a shadow region still survives.",
    };
  return {
    label: "b ≈ λ — maximum spreading",
    tone: "bad",
    detail: "Emerging wavefronts are semicircular — the gap acts as a single point source.",
  };
}

/* ────────────────────────── ripple tank (Huygens) ────────────────────────── */

/** Tank domain in millimetres — 1 grid point per mm. */
export const TANK_W = 260;
export const TANK_H = 120;
/** Barrier sits this far up from the bottom edge (mm). */
export const TANK_BARRIER_Y = 38;
/** Water-wave speed (mm/s) — held fixed, so changing λ changes f, exactly as in a real tank. */
export const TANK_SPEED = 90;

export const LAMBDA_W_MIN = 6;
export const LAMBDA_W_MAX = 36;
export const GAP_MIN = 4;
export const GAP_MAX = 120;

export type RippleField = {
  b: number;
  lambda: number;
  /** amplitude at each grid point, row-major (TANK_W × TANK_H) */
  amp: Float32Array;
  /** phase at each grid point (rad) */
  phase: Float32Array;
  /** display gain so the auto-scaled colour map fills its range */
  gain: number;
  /** number of Huygens secondary sources used */
  nSources: number;
};

/**
 * Huygens–Fresnel construction, computed once per (b, λ) change.
 *
 * Every point beyond the barrier sums a cylindrical wavelet from each element of
 * the gap:  ψ = Σ (Δξ / √(λr)) · ½(1 + cosχ) · e^{i(kr − π/4)}
 * The 1/√r and the ½(1+cosχ) obliquity factor are the standard 2-D Kirchhoff terms.
 * Below the barrier the incident plane wave is used unchanged.
 */
export function computeRippleField(b: number, lambda: number): RippleField {
  const nx = TANK_W;
  const ny = TANK_H;
  const amp = new Float32Array(nx * ny);
  const phase = new Float32Array(nx * ny);
  const k = (2 * Math.PI) / lambda;
  const yb = TANK_BARRIER_Y;

  // sample the gap at least 3× per wavelength so the construction is converged
  const nSources = Math.min(160, Math.max(16, Math.ceil((3 * b) / lambda)));
  const dxi = b / nSources;
  const xi = new Float64Array(nSources);
  for (let i = 0; i < nSources; i++) xi[i] = -b / 2 + (i + 0.5) * dxi;

  const cx = (nx - 1) / 2; // x = 0 sits at the centre column

  // incident region: plane wave travelling +y, amplitude 1
  for (let j = 0; j <= yb; j++) {
    for (let i = 0; i < nx; i++) {
      const idx = j * nx + i;
      amp[idx] = 1;
      phase[idx] = k * j;
    }
  }

  // transmitted region — symmetric about x = 0, so only compute one half
  const pre = dxi / Math.sqrt(lambda);
  let maxFar = 1e-9;
  for (let j = yb + 1; j < ny; j++) {
    const dy = j - yb;
    for (let i = Math.floor(cx); i < nx; i++) {
      const x = i - cx;
      let re = 0;
      let im = 0;
      for (let s = 0; s < nSources; s++) {
        const dx = x - xi[s];
        let r = Math.sqrt(dx * dx + dy * dy);
        if (r < 0.5) r = 0.5;
        const obliq = 0.5 * (1 + dy / r);
        const a = (pre * obliq) / Math.sqrt(r);
        const ph = k * r - Math.PI / 4;
        re += a * Math.cos(ph);
        im += a * Math.sin(ph);
      }
      const A = Math.sqrt(re * re + im * im);
      const P = Math.atan2(im, re);
      const idx = j * nx + i;
      amp[idx] = A;
      phase[idx] = P;
      const mir = j * nx + Math.round(2 * cx - i);
      if (mir >= 0 && mir < amp.length) {
        amp[mir] = A;
        phase[mir] = P;
      }
      if (dy > 10 && A > maxFar) maxFar = A;
    }
  }

  return { b, lambda, amp, phase, gain: 1 / (0.85 * maxFar), nSources };
}

/* ────────────────────────── formatting ────────────────────────── */

export function fmt(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return "—";
  if (v !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5)) return v.toExponential(2);
  return v.toFixed(digits);
}

export const RAD_TO_DEG = 180 / Math.PI;
export const RAD_TO_ARCSEC = (180 / Math.PI) * 3600;
