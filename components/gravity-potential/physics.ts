/**
 * Gravitational potential & field — Topic 7 (H2 9749).
 *
 * Everything here is closed-form exact or a real RK4 integration of
 * r¨ = −GM r̂ / r². No shaping, no fudge factors.
 */

/** H2 data-booklet value, N m² kg⁻². */
export const G = 6.67e-11;

export type BodyKey = "earth" | "moon" | "mars" | "jupiter";

export interface Body {
  key: BodyKey;
  name: string;
  /** mass / kg */
  M: number;
  /** mean radius / m */
  R: number;
  /** accent for the 2-D traces */
  color: string;
  /** planet body colour in the launch view */
  crust: string;
}

export const BODIES: Record<BodyKey, Body> = {
  earth: { key: "earth", name: "Earth", M: 5.972e24, R: 6.371e6, color: "#38bdf8", crust: "#1e3a8a" },
  moon: { key: "moon", name: "Moon", M: 7.342e22, R: 1.7374e6, color: "#cbd5e1", crust: "#475569" },
  mars: { key: "mars", name: "Mars", M: 6.417e23, R: 3.3895e6, color: "#fb923c", crust: "#7c2d12" },
  jupiter: { key: "jupiter", name: "Jupiter", M: 1.898e27, R: 6.9911e7, color: "#fbbf24", crust: "#78350f" },
};

export const BODY_ORDER: BodyKey[] = ["earth", "moon", "mars", "jupiter"];

/** graph / well domain, in units of the planet radius R */
export const U_MIN = 1;
export const U_MAX = 6;

export const muOf = (b: Body): number => G * b.M;

/* ── potential and field ─────────────────────────────────────────────────── */

/**
 * φ(r) / J kg⁻¹. Outside the sphere it is the syllabus result −GM/r.
 * Inside a uniform sphere the exact result is −GM(3R² − r²)/2R³ — used only so
 * the rendered well has a real floor instead of an infinity at r = 0.
 */
export function phiAt(gm: number, R: number, r: number): number {
  if (r >= R) return -gm / r;
  return (-gm * (3 * R * R - r * r)) / (2 * R * R * R);
}

/** |g| at r, N kg⁻¹ (magnitude; the field points inwards). */
export function gAt(gm: number, R: number, r: number): number {
  if (r >= R) return gm / (r * r);
  return (gm * r) / (R * R * R);
}

/** dφ/dr from calculus. Equals |g| everywhere — inside the sphere too. */
export function dPhiDrAnalytic(gm: number, R: number, r: number): number {
  return gAt(gm, R, r);
}

/**
 * dφ/dr by finite difference — an independent numerical check on the line above.
 * Central where there is room; at the surface it switches to a second-order
 * forward formula so both samples stay outside the sphere, where the syllabus
 * expression −GM/r is the one being tested.
 */
export function dPhiDrNumeric(gm: number, R: number, r: number): number {
  const h = r * 1e-4;
  if (r - h >= R) return (phiAt(gm, R, r + h) - phiAt(gm, R, r - h)) / (2 * h);
  const f0 = phiAt(gm, R, r);
  const f1 = phiAt(gm, R, r + h);
  const f2 = phiAt(gm, R, r + 2 * h);
  return (-3 * f0 + 4 * f1 - f2) / (2 * h);
}

/** How many significant figures two numbers agree to (capped at 12). */
export function agreeSigFigs(a: number, b: number): number {
  if (a === b) return 12;
  const rel = Math.abs(a - b) / Math.max(Math.abs(a), 1e-300);
  if (rel <= 0) return 12;
  return Math.max(0, Math.min(12, Math.floor(-Math.log10(rel))));
}

/** U = mφ = −GMm/r, J. */
export function potentialEnergy(gm: number, R: number, r: number, m: number): number {
  return m * phiAt(gm, R, r);
}

/** Work done BY AN EXTERNAL AGENT moving m from r₁ to r₂: W = m(φ₂ − φ₁). */
export function workDone(gm: number, R: number, r1: number, r2: number, m: number): number {
  return m * (phiAt(gm, R, r2) - phiAt(gm, R, r1));
}

/**
 * The naive near-surface estimate W ≈ m g Δr, with g frozen at its SURFACE
 * value GM/R². Exact only in the limit Δr → 0; it always overstates the size of
 * ΔU, because g really weakens with height.
 */
export function workMgh(gm: number, R: number, r1: number, r2: number, m: number): number {
  return m * (gm / (R * R)) * (r2 - r1);
}

/**
 * How far the mgh estimate misses the exact W, as a percentage. Both m and GM
 * cancel out of the ratio, so the error depends only on r₁, r₂ and R — which is
 * why "is Δr small next to R?" is the whole decision.
 */
