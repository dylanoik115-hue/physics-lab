import { crestX, displacement, DOMAIN, rulerAnchor, wavelength } from "./physics"
import type { WaveParams, WaveSample } from "./physics"

export function fmtSig(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

const P_COLOR = "#2dd4bf" // teal-400
const Q_COLOR = "#a78bfa" // violet-400

function prepCanvas(canvas: HTMLCanvasElement): {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
} | null {
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (w === 0 || h === 0) return null
  const wDev = Math.round(w * dpr)
  const hDev = Math.round(h * dpr)
  if (canvas.width !== wDev || canvas.height !== hDev) {
    canvas.width = wDev
    canvas.height = hDev
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = "#0a101c"
  ctx.fillRect(0, 0, w, h)
  return { ctx, w, h }
}

interface SnapshotOpts {
  canvas: HTMLCanvasElement
  params: WaveParams
  phase: number
  xP: number
  xQ: number
  signFlip: boolean // "downward positive" — flips the PLOT only, never the motion
}

// y–x graph at this instant: the SNAPSHOT. Read λ here.
export function drawSnapshot(o: SnapshotOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const p = o.params
  const lam = wavelength(p)
  const sign = o.signFlip ? -1 : 1
  const mid = h / 2
  const amp = mid - 14
  const xOf = (x: number) => (x / DOMAIN) * w
  const yOf = (y: number) => mid - sign * (y / p.A) * amp

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // x gridlines every 1 m
  ctx.strokeStyle = "rgba(148,163,184,0.08)"
  for (let xm = 0; xm <= DOMAIN; xm += 1) {
    const px = xOf(xm)
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, h)
    ctx.stroke()
    if (xm > 0 && px < w - 14) {
      ctx.fillStyle = "#475569"
      ctx.fillText(String(xm), px + 2, h - 4)
    }
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  // λ-spaced ruler ticks, anchored so the tracked crest sits on a tick at whole periods
  const anchor = rulerAnchor(p)
  ctx.strokeStyle = "rgba(45,212,191,0.45)"
  for (let x = anchor; x <= DOMAIN + 1e-9; x += lam) {
    const px = xOf(x)
    ctx.beginPath()
    ctx.moveTo(px, h - 14)
    ctx.lineTo(px, h)
    ctx.stroke()
  }
  // λ bracket between first two ruler ticks (if a full λ fits)
  if (anchor + lam <= DOMAIN) {
    const x1 = xOf(anchor)
    const x2 = xOf(anchor + lam)
    ctx.strokeStyle = "rgba(45,212,191,0.6)"
    ctx.beginPath()
    ctx.moveTo(x1, h - 8)
    ctx.lineTo(x2, h - 8)
    ctx.stroke()
    ctx.fillStyle = "#2dd4bf"
    const txt = `λ = ${fmtSig(lam)} m`
    ctx.fillText(txt, (x1 + x2) / 2 - ctx.measureText(txt).width / 2, h - 17)
  }

  // the wave profile
  ctx.beginPath()
  const M = 240
  for (let i = 0; i <= M; i++) {
    const x = (i / M) * DOMAIN
    const px = xOf(x)
    const py = yOf(displacement(x, o.phase, p))
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.strokeStyle = "#5eead4"
  ctx.lineWidth = 1.6
  ctx.lineJoin = "round"
  ctx.stroke()
  ctx.lineWidth = 1

  // tracked crest marker — moves at exactly v, one λ per period
  const xc = crestX(o.phase, p)
  if (xc <= DOMAIN) {
    const px = xOf(xc)
    ctx.strokeStyle = "rgba(45,212,191,0.5)"
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(px, 6)
    ctx.lineTo(px, h - 14)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(px, yOf(p.A), 3.2, 0, Math.PI * 2)
    ctx.fillStyle = "#2dd4bf"
    ctx.fill()
  }

  // P and Q dots
  for (const [x, color, name] of [
    [o.xP, P_COLOR, "P"],
    [o.xQ, Q_COLOR, "Q"],
  ] as const) {
    const px = xOf(x)
    const py = yOf(displacement(x, o.phase, p))
    ctx.beginPath()
    ctx.arc(px, py, 3.4, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillText(name, px + 5, py - 4)
  }

  // labels
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = "#5eead4"
  ctx.fillText("SNAPSHOT — y vs x · read λ", 8, 13)
  ctx.fillStyle = "#475569"
  const dir = "wave v →"
  ctx.fillText(dir, w - ctx.measureText(dir).width - 8, 13)
  const yl = o.signFlip ? "y / m (↓ +)" : "y / m (↑ +)"
  ctx.fillText(yl, 8, 25)
  const xl = "x / m"
  ctx.fillText(xl, w - ctx.measureText(xl).width - 8, h - 4)
}

interface TracesOpts {
  canvas: HTMLCanvasElement
  samples: WaveSample[]
  params: WaveParams
  tNow: number
  span: number
  signFlip: boolean
}

// y–t graphs of the two picked particles on shared axes: each trace is ONE
// PARTICLE's biography. Read T here. Time gridlines are spaced exactly T apart.
export function drawTraces(o: TracesOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const p = o.params
  const T = 1 / p.f
  const sign = o.signFlip ? -1 : 1
  const t0 = o.tNow - o.span
  const mid = h / 2
  const amp = mid - 12
  const xOf = (t: number) => ((t - t0) / o.span) * w
  const yOf = (y: number) => mid - sign * Math.max(-1.05, Math.min(1.05, y / p.A)) * amp

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // gridlines every T — the spacing between lines IS one period
  ctx.strokeStyle = "rgba(148,163,184,0.1)"
  for (let tt = Math.ceil(t0 / T) * T; tt <= o.tNow + 1e-9; tt += T) {
    if (tt < 0) continue
    const px = xOf(tt)
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, h)
    ctx.stroke()
    if (px < w - 24) {
      ctx.fillStyle = "#475569"
      ctx.fillText(fmtSig(tt), px + 3, h - 4)
    }
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  // traces
  for (const [pick, color] of [
    [(s: WaveSample) => s.yP, P_COLOR],
    [(s: WaveSample) => s.yQ, Q_COLOR],
  ] as const) {
    let started = false
    ctx.beginPath()
    for (const s of o.samples) {
      if (s.t < t0) continue
      const px = xOf(s.t)
      const py = yOf(pick(s))
      if (!started) {
        ctx.moveTo(px, py)
        started = true
      } else ctx.lineTo(px, py)
    }
    if (started) {
      ctx.strokeStyle = color
      ctx.lineWidth = 1.6
      ctx.lineJoin = "round"
      ctx.stroke()
      ctx.lineWidth = 1
      const last = o.samples[o.samples.length - 1]
      ctx.beginPath()
      ctx.arc(xOf(last.t), yOf(pick(last)), 2.6, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
  }

  // labels
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = P_COLOR
  ctx.fillText("● P", 8, 13)
  ctx.fillStyle = Q_COLOR
  ctx.fillText("● Q", 34, 13)
  ctx.fillStyle = "#94a3b8"
  ctx.fillText("ONE PARTICLE — y vs t · read T", 62, 13)
  ctx.fillStyle = "#475569"
  const note = `grid spacing = T = ${fmtSig(T)} s`
  ctx.fillText(note, w - ctx.measureText(note).width - 8, 13)
  const xl = "t / s"
  ctx.fillText(xl, w - ctx.measureText(xl).width - 8, h - 4)
}
