// Stationary (standing) waves — H2 Physics 9749 Topic 12 "Superposition".
// SI units throughout. Closed-form exact fields + real numerical integration.
//
// STATION 1 — formation by superposition of two identical progressive waves:
//   y₁ = A sin(kx − ωt)   travelling +x
//   y₂ = A sin(kx + ωt)   travelling −x
//   y₁ + y₂ = 2A sin(kx) cos(ωt)
// The product form above is NEVER used to draw or to locate nodes. The resultant
// curve is the literal floating-point sum of y₁ and y₂, and the node positions
// reported are found by bisecting that sum — so they are measured, not assumed.

export const W1 = 4.0 // Station-1 window length, m
export const TENSION = 10.0 // string tension used for the power numbers, N

export interface FormParams {
  A: number // amplitude of EACH component wave, m
  lambda: number // wavelength of both components, m
  v: number // speed of both components, m/s
}

export const formK = (p: FormParams) => (2 * Math.PI) / p.lambda
export const formF = (p: FormParams) => p.v / p.lambda
export const formOmega = (p: FormParams) => (2 * Math.PI * p.v) / p.lambda
export const formPeriod = (p: FormParams) => p.lambda / p.v

export function yRight(x: number, t: number, p: FormParams): number {
  return p.A * Math.sin(formK(p) * x - formOmega(p) * t)
}
export function yLeft(x: number, t: number, p: FormParams): number {
  return p.A * Math.sin(formK(p) * x + formOmega(p) * t)
}
/** Resultant — an honest sum, not the collapsed 2A sin(kx)cos(ωt) identity. */
export function ySum(x: number, t: number, p: FormParams): number {
  return yRight(x, t, p) + yLeft(x, t, p)
}

/** Amplitude factor of the whole string right now: cos(ωt) ∈ [−1, 1]. */
export const formEnvelopeFactor = (t: number, p: FormParams) => Math.cos(formOmega(p) * t)

/** Theoretical nodes of the resultant: x = m·λ/2. Compared against measurement. */
export function formNodes(p: FormParams, span = W1): number[] {
  const out: number[] = []
  const half = p.lambda / 2
  for (let m = 0; m * half <= span + 1e-9; m++) out.push(m * half)
  return out
}
export function formAntinodes(p: FormParams, span = W1): number[] {
  const out: number[] = []
  const half = p.lambda / 2
  for (let m = 0; (m + 0.5) * half <= span + 1e-9; m++) out.push((m + 0.5) * half)
  return out
}

/**
 * Numerically locate every zero of the RESULTANT across the window: coarse scan
 * for sign changes, then 48 bisections. Returns [] at the flat instant, when the
 * whole string is a zero and "node position" has no meaning to measure.
 */
export function measureNodes(t: number, p: FormParams, span = W1): number[] {
  const tol = 1e-9 * p.A
  if (Math.abs(formEnvelopeFactor(t, p)) < 0.02) return []
  const N = 1600
  const out: number[] = []
  let xPrev = 0
  let fPrev = ySum(0, t, p)
  if (Math.abs(fPrev) < tol) out.push(0)
  for (let i = 1; i <= N; i++) {
    const x = (i / N) * span
    const f = ySum(x, t, p)
    if (Math.abs(f) < tol) {
      out.push(x)
    } else if (Math.abs(fPrev) >= tol && fPrev < 0 !== f < 0) {
      let a = xPrev
      let b = x
      let fa = fPrev
      for (let j = 0; j < 48; j++) {
        const m = 0.5 * (a + b)
        const fm = ySum(m, t, p)
        if (fa < 0 !== fm < 0) b = m
        else {
          a = m
          fa = fm
        }
      }
      out.push(0.5 * (a + b))
    }
    xPrev = x
    fPrev = f
  }
  return out
}

/** Worst distance from each predicted node to the nearest measured zero, m. */
export function nodeDrift(measured: number[], theory: number[]): number {
  if (measured.length === 0) return Number.NaN
  let worst = 0
  for (const th of theory) {
    let best = Number.POSITIVE_INFINITY
    for (const m of measured) best = Math.min(best, Math.abs(m - th))
    worst = Math.max(worst, best)
  }
  return worst
}

