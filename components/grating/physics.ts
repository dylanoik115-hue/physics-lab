/**
 * Diffraction grating physics — H2 9749 Topic 12 (Superposition), LOs (l) and (m).
 *
 * Everything here is closed-form or a real numerical root-find. Nothing is faked:
 * every angle drawn in the scene comes from asin(nλ/d), and every intensity plotted
 * comes from the N-slit interference function.
 */

export const NM = 1e-9;

/** grating rulings, lines per mm */
export const LINES_MIN = 200;
export const LINES_MAX = 1200;

/** visible band, nm */
export const LAMBDA_MIN = 400;
export const LAMBDA_MAX = 700;

export type OrderRow = {
  n: number;
  /** sinθ = nλ/d — may exceed 1, which is exactly why high orders die */
  sinTheta: number;
  /** null when sinθ > 1 (no such direction exists) */
  thetaDeg: number | null;
  exists: boolean;
  /** sinθ = 1 exactly: θ = 90°, the beam grazes along the grating */
  grazing: boolean;
};

/** d = 1/N. linesPerMm → metres. 600 lines/mm → 1/600000 m = 1.667 µm. */
export function spacingFromLinesPerMm(linesPerMm: number): number {
  return 1 / (linesPerMm * 1000);
}

export function toNm(dMetres: number): number {
  return dMetres / NM;
}

/** d sinθ = nλ  →  sinθ = nλ/d */
export function sinThetaFor(n: number, lambdaNm: number, dM: number): number {
  return (n * lambdaNm * NM) / dM;
}

/** n_max = floor(d/λ): the largest n for which sinθ = nλ/d can still be ≤ 1. */
export function maxOrder(dM: number, lambdaNm: number): number {
  return Math.floor(dM / (lambdaNm * NM) + 1e-9);
}

export function orderRow(n: number, lambdaNm: number, dM: number): OrderRow {
  const s = sinThetaFor(n, lambdaNm, dM);
  const grazing = Math.abs(s - 1) < 1e-9;
  const exists = s <= 1 + 1e-9;
  return {
    n,
    sinTheta: s,
    thetaDeg: exists ? (Math.asin(Math.min(1, s)) * 180) / Math.PI : null,
    exists,
    grazing,
  };
}

/** Rows for n = 0 … n_max + extra, so the dead orders are visible as dead. */
export function orderRows(dM: number, lambdaNm: number, extra = 2): OrderRow[] {
  const nMax = maxOrder(dM, lambdaNm);
  const rows: OrderRow[] = [];
  for (let n = 0; n <= nMax + extra; n++) rows.push(orderRow(n, lambdaNm, dM));
  return rows;
}

// ── white light ────────────────────────────────────────────────────────────

export type Span = {
  n: number;
  /** sinθ of the violet (400 nm) edge */
  sinViolet: number;
  /** sinθ of the red edge actually reachable */
  sinRed: number;
  /** longest λ in this order that still fits inside sinθ ≤ 1 */
  lambdaCut: number;
  /** true when the red end of this order runs off past sinθ = 1 */
  truncated: boolean;
  exists: boolean;
};

export function spectrumSpans(dM: number, extra = 1): Span[] {
  const dNm = toNm(dM);
  const nMax = maxOrder(dM, LAMBDA_MIN); // violet survives longest
  const out: Span[] = [];
  for (let n = 1; n <= nMax + extra; n++) {
    const sinViolet = (n * LAMBDA_MIN) / dNm;
    const lambdaCut = Math.min(LAMBDA_MAX, dNm / n);
    out.push({
      n,
      sinViolet,
      sinRed: (n * lambdaCut) / dNm,
      lambdaCut,
      truncated: dNm / n < LAMBDA_MAX,
      exists: sinViolet <= 1 + 1e-9,
    });
  }
  return out;
}

export type Overlap = {
  lower: number;
  upper: number;
  /** λ in the lower order that lands on 400 nm of the upper one: n₁λ₁ = n₂λ₂ */
  fromLambda: number;
  /** sinθ where the upper order's violet edge cuts in — the start of the shared sector */
  sinLo: number;
  /** sinθ where the lower order's own red edge stops — the end of it */
  sinHi: number;
  thetaLoDeg: number;
  thetaHiDeg: number;
};

/**
 * Order n runs into order n+1 when n·λ_max > (n+1)·λ_min.
 * With 400–700 nm that first happens at n = 2 (2×700 = 1400 > 3×400 = 1200),
 * i.e. from λ = 400(n+1)/n upward — and it is independent of d.
 *
 * The shared sector is bounded by the two edges that actually meet: it opens at
 * sinθ = n₂·400/d (violet of the upper order) and closes at the lower order's own
 * red edge, sinθ = n₁·λ_cut/d. Both ends come straight out of n₁λ₁ = n₂λ₂.
 */
