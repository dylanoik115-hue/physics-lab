// Longitudinal plane wave in an air-filled tube (SI units throughout).
// s(x, t) = s0 · sin(2π(x/λ − t/T)) — displacement ALONG x, wave travels +x.
// Δp(x, t) = −B ∂s/∂x with B = ρv² → Δp = −ρ·v·ω·s0 · cos(2π(x/λ − t/T)):
// pressure maxima (compressions) sit exactly at the +→− zero crossings of s.

export const TUBE_L = 4 // m — physical tube length
export const N_COLS = 48 // particle columns
export const WORLD_PER_M = 2 // world units per metre in the 3D scene
export const RHO_AIR = 1.2 // kg m⁻³
export const BASE_GAIN = 6 // visual exaggeration of on-screen displacement
export const MAX_STRAIN = 0.8 // cap so columns never visually cross (physics forbids it)
const MAX_CROSS = 24

export interface WaveParams {
  f: number // Hz
  v: number // m s⁻¹
  s0: number // m (exaggerated vs real sound so bunching is visible)
}

export interface WaveRuntime {
  params: WaveParams
  t: number
  paused: boolean
  sCols: Float64Array // true SI displacement of each column
  crossX: Float64Array // zero-displacement points found by neighbour analysis
  crossType: Int8Array // 1 = compression centre, −1 = rarefaction centre
  crossCount: number
  trackX: number | null // compression centre being tracked for speed measurement
  measSpeed: number // EMA of measured pattern speed
  measLambda: number // measured mean C-to-next-C spacing
  lastWallReadout: number
}

export function lambdaOf(p: WaveParams): number {
  return p.v / p.f
}

export function periodOf(p: WaveParams): number {
  return 1 / p.f
}

export function omegaOf(p: WaveParams): number {
  return 2 * Math.PI * p.f
}

export function dpMaxOf(p: WaveParams): number {
  return RHO_AIR * p.v * omegaOf(p) * p.s0
}

export function displacement(p: WaveParams, x: number, t: number): number {
  return p.s0 * Math.sin(2 * Math.PI * (x / lambdaOf(p) - t * p.f))
}

export function pressureDelta(p: WaveParams, x: number, t: number): number {
  return -dpMaxOf(p) * Math.cos(2 * Math.PI * (x / lambdaOf(p) - t * p.f))
}

// Extra on-screen gain, auto-capped so max visual strain s0·k·G ≤ MAX_STRAIN
// (columns may bunch tightly but never overtake each other).
export function visualGain(p: WaveParams): number {
  const k = (2 * Math.PI) / lambdaOf(p)
  return Math.min(BASE_GAIN, MAX_STRAIN / (p.s0 * k))
}

export function xCol(i: number): number {
  return ((i + 0.5) * TUBE_L) / N_COLS
}

export function createRuntime(p: WaveParams): WaveRuntime {
  return {
    params: p,
    t: 0,
    paused: false,
    sCols: new Float64Array(N_COLS),
    crossX: new Float64Array(MAX_CROSS),
    crossType: new Int8Array(MAX_CROSS),
    crossCount: 0,
    trackX: null,
    measSpeed: 0,
    measLambda: 0,
    lastWallReadout: 0,
  }
}

export function updateColumns(rt: WaveRuntime): void {
  for (let i = 0; i < N_COLS; i++) rt.sCols[i] = displacement(rt.params, xCol(i), rt.t)
}

// Neighbour analysis, computed from the columns themselves (not the formula):
// s goes + → − between neighbours ⇒ left one shoved right, right one shoved left
// ⇒ converging ⇒ compression centre. − → + ⇒ diverging ⇒ rarefaction centre.
// Both live at (linearly interpolated) ZERO displacement.
export function findCrossings(rt: WaveRuntime): void {
  let n = 0
  const s = rt.sCols
  for (let i = 0; i < N_COLS - 1 && n < MAX_CROSS; i++) {
    const a = s[i]
    const b = s[i + 1]
    if ((a >= 0 && b < 0) || (a < 0 && b >= 0)) {
      const fr = a / (a - b)
      rt.crossX[n] = xCol(i) + fr * (xCol(i + 1) - xCol(i))
      rt.crossType[n] = a >= 0 ? 1 : -1
      n++
    }
  }
  rt.crossCount = n
}

// Track one compression centre frame-to-frame → measured pattern speed;
// mean spacing of consecutive C centres → measured λ. Both are numeric
// measurements on the lattice, so they CONFIRM v and v/f rather than restate them.
export function measurePattern(rt: WaveRuntime, dt: number): void {
  let firstC = -1
  let prev = -1
  let sum = 0
  let cnt = 0
  for (let i = 0; i < rt.crossCount; i++) {
    if (rt.crossType[i] !== 1) continue
    const x = rt.crossX[i]
    if (firstC < 0) firstC = x
    if (prev >= 0) {
      sum += x - prev
      cnt++
    }
    prev = x
  }
  if (cnt > 0) rt.measLambda = sum / cnt
  if (firstC < 0) {
    rt.trackX = null
    return
  }
  if (rt.trackX === null) {
    rt.trackX = firstC
    return
  }
  const pred = rt.trackX + rt.params.v * dt
  let bestX = -1
  let bestErr = Infinity
  for (let i = 0; i < rt.crossCount; i++) {
    if (rt.crossType[i] !== 1) continue
    const err = Math.abs(rt.crossX[i] - pred)
    if (err < bestErr) {
      bestErr = err
      bestX = rt.crossX[i]
    }
  }
  if (bestX >= 0 && bestErr < lambdaOf(rt.params) / 4) {
    const inst = (bestX - rt.trackX) / dt
    rt.measSpeed = rt.measSpeed === 0 ? inst : rt.measSpeed * 0.9 + inst * 0.1
    rt.trackX = bestX
  } else {
    rt.trackX = firstC // tracked centre left the tube — reacquire
  }
}
