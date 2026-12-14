// Transverse progressive wave on a string of beads. SI units throughout.
// Closed-form solution of the wave equation, rightward-travelling (+x):
//   y(x, t) = A sin(kx − φ)   with φ = ∫ω dt (accumulated so slider changes stay continuous)
//   v_y = ∂y/∂t = −Aω cos(kx − φ)
//   ∂y/∂x       =  Ak cos(kx − φ)
// so v_y = −v · ∂y/∂x — the wave-shift sign rule: rising limb (∂y/∂x > 0) moves DOWN.

export interface WaveParams {
  f: number // frequency, Hz
  v: number // wave speed, m/s
  A: number // amplitude, m
}

export const N_PARTICLES = 64
export const DOMAIN = 8 // string length shown, m
export const DX = DOMAIN / (N_PARTICLES - 1)

export interface WaveSample {
  t: number
  yP: number
  yQ: number
}

export interface WaveRuntime {
  params: WaveParams
  phase: number // φ = ∫ω dt, rad — the single time-like state variable
  t: number // sim time, s
  paused: boolean
  ghost: boolean // ghost profile + particle-velocity arrows visible
  xP: number // position of picked particle P, m
  xQ: number // position of picked particle Q, m
  samples: WaveSample[]
  span: number // y–t window, s (kept at 3 periods)
  lastReadout: number
}

export const wavelength = (p: WaveParams) => p.v / p.f
export const omega = (p: WaveParams) => 2 * Math.PI * p.f
export const period = (p: WaveParams) => 1 / p.f
// k = ω/v = 2π/λ
export const waveNumber = (p: WaveParams) => omega(p) / p.v

export function displacement(x: number, phase: number, p: WaveParams): number {
  return p.A * Math.sin(waveNumber(p) * x - phase)
}

export function particleVelocity(x: number, phase: number, p: WaveParams): number {
  return -p.A * omega(p) * Math.cos(waveNumber(p) * x - phase)
}

export function profileSlope(x: number, phase: number, p: WaveParams): number {
  return p.A * waveNumber(p) * Math.cos(waveNumber(p) * x - phase)
}

// Tracked-crest position: solves kx − φ = π/2 (mod 2π), wrapped so it stays on
// a crest AND travels through as many whole wavelengths as fit on the string.
// Advances at exactly ω/k = v, i.e. one λ per period. May exceed DOMAIN when λ > DOMAIN.
export function crestX(phase: number, p: WaveParams): number {
  const lam = wavelength(p)
  const wrap = lam * Math.max(1, Math.floor(DOMAIN / lam))
  const raw = (Math.PI / 2 + phase) / waveNumber(p)
  return ((raw % wrap) + wrap) % wrap
}

// Anchor for the λ-spaced ruler: the crest position at φ = 0, so the tracked
// crest sits exactly on a ruler tick at whole-period times.
export function rulerAnchor(p: WaveParams): number {
  const lam = wavelength(p)
  const a = (Math.PI / 2 / waveNumber(p)) % lam
  return ((a % lam) + lam) % lam
}

// Reduced phase difference in [0, 2π): Δφ = (Δx/λ)·2π mod 2π
export function reducedPhaseDiff(dx: number, p: WaveParams): number {
  const twoPi = 2 * Math.PI
  const raw = (Math.abs(dx) / wavelength(p)) * twoPi
  return ((raw % twoPi) + twoPi) % twoPi
}

export function createRuntime(p: WaveParams): WaveRuntime {
  return {
    params: p,
    phase: 0,
    t: 0,
    paused: false,
    ghost: true,
    xP: 2,
    xQ: 3,
    samples: [],
    span: 3 / p.f,
    lastReadout: -1,
  }
}

export function resetRuntime(rt: WaveRuntime): void {
  rt.phase = 0
  rt.t = 0
  rt.samples.length = 0
  rt.lastReadout = -1
  rt.span = 3 / rt.params.f
}
