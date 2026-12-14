// Polarisation lab core. Closed-form travelling waves + Malus's law — no canned animation.
// SI units: 1 world unit = 1 m, t in s. Plane angles measured from vertical (y),
// rotating about the propagation axis (+x) toward +z.

export type Mode = "transverse" | "longitudinal" | "light"

export interface SimParams {
  mode: Mode
  alphaDeg: number // source oscillation plane (transverse rope mode), deg from vertical
  theta1Deg: number // polariser 1 / slot transmission axis, deg from vertical
  theta2Deg: number // analyser (light mode) or middle filter (crossed preset), deg
  freq: number // wave frequency, Hz
  preset: boolean // crossed polars + middle filter preset (light mode): θ1=0, θ3=90 fixed
  middleIn: boolean // middle filter present inside the crossed preset
}

export interface Sample {
  t: number
  val: number
}

export interface SimRuntime {
  params: SimParams
  t: number
  paused: boolean
  samples: Sample[] // detector trace ring buffer
  span: number // trace window, s
  flickerPlane: number // rad — randomised plane of the unpolarised source (light mode)
  lastFlicker: number
  lastReadout: number
}

export const A0 = 0.55 // transverse displacement amplitude, m
export const A_LONG = 0.2 // longitudinal displacement amplitude, m (< bead spacing / strain limit)
export const WAVE_SPEED = 2.6 // m/s along +x

export const X_SOURCE = -4.2
export const X_P1 = -1.6
export const X_P2 = 0.7
export const X_P3 = 2.5
export const X_DET = 4.2

export const TRACE_SPAN = 6 // s

export const deg = (d: number): number => (d * Math.PI) / 180

export function createRuntime(params: SimParams): SimRuntime {
  return {
    params: { ...params },
    t: 0,
    paused: false,
    samples: [],
    span: TRACE_SPAN,
    flickerPlane: 0.6,
    lastFlicker: -1,
    lastReadout: -1,
  }
}

export function resetRuntime(rt: SimRuntime): void {
  rt.t = 0
  rt.samples.length = 0
  rt.lastFlicker = -1
  rt.lastReadout = -1
}

export function waveNumber(p: SimParams): number {
  return (2 * Math.PI * p.freq) / WAVE_SPEED
}

// A transverse chain is a sequence of x-segments, each oscillating in ONE plane
// with one amplitude. Each polariser multiplies the incoming amplitude by
// cos(Δθ) between the incoming plane and its OWN axis — Malus at amplitude level.
export interface PlaneSegment {
  from: number // segment starts at this x
  plane: number // oscillation plane, rad from vertical
  amp: number // signed amplitude, m
}

export function planeSegments(p: SimParams, flickerPlane: number): PlaneSegment[] {
  if (p.mode === "transverse") {
    const a = deg(p.alphaDeg)
    const t1 = deg(p.theta1Deg)
    return [
      { from: X_SOURCE, plane: a, amp: A0 },
      // downstream of the slot: ONLY the θ1 component survives
      { from: X_P1, plane: t1, amp: A0 * Math.cos(a - t1) },
    ]
  }
  // light mode — unpolarised source; after P1 amplitude is A0/√2 (intensity halves)
  const aP1 = A0 / Math.SQRT2
  if (p.preset) {
    const t2 = deg(p.theta2Deg)
    const segs: PlaneSegment[] = [
      { from: X_SOURCE, plane: flickerPlane, amp: A0 },
      { from: X_P1, plane: 0, amp: aP1 }, // θ1 = 0 fixed
    ]
    if (p.middleIn) {
      const aP2 = aP1 * Math.cos(t2)
      segs.push({ from: X_P2, plane: t2, amp: aP2 })
      segs.push({ from: X_P3, plane: Math.PI / 2, amp: aP2 * Math.cos(Math.PI / 2 - t2) })
    } else {
      // crossed pair alone: cos(90°) = 0 exactly
      segs.push({ from: X_P3, plane: Math.PI / 2, amp: 0 })
    }
    return segs
  }
  const t1 = deg(p.theta1Deg)
  const t2 = deg(p.theta2Deg)
  return [
    { from: X_SOURCE, plane: flickerPlane, amp: A0 },
    { from: X_P1, plane: t1, amp: aP1 },
    { from: X_P2, plane: t2, amp: aP1 * Math.cos(t2 - t1) },
  ]
}

// Longitudinal displacement u(x,t) = A·sin(kx − ωt), along the travel direction.
export function longitudinalDisp(x: number, t: number, p: SimParams): number {
  return A_LONG * Math.sin(waveNumber(p) * x - 2 * Math.PI * p.freq * t)
}

// Normalised compression −∂u/∂x ∈ [−1, 1]: +1 = maximum compression.
export function compressionNorm(x: number, t: number, p: SimParams): number {
  return -Math.cos(waveNumber(p) * x - 2 * Math.PI * p.freq * t)
}

export interface MalusResult {
  dTheta: number // deg — θ between CONSECUTIVE axes (θ2 − θ1)
  afterP1: number // I/I0 — always exactly 0.5 for unpolarised input
  afterP2: number | null
  afterP3: number | null
  out: number // transmitted I/I0
  ampFactor: number // signed amplitude factor of the final element, cos(Δθ) chain
}

export function malus(p: SimParams): MalusResult {
  if (p.preset) {
    if (!p.middleIn) {
      // crossed pair alone: I = I0/2 · cos²90° = 0
      return { dTheta: 90, afterP1: 0.5, afterP2: null, afterP3: 0, out: 0, ampFactor: 0 }
    }
    const t2 = deg(p.theta2Deg)
    const c = Math.cos(t2) // vs θ1 = 0
    const s = Math.sin(t2) // cos(90° − θ2) vs θ3 = 90
    const out = 0.5 * c * c * s * s
    return { dTheta: p.theta2Deg, afterP1: 0.5, afterP2: 0.5 * c * c, afterP3: out, out, ampFactor: c * s }
  }
  const d = p.theta2Deg - p.theta1Deg
  const cd = Math.cos(deg(d))
  const out = 0.5 * cd * cd
  return { dTheta: d, afterP1: 0.5, afterP2: out, afterP3: null, out, ampFactor: cd }
}

// Signal recorded at the detector for the strip chart.
// Rope modes: instantaneous displacement (m). Light mode: transmitted I/I0.
export function detectorSignal(p: SimParams, t: number, flickerPlane: number): number {
  if (p.mode === "longitudinal") return longitudinalDisp(X_DET, t, p)
  if (p.mode === "transverse") {
    const segs = planeSegments(p, flickerPlane)
    const last = segs[segs.length - 1]
    return last.amp * Math.sin(waveNumber(p) * X_DET - 2 * Math.PI * p.freq * t)
  }
  return malus(p).out
}
