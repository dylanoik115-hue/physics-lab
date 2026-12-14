import type { Sample } from "./physics"

export function fmtSig(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

interface DrawOpts {
  canvas: HTMLCanvasElement
  samples: Sample[]
  pick: (s: Sample) => number
  yMax: number
  color: string
  label: string
  tNow: number
  span: number
  timeAxis: boolean
}

// Scrolling strip chart: newest sample pinned to the right edge, window = span seconds.
export function drawGraph(o: DrawOpts): void {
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

  const t0 = o.tNow - o.span
  const xOf = (t: number) => ((t - t0) / o.span) * w
  const mid = h / 2
  const amp = mid - 8
  const yOf = (v: number) =>
    mid - Math.max(-1.08, Math.min(1.08, v / o.yMax)) * amp

  // vertical gridlines every 1 s (2 s for slow oscillators)
  const tick = o.span > 12 ? 2 : 1
  ctx.lineWidth = 1
  ctx.strokeStyle = "rgba(148,163,184,0.08)"
  ctx.font = "9px ui-monospace, Menlo, monospace"
  for (let tt = Math.ceil(t0 / tick) * tick; tt <= o.tNow + 1e-9; tt += tick) {
    if (tt < 0) continue
    const px = xOf(tt)
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, h)
    ctx.stroke()
    if (o.timeAxis && px < w - 18) {
      ctx.fillStyle = "#475569"
      ctx.fillText(String(tt), px + 3, h - 4)
    }
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  // trace
  let started = false
  ctx.beginPath()
  for (const s of o.samples) {
    if (s.t < t0) continue
    const px = xOf(s.t)
    const py = yOf(o.pick(s))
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
    ctx.arc(xOf(last.t), yOf(o.pick(last)), 2.6, 0, Math.PI * 2)
    ctx.fillStyle = o.color
    ctx.fill()
  }

  // labels
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = o.color
  ctx.fillText(o.label, 8, 13)
  ctx.fillStyle = "#475569"
  const scaleTxt = `±${fmtSig(o.yMax)}`
  ctx.fillText(scaleTxt, w - ctx.measureText(scaleTxt).width - 8, 13)
  if (o.timeAxis) {
    const axisTxt = "t / s"
    ctx.fillText(axisTxt, w - ctx.measureText(axisTxt).width - 8, h - 4)
  }
}
