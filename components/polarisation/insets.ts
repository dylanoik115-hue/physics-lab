// 2D canvas instruments for the polarisation lab: head-on inset, detector strip
// chart (ring buffer), and the live Malus cos² curve. All drawn inside the
// animation loop via refs — zero React state at 60 fps.

import type { Sample, SimParams } from "./physics"
import { deg } from "./physics"

export function fmtSig(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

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

/* ---------------------------------------------------------------- trace --- */

export interface TraceOpts {
  canvas: HTMLCanvasElement
  samples: Sample[]
  yMin: number
  yMax: number
  color: string
  label: string
  tNow: number
  span: number
}

// Scrolling strip chart, newest sample pinned to the right edge.
export function drawTrace(o: TraceOpts): void {
  const pr = prep(o.canvas)
  if (!pr) return
  const { ctx, w, h } = pr

  const t0 = o.tNow - o.span
  const xOf = (t: number) => ((t - t0) / o.span) * w
  const pad = 7
  const yOf = (v: number) => {
    const c = Math.max(o.yMin, Math.min(o.yMax, v))
    return h - pad - ((c - o.yMin) / (o.yMax - o.yMin)) * (h - 2 * pad - 8)
  }

  ctx.lineWidth = 1
  ctx.strokeStyle = "rgba(148,163,184,0.08)"
  ctx.font = "9px ui-monospace, Menlo, monospace"
  for (let tt = Math.ceil(t0); tt <= o.tNow + 1e-9; tt += 1) {
    if (tt < 0) continue
    const px = xOf(tt)
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, h)
    ctx.stroke()
    if (px < w - 18) {
      ctx.fillStyle = "#475569"
      ctx.fillText(String(tt), px + 3, h - 3)
    }
  }

  // zero / baseline
  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  const yBase = o.yMin < 0 ? yOf(0) : yOf(o.yMin)
  ctx.beginPath()
  ctx.moveTo(0, yBase)
  ctx.lineTo(w, yBase)
  ctx.stroke()

  let started = false
  ctx.beginPath()
  for (const s of o.samples) {
    if (s.t < t0) continue
    const px = xOf(s.t)
    const py = yOf(s.val)
    if (!started) {
      ctx.moveTo(px, py)
      started = true
    } else {
      ctx.lineTo(px, py)
    }
  }
  if (started) {
    ctx.strokeStyle = o.color
    ctx.lineWidth = 1.6
    ctx.lineJoin = "round"
    ctx.stroke()
    const last = o.samples[o.samples.length - 1]
    ctx.beginPath()
    ctx.arc(xOf(last.t), yOf(last.val), 2.6, 0, Math.PI * 2)
    ctx.fillStyle = o.color
    ctx.fill()
  }

  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = o.color
  ctx.fillText(o.label, 8, 13)
  ctx.fillStyle = "#475569"
  const rangeTxt = o.yMin < 0 ? `±${fmtSig(o.yMax)}` : `0…${fmtSig(o.yMax)}`
  ctx.fillText(rangeTxt, w - ctx.measureText(rangeTxt).width - 8, 13)
}

/* -------------------------------------------------------------- head-on --- */

interface Section {
  label: string
  kind: "plane" | "unpol" | "long"
  plane: number // rad, for kind "plane"
  frac: number // amplitude fraction of A0, for kind "plane"
}

function dblArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  plane: number,
  len: number,
  color: string,
  lw: number,
): void {
  const ux = Math.sin(plane)
  const uy = -Math.cos(plane) // canvas y is down; plane 0 = vertical (up)
  ctx.strokeStyle = color
  ctx.lineWidth = lw
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(cx - ux * len, cy - uy * len)
  ctx.lineTo(cx + ux * len, cy + uy * len)
  ctx.stroke()
  // arrowheads at both ends
  const px = -uy
  const py = ux
  for (const s of [1, -1]) {
    const tx = cx + s * ux * len
    const ty = cy + s * uy * len
    ctx.beginPath()
    ctx.moveTo(tx - s * ux * 6 + px * 4, ty - s * uy * 6 + py * 4)
    ctx.lineTo(tx, ty)
    ctx.lineTo(tx - s * ux * 6 - px * 4, ty - s * uy * 6 - py * 4)
    ctx.stroke()
  }
}