// ---------------------------------------------------------------------------
// Power transported past a cross-section of the string:
//   P(x, t) = −T · (∂y/∂x) · (∂y/∂t)
// For one progressive wave this is one-signed, so ⟨P⟩ ≠ 0 — energy IS carried.
// For the resultant, P = T A² k ω sin(2kx) sin(2ωt), which averages to zero.
// Both are computed from the field derivatives; the average is integrated.
// ---------------------------------------------------------------------------

export function powerRight(x: number, t: number, p: FormParams): number {
  const k = formK(p)
  const w = formOmega(p)
  const a = k * x - w * t
  return -TENSION * (p.A * k * Math.cos(a)) * (-p.A * w * Math.cos(a))
}
export function powerLeft(x: number, t: number, p: FormParams): number {
  const k = formK(p)
  const w = formOmega(p)
  const b = k * x + w * t
  return -TENSION * (p.A * k * Math.cos(b)) * (p.A * w * Math.cos(b))
}
export function powerSum(x: number, t: number, p: FormParams): number {
  const k = formK(p)
  const w = formOmega(p)
  const a = k * x - w * t
  const b = k * x + w * t
  const dydx = p.A * k * Math.cos(a) + p.A * k * Math.cos(b)
  const dydt = -p.A * w * Math.cos(a) + p.A * w * Math.cos(b)
  return -TENSION * dydx * dydt
}

/**
 * Cross-section used for the power meter: λ/8 past the node nearest mid-window,
 * where sin(2kx) = 1 — the resultant's instantaneous power swings at FULL size
 * there, so the zero average is a real cancellation, not a trivially dead point.
 */
export function probeX(p: FormParams): number {
  const half = p.lambda / 2
  const node = Math.floor(W1 / 2 / half) * half
  return node + p.lambda / 8
}

/** Analytic check value for the component averages: ±½ T A² k ω. */
export function meanPowerTheory(p: FormParams): number {
  return 0.5 * TENSION * p.A * p.A * formK(p) * formOmega(p)
}

// ---------------------------------------------------------------------------
// STATION 2 — vibrating systems
// ---------------------------------------------------------------------------

export type SystemKind = "string" | "closed" | "open"

export const SYSTEM_LABEL: Record<SystemKind, string> = {
  string: "String, fixed both ends",
  closed: "Pipe, closed one end",
  open: "Pipe, open both ends",
}

export const SYSTEM_SHORT: Record<SystemKind, string> = {
  string: "String",
  closed: "Closed pipe",
  open: "Open pipe",
}

export const SYSTEM_ENDS: Record<SystemKind, string> = {
  string: "node at both ends",
  closed: "node at closed end, antinode at open end",
  open: "antinode at both ends",
}

/** Harmonic numbers offered by the selector. Closed pipe shows the even slots so
 *  the gap is visible, but they are not selectable — they do not exist. */
export const HARMONIC_SLOTS: Record<SystemKind, number[]> = {
  string: [1, 2, 3, 4, 5],
  open: [1, 2, 3, 4, 5],
  closed: [1, 2, 3, 4, 5, 6, 7, 8, 9],
}

export const isAllowed = (kind: SystemKind, h: number) => kind !== "closed" || h % 2 === 1

/** λ_h = 2L/h (string, open pipe); λ_h = 4L/h (closed pipe, h odd). */
export function wavelengthOf(kind: SystemKind, h: number, L: number): number {
  return kind === "closed" ? (4 * L) / h : (2 * L) / h
}
export function freqOf(kind: SystemKind, h: number, L: number, v: number): number {
  return v / wavelengthOf(kind, h, L)
}
/** Fundamental: v/2L for string + open pipe, v/4L for a closed pipe. */
export function fundamental(kind: SystemKind, L: number, v: number): number {
  return freqOf(kind, 1, L, v)
}

/** Normalised displacement shape ψ(x) ∈ [−1, 1]; x measured from the left end
 *  (the CLOSED end for a closed pipe). Displacement, not pressure. */