export function mghErrorPct(gm: number, R: number, r1: number, r2: number): number {
  const exact = 1 / r1 - 1 / r2; // W / GMm
  if (exact === 0) return 0;
  const naive = (r2 - r1) / (R * R); // W_mgh / GMm
  return ((naive - exact) / Math.abs(exact)) * 100;
}

export const vEsc = (gm: number, R: number): number => Math.sqrt((2 * gm) / R);
export const vCirc = (gm: number, R: number): number => Math.sqrt(gm / R);

/** Surface-grazing circular period, s — used only to pick a watchable time scale. */
export const surfacePeriod = (gm: number, R: number): number =>
  2 * Math.PI * Math.sqrt((R * R * R) / gm);

/* ── the 3-D well profile, in normalised units ───────────────────────────── */

/**
 * φ(r) / |φ(R)| with u = r/R. Body-independent: every potential well has the
 * same shape once you measure r in planet radii and φ in units of GM/R.
 * −1 at the surface, → 0 as u → ∞.
 */
export function hNorm(u: number): number {
  if (u >= 1) return -1 / u;
  return -(3 - u * u) / 2;
}

/* ── two bodies on a line ────────────────────────────────────────────────── */

/** Moon mass / kg — the standard second body in exam questions. */
export const MOON_M = 7.342e22;
/** Mean Earth–Moon centre-to-centre separation / m. */
export const EARTH_MOON_D = 3.844e8;

/**
 * φ(x) on the line joining M₁ at x = 0 and M₂ at x = d, both treated as point
 * masses: φ = −GM₁/x − GM₂/(d − x). Potential is a scalar, so the two simply add
 * — no components, no angles.
 */
export function phiLine(gm1: number, gm2: number, d: number, x: number): number {
  return -gm1 / x - gm2 / (d - x);
}

/**
 * Net field along the same line, signed with +x pointing from M₁ towards M₂.
 * M₁ pulls back, M₂ pulls forward: g_x = −GM₁/x² + GM₂/(d − x)².
 */
export function gLine(gm1: number, gm2: number, d: number, x: number): number {
  return -gm1 / (x * x) + gm2 / ((d - x) * (d - x));
}

/** dφ/dx from calculus. Identically −gLine — that identity is the whole point. */
export function dPhiDxLine(gm1: number, gm2: number, d: number, x: number): number {
  return gm1 / (x * x) - gm2 / ((d - x) * (d - x));
}

/**
 * Root of dφ/dx = 0 by bisection. The function falls monotonically from +∞ at
 * x → 0 to −∞ at x → d, so there is exactly one root and bisection cannot miss
 * it. Because dφ/dx = −g, this x is also where the resultant field vanishes.
 */
export function zeroGradientPoint(
  gm1: number,
  gm2: number,
  d: number,
  maxIter = 200,
): { x: number; iters: number; residual: number } {
  let lo = d * 1e-12;
  let hi = d * (1 - 1e-12);
  let mid = 0.5 * (lo + hi);
  let i = 0;
  for (; i < maxIter; i++) {
    mid = 0.5 * (lo + hi);
    if (dPhiDxLine(gm1, gm2, d, mid) > 0) lo = mid;
    else hi = mid;
    if (hi - lo < d * 1e-15) break;
  }
  return { x: mid, iters: i + 1, residual: Math.abs(dPhiDxLine(gm1, gm2, d, mid)) };
}

/**
 * The same turning point found with NO derivative at all: golden-section search
 * maximising φ itself. φ is unimodal on (0, d) — it climbs from −∞ at M₁ to the
 * hump and falls to −∞ at M₂ — so the search is safe. Being a genuinely
 * different algorithm on a different function, agreement with the bisection
 * above is a real check that the potential maximum IS the neutral point.
 */
export function phiMaxGolden(
  gm1: number,
  gm2: number,
  d: number,
  maxIter = 200,
): { x: number; phi: number; iters: number } {
  const K = (Math.sqrt(5) - 1) / 2;
  let lo = d * 1e-9;
  let hi = d * (1 - 1e-9);
  let a = hi - K * (hi - lo);
  let b = lo + K * (hi - lo);
  let fa = phiLine(gm1, gm2, d, a);
  let fb = phiLine(gm1, gm2, d, b);
  let i = 0;
  for (; i < maxIter; i++) {
    if (fa > fb) {
      hi = b;
      b = a;
      fb = fa;
      a = hi - K * (hi - lo);
      fa = phiLine(gm1, gm2, d, a);
    } else {
      lo = a;
      a = b;
      fa = fb;
      b = lo + K * (hi - lo);
      fb = phiLine(gm1, gm2, d, b);
    }
    if (hi - lo < d * 1e-12) break;
  }
  const x = 0.5 * (lo + hi);
  return { x, phi: phiLine(gm1, gm2, d, x), iters: i + 1 };
}

