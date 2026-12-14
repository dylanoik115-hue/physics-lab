// Raw 2D-canvas drawing: the CRO screen (10×8 div graticule, triggered green
// trace, draggable cursor pair) and the time-base-OFF signal-strength meter.
import type { CroSignal } from "./physics"

export const PAD = 10 // CSS px bezel around the phosphor area

export interface CroView {
  timebase: number // seconds per division
  voltsPerDiv: number
  signal: CroSignal
  cursorA: number // divisions from left edge, 0–10
  cursorB: number
}

function prep(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const dpr = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (w === 0 || h === 0) return null
  const wd = Math.round(w * dpr)
  const hd = Math.round(h * dpr)
  if (canvas.width !== wd || canvas.height !== hd) {
    canvas.width = wd
    canvas.height = hd
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

export function drawCro(canvas: HTMLCanvasElement, view: CroView): void {
  const ctx = prep(canvas)
  if (!ctx) return
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const x0 = PAD
  const y0 = PAD
  const pw = w - 2 * PAD
  const ph = h - 2 * PAD
  const divW = pw / 10
  const divH = ph / 8
  const midX = x0 + pw / 2
  const midY = y0 + ph / 2

  ctx.fillStyle = "#0a0f14"
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = "#04130b"
  ctx.fillRect(x0, y0, pw, ph)

  // graticule: 10 × 8 divisions
  ctx.lineWidth = 1
  ctx.strokeStyle = "rgba(74,222,128,0.12)"
  for (let i = 0; i <= 10; i++) {
    const x = x0 + i * divW
    ctx.beginPath()
    ctx.moveTo(x, y0)
    ctx.lineTo(x, y0 + ph)
    ctx.stroke()
  }
  for (let j = 0; j <= 8; j++) {
    const y = y0 + j * divH
    ctx.beginPath()
    ctx.moveTo(x0, y)
    ctx.lineTo(x0 + pw, y)
    ctx.stroke()
  }

  // centre axes brighter, with minor ticks every 0.2 div
  ctx.strokeStyle = "rgba(74,222,128,0.3)"
  ctx.beginPath()
  ctx.moveTo(midX, y0)
  ctx.lineTo(midX, y0 + ph)
  ctx.moveTo(x0, midY)
  ctx.lineTo(x0 + pw, midY)
  ctx.stroke()
  ctx.beginPath()
  for (let i = 0; i <= 50; i++) {
    const x = x0 + (i / 50) * pw
    ctx.moveTo(x, midY - 3)
    ctx.lineTo(x, midY + 3)
  }
  for (let j = 0; j <= 40; j++) {
    const y = y0 + (j / 40) * ph
    ctx.moveTo(midX - 3, y)
    ctx.lineTo(midX + 3, y)
  }
  ctx.stroke()

  // triggered trace: v(t) = A sin(2πft), t = 0 at the left edge (rising edge)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, pw, ph)
  ctx.clip()
  const tTotal = 10 * view.timebase
  const cycles = view.signal.f * tTotal
  // ≥24 samples per cycle so cramped traces render as an honest dense band
  const n = Math.min(16000, Math.max(Math.round(pw * 2), Math.ceil(cycles * 24)))
  ctx.beginPath()
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * tTotal
    const v = view.signal.amp * Math.sin(2 * Math.PI * view.signal.f * t)
    const x = x0 + (i / n) * pw
    const y = midY - (v / view.voltsPerDiv) * divH
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = "#4ade80"
  ctx.shadowColor = "#22c55e"
  ctx.shadowBlur = 6
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.restore()

  // cursor pair + shaded interval
  const xa = x0 + (view.cursorA / 10) * pw
  const xb = x0 + (view.cursorB / 10) * pw
  ctx.fillStyle = "rgba(251,146,60,0.07)"
  ctx.fillRect(Math.min(xa, xb), y0, Math.abs(xb - xa), ph)

  ctx.textAlign = "center"
  for (const [x, tag] of [
    [xa, "A"],
    [xb, "B"],
  ] as [number, string][]) {
    ctx.setLineDash([5, 4])
    ctx.strokeStyle = "#fb923c"
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(x, y0)
    ctx.lineTo(x, y0 + ph)
    ctx.stroke()
    ctx.setLineDash([])
    const hx = Math.min(Math.max(x, x0 + 9), x0 + pw - 9)
    ctx.fillStyle = "#fb923c"
    ctx.fillRect(hx - 8, y0 + 2, 16, 13)
    ctx.fillStyle = "#0b0f17"
    ctx.font = "bold 9px ui-monospace, Menlo, monospace"
    ctx.fillText(tag, hx, y0 + 12)
  }

  const dDiv = Math.abs(view.cursorA - view.cursorB)
  ctx.fillStyle = "#fdba74"
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillText(`Δ ${dDiv.toFixed(2)} div`, (xa + xb) / 2, y0 + ph - 6)
  ctx.textAlign = "left"
}

// CRO with the time-base OFF: a vertical line whose LENGTH is the
// peak-to-peak deflection — i.e. 2 × (pressure amplitude at the mic).
export function drawMeter(canvas: HTMLCanvasElement, level: number): void {
  const ctx = prep(canvas)
  if (!ctx) return
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  ctx.fillStyle = "#04130b"
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = 1
  ctx.strokeStyle = "rgba(74,222,128,0.12)"
  for (let j = 1; j < 8; j++) {
    const y = (j / 8) * h
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(w / 2, 0)
  ctx.lineTo(w / 2, h)
  ctx.stroke()

  const half = Math.max(2, level * (h / 2 - 8))
  ctx.strokeStyle = "#4ade80"
  ctx.shadowColor = "#22c55e"
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(w / 2, h / 2 - half)
  ctx.lineTo(w / 2, h / 2 + half)
  ctx.stroke()
  ctx.shadowBlur = 0
}