export function shape(kind: SystemKind, h: number, L: number, x: number): number {
  if (kind === "closed") return Math.sin((h * Math.PI * x) / (2 * L))
  if (kind === "open") return Math.cos((h * Math.PI * x) / L)
  return Math.sin((h * Math.PI * x) / L)
}

export function nodesOf(kind: SystemKind, h: number, L: number): number[] {
  const out: number[] = []
  if (kind === "string") {
    for (let m = 0; m <= h; m++) out.push((m * L) / h)
  } else if (kind === "open") {
    for (let m = 0; m < h; m++) out.push(((m + 0.5) * L) / h)
  } else {
    for (let m = 0; 2 * m <= h; m++) out.push((2 * m * L) / h)
  }
  return out.filter((x) => x <= L + 1e-9)
}

export function antinodesOf(kind: SystemKind, h: number, L: number): number[] {
  const out: number[] = []
  if (kind === "string") {
    for (let m = 0; m < h; m++) out.push(((m + 0.5) * L) / h)
  } else if (kind === "open") {
    for (let m = 0; m <= h; m++) out.push((m * L) / h)
  } else {
    for (let m = 0; 2 * m + 1 <= h; m++) out.push(((2 * m + 1) * L) / h)
  }
  return out.filter((x) => x <= L + 1e-9)
}

export interface Spacing {
  nn: number | null // node → next node
  aa: number | null // antinode → next antinode
  na: number | null // node → nearest antinode
  nnPair: [number, number] | null
  aaPair: [number, number] | null
  naPair: [number, number] | null
}

/** Measured off the computed marker lists, so λ/2 and λ/4 are results not inputs. */
export function spacings(kind: SystemKind, h: number, L: number): Spacing {
  const n = nodesOf(kind, h, L)
  const a = antinodesOf(kind, h, L)
  const nn = n.length >= 2 ? n[1] - n[0] : null
  const aa = a.length >= 2 ? a[1] - a[0] : null
  let na: number | null = null
  let naPair: [number, number] | null = null
  if (n.length >= 1 && a.length >= 1) {
    let best = Number.POSITIVE_INFINITY
    for (const an of a) {
      const d = Math.abs(an - n[0])
      if (d < best) {
        best = d
        naPair = [n[0], an]
      }
    }
    na = best
  }
  return {
    nn,
    aa,
    na,
    nnPair: n.length >= 2 ? [n[0], n[1]] : null,
    aaPair: a.length >= 2 ? [a[0], a[1]] : null,
    naPair,
  }
}

export interface PhaseVerdict {
  psi1: number
  psi2: number
  nodesBetween: number
  atNode: boolean
  dphi: number // 0 or π
  label: string
  detail: string
}

/**
 * Phase relation between two points of ONE stationary wave. Two independent
 * routes are computed and both are shown: the sign of ψ(x₁)·ψ(x₂), and the
 * parity of the node count strictly between them. Nothing is hardcoded.
 */
export function phaseRelation(
  kind: SystemKind,
  h: number,
  L: number,
  x1: number,
  x2: number,
): PhaseVerdict {
  const psi1 = shape(kind, h, L, x1)
  const psi2 = shape(kind, h, L, x2)
  const lo = Math.min(x1, x2)
  const hi = Math.max(x1, x2)
  const eps = 1e-6 * L
  const nodesBetween = nodesOf(kind, h, L).filter((n) => n > lo + eps && n < hi - eps).length
  const atNode = Math.abs(psi1) < 0.02 || Math.abs(psi2) < 0.02
  const sameSign = psi1 * psi2 > 0
  const dphi = sameSign ? 0 : Math.PI
  if (atNode)
    return {
      psi1,
      psi2,
      nodesBetween,
      atNode,
      dphi,
      label: "ON A NODE",
      detail: "amplitude 0 — that point never moves, so it has no phase to compare",
    }
  return {
    psi1,
    psi2,
    nodesBetween,
    atNode,
    dphi,
    label: sameSign ? "IN PHASE — Δφ = 0" : "ANTIPHASE — Δφ = π",
    detail:
      `${nodesBetween} node${nodesBetween === 1 ? "" : "s"} between → ` +
      `${nodesBetween % 2 === 0 ? "even" : "odd"} → ψ(x₁)·ψ(x₂) ` +
      `${sameSign ? "> 0" : "< 0"}`,
  }
}

