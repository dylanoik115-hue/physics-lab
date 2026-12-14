/**
 * Gravitation — Topic 7 (H2 9749).
 * Every number here is closed-form from the two laws, or found by real
 * numerical root-finding. Nothing is canned.
 */

/** Newton's gravitational constant (data-booklet value). */
export const G = 6.674e-11;

export type BodyKey = "earth" | "moon" | "jupiter" | "sun";

export const BODIES: Record<
  BodyKey,
  { name: string; M: number; R: number; color: string; emissive: string }
> = {
  earth: { name: "Earth", M: 5.972e24, R: 6.371e6, color: "#3f6fd8", emissive: "#132a5e" },
  moon: { name: "Moon", M: 7.342e22, R: 1.737e6, color: "#9aa3b2", emissive: "#2a303c" },
  jupiter: { name: "Jupiter", M: 1.898e27, R: 6.9911e7, color: "#c08a5c", emissive: "#5c3717" },
  sun: { name: "Sun", M: 1.989e30, R: 6.957e8, color: "#fcd34d", emissive: "#b45309" },
};

export const BODY_ORDER: BodyKey[] = ["earth", "moon", "jupiter", "sun"];

/** Mean Earth–Moon centre-to-centre separation (m). */
export const MOON_DISTANCE = 3.844e8;

/** How far out (in units of R) the scene and the g–r graph run. */
export const R_MAX_R = 5;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** g = GM/R² at the surface — field strength, N kg⁻¹. */
export function gSurface(M: number, R: number): number {
  return (G * M) / (R * R);
}

/**
 * Field strength a distance r from the centre.
 * Outside: g = GM/r². Inside a body of uniform density only the mass
 * enclosed pulls, M(r) = M(r/R)³, so g = GMr/R³ — linear in r.
 */
export function gAt(M: number, R: number, r: number): number {
  if (r <= 0) return 0;
  return r < R ? (G * M * r) / (R * R * R) : (G * M) / (r * r);
}

/** F = Gm₁m₂/r² — Newton's law of gravitation, between two point masses. */
export function forceBetween(M1: number, M2: number, r: number): number {
  return (G * M1 * M2) / (r * r);
}

/** Force on a test mass m sitting in the field of M. Equals m·g, always. */
export function forceOn(M: number, R: number, m: number, r: number): number {
  return m * gAt(M, R, r);
}

/** Fractional change in g between the surface and h metres above it (negative = weaker). */
export function nearSurfaceDrop(M: number, R: number, h: number): number {
  const gs = gSurface(M, R);
  return (gAt(M, R, R + h) - gs) / gs;
}

/**
 * Net field along the line joining two bodies, signed with +x pointing
 * from body 1 towards body 2. x is measured from body 1's centre.
 * Body 1 pulls back (−x), body 2 pulls forward (+x).
 */
export function netAxialField(
  M1: number,
  R1: number,
  M2: number,
  R2: number,
  d: number,
  x: number,
): number {
  const g1 = gAt(M1, R1, Math.abs(x));
  const g2 = gAt(M2, R2, Math.abs(d - x));
  return -g1 + g2;
}

/**
 * Neutral point, found NUMERICALLY by bisection on
 *   f(x) = GM₁/x² − GM₂/(d−x)²
 * which falls monotonically from +∞ at x→0 to −∞ at x→d, so it has
 * exactly one root. Nothing about the answer is assumed.
 */
export function neutralPoint(
  M1: number,
  M2: number,
  d: number,
  maxIter = 200,
): { x: number; iters: number; residual: number } {
  const f = (x: number) => (G * M1) / (x * x) - (G * M2) / ((d - x) * (d - x));
  let lo = d * 1e-12;
  let hi = d * (1 - 1e-12);
  let mid = 0.5 * (lo + hi);
  let i = 0;
  for (; i < maxIter; i++) {
    mid = 0.5 * (lo + hi);
    if (f(mid) > 0) lo = mid;
    else hi = mid;
    if (hi - lo < d * 1e-15) break;
  }
  return { x: mid, iters: i + 1, residual: Math.abs(f(mid)) };
}

