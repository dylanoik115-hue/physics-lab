// Shared constants + helpers for the Measurement Lab (H2 9749 LO j, k)

export const V_SOUND = 340 // speed of sound in air, m s⁻¹ (syllabus value)
export const VIS_HZ = 1.4 // visual oscillation rate of the slow-motion 3D wave, Hz

export const MIC_MIN = 0.01 // microphone travel, metres from reflector face
export const MIC_MAX = 1.08

export interface CroSignal {
  f: number // Hz
  amp: number // peak volts
}

// log-uniform 100 Hz – 2 kHz so low and high frequencies are equally likely
export function randomSignal(): CroSignal {
  const f = Math.round(100 * Math.pow(20, Math.random()))
  const amp = Math.round((0.4 + Math.random() * 5.2) * 100) / 100
  return { f, amp }
}

// Detented knob positions. Labels pre-written to dodge float formatting noise.
export const TIMEBASES: { s: number; label: string }[] = [
  { s: 0.0001, label: "0.1" },
  { s: 0.0002, label: "0.2" },
  { s: 0.0005, label: "0.5" },
  { s: 0.001, label: "1" },
  { s: 0.002, label: "2" },
  { s: 0.005, label: "5" },
]

export const VDIVS: { v: number; label: string }[] = [
  { v: 0.2, label: "0.2" },
  { v: 0.5, label: "0.5" },
  { v: 1, label: "1" },
  { v: 2, label: "2" },
  { v: 5, label: "5" },
]

export function fmtTime(t: number): string {
  if (!Number.isFinite(t) || t <= 0) return "—"
  if (t >= 1) return `${t.toPrecision(3)} s`
  if (t >= 1e-3) return `${(t * 1e3).toPrecision(3)} ms`
  return `${(t * 1e6).toPrecision(3)} µs`
}

export function fmtFreq(f: number): string {
  if (!Number.isFinite(f) || f <= 0) return "—"
  return f >= 1000 ? `${(f / 1000).toPrecision(4)} kHz` : `${f.toPrecision(4)} Hz`
}
