export type WaveMode = "point" | "plane" | "oblique"

export interface WaveParams {
  mode: WaveMode
  lambda: number // m
  thetaDeg: number // angle between wavefront and wall, degrees (oblique mode)
  d: number // post separation along the wall, m
}

// Mutable box shared with the r3f loop — mutated at 60 fps, never re-created.
export interface WaveRuntime {
  t: number
  paused: boolean
  params: WaveParams
}

export const WAVE_SPEED = 0.5 // m/s, fixed
export const TWO_PI = Math.PI * 2

export const DEFAULTS: WaveParams = {
  mode: "point",
  lambda: 0.8,
  thetaDeg: 30,
  d: 0.8,
}

// Scene extents (1 world unit = 1 m)
export const EXT = 3 // half-size of the water plane
export const RMAX = 2.9 // outermost ring radius, point mode
export const WALL_X = 1.3 // wall position, oblique mode
export const S_MIN = -3.2 // first wavefront station, oblique mode
export const S_MAX = 2.3 // fronts absorbed past here

export const rad = (deg: number) => (deg * Math.PI) / 180
export const deg = (r: number) => (r * 180) / Math.PI

export const freq = (lambda: number) => WAVE_SPEED / lambda
export const period = (lambda: number) => lambda / WAVE_SPEED

// crest offset in [0, λ): distance of the innermost crest from its origin
export function crestPhase(t: number, lambda: number): number {
  const p = (t * WAVE_SPEED) % lambda
  return p < 0 ? p + lambda : p
}

export const deltaX = (d: number, thetaDeg: number) => d * Math.sin(rad(thetaDeg))
export const deltaPhi = (dx: number, lambda: number) => (dx / lambda) * TWO_PI

export type PhaseClass =
  | { kind: "in"; n: number }
  | { kind: "anti"; n: number }
  | { kind: "general" }

// classify Δx/λ: in phase when Δx ≈ nλ, antiphase when Δx ≈ (n + ½)λ
export function classifyPhase(dx: number, lambda: number, tol = 0.03): PhaseClass {
  const frac = dx / lambda
  const nearest = Math.round(frac)
  if (Math.abs(frac - nearest) < tol) return { kind: "in", n: nearest }
  const nearestHalf = Math.round(frac - 0.5)
  if (Math.abs(frac - 0.5 - nearestHalf) < tol) return { kind: "anti", n: nearestHalf }
  return { kind: "general" }
}

export function fmt(v: number, dp = 2): string {
  return v.toFixed(dp)
}