/** The closed form the bisection above must agree with: x = d / (1 + √(M₂/M₁)). */
export function neutralPointClosedForm(M1: number, M2: number, d: number): number {
  return d / (1 + Math.sqrt(M2 / M1));
}

/**
 * Net field vector at a point in the plane of the two bodies.
 * Coordinates are normalised by d: u along the axis (0 = body 1, 1 = body 2),
 * w perpendicular. Returns real components in N kg⁻¹.
 */
export function netFieldUW(
  M1: number,
  R1: number,
  M2: number,
  R2: number,
  d: number,
  u: number,
  w: number,
): { gx: number; gz: number; mag: number } {
  const r1 = d * Math.hypot(u, w);
  const r2 = d * Math.hypot(1 - u, w);
  const g1 = gAt(M1, R1, r1);
  const g2 = gAt(M2, R2, r2);
  // unit vectors from the sample point towards each centre
  const n1 = Math.hypot(u, w) || 1e-12;
  const n2 = Math.hypot(1 - u, w) || 1e-12;
  const gx = g1 * (-u / n1) + g2 * ((1 - u) / n2);
  const gz = g1 * (-w / n1) + g2 * (-w / n2);
  return { gx, gz, mag: Math.hypot(gx, gz) };
}

/* ────────── potential and equipotentials ────────── */

/**
 * Gravitational potential at r, J kg⁻¹. Outside a uniform sphere it is the
 * syllabus result φ = −GM/r. Inside it is the exact uniform-sphere value
 * −GM(3R² − r²)/2R³, whose gradient is exactly the g = GMr/R³ branch used
 * above — so g = −dφ/dr holds on both sides of the surface here. φ is
 * negative everywhere and reaches zero only at infinity.
 */
export function phiAt(M: number, R: number, r: number): number {
  const gm = G * M;
  if (r >= R) return -gm / r;
  return (-gm * (3 * R * R - r * r)) / (2 * R * R * R);
}

/** How many equal-φ shells are drawn between the surface and R_MAX_R·R. */
export const EQUIP_SHELLS = 6;

/**
 * Radii of the surfaces at EQUAL steps of φ, in units of R.
 * φ is stepped evenly from φ(R) = −GM/R to φ(R_MAX_R·R) = −GM/(R_MAX_R·R),
 * and each radius comes back from inverting φ = −GM/r, i.e. r = −GM/φ.
 * GM and R cancel out of that ratio, so the ladder of radii is identical for
 * every body — only the printed φ values change. Equal Δφ gives wildly
 * unequal Δr, because the spacing goes as 1/g.
 */
export function equipShellsRU(n: number = EQUIP_SHELLS, rMax: number = R_MAX_R): number[] {
  const phiIn = -1; // φ(R), in units of GM/R
  const phiOut = -1 / rMax; // φ(rMax·R), same units
  const out: number[] = [];
  for (let k = 1; k <= n; k++) out.push(-1 / (phiIn + ((phiOut - phiIn) * k) / n));
  return out;
}

/** The ladder itself — scale-free, so it is computed once and shared. */
export const SHELLS_RU: number[] = equipShellsRU();

/** The single equal step in φ between neighbouring shells, J kg⁻¹ (positive). */
export function equipStep(
  M: number,
  R: number,
  n: number = EQUIP_SHELLS,
  rMax: number = R_MAX_R,
): number {
  return (((G * M) / R) * (1 - 1 / rMax)) / n;
}

/** Ladder shell closest to a radius given in units of R. */
export function nearestShellRU(rU: number): number {
  let best = SHELLS_RU[0];
  let bestGap = Infinity;
  for (const s of SHELLS_RU) {
    const gap = Math.abs(s - rU);
    if (gap < bestGap) {
      bestGap = gap;
      best = s;
    }
  }
  return best;
}

