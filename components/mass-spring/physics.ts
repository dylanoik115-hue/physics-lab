// Vertical mass–spring SHM core. SI units throughout.
// Convention: x is displacement from equilibrium, positive DOWNWARD
// (block released from rest at x = +x0, i.e. pulled down) so x(t) = x0·cos(ωt) when b = 0.

export interface SimParams {
  m: number // mass, kg
  k: number // spring constant, N/m
  x0: number // initial amplitude, m
  b: number // damping coefficient, kg/s
}

export interface SimState {
  x: number // displacement from equilibrium, m
  v: number // velocity, m/s
  t: number // sim time, s
}

export interface Sample {
  t: number
  x: number
  v: number
  a: number
}

export interface SimRuntime {
  params: SimParams
  state: SimState
  paused: boolean
  samples: Sample[]
  span: number // graph time window, s
  e0: number // total energy at release, ½kx0², J
  yScales: { x: number; v: number; a: number }
  accumulator: number
  // sim-time timestamps until which the teaching badges stay lit
  vMaxUntil: number
  aMaxUntil: number
  lastReadout: number
}

export const SUBSTEP = 1 / 240

export function accel(x: number, v: number, p: SimParams): number {
  return (-p.k * x - p.b * v) / p.m
}

// One RK4 step of m·x″ = −kx − bx′, mutates state in place.
export function rk4Step(s: SimState, p: SimParams, h: number): void {
  const k1v = s.v
  const k1a = accel(s.x, s.v, p)
  const x2 = s.x + (h / 2) * k1v
  const v2 = s.v + (h / 2) * k1a
  const k2a = accel(x2, v2, p)
  const x3 = s.x + (h / 2) * v2
  const v3 = s.v + (h / 2) * k2a
  const k3a = accel(x3, v3, p)
  const x4 = s.x + h * v3
  const v4 = s.v + h * k3a
  const k4a = accel(x4, v4, p)
  s.x += (h / 6) * (k1v + 2 * v2 + 2 * v3 + v4)
  s.v += (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a)
  s.t += h
}

export function omega(p: SimParams): number {
  return Math.sqrt(p.k / p.m)
}

// Underdamped amplitude envelope x0·e^(−bt/2m); exact for b=0, approximate near critical damping.
export function envelopeAmp(p: SimParams, t: number): number {
  return p.x0 * Math.exp((-p.b * t) / (2 * p.m))
}

export function resetRuntime(rt: SimRuntime): void {
  const p = rt.params
  rt.state = { x: p.x0, v: 0, t: 0 }
  rt.samples.length = 0
  rt.accumulator = 0
  const w = omega(p)
  const period = (2 * Math.PI) / w
  rt.span = Math.min(Math.max(3.5 * period, 4), 24)
  rt.e0 = 0.5 * p.k * p.x0 * p.x0
  rt.yScales = { x: p.x0 * 1.12, v: p.x0 * w * 1.12, a: p.x0 * w * w * 1.12 }
  rt.vMaxUntil = -1
  rt.aMaxUntil = -1
  rt.lastReadout = -1
}

export function createRuntime(params: SimParams): SimRuntime {
  const rt: SimRuntime = {
    params: { ...params },
    state: { x: params.x0, v: 0, t: 0 },
    paused: false,
    samples: [],
    span: 8,
    e0: 0,
    yScales: { x: 1, v: 1, a: 1 },
    accumulator: 0,
    vMaxUntil: -1,
    aMaxUntil: -1,
    lastReadout: -1,
  }
  resetRuntime(rt)
  return rt
}