// Head-on view (looking back along −x toward the source): the oscillation
// plane at each stage as a double-headed arrow. Longitudinal mode shows ⊙ —
// motion along the viewing axis, nothing perpendicular for a slot to restrict.
export function drawHeadOn(
  canvas: HTMLCanvasElement,
  p: SimParams,
  tNow: number,
  flickerPlane: number,
): void {
  const pr = prep(canvas)
  if (!pr) return
  const { ctx, w, h } = pr

  const secs: Section[] = []
  if (p.mode === "transverse") {
    const a = deg(p.alphaDeg)
    const t1 = deg(p.theta1Deg)
    secs.push({ label: `before slit · α = ${p.alphaDeg}°`, kind: "plane", plane: a, frac: 1 })
    secs.push({
      label: `after slit · θ₁ = ${p.theta1Deg}°`,
      kind: "plane",
      plane: t1,
      frac: Math.abs(Math.cos(a - t1)),
    })
  } else if (p.mode === "longitudinal") {
    secs.push({ label: "before slot · ⊙ along x", kind: "long", plane: 0, frac: 1 })
    secs.push({ label: "after slot — identical", kind: "long", plane: 0, frac: 1 })
  } else if (p.preset) {
    const t2 = deg(p.theta2Deg)
    secs.push({ label: "unpolarised in", kind: "unpol", plane: flickerPlane, frac: 1 })
    secs.push({ label: "after P1 · 0°", kind: "plane", plane: 0, frac: Math.SQRT1_2 })
    if (p.middleIn)
      secs.push({
        label: `after P2 · θ₂ = ${p.theta2Deg}°`,
        kind: "plane",
        plane: t2,
        frac: Math.SQRT1_2 * Math.abs(Math.cos(t2)),
      })
    secs.push({
      label: "after P3 · 90°",
      kind: "plane",
      plane: Math.PI / 2,
      frac: p.middleIn ? Math.SQRT1_2 * Math.abs(Math.cos(t2) * Math.sin(t2)) : 0,
    })
  } else {
    const t1 = deg(p.theta1Deg)
    const t2 = deg(p.theta2Deg)
    secs.push({ label: "unpolarised in", kind: "unpol", plane: flickerPlane, frac: 1 })
    secs.push({ label: `after P1 · θ₁ = ${p.theta1Deg}°`, kind: "plane", plane: t1, frac: Math.SQRT1_2 })
    secs.push({
      label: `after P2 · θ₂ = ${p.theta2Deg}°`,
      kind: "plane",
      plane: t2,
      frac: Math.SQRT1_2 * Math.abs(Math.cos(t2 - t1)),
    })
  }

  const n = secs.length
  const secW = w / n
  const r = Math.max(10, Math.min(secW / 2 - 12, (h - 26) / 2))
  const cy = (h - 16) / 2

  ctx.font = "9px ui-monospace, Menlo, monospace"
  secs.forEach((s, i) => {
    const cx = secW * i + secW / 2

    ctx.strokeStyle = "#293548"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()

    if (s.kind === "long") {
      // motion is along the viewing axis: pulsing ⊙, no transverse component
      const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * p.freq * tNow)
      ctx.fillStyle = "#a78bfa"
      ctx.beginPath()
      ctx.arc(cx, cy, r * (0.14 + 0.12 * pulse), 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = "rgba(167,139,250,0.5)"
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2)
      ctx.stroke()
    } else if (s.kind === "unpol") {
      // starburst of rapidly-randomising planes
      for (let k = 0; k < 5; k++) {
        dblArrow(ctx, cx, cy, s.plane + (k * Math.PI) / 5, r * 0.86, "rgba(233,213,255,0.55)", 1.2)
      }
    } else if (s.frac < 0.02) {
      ctx.fillStyle = "#64748b"
      ctx.beginPath()
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#f87171"
      const txt = "blocked"
      ctx.fillText(txt, cx - ctx.measureText(txt).width / 2, cy + r * 0.62)
    } else {
      dblArrow(ctx, cx, cy, s.plane, r * 0.92 * Math.min(1, s.frac), "#a78bfa", 2)
    }

    ctx.fillStyle = "#64748b"
    ctx.fillText(s.label, cx - ctx.measureText(s.label).width / 2, h - 5)

    if (i < n - 1) {
      // small propagation chevron between stages
      const gx = secW * (i + 1)
      ctx.strokeStyle = "#334155"
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(gx - 4, cy - 4)
      ctx.lineTo(gx, cy)
      ctx.lineTo(gx - 4, cy + 4)
      ctx.stroke()
    }
  })
}

/* ---------------------------------------------------------- Malus curve --- */

