export function fmtSig(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

export interface CrossingsView {
  x: Float64Array
  type: Int8Array // 1 = C, −1 = R
  count: number
}

export interface SpatialOpts {
  canvas: HTMLCanvasElement
  fn: (x: number) => number
  yMax: number
  color: string
  label: string
  scaleText: string
  L: number
  crossings?: CrossingsView
  letters?: boolean
  brackets?: boolean
  xAxis?: boolean
}

const C_COLOR = "#f87171"
const R_COLOR = "#4ade80"
const PAD_L = 42
const PAD_R = 14

// Spatial snapshot graph: y = fn(x) over the tube x ∈ [0, L], redrawn each frame.
// Dashed guide lines drop through every C / R centre; on a displacement graph they
// land exactly on the zero crossings, on a Δp graph exactly on the extrema.
export function drawSpatial(o: SpatialOpts): void {
  const ctx = o.canvas.getContext("2d")
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = o.canvas.clientWidth
  const h = o.canvas.clientHeight
  if (w === 0 || h === 0) return
  const wDev = Math.round(w * dpr)
  const hDev = Math.round(h * dpr)
  if (o.canvas.width !== wDev || o.canvas.height !== hDev) {
    o.canvas.width = wDev
    o.canvas.height = hDev
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  ctx.fillStyle = "#0a101c"
  ctx.fillRect(0, 0, w, h)

  const topPad = o.brackets ? 50 : o.letters ? 22 : 12
  const botPad = o.xAxis ? 17 : 8
  const plotW = w - PAD_L - PAD_R
  const px = (x: number) => PAD_L + (x / o.L) * plotW
  const mid = topPad + (h - topPad - botPad) / 2
  const ampPix = (h - topPad - botPad) / 2 - 3
  const py = (v: number) =>
    mid - Math.max(-1.08, Math.min(1.08, v / o.yMax)) * ampPix

  // x gridlines every 0.5 m — identical mapping on every graph so they align
  ctx.lineWidth = 1
  ctx.font = "9px ui-monospace, Menlo, monospace"
  for (let x = 0; x <= o.L + 1e-9; x += 0.5) {
    const gx = px(x)
    ctx.strokeStyle = "rgba(148,163,184,0.08)"
    ctx.beginPath()
    ctx.moveTo(gx, topPad)
    ctx.lineTo(gx, h - botPad)
    ctx.stroke()
    if (o.xAxis) {
      ctx.fillStyle = "#475569"
      ctx.fillText(x.toFixed(1), gx - 7, h - 5)
    }
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  ctx.beginPath()
  ctx.moveTo(PAD_L, mid)
  ctx.lineTo(w - PAD_R, mid)
  ctx.stroke()

  // dashed C / R guide lines
  if (o.crossings) {
    ctx.setLineDash([4, 4])
    for (let i = 0; i < o.crossings.count; i++) {
      const isC = o.crossings.type[i] === 1
      const gx = px(o.crossings.x[i])
      ctx.strokeStyle = isC ? "rgba(248,113,113,0.55)" : "rgba(74,222,128,0.5)"
      ctx.beginPath()
      ctx.moveTo(gx, topPad)
      ctx.lineTo(gx, h - botPad)
      ctx.stroke()
    }
    ctx.setLineDash([])
  }

  // curve
  ctx.beginPath()
  const N = 360
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * o.L
    const X = px(x)
    const Y = py(o.fn(x))
    if (i === 0) ctx.moveTo(X, Y)
    else ctx.lineTo(X, Y)
  }
  ctx.strokeStyle = o.color
  ctx.lineWidth = 1.7
  ctx.lineJoin = "round"
  ctx.stroke()
  ctx.lineWidth = 1

  // dots where each guide meets the curve + C/R letters
  if (o.crossings) {
    for (let i = 0; i < o.crossings.count; i++) {
      const cx = o.crossings.x[i]
      const isC = o.crossings.type[i] === 1
      const gx = px(cx)
      ctx.beginPath()
      ctx.arc(gx, py(o.fn(cx)), 3, 0, Math.PI * 2)
      ctx.fillStyle = isC ? C_COLOR : R_COLOR
      ctx.fill()
      if (o.letters) {
        ctx.font = "bold 10px ui-monospace, Menlo, monospace"
        ctx.fillText(isC ? "C" : "R", gx - 3, topPad - 5)
        ctx.font = "9px ui-monospace, Menlo, monospace"
      }
    }
  }

  // λ (C → next C) and λ/2 (C → adjacent R) measurement brackets
  if (o.brackets && o.crossings) {
    let c0 = -1
    let c1 = -1
    let r0 = -1
    for (let i = 0; i < o.crossings.count; i++) {
      const t = o.crossings.type[i]
      const x = o.crossings.x[i]
      if (t === 1) {
        if (c0 < 0) c0 = x
        else if (c1 < 0) c1 = x
      } else if (c0 >= 0 && r0 < 0) {
        r0 = x
      }
    }
    if (c0 >= 0 && c1 >= 0)
      drawBracket(ctx, px(c0), px(c1), 16, "#fbbf24", `λ = ${fmtSig(c1 - c0)} m (C → next C)`, w)
    if (c0 >= 0 && r0 >= 0)
      drawBracket(ctx, px(c0), px(r0), 32, "#fb7185", `C → R = ${fmtSig(r0 - c0)} m = λ/2 — NOT λ`, w)
  }

  // labels
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = o.color
  ctx.fillText(o.label, PAD_L + 6, topPad + 13)
  ctx.fillStyle = "#475569"
  ctx.fillText(o.scaleText, w - ctx.measureText(o.scaleText).width - PAD_R - 2, topPad + 13)
  if (o.xAxis) {
    const t = "x / m"
    ctx.fillText(t, w - ctx.measureText(t).width - 6, h - 5)
  }
}

function drawBracket(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  color: string,
  label: string,
  w: number,
): void {
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.moveTo(x0, y)
  ctx.lineTo(x1, y)
  ctx.moveTo(x0, y - 4)
  ctx.lineTo(x0, y + 4)
  ctx.moveTo(x1, y - 4)
  ctx.lineTo(x1, y + 4)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.font = "9px ui-monospace, Menlo, monospace"
  const tw = ctx.measureText(label).width
  const lx = Math.max(PAD_L, Math.min((x0 + x1) / 2 - tw / 2, w - PAD_R - tw))
  ctx.fillText(label, lx, y - 6)
}