/**
 * Net potential at a point in the plane of two bodies, J kg⁻¹.
 * Same normalised coordinates as netFieldUW. Potential is a scalar, so the two
 * contributions simply add — no directions, and both are negative.
 */
export function netPhiUW(
  M1: number,
  R1: number,
  M2: number,
  R2: number,
  d: number,
  u: number,
  w: number,
): number {
  return (
    phiAt(M1, R1, d * Math.hypot(u, w)) + phiAt(M2, R2, d * Math.hypot(1 - u, w))
  );
}

/**
 * Equal-Δφ contour levels for the two-mass map, anchored on the potential at
 * the neutral point — the saddle of φ. Every level is slightly below the saddle
 * value, so each one is a closed loop around a body: the outermost pair bulge
 * towards each other and pinch at the neutral point, the rest close in tightly.
 * The step is ½|φ_saddle|, the same for every contour.
 */
export function twoMassLevels(
  M1: number,
  R1: number,
  M2: number,
  R2: number,
  d: number,
  n = 9,
): { levels: number[]; step: number; phiSaddle: number; xSaddle: number } {
  const x = neutralPoint(M1, M2, d, 90).x;
  const phiSaddle = netPhiUW(M1, R1, M2, R2, d, x / d, 0);
  const levels: number[] = [];
  for (let j = 0; j < n; j++) levels.push(phiSaddle * (1.05 + 0.5 * j));
  return { levels, step: 0.5 * Math.abs(phiSaddle), phiSaddle, xSaddle: x };
}

/* ── marching squares: real contours of a sampled scalar field ── */

export type ContourGrid = {
  uMin: number;
  uMax: number;
  wMin: number;
  wMax: number;
  nu: number;
  nw: number;
  vals: Float64Array;
};

/** Allocate a sampling grid once; refilled in place whenever the masses move. */
export function makeContourGrid(
  uMin: number,
  uMax: number,
  wMin: number,
  wMax: number,
  nu: number,
  nw: number,
): ContourGrid {
  return { uMin, uMax, wMin, wMax, nu, nw, vals: new Float64Array((nu + 1) * (nw + 1)) };
}

/** Sample f over the grid. No allocation. */
export function fillContourGrid(g: ContourGrid, f: (u: number, w: number) => number): void {
  const { uMin, uMax, wMin, wMax, nu, nw, vals } = g;
  for (let j = 0; j <= nw; j++) {
    const w = wMin + ((wMax - wMin) * j) / nw;
    const row = j * (nu + 1);
    for (let i = 0; i <= nu; i++) {
      vals[row + i] = f(uMin + ((uMax - uMin) * i) / nu, w);
    }
  }
}

/**
 * Marching squares. Emits every straight segment of the level set f = level.
 * The crossing on each cell edge starts as a linear interpolation; where the
 * field is curving hard across the cell — which is exactly what happens close
 * to a mass, since φ goes as 1/r — the linear guess is checked against the real
 * field and, if it is more than 1 % out, replaced by a bisection root on that
 * edge. So the drawn curve is the true level set, not a linearised one.
 * Saddle cells are resolved by the cell-centre average, which is what stops two
 * different contours from ever being joined to each other.
 */