/** The closed form both numerical routes must reproduce: x = d / (1 + √(M₂/M₁)). */
export const neutralPointClosed = (gm1: number, gm2: number, d: number): number =>
  d / (1 + Math.sqrt(gm2 / gm1));

/* ── launch outcome, closed form ─────────────────────────────────────────── */

export type Verdict = "fall" | "orbit" | "escape";

export interface Outcome {
  verdict: Verdict;
  /** specific total energy ½v² − GM/R, J kg⁻¹ */
  energy: number;
  /** apoapsis radius, m (bound cases only) */
  apo: number | null;
  /** periapsis radius, m (bound cases only) */
  peri: number | null;
  /** speed left at infinity, m s⁻¹ (escape only) */
  vInf: number | null;
}

/**
 * Launch from the surface at speed v0, angle θ above the local horizontal.
 * Bound/unbound is decided by energy alone, so the escape threshold is
 * v_esc = √(2GM/R) at EVERY angle. Shape is decided by the angular momentum.
 */
export function classifyLaunch(gm: number, R: number, v0: number, angleDeg: number): Outcome {
  const E = 0.5 * v0 * v0 - gm / R;
  if (E >= 0) {
    return { verdict: "escape", energy: E, apo: null, peri: null, vInf: Math.sqrt(2 * E) };
  }
  const th = (angleDeg * Math.PI) / 180;
  const L = R * v0 * Math.cos(th);
  const a = -gm / (2 * E);
  const e = Math.sqrt(Math.max(0, 1 + (2 * E * L * L) / (gm * gm)));
  const peri = a * (1 - e);
  const apo = a * (1 + e);
  return {
    verdict: peri < R * (1 - 1e-9) ? "fall" : "orbit",
    energy: E,
    apo,
    peri,
    vInf: null,
  };
}

/* ── numerical integrator ────────────────────────────────────────────────── */