/** On-screen frequency, Hz. Real f is hundreds of Hz — unwatchable — so time is
 *  scaled. Shape and phase stay exact and higher harmonics still vibrate faster. */
export function visualFreq(h: number): number {
  return Math.min(2.4, 0.6 * h)
}
export function slowFactor(kind: SystemKind, h: number, L: number, v: number): number {
  return freqOf(kind, h, L, v) / visualFreq(h)
}

export interface SysRuntime {
  kind: SystemKind
  h: number
  L: number
  v: number
  phase: number // ω_vis · t, rad
  t: number // on-screen seconds
  paused: boolean
  longitudinal: boolean
  brackets: boolean
  x1: number
  x2: number
  lastReadout: number
}

// ---------------------------------------------------------------------------
// STATION 4 — resonance tube: a closed pipe whose air column L is adjustable,
// driven at fixed frequency. Everything below is computed from
//   node at the water surface  ·  effective open end at L + c  ·  c = 0.6 r
// and nothing anywhere assumes L₁ = λ/4.
// ---------------------------------------------------------------------------

/** Physical glass tube. The water level sets the air column L below the rim, m. */
export const RT_TUBE = 1.05
/** Longest air column the water level can expose, m — the tube keeps a little water. */
export const RT_LMAX = 1.0
/** Loss factor of the driven column. Sets the WIDTH of a resonance, never its position. */
export const RT_LOSS = 0.05
/** On-screen oscillation rate for the tube animation, Hz (real f is unwatchable). */
export const RT_VIS = 1.1

/** Antinode overshoot past the rim, c ≈ 0.6 r. An approximation — see the note in the UI. */
export const endCorrection = (r: number) => 0.6 * r
export const tubeLambda = (f: number, v: number) => v / f
export const tubeK = (f: number, v: number) => (2 * Math.PI * f) / v
export const effectiveLength = (L: number, r: number) => L + endCorrection(r)

/**
 * Driven closed pipe. The rigid water surface forces a displacement node, so the
 * column can only hold s(x) = B sin(kx) with x measured up from the water. The
 * speaker imposes a pressure at the mouth, and p ∝ −∂s/∂x, so matching it at the
 * effective open end gives B ∝ 1/cos(k(L + c)) — unbounded without loss. Carrying
 * a loss factor γ:
 *     response = γ / √(cos²(k·L_eff) + γ²)   ∈ (0, 1]
 * which equals 1 exactly where cos(k·L_eff) = 0, i.e. L + c = (2n − 1)λ/4.
 */
export function tubeResponse(L: number, f: number, v: number, r: number): number {
  const cs = Math.cos(tubeK(f, v) * effectiveLength(L, r))
  return RT_LOSS / Math.sqrt(cs * cs + RT_LOSS * RT_LOSS)
}

/** Sound level relative to the peak of the same resonance, dB. */
export const tubeLevel = (resp: number) => 20 * Math.log10(Math.max(resp, 1e-6))

/** Air-column lengths that resonate: L_n = (2n − 1)λ/4 − c, kept inside the tube. */
export function resonanceLengths(f: number, v: number, r: number, max = RT_LMAX): number[] {
  const quarter = tubeLambda(f, v) / 4
  const c = endCorrection(r)
  const out: number[] = []
  for (let n = 1; n <= 64; n++) {
    const L = (2 * n - 1) * quarter - c
    if (L > max + 1e-12) break
    if (L >= 0) out.push(L)
  }
  return out
}

export interface NearRes {
  n: number
  L: number
  delta: number // current L minus the resonant L, m
}

export function nearestResonance(L: number, f: number, v: number, r: number): NearRes | null {
  const list = resonanceLengths(f, v, r)
  if (list.length === 0) return null
  let best = 0
  for (let i = 1; i < list.length; i++)
    if (Math.abs(list[i] - L) < Math.abs(list[best] - L)) best = i
  return { n: best + 1, L: list[best], delta: L - list[best] }
}

