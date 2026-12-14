// Radar + EM spectrum physics — SI units throughout. Exact closed forms, no canned numbers.

export const C = 3.0e8 // speed of light in vacuum / m s⁻¹ (H2 data value)

// ---------------------------------------------------------------- radar

export interface RadarParams {
  P: number // transmitted (mean, during pulse) power / W
  tau: number // pulse duration / s
  S: number // target area facing the beam / m²
  k: number // fraction of intercepted power re-emitted
  d: number // transmitter–target distance / m
}

export interface RadarSteps {
  I1: number // intensity arriving at target / W m⁻²
  Pint: number // power intercepted by target / W
  Pre: number // power re-emitted by target / W
  I2: number // intensity back at the transmitter / W m⁻²
}

export function intensityAt(power: number, r: number): number {
  return power / (4 * Math.PI * r * r)
}

export function radarSteps(p: RadarParams): RadarSteps {
  const I1 = intensityAt(p.P, p.d)
  const Pint = I1 * p.S
  const Pre = p.k * Pint
  const I2 = intensityAt(Pre, p.d)
  return { I1, Pint, Pre, I2 }
}

// closed form of step 4 — identical to chaining the four steps
export function returnIntensity(P: number, k: number, S: number, d: number): number {
  return (P * k * S) / (16 * Math.PI * Math.PI * d ** 4)
}

// ------------------------------------------- pulse animation state machine
// Visual time only (real round trip at c would be ~µs–ms); the NUMBERS shown
// alongside are computed exactly from the params at the pulse-front radius.

export const STAGE_OUT = 0 // pulse sphere expanding toward target
export const STAGE_HIT = 1 // target intercepts P = I × S
export const STAGE_EMIT = 2 // target re-emits k(I·S) as a NEW point source
export const STAGE_RET = 3 // return sphere expanding back
export const STAGE_DONE = 4 // received — hold, then restart

export const STAGE_DUR = [2.4, 0.9, 0.9, 2.4, 1.5] // seconds of visual time

export interface PlotPoint {
  d: number
  I: number
}

export interface RadarRuntime {
  params: RadarParams
  stage: number
  u: number // seconds elapsed inside current stage
  paused: boolean
  points: PlotPoint[] // (d, I_return) laid down as the d slider is dragged
}

export function createRadarRuntime(p: RadarParams): RadarRuntime {
  return {
    params: p,
    stage: STAGE_OUT,
    u: 0,
    paused: false,
    points: [{ d: p.d, I: radarSteps(p).I2 }],
  }
}

export function advanceStage(rt: RadarRuntime, dt: number): void {
  if (rt.paused) return
  rt.u += dt
  while (rt.u >= STAGE_DUR[rt.stage]) {
    rt.u -= STAGE_DUR[rt.stage]
    rt.stage = (rt.stage + 1) % STAGE_DUR.length
  }
}

export function restartPulse(rt: RadarRuntime): void {
  rt.stage = STAGE_OUT
  rt.u = 0
}

// fraction 0→1 through the current stage
export function stageFrac(rt: RadarRuntime): number {
  return Math.min(1, rt.u / STAGE_DUR[rt.stage])
}

export const MAX_POINTS = 240 // ring-buffer cap for the log-log plot

export function pushPoint(rt: RadarRuntime): void {
  rt.points.push({ d: rt.params.d, I: radarSteps(rt.params).I2 })
  if (rt.points.length > MAX_POINTS) rt.points.shift()
}

// ---------------------------------------------------------------- EM spectrum

export interface Band {
  name: string
  lo: number // short-wavelength edge / m
  hi: number // long-wavelength edge / m
  color: string
}

// Clean H2-level boundaries (real bands overlap at the edges).
export const BANDS: Band[] = [
  { name: "γ-rays", lo: 1e-16, hi: 1e-11, color: "#c084fc" },
  { name: "X-rays", lo: 1e-11, hi: 1e-8, color: "#818cf8" },
  { name: "UV", lo: 1e-8, hi: 4e-7, color: "#60a5fa" },
  { name: "Visible", lo: 4e-7, hi: 7e-7, color: "#f8fafc" },
  { name: "IR", lo: 7e-7, hi: 1e-3, color: "#f87171" },
  { name: "Microwave", lo: 1e-3, hi: 1e-1, color: "#fb923c" },
  { name: "Radio", lo: 1e-1, hi: 1e4, color: "#fbbf24" },
]

export function bandFor(lam: number): Band {
  for (const b of BANDS) if (lam >= b.lo && lam < b.hi) return b
  return lam < BANDS[0].lo ? BANDS[0] : BANDS[BANDS.length - 1]
}

export const VISIBLE_LO = 4e-7 // 400 nm violet
export const VISIBLE_HI = 7e-7 // 700 nm red
export const F_VIOLET = C / VISIBLE_LO // 7.5×10¹⁴ Hz — max visible f
export const F_RED = C / VISIBLE_HI // ≈4.3×10¹⁴ Hz — min visible f

export function colourName(nm: number): string {
  if (nm < 450) return "violet"
  if (nm < 495) return "blue"
  if (nm < 570) return "green"
  if (nm < 590) return "yellow"
  if (nm < 620) return "orange"
  return "red"
}

// Approximate spectral colour for λ in nm (piecewise linear fit, 380–780 valid).
export function wavelengthToRGB(nm: number): [number, number, number] {
  let r = 0
  let g = 0
  let b = 0
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / 60
    b = 1
  } else if (nm < 490) {
    g = (nm - 440) / 50
    b = 1
  } else if (nm < 510) {
    g = 1
    b = -(nm - 510) / 20
  } else if (nm < 580) {
    r = (nm - 510) / 70
    g = 1
  } else if (nm < 645) {
    r = 1
    g = -(nm - 645) / 65
  } else if (nm <= 780) {
    r = 1
  }
  let f = 1
  if (nm >= 380 && nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40
  else if (nm > 700 && nm <= 780) f = 0.3 + (0.7 * (780 - nm)) / 80
  const chan = (v: number) => Math.round(255 * Math.max(0, v * f) ** 0.8)
  return [chan(r), chan(g), chan(b)]
}