// Live I vs θ2 curve. Normal light mode: I = (I0/2)·cos²(θ2 − θ1), period 180°.
// Crossed preset: I = (I0/2)·cos²θ2·cos²(90° − θ2), max I0/8 at 45°.
export function drawMalusCurve(canvas: HTMLCanvasElement, p: SimParams): void {
  const pr = prep(canvas)
  if (!pr) return
  const { ctx, w, h } = pr

  const xMax = p.preset ? 180 : 360
  const yTop = 0.54
  const L = 30
  const R = 8
  const T = 18
  const B = 16
  const X = (th: number) => L + (th / xMax) * (w - L - R)
  const Y = (I: number) => T + (1 - I / yTop) * (h - T - B)

  const I = (t2d: number): number => {
    if (p.preset) {
      if (!p.middleIn) return 0
      const t2 = deg(t2d)
      const c = Math.cos(t2)
      const s = Math.sin(t2)
      return 0.5 * c * c * s * s
    }
    const d = deg(t2d - p.theta1Deg)
    const cd = Math.cos(d)
    return 0.5 * cd * cd
  }

  ctx.font = "9px ui-monospace, Menlo, monospace"

  // θ gridlines every 45°, labels every 90°
  for (let th = 0; th <= xMax; th += 45) {
    ctx.strokeStyle = th % 90 === 0 ? "rgba(148,163,184,0.18)" : "rgba(148,163,184,0.07)"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(X(th), T - 4)
    ctx.lineTo(X(th), h - B)
    ctx.stroke()
    if (th % 90 === 0) {
      ctx.fillStyle = "#475569"
      const txt = `${th}°`
      ctx.fillText(txt, X(th) - ctx.measureText(txt).width / 2, h - 4)
    }
  }

  // I0/2 ceiling (and I0/8 in the preset)
  ctx.setLineDash([4, 3])
  ctx.strokeStyle = "rgba(148,163,184,0.35)"
  ctx.beginPath()
  ctx.moveTo(L, Y(0.5))
  ctx.lineTo(w - R, Y(0.5))
  ctx.stroke()
  ctx.fillStyle = "#64748b"
  ctx.fillText("I₀/2", 4, Y(0.5) + 3)
  if (p.preset && p.middleIn) {
    ctx.strokeStyle = "rgba(240,171,252,0.4)"
    ctx.beginPath()
    ctx.moveTo(L, Y(0.125))
    ctx.lineTo(w - R, Y(0.125))
    ctx.stroke()
    ctx.fillStyle = "#f0abfc"
    ctx.fillText("I₀/8", 4, Y(0.125) + 3)
  }
  ctx.setLineDash([])

  // baseline
  ctx.strokeStyle = "rgba(148,163,184,0.3)"
  ctx.beginPath()
  ctx.moveTo(L, Y(0))
  ctx.lineTo(w - R, Y(0))
  ctx.stroke()

  // maxima / zero markers
  ctx.setLineDash([2, 3])
  if (!p.preset) {
    const t1 = ((p.theta1Deg % 180) + 180) % 180
    for (let m = t1; m <= xMax; m += 180) {
      ctx.strokeStyle = "rgba(167,139,250,0.4)"
      ctx.beginPath()
      ctx.moveTo(X(m), Y(0))
      ctx.lineTo(X(m), Y(0.5))
      ctx.stroke()
    }
    for (let z = (t1 + 90) % 180; z <= xMax; z += 180) {
      ctx.strokeStyle = "rgba(248,113,113,0.35)"
      ctx.beginPath()
      ctx.moveTo(X(z), Y(0))
      ctx.lineTo(X(z), Y(0.06))
      ctx.stroke()
    }
  } else if (p.middleIn) {
    for (const m of [45, 135]) {
      ctx.strokeStyle = "rgba(240,171,252,0.4)"
      ctx.beginPath()
      ctx.moveTo(X(m), Y(0))
      ctx.lineTo(X(m), Y(0.125))
      ctx.stroke()
    }
  }
  ctx.setLineDash([])

  // curve
  ctx.strokeStyle = "#a78bfa"
  ctx.lineWidth = 1.8
  ctx.beginPath()
  const steps = 240
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * xMax
    const px = X(th)
    const py = Y(I(th))
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.stroke()

  // live marker at the current θ2
  const cur = Math.max(0, Math.min(xMax, p.theta2Deg))
  ctx.beginPath()
  ctx.arc(X(cur), Y(I(cur)), 3.6, 0, Math.PI * 2)
  ctx.fillStyle = "#e9d5ff"
  ctx.fill()
  ctx.strokeStyle = "rgba(233,213,255,0.35)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(X(cur), Y(0))
  ctx.lineTo(X(cur), Y(I(cur)))
  ctx.stroke()

  ctx.fillStyle = "#a78bfa"
  const title = p.preset
    ? "I vs middle θ₂ — (I₀/2)·cos²θ₂·cos²(90°−θ₂)"
    : "I vs θ₂ — (I₀/2)·cos²(θ₂−θ₁) · period 180°"
  ctx.fillText(title, 8, 11)
}