/** Normalised column shape, x measured up from the water surface (the node). */
export const tubeShape = (x: number, f: number, v: number) => Math.sin(tubeK(f, v) * x)

/** Antinodes of that shape: x = (2m − 1)λ/4. Their heights depend on λ, not on L. */
export function tubeAntinodes(f: number, v: number, upto: number): number[] {
  const quarter = tubeLambda(f, v) / 4
  const out: number[] = []
  for (let m = 1; (2 * m - 1) * quarter <= upto + 1e-12 && m <= 64; m++)
    out.push((2 * m - 1) * quarter)
  return out
}

/** Nodes of that shape: x = m·λ/2, including the water surface itself. */
export function tubeNodes(f: number, v: number, upto: number): number[] {
  const half = tubeLambda(f, v) / 2
  const out: number[] = []
  for (let m = 0; m * half <= upto + 1e-12 && m <= 64; m++) out.push(m * half)
  return out
}

export interface TubeAnalysis {
  count: number
  L1: number | null
  L2: number | null
  L3: number | null
  lamTrue: number // v/f
  lamDiff: number | null // 2(L₂ − L₁) — the c-free route
  diffErr: number | null // % against v/f
  lamNaive: number | null // 4L₁ — the route that swallows c
  naiveErr: number | null // %
  vDiff: number | null
  vNaive: number | null
  cMeas: number | null // (L₂ − 3L₁)/2
  cModel: number // 0.6r
  cErr: number | null
  gaps: number[] // successive mark spacings, each one a λ/2 estimate
}

/**
 * The whole examinable point, computed from the student's marks alone:
 *   L + c = (2n − 1)λ/4  ⇒  L₂ − L₁ = λ/2  (c cancels)
 *   λ = 2(L₂ − L₁)   and   c = λ/4 − L₁ = (L₂ − 3L₁)/2
 * λ = 4L₁ is also computed so the size of the error it hides is visible.
 */
export function analyseMarks(
  marksIn: number[],
  f: number,
  v: number,
  r: number,
): TubeAnalysis {
  const marks = [...marksIn].sort((a, b) => a - b)
  const lamTrue = tubeLambda(f, v)
  const cModel = endCorrection(r)
  const L1 = marks.length > 0 ? marks[0] : null
  const L2 = marks.length > 1 ? marks[1] : null
  const L3 = marks.length > 2 ? marks[2] : null
  const gaps: number[] = []
  for (let i = 1; i < marks.length; i++) gaps.push(marks[i] - marks[i - 1])
  const lamDiff = L1 !== null && L2 !== null ? 2 * (L2 - L1) : null
  const lamNaive = L1 !== null ? 4 * L1 : null
  const pct = (x: number) => (100 * (x - lamTrue)) / lamTrue
  const cMeas = L1 !== null && L2 !== null ? (L2 - 3 * L1) / 2 : null
  return {
    count: marks.length,
    L1,
    L2,
    L3,
    lamTrue,
    lamDiff,
    diffErr: lamDiff === null ? null : pct(lamDiff),
    lamNaive,
    naiveErr: lamNaive === null ? null : pct(lamNaive),
    vDiff: lamDiff === null ? null : f * lamDiff,
    vNaive: lamNaive === null ? null : f * lamNaive,
    cMeas,
    cModel,
    cErr: cMeas === null ? null : cMeas - cModel,
    gaps,
  }
}

export interface TubeRuntime {
  L: number
  f: number
  v: number
  r: number
  phase: number // ω_vis · t, rad
  paused: boolean
  marks: number[]
}

export function createTubeRuntime(): TubeRuntime {
  return { L: 0.1, f: 512, v: 340, r: 0.02, phase: 0, paused: false, marks: [] }
}

export function createSysRuntime(): SysRuntime {
  return {
    kind: "string",
    h: 3,
    L: 1.0,
    v: 340,
    phase: 0,
    t: 0,
    paused: false,
    longitudinal: true,
    brackets: true,
    x1: 0.1,
    x2: 0.45,
    lastReadout: -1,
  }
}