export function findOverlaps(spans: Span[]): Overlap[] {
  const out: Overlap[] = [];
  const deg = (s: number) => (Math.asin(Math.min(1, Math.max(-1, s))) * 180) / Math.PI;
  for (let i = 0; i < spans.length - 1; i++) {
    const a = spans[i];
    const b = spans[i + 1];
    if (!a.exists || !b.exists) continue;
    if (a.sinRed > b.sinViolet + 1e-12) {
      out.push({
        lower: a.n,
        upper: b.n,
        fromLambda: (LAMBDA_MIN * b.n) / a.n,
        sinLo: b.sinViolet,
        sinHi: a.sinRed,
        thetaLoDeg: deg(b.sinViolet),
        thetaHiDeg: deg(a.sinRed),
      });
    }
  }
  return out;
}

// ── N-slit intensity ───────────────────────────────────────────────────────

/**
 * Interference factor for N equally spaced slits:
 *   I/I₀ = [ sin(N·φ/2) / (N·sin(φ/2)) ]²,  φ = 2π d sinθ / λ
 * N = 2 reduces to the double-slit cos² pattern. Optional single-slit envelope
 * (sinβ/β)², β = π b sinθ/λ, for slit width b.
 */
export function nSlitIntensity(
  nSlits: number,
  dM: number,
  lambdaNm: number,
  sinTheta: number,
  slitWidth = 0,
): number {
  const lam = lambdaNm * NM;
  const half = (Math.PI * dM * sinTheta) / lam; // φ/2
  const s = Math.sin(half);
  let inter: number;
  if (Math.abs(s) < 1e-12) {
    inter = 1; // principal maximum: limit of the ratio
  } else {
    const r = Math.sin(nSlits * half) / (nSlits * s);
    inter = r * r;
  }
  if (slitWidth <= 0) return inter;
  const beta = (Math.PI * slitWidth * sinTheta) / lam;
  const env = Math.abs(beta) < 1e-12 ? 1 : (Math.sin(beta) / beta) ** 2;
  return inter * env;
}

/**
 * Half-width at half maximum of a principal maximum, in sinθ, found by bisection
 * between the peak (I = 1) and the first zero at Δ(sinθ) = λ/(N d).
 */
export function halfWidthSin(
  nSlits: number,
  dM: number,
  lambdaNm: number,
  order: number,
): number {
  const lam = lambdaNm * NM;
  const s0 = (order * lam) / dM;
  const firstZero = lam / (nSlits * dM);
  let lo = 0;
  let hi = firstZero;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (nSlitIntensity(nSlits, dM, lambdaNm, s0 + mid) > 0.5) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Full width at half maximum of a principal maximum, in DEGREES (exact via asin). */
export function fwhmDeg(
  nSlits: number,
  dM: number,
  lambdaNm: number,
  order: number,
): number | null {
  const s0 = (order * lambdaNm * NM) / dM;
  if (s0 > 1) return null;
  const hw = halfWidthSin(nSlits, dM, lambdaNm, order);
  const lo = Math.max(-1, s0 - hw);
  const hi = Math.min(1, s0 + hw);
  return ((Math.asin(hi) - Math.asin(lo)) * 180) / Math.PI;
}

// ── colour ─────────────────────────────────────────────────────────────────

/** Bruton's visible-spectrum approximation. Returns linear-ish 0–1 RGB. */
export function wavelengthToRgb(nm: number): { r: number; g: number; b: number } {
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
  // eye response falls off at both ends
  let f = 1;
  if (nm >= 380 && nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 700 && nm <= 780) f = 0.3 + (0.7 * (780 - nm)) / 80;
  const gamma = 0.8;
  const c = (v: number) => (v <= 0 ? 0 : Math.pow(v * f, gamma));
  return { r: c(r), g: c(g), b: c(b) };
}

export function wavelengthToHex(nm: number): string {
  const { r, g, b } = wavelengthToRgb(nm);
  const h = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

// ── measure-λ mode ─────────────────────────────────────────────────────────

export type SpectralLine = { nm: number; name: string };

/** Real emission lines, so the hidden value is one a student could meet in a lab. */
export const UNKNOWN_LINES: SpectralLine[] = [
  { nm: 435.8, name: "mercury violet" },
  { nm: 486.1, name: "hydrogen β" },
  { nm: 546.1, name: "mercury green" },
  { nm: 589.3, name: "sodium D" },
  { nm: 632.8, name: "helium–neon laser" },
  { nm: 656.3, name: "hydrogen α" },
];

export function pickUnknown(exclude?: number): SpectralLine {
  const pool = UNKNOWN_LINES.filter((l) => l.nm !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** λ = d sinθ / n, in nm — the equation rearranged the way LO (m) asks for. */
export function lambdaFromAngle(dM: number, thetaDeg: number, n: number): number {
  if (n === 0) return NaN;
  return (dM * Math.sin((thetaDeg * Math.PI) / 180)) / n / NM;
}