export function marchSquares(
  g: ContourGrid,
  level: number,
  emit: (u1: number, w1: number, u2: number, w2: number) => void,
  f?: (u: number, w: number) => number,
): void {
  const { uMin, uMax, wMin, wMax, nu, nw, vals } = g;
  const du = (uMax - uMin) / nu;
  const dw = (wMax - wMin) / nw;
  const tol = 1e-2 * Math.abs(level);
  const px: number[] = [0, 0, 0, 0];
  const pw: number[] = [0, 0, 0, 0];

  /** Where along the edge A→B the field equals the level, as a fraction. */
  const cross = (
    ua: number,
    wa: number,
    va: number,
    ub: number,
    wb: number,
    vb: number,
  ): number => {
    const t = vb === va ? 0.5 : (level - va) / (vb - va);
    if (!f) return t;
    const at = (s: number) => f(ua + (ub - ua) * s, wa + (wb - wa) * s);
    if (Math.abs(at(t) - level) <= tol) return t;
    let lo = 0;
    let hi = 1;
    const loAbove = va > level;
    for (let i = 0; i < 24; i++) {
      const mid = 0.5 * (lo + hi);
      if (at(mid) > level === loAbove) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };

  for (let j = 0; j < nw; j++) {
    const w0 = wMin + dw * j;
    const w1 = w0 + dw;
    const rowA = j * (nu + 1);
    const rowB = rowA + nu + 1;
    for (let i = 0; i < nu; i++) {
      const a = vals[rowA + i]; // bottom-left
      const b = vals[rowA + i + 1]; // bottom-right
      const c = vals[rowB + i + 1]; // top-right
      const e = vals[rowB + i]; // top-left
      const code =
        (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (e > level ? 8 : 0);
      if (code === 0 || code === 15) continue;

      const u0 = uMin + du * i;
      const u1 = u0 + du;
      // edge 0 = bottom, 1 = right, 2 = top, 3 = left
      px[0] = u0 + du * cross(u0, w0, a, u1, w0, b);
      pw[0] = w0;
      px[1] = u1;
      pw[1] = w0 + dw * cross(u1, w0, b, u1, w1, c);
      px[2] = u0 + du * cross(u0, w1, e, u1, w1, c);
      pw[2] = w1;
      px[3] = u0;
      pw[3] = w0 + dw * cross(u0, w0, a, u0, w1, e);

      let pairs: number[];
      if (code === 5 || code === 10) {
        const centre = 0.25 * (a + b + c + e);
        const band = code === 5 ? centre > level : centre <= level;
        pairs = band ? [0, 1, 2, 3] : [3, 0, 1, 2];
      } else {
        pairs = MS_CASES[code];
      }
      for (let k = 0; k < pairs.length; k += 2) {
        const s = pairs[k];
        const t = pairs[k + 1];
        emit(px[s], pw[s], px[t], pw[t]);
      }
    }
  }
}

/** Which pair of cell edges each unambiguous marching-squares case joins. */
const MS_CASES: number[][] = [
  [], // 0000
  [3, 0],
  [0, 1],
  [3, 1],
  [1, 2],
  [], // 0101 — saddle, resolved above
  [0, 2],
  [3, 2],
  [2, 3],
  [2, 0],
  [], // 1010 — saddle, resolved above
  [2, 1],
  [1, 3],
  [1, 0],
  [0, 3],
  [], // 1111
];

/** Evenly spread directions on a sphere (Fibonacci lattice) — all unit vectors. */
export function fibonacciSphere(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * i + 1) / n;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = ga * i;
    out.push([Math.cos(th) * rad, y, Math.sin(th) * rad]);
  }
  return out;
}

const SUP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};

function sup(n: number): string {
  return String(n)
    .split("")
    .map((c) => SUP[c] ?? c)
    .join("");
}

/** 3 s.f. by default, switching to ×10ⁿ outside the readable band. */
export function fmtSci(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 1e-2 && a < 1e5) return String(Number(v.toPrecision(sig)));
  const [mant, exp] = v.toExponential(sig - 1).split("e");
  return `${mant}×10${sup(Number(exp))}`;
}

/** Distance with a sensible metric prefix. */
export function fmtDist(m: number): string {
  const a = Math.abs(m);
  if (a >= 1e9) return `${Number((m / 1e9).toPrecision(4))} Gm`;
  if (a >= 1e6) return `${Number((m / 1e6).toPrecision(4))} Mm`;
  if (a >= 1e3) return `${Number((m / 1e3).toPrecision(4))} km`;
  return `${Number(m.toPrecision(3))} m`;
}
