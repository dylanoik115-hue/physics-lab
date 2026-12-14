import {
  BANDS,
  VISIBLE_HI,
  VISIBLE_LO,
  bandFor,
  intensityAt,
  returnIntensity,
  wavelengthToRGB,
} from "./physics"
import type { PlotPoint } from "./physics"

// ---------------------------------------------------------------- formatting

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹"

export function sup(n: number): string {
  const digits = Math.abs(Math.trunc(n))
    .toString()
    .split("")
    .map((c) => SUP[Number(c)])
    .join("")
  return (n < 0 ? "⁻" : "") + digits
}

// 2.35×10⁻⁷ style scientific notation
export function fmtExp(v: number, sig = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0"
  let e = Math.floor(Math.log10(Math.abs(v)))
  let m = v / 10 ** e
  if (Math.abs(Number(m.toFixed(sig - 1))) >= 10) {
    m /= 10
    e += 1
  }
  return `${m.toFixed(sig - 1)}×10${sup(e)}`
}

export function fmtSig(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

// ------------------------------------------------------------- canvas helper

interface Prepped {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
}

function prep(canvas: HTMLCanvasElement): Prepped | null {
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

function hexToRgba(hex: string, a: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${a})`
}

// ------------------------------------------- log-log returned intensity plot

const D_LO = 1e3 // 1 km
const D_HI = 5e4 // 50 km

export interface ReturnPlotOpts {
  canvas: HTMLCanvasElement
  P: number
  k: number
  S: number
  d: number // current slider distance / m
  points: PlotPoint[]
  pulseR: number | null // live outbound pulse-front radius / m (roving dot on d⁻² curve)
}

// Both curves on shared log-log axes: single trip I = P/4πd² (slope −2) and
// radar return I = PkS/16π²d⁴ (slope −4). Points accumulate as d is dragged.
export function drawReturnPlot(o: ReturnPlotOpts): void {
  const p = prep(o.canvas)
  if (!p) return
  const { ctx, w, h } = p

  const padL = 44
  const padR = 12
  const padT = 16
  const padB = 20
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  const lxLo = Math.log10(D_LO)
  const lxHi = Math.log10(D_HI)
  const xOf = (d: number) => padL + ((Math.log10(d) - lxLo) / (lxHi - lxLo)) * plotW

  const yTop = Math.ceil(Math.log10(intensityAt(o.P, D_LO))) + 1
  const yBot = Math.floor(Math.log10(returnIntensity(o.P, o.k, o.S, D_HI))) - 1
  const yOf = (I: number) => padT + ((yTop - Math.log10(Math.max(I, 1e-300))) / (yTop - yBot)) * plotH

  // y gridlines each n decades
  const yStep = Math.max(1, Math.ceil((yTop - yBot) / 7))
  ctx.font = "9px ui-monospace, Menlo, monospace"
  for (let n = yTop; n >= yBot; n -= yStep) {
    const py = yOf(10 ** n)
    ctx.strokeStyle = "rgba(148,163,184,0.09)"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padL, py)
    ctx.lineTo(w - padR, py)
    ctx.stroke()
    ctx.fillStyle = "#475569"
    ctx.fillText(`10${sup(n)}`, 6, py + 3)
  }

  // x gridlines at 1, 2, 5, 10, 20, 50 km
  for (const km of [1, 2, 5, 10, 20, 50]) {
    const px = xOf(km * 1000)
    ctx.strokeStyle = "rgba(148,163,184,0.09)"
    ctx.beginPath()
    ctx.moveTo(px, padT)
    ctx.lineTo(px, h - padB)
    ctx.stroke()
    ctx.fillStyle = "#475569"
    const txt = String(km)
    ctx.fillText(txt, px - ctx.measureText(txt).width / 2, h - 8)
  }

  const curve = (I: (d: number) => number) => {
    ctx.beginPath()
    const N = 80
    for (let i = 0; i <= N; i++) {
      const d = 10 ** (lxLo + ((lxHi - lxLo) * i) / N)
      const px = xOf(d)
      const py = yOf(I(d))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }

  // single trip — slope −2 (dashed cyan)
  ctx.strokeStyle = "#22d3ee"
  ctx.lineWidth = 1.4
  ctx.setLineDash([5, 4])
  curve((d) => intensityAt(o.P, d))
  ctx.setLineDash([])

  // radar return — slope −4 (solid indigo)
  ctx.strokeStyle = "#818cf8"
  ctx.lineWidth = 1.8
  curve((d) => returnIntensity(o.P, o.k, o.S, d))

  // slope labels
  const dMid = 4000
  ctx.fillStyle = "#22d3ee"
  ctx.fillText("slope −2 · single trip P/4πd²", xOf(dMid) + 6, yOf(intensityAt(o.P, dMid)) - 6)
  ctx.fillStyle = "#a5b4fc"
  ctx.fillText("slope −4 · radar return PkS/16π²d⁴", xOf(dMid) + 6, yOf(returnIntensity(o.P, o.k, o.S, dMid)) + 14)

  // accumulated points from dragging d
  ctx.fillStyle = "rgba(165,180,252,0.85)"
  for (const pt of o.points) {
    ctx.beginPath()
    ctx.arc(xOf(pt.d), yOf(pt.I), 2, 0, Math.PI * 2)
    ctx.fill()
  }

  // current d marker
  const cx = xOf(o.d)
  ctx.strokeStyle = "rgba(129,140,248,0.35)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx, padT)
  ctx.lineTo(cx, h - padB)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, yOf(returnIntensity(o.P, o.k, o.S, o.d)), 4, 0, Math.PI * 2)
  ctx.strokeStyle = "#c7d2fe"
  ctx.lineWidth = 1.6
  ctx.stroke()

  // live outbound pulse front riding the single-trip curve
  if (o.pulseR !== null && o.pulseR >= D_LO && o.pulseR <= D_HI) {
    ctx.beginPath()
    ctx.arc(xOf(o.pulseR), yOf(intensityAt(o.P, o.pulseR)), 3, 0, Math.PI * 2)
    ctx.fillStyle = "#f8fafc"
    ctx.fill()
  }

  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = "#64748b"
  ctx.fillText("I / W m⁻² (log)", padL + 4, 11)
  const xlab = "d / km (log)"
  ctx.fillText(xlab, w - padR - ctx.measureText(xlab).width, h - 8)
}

// ----------------------------------------------------------- spectrum strip

const L_LO = -14 // log10 λ at left edge
const L_HI = 3 // log10 λ at right edge

export function drawSpectrumStrip(canvas: HTMLCanvasElement, lamLog: number): void {
  const p = prep(canvas)
  if (!p) return
  const { ctx, w, h } = p

  const padT = 16
  const padB = 15
  const stripH = h - padT - padB
  const xOf = (l: number) => ((Math.min(L_HI, Math.max(L_LO, l)) - L_LO) / (L_HI - L_LO)) * w

  const lam = 10 ** lamLog
  const active = bandFor(lam)

  for (const b of BANDS) {
    const x1 = xOf(Math.log10(b.lo))
    const x2 = xOf(Math.log10(b.hi))
    if (x2 - x1 < 0.5) continue
    const isActive = b === active
    ctx.fillStyle = hexToRgba(b.color, isActive ? 0.45 : 0.15)
    ctx.fillRect(x1, padT, x2 - x1, stripH)
    if (isActive) {
      ctx.strokeStyle = hexToRgba(b.color, 0.9)
      ctx.lineWidth = 1.2
      ctx.strokeRect(x1 + 0.5, padT + 0.5, x2 - x1 - 1, stripH - 1)
    }
    // band name — inside if it fits, above with a leader line if narrow (Visible)
    ctx.font = "9px ui-monospace, Menlo, monospace"
    const tw = ctx.measureText(b.name).width
    const mid = (x1 + x2) / 2
    ctx.fillStyle = isActive ? "#f1f5f9" : "#94a3b8"
    if (x2 - x1 > tw + 10) {
      ctx.fillText(b.name, mid - tw / 2, padT + 12)
    } else {
      ctx.fillText(b.name, Math.min(mid - tw / 2, w - tw - 2), 9)
      ctx.strokeStyle = "rgba(148,163,184,0.5)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(mid, 11)
      ctx.lineTo(mid, padT + 2)
      ctx.stroke()
    }
  }

  // decade ticks every 2 decades
  ctx.font = "8px ui-monospace, Menlo, monospace"
  for (let n = L_LO; n <= L_HI - 1; n += 2) {
    const px = xOf(n)
    ctx.strokeStyle = "rgba(148,163,184,0.25)"
    ctx.beginPath()
    ctx.moveTo(px, padT + stripH)
    ctx.lineTo(px, padT + stripH + 3)
    ctx.stroke()
    ctx.fillStyle = "#475569"
    ctx.fillText(`10${sup(n)}`, px + 2, h - 4)
  }

  // current λ marker
  const mx = xOf(lamLog)
  ctx.strokeStyle = "#a5b4fc"
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(mx, padT - 3)
  ctx.lineTo(mx, padT + stripH + 3)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(mx - 4, padT - 3)
  ctx.lineTo(mx + 4, padT - 3)
  ctx.lineTo(mx, padT + 3)
  ctx.closePath()
  ctx.fillStyle = "#a5b4fc"
  ctx.fill()
}

// ------------------------------------------------------ visible-band gradient

// 400 nm violet → 700 nm red, marker drawn when λ falls inside the band
export function drawVisibleStrip(canvas: HTMLCanvasElement, markerNm: number | null): void {
  const p = prep(canvas)
  if (!p) return
  const { ctx, w, h } = p

  for (let x = 0; x < w; x++) {
    const nm = 400 + (x / (w - 1)) * 300
    const [r, g, b] = wavelengthToRGB(nm)
    ctx.fillStyle = `rgb(${r},${g},${b})`
    ctx.fillRect(x, 0, 1, h)
  }

  if (markerNm !== null && markerNm >= VISIBLE_LO * 1e9 && markerNm <= VISIBLE_HI * 1e9) {
    const mx = ((markerNm - 400) / 300) * (w - 1)
    ctx.strokeStyle = "#f8fafc"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(mx, 0)
    ctx.lineTo(mx, h)
    ctx.stroke()
    ctx.font = "10px ui-monospace, Menlo, monospace"
    const txt = `${markerNm.toFixed(0)} nm`
    const tx = Math.min(Math.max(mx - ctx.measureText(txt).width / 2, 3), w - ctx.measureText(txt).width - 3)
    ctx.fillStyle = "rgba(10,16,28,0.75)"
    ctx.fillRect(tx - 2, h / 2 - 8, ctx.measureText(txt).width + 4, 13)
    ctx.fillStyle = "#f8fafc"
    ctx.fillText(txt, tx, h / 2 + 3)
  }
}