interface State {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function accelAt(gm: number, x: number, y: number): [number, number] {
  const r = Math.hypot(x, y);
  if (r < 1e-6) return [0, 0];
  const g = gm / (r * r);
  return [(-g * x) / r, (-g * y) / r];
}

/** One classical RK4 step of r̈ = −GM r̂ / r². Mutates the state in place. */
function rk4Step(gm: number, s: State, h: number): void {
  const a1 = accelAt(gm, s.x, s.y);
  const k1 = { dx: s.vx, dy: s.vy, dvx: a1[0], dvy: a1[1] };

  const a2 = accelAt(gm, s.x + (h / 2) * k1.dx, s.y + (h / 2) * k1.dy);
  const k2 = { dx: s.vx + (h / 2) * k1.dvx, dy: s.vy + (h / 2) * k1.dvy, dvx: a2[0], dvy: a2[1] };

  const a3 = accelAt(gm, s.x + (h / 2) * k2.dx, s.y + (h / 2) * k2.dy);
  const k3 = { dx: s.vx + (h / 2) * k2.dvx, dy: s.vy + (h / 2) * k2.dvy, dvx: a3[0], dvy: a3[1] };

  const a4 = accelAt(gm, s.x + h * k3.dx, s.y + h * k3.dy);
  const k4 = { dx: s.vx + h * k3.dvx, dy: s.vy + h * k3.dvy, dvx: a4[0], dvy: a4[1] };

  s.x += (h / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
  s.y += (h / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
  s.vx += (h / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
  s.vy += (h / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy);
}

/**
 * Newton's cannonball, integrated for real. RK4 on r¨ = −GM r̂ / r²,
 * substepped to a fixed fraction of the surface-grazing period so accuracy
 * does not depend on the frame rate.
 */
export class Launcher {
  gm = muOf(BODIES.earth);
  R = BODIES.earth.R;

  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** simulated seconds since launch */
  t = 0;

  live = false;
  frozen = false;
  verdict: Verdict = "fall";
  outcome: Outcome | null = null;
  v0 = 0;
  /** specific energy at launch — compared with the live value to show it is conserved */
  E0 = 0;
  rMaxSeen = 0;

  /** simulated seconds per wall-clock second */
  timeScale = 1;
  private baseTimeScale = 1;
  private dtSub = 1;

  readonly cap = 6000;
  readonly trail = new Float32Array(6000 * 2);
  head = 0;
  count = 0;

  configure(gm: number, R: number): void {
    this.gm = gm;
    this.R = R;
    const T = surfacePeriod(gm, R);
    this.baseTimeScale = T / 9; // a surface-grazing orbit takes ~9 s of wall time
    this.timeScale = this.baseTimeScale;
    this.dtSub = T / 20000; // ~37 RK4 steps per frame, independent of the body
    this.reset();
  }

  reset(): void {
    this.live = false;
    this.frozen = false;
    this.t = 0;
    this.count = 0;
    this.head = 0;
    this.x = this.R;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.rMaxSeen = this.R;
  }

  /** angleDeg measured from the local horizontal: 90° is straight up (radial). */
  launch(v0: number, angleDeg: number): void {
    this.reset();
    const th = (angleDeg * Math.PI) / 180;
    this.x = this.R;
    this.y = 0;
    this.vx = v0 * Math.sin(th); // radial component, along +x at the launch point
    this.vy = v0 * Math.cos(th); // tangential component
    this.v0 = v0;
    this.outcome = classifyLaunch(this.gm, this.R, v0, angleDeg);
    this.verdict = this.outcome.verdict;
    this.E0 = this.outcome.energy;
    // a flat cannonball shot is over in seconds of real planet time — slow the
    // clock for those so the arc is watchable instead of a single flash
    this.timeScale = this.baseTimeScale;
    if (this.verdict === "fall") {
      const ti = this.impactTime();
      if (ti !== null) this.timeScale = Math.min(this.baseTimeScale, Math.max(ti / 2.5, 1e-9));
    }
    this.live = true;
    this.push();
  }

  /** Scratch integration to find when a sub-orbital path meets the ground. */
  private impactTime(): number | null {
    const s: State = { x: this.x, y: this.y, vx: this.vx, vy: this.vy };
    const h = this.dtSub;
    const tMax = 30 * this.baseTimeScale; // longer than this and the base clock is fine
    let t = 0;
    while (t < tMax) {
      rk4Step(this.gm, s, h);
      t += h;
      if (Math.hypot(s.x, s.y) <= this.R) return t;
    }
    return null;
  }

  private rk4(h: number): void {
    rk4Step(this.gm, this, h);
  }

  private push(): void {
    this.trail[this.head * 2] = this.x;
    this.trail[this.head * 2 + 1] = this.y;
    this.head = (this.head + 1) % this.cap;
    if (this.count < this.cap) this.count++;
  }

  step(dtWall: number): void {
    if (!this.live || this.frozen) return;
    const dtSim = Math.min(dtWall, 0.05) * this.timeScale;
    const sub = Math.max(1, Math.min(6000, Math.ceil(dtSim / this.dtSub)));
    const h = dtSim / sub;
    // sample the trail several times per frame, so even a flight that ends
    // inside a single frame still draws a visible arc
    const every = Math.max(1, Math.floor(sub / 8));
    for (let k = 0; k < sub; k++) {
      this.rk4(h);
      this.t += h;
      const r = Math.hypot(this.x, this.y);
      if (r > this.rMaxSeen) this.rMaxSeen = r;
      if (k % every === 0) this.push();
      // only a genuinely sub-orbital path is allowed to hit the ground; the
      // verdict comes from the exact periapsis, never from integrator drift
      if (this.verdict === "fall" && r <= this.R) {
        const s = this.R / r;
        this.x *= s;
        this.y *= s;
        this.frozen = true;
        break;
      }
      if (this.verdict === "escape" && r > 34 * this.R) {
        this.frozen = true;
        break;
      }
    }
    this.push();
  }

  sample(): { r: number; v: number; energy: number; t: number } {
    const r = Math.hypot(this.x, this.y);
    const v = Math.hypot(this.vx, this.vy);
    return { r, v, energy: 0.5 * v * v - this.gm / r, t: this.t };
  }
}

/* ── formatting ──────────────────────────────────────────────────────────── */

const SUPS: Record<string, string> = {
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

export function sup(n: number): string {
  return String(n)
    .split("")
    .map((c) => SUPS[c] ?? c)
    .join("");
}

/** 1.23 × 10⁷ style, with a proper minus sign. */
export function fmtExp(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(v)));
  if (exp >= -2 && exp <= 4) return v.toPrecision(sig + 1).replace("-", "−");
  const m = (v / 10 ** exp).toFixed(sig);
  return `${m.replace("-", "−")} × 10${sup(exp)}`;
}

export function fmtFixed(v: number, d = 2): string {
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(d).replace("-", "−");
}

export const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

/** Live values the canvases and the 3-D scene read every frame, without React. */
export interface LiveView {
  /** r₁ / R */
  u1: number;
  /** r₂ / R */
  u2: number;
  gm: number;
  R: number;
  /** moved mass, kg */
  m: number;
  showWork: boolean;
  /** two-body mode: the graphs swap to the line joining M₁ and M₂ */
  twoBody: boolean;
  /** GM₂ of the second mass */
  gm2: number;
  /** centre-to-centre separation, m */
  d: number;
}
