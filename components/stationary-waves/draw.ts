// Raw 2D canvas instruments. Both functions are called from inside an animation
// loop via refs — never from React state.

import {
  RT_LMAX,
  RT_TUBE,
  W1,
  antinodesOf,
  endCorrection,
  formAntinodes,
  formEnvelopeFactor,
  formNodes,
  formPeriod,
  nodesOf,
  resonanceLengths,
  shape,
  spacings,
  tubeAntinodes,
  tubeLambda,
  tubeNodes,
  tubeResponse,
  tubeShape,
  wavelengthOf,
  yLeft,
  yRight,
  ySum,
} from "./physics"
import type { FormParams, SystemKind } from "./physics"

export const C_RIGHT = "#38bdf8" // y₁ travelling +x
export const C_LEFT = "#c084fc" // y₂ travelling −x
export const C_RES = "#bef264" // resultant
export const C_NODE = "#fb7185"
export const C_ANTI = "#fbbf24"

function fmt(v: number): string {
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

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

function centredText(ctx: CanvasRenderingContext2D, s: string, cx: number, y: number): void {
  ctx.fillText(s, cx - ctx.measureText(s).width / 2, y)
}

// ---------------------------------------------------------------------------
// STATION 1 — two opposed progressive waves and their resultant
// ---------------------------------------------------------------------------

export interface FormationOpts {
  canvas: HTMLCanvasElement
  p: FormParams
  t: number
  showComponents: boolean
  measured: number[]
}

export function drawFormation(o: FormationOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const p = o.p
  const T = formPeriod(p)
  const topPad = 18
  const botPad = 40
  const mid = topPad + (h - topPad - botPad) / 2
  const amp = (h - topPad - botPad) / 2 - 6
  const xOf = (x: number) => (x / W1) * w
  const yOf = (y: number) => mid - (y / (2 * p.A)) * amp
  const env = formEnvelopeFactor(o.t, p)
  const flat = Math.abs(env) < 0.02

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // 0.5 m gridlines
  ctx.strokeStyle = "rgba(148,163,184,0.07)"
  for (let xm = 0; xm <= W1 + 1e-9; xm += 0.5) {
    const px = xOf(xm)
    ctx.beginPath()
    ctx.moveTo(px, topPad - 6)
    ctx.lineTo(px, h - botPad)
    ctx.stroke()
  }
  ctx.fillStyle = "#475569"
  for (let xm = 1; xm <= W1 - 0.01; xm += 1) ctx.fillText(`${xm} m`, xOf(xm) + 2, h - 2)

  // ±2A envelope of the resultant
  ctx.strokeStyle = "rgba(190,242,100,0.22)"
  ctx.setLineDash([4, 4])
  for (const s of [1, -1]) {
    ctx.beginPath()
    ctx.moveTo(0, yOf(s * 2 * p.A))
    ctx.lineTo(w, yOf(s * 2 * p.A))
    ctx.stroke()
  }
  ctx.setLineDash([])

  // predicted node columns — identical every frame, which is the point
  const nodes = formNodes(p)
  ctx.strokeStyle = "rgba(251,113,133,0.35)"
  ctx.setLineDash([2, 4])
  for (const n of nodes) {
    const px = xOf(n)
    ctx.beginPath()
    ctx.moveTo(px, topPad - 4)
    ctx.lineTo(px, h - botPad)
    ctx.stroke()
  }
  ctx.setLineDash([])
  const labelGap = (xOf(p.lambda / 2) - xOf(0)) / 2 // px between an N and its neighbouring A
  if (labelGap >= 12) {
    ctx.fillStyle = C_NODE
    for (const n of nodes) centredText(ctx, "N", xOf(n), h - 30)
    ctx.fillStyle = C_ANTI
    for (const a of formAntinodes(p)) centredText(ctx, "A", xOf(a), h - 30)
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.25)"
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  const M = 420
  const plot = (f: (x: number) => number, colour: string, width: number) => {
    ctx.beginPath()
    for (let i = 0; i <= M; i++) {
      const x = (i / M) * W1
      const px = xOf(x)
      const py = yOf(f(x))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.lineJoin = "round"
    ctx.stroke()
    ctx.lineWidth = 1
  }

  if (o.showComponents) {
    plot((x) => yRight(x, o.t, p), "rgba(56,189,248,0.55)", 1.2)
    plot((x) => yLeft(x, o.t, p), "rgba(192,132,252,0.55)", 1.2)
  }
  plot((x) => ySum(x, o.t, p), C_RES, 2.2)

  // measured zeros of the resultant, found by bisection this frame
  ctx.fillStyle = C_NODE
  for (const m of o.measured) {
    ctx.beginPath()
    ctx.arc(xOf(m), mid, 2.8, 0, Math.PI * 2)
    ctx.fill()
  }

  // λ/2 bracket between the first two nodes
  if (nodes.length >= 2) {
    const x1 = xOf(nodes[0])
    const x2 = xOf(nodes[1])
    const by = h - 14
    ctx.strokeStyle = "rgba(251,113,133,0.7)"
    ctx.beginPath()
    ctx.moveTo(x1, by - 3)
    ctx.lineTo(x1, by)
    ctx.lineTo(x2, by)
    ctx.lineTo(x2, by - 3)
    ctx.stroke()
    ctx.fillStyle = C_NODE
    const label = `N→N = λ/2 = ${fmt(p.lambda / 2)} m`
    const tw = ctx.measureText(label).width
    if (tw + 8 < x2 - x1) centredText(ctx, label, (x1 + x2) / 2, by - 4)
    else ctx.fillText(label, Math.min(w - tw - 4, x2 + 5), by + 3)
  }

  // legend + clock
  ctx.font = "10px ui-monospace, Menlo, monospace"
  let lx = 8
  if (o.showComponents) {
    ctx.fillStyle = C_RIGHT
    ctx.fillText("y₁ →", lx, 12)
    lx += ctx.measureText("y₁ →").width + 10
    ctx.fillStyle = C_LEFT
    ctx.fillText("← y₂", lx, 12)
    lx += ctx.measureText("← y₂").width + 10
  }
  ctx.fillStyle = C_RES
  ctx.fillText("y₁ + y₂", lx, 12)
  ctx.fillStyle = "#475569"
  const clk = `t = ${fmt(o.t)} s = ${fmt(o.t / T)} T`
  ctx.fillText(clk, w - ctx.measureText(clk).width - 8, 12)

  if (flat) {
    ctx.font = "bold 13px ui-monospace, Menlo, monospace"
    ctx.fillStyle = "rgba(190,242,100,0.9)"
    centredText(ctx, "STRING COMPLETELY FLAT — every point cancels", w / 2, mid - 10)
  }
}

// ---------------------------------------------------------------------------
// STATION 2 — mode shape, markers and the measurement brackets
// ---------------------------------------------------------------------------

export interface SystemOpts {
  canvas: HTMLCanvasElement
  kind: SystemKind
  h: number
  L: number
  phase: number
  brackets: boolean
  x1: number
  x2: number
}

export function drawSystem(o: SystemOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const { kind, L } = o
  const lam = wavelengthOf(kind, o.h, L)
  const bracketBand = o.brackets ? 52 : 16
  const topPad = 18
  const mid = topPad + (h - topPad - bracketBand) / 2
  const amp = (h - topPad - bracketBand) / 2 - 8
  const padL = 10
  const padR = 10
  const xOf = (x: number) => padL + (x / L) * (w - padL - padR)
  const c = Math.cos(o.phase)

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // end markers: a solid cap for the closed end, thin lines for open / fixed ends
  const yTop = topPad - 8
  const yBot = mid + amp + 6
  ctx.strokeStyle = "rgba(148,163,184,0.3)"
  ctx.beginPath()
  ctx.moveTo(xOf(0), yTop)
  ctx.lineTo(xOf(0), yBot)
  ctx.moveTo(xOf(L), yTop)
  ctx.lineTo(xOf(L), yBot)
  ctx.stroke()
  if (kind === "closed") {
    ctx.fillStyle = "rgba(148,163,184,0.45)"
    ctx.fillRect(xOf(0) - 5, yTop, 5, yBot - yTop)
  }
  if (kind === "string") {
    ctx.fillStyle = "rgba(148,163,184,0.45)"
    ctx.fillRect(xOf(0) - 4, yTop, 4, yBot - yTop)
    ctx.fillRect(xOf(L), yTop, 4, yBot - yTop)
  }

  // envelope ±ψ
  const M = 400
  const envPlot = (s: number) => {
    ctx.beginPath()
    for (let i = 0; i <= M; i++) {
      const x = (i / M) * L
      const px = xOf(x)
      const py = mid - s * shape(kind, o.h, L, x) * amp
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.strokeStyle = "rgba(190,242,100,0.25)"
    ctx.setLineDash([4, 4])
    ctx.stroke()
    ctx.setLineDash([])
  }
  envPlot(1)
  envPlot(-1)

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.25)"
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  // instantaneous shape
  ctx.beginPath()
  for (let i = 0; i <= M; i++) {
    const x = (i / M) * L
    const px = xOf(x)
    const py = mid - c * shape(kind, o.h, L, x) * amp
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.strokeStyle = C_RES
  ctx.lineWidth = 2.2
  ctx.lineJoin = "round"
  ctx.stroke()
  ctx.lineWidth = 1

  const nodes = nodesOf(kind, o.h, L)
  const antis = antinodesOf(kind, o.h, L)

  ctx.fillStyle = C_NODE
  for (const n of nodes) {
    ctx.beginPath()
    ctx.arc(xOf(n), mid, 3.2, 0, Math.PI * 2)
    ctx.fill()
    centredText(ctx, "N", xOf(n), mid + 14)
  }
  ctx.fillStyle = C_ANTI
  for (const a of antis) {
    const py = mid - c * shape(kind, o.h, L, a) * amp
    ctx.beginPath()
    ctx.arc(xOf(a), py, 3.2, 0, Math.PI * 2)
    ctx.fill()
    centredText(ctx, "A", xOf(a), mid - 9)
  }

  // phase markers
  for (const [x, tag, colour] of [
    [o.x1, "M₁", "#5eead4"],
    [o.x2, "M₂", "#fda4af"],
  ] as const) {
    const px = xOf(x)
    const py = mid - c * shape(kind, o.h, L, x) * amp
    ctx.strokeStyle = colour
    ctx.setLineDash([2, 3])
    ctx.beginPath()
    ctx.moveTo(px, topPad - 8)
    ctx.lineTo(px, mid + amp + 4)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.arc(px, py, 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillText(tag, px + 5, topPad - 1)
  }

  // live measurement brackets
  if (o.brackets) {
    const sp = spacings(kind, o.h, L)
    const rows: Array<[[number, number] | null, number | null, string, string]> = [
      [sp.nnPair, sp.nn, "N→N = λ/2", C_NODE],
      [sp.aaPair, sp.aa, "A→A = λ/2", C_ANTI],
      [sp.naPair, sp.na, "N→A = λ/4", "#94a3b8"],
    ]
    let by = h - 40
    for (const [pair, val, tag, colour] of rows) {
      if (pair && val !== null) {
        const a = xOf(pair[0])
        const b = xOf(pair[1])
        ctx.strokeStyle = colour
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.moveTo(a, by - 3)
        ctx.lineTo(a, by)
        ctx.lineTo(b, by)
        ctx.lineTo(b, by - 3)
        ctx.stroke()
        ctx.globalAlpha = 1
        ctx.fillStyle = colour
        const label = `${tag} = ${fmt(val)} m`
        const cx = (a + b) / 2
        const tw = ctx.measureText(label).width
        if (tw + 6 < Math.abs(b - a)) centredText(ctx, label, cx, by - 4)
        else ctx.fillText(label, Math.min(w - tw - 4, Math.max(2, b + 4)), by + 3)
      } else {
        ctx.fillStyle = "#475569"
        ctx.fillText(`${tag} — only one such point in this mode`, padL, by + 2)
      }
      by += 13
    }
  }

  // header
  ctx.font = "10px ui-monospace, Menlo, monospace"
  ctx.fillStyle = C_RES
  const axis = kind === "string" ? "displacement y" : "displacement s (along the pipe)"
  ctx.fillText(axis, 8, 12)
  ctx.fillStyle = "#475569"
  const rt = `λ = ${fmt(lam)} m · L = ${fmt(L)} m`
  ctx.fillText(rt, w - ctx.measureText(rt).width - 8, 12)
}

// ---------------------------------------------------------------------------
// STATION 4 — resonance tube: the apparatus, and the response curve it traces
// ---------------------------------------------------------------------------

export const C_WATER = "#38bdf8"
export const C_AIR = "#7dd3fc"

const SUBS = "₀₁₂₃₄₅₆₇₈₉"
function sub(n: number): string {
  return String(n)
    .split("")
    .map((d) => SUBS[Number(d)] ?? d)
    .join("")
}

export interface TubeOpts {
  canvas: HTMLCanvasElement
  L: number
  f: number
  v: number
  r: number
  phase: number
}

/**
 * Left: the whole tube at true scale, with the column displacement plotted
 * sideways next to it. Right: the mouth magnified, with real air particles that
 * keep moving ABOVE the rim — which is the end correction, shown not asserted.
 */
export function drawTube(o: TubeOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const { L, f, v, r } = o
  const cEnd = endCorrection(r)
  const lam = tubeLambda(f, v)
  const resp = tubeResponse(L, f, v, r)
  const cosT = Math.cos(o.phase)

  const showInset = w >= 460
  const insetW = showInset ? Math.min(232, Math.round(w * 0.36)) : 0
  const mainW = w - insetW - (showInset ? 12 : 0)

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // ---- main panel -----------------------------------------------------------
  const padTop = 40
  const padBot = 16
  const ppm = (h - padTop - padBot) / RT_TUBE
  const yRim = padTop
  const yBase = yRim + RT_TUBE * ppm
  const yWater = yRim + L * ppm
  const yOf = (x: number) => yWater - x * ppm // x = height above the water surface
  const rPix = Math.max(3, r * ppm)
  const cxTube = 42
  const cxPlot = Math.max(cxTube + rPix + 76, mainW * 0.56)
  const ampPx = Math.max(24, Math.min(mainW - cxPlot - 26, 84))

  // glass
  ctx.fillStyle = "rgba(148,163,184,0.06)"
  ctx.fillRect(cxTube - rPix, yRim, 2 * rPix, yBase - yRim)
  ctx.strokeStyle = "rgba(148,163,184,0.45)"
  ctx.beginPath()
  ctx.moveTo(cxTube - rPix, yRim)
  ctx.lineTo(cxTube - rPix, yBase)
  ctx.lineTo(cxTube + rPix, yBase)
  ctx.lineTo(cxTube + rPix, yRim)
  ctx.stroke()

  // water below the column
  ctx.fillStyle = "rgba(56,189,248,0.22)"
  ctx.fillRect(cxTube - rPix, yWater, 2 * rPix, yBase - yWater)
  ctx.strokeStyle = C_WATER
  ctx.beginPath()
  ctx.moveTo(cxTube - rPix - 4, yWater)
  ctx.lineTo(cxTube + rPix + 4, yWater)
  ctx.stroke()

  // driver
  ctx.fillStyle = "rgba(148,163,184,0.55)"
  ctx.fillRect(cxTube - 8, 8, 16, 8)
  ctx.beginPath()
  ctx.moveTo(cxTube - 11, 16)
  ctx.lineTo(cxTube + 11, 16)
  ctx.lineTo(cxTube, 24)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = "#64748b"
  ctx.fillText(`${fmt(f)} Hz`, cxTube + 15, 15)

  // the three levels that matter
  const guides: Array<[number, string]> = [
    [yWater, "rgba(251,113,133,0.55)"],
    [yRim, "rgba(148,163,184,0.5)"],
    [yOf(L + cEnd), "rgba(251,191,36,0.6)"],
  ]
  ctx.setLineDash([3, 3])
  for (const [gy, colour] of guides) {
    ctx.strokeStyle = colour
    ctx.beginPath()
    ctx.moveTo(cxTube - rPix - 6, gy)
    ctx.lineTo(cxPlot + ampPx + 2, gy)
    ctx.stroke()
  }
  ctx.setLineDash([])

  // L bracket alongside the tube
  const bx = cxTube + rPix + 9
  ctx.strokeStyle = "rgba(148,163,184,0.7)"
  ctx.beginPath()
  ctx.moveTo(bx - 3, yRim)
  ctx.lineTo(bx, yRim)
  ctx.lineTo(bx, yWater)
  ctx.lineTo(bx - 3, yWater)
  ctx.stroke()
  ctx.fillStyle = "#94a3b8"
  ctx.fillText("L", bx + 3, (yRim + yWater) / 2 + 3)

  // displacement plotted sideways
  const headroom = Math.max(0, (yRim - 12) / ppm)
  const xMax = L + Math.min(cEnd + 0.14 * lam, headroom)
  const M = 300
  const sideAt = (x: number, factor: number) =>
    cxPlot + ampPx * resp * factor * tubeShape(x, f, v)

  ctx.strokeStyle = "rgba(148,163,184,0.28)"
  ctx.beginPath()
  ctx.moveTo(cxPlot, yOf(0))
  ctx.lineTo(cxPlot, yOf(xMax))
  ctx.stroke()

  const plotRange = (from: number, to: number, factor: number, colour: string, width: number, dash: boolean) => {
    if (to <= from) return
    ctx.beginPath()
    for (let i = 0; i <= M; i++) {
      const x = from + (i / M) * (to - from)
      const px = sideAt(x, factor)
      const py = yOf(x)
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.lineJoin = "round"
    if (dash) ctx.setLineDash([3, 3])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.lineWidth = 1
  }
  plotRange(0, xMax, 1, "rgba(190,242,100,0.22)", 1, true)
  plotRange(0, xMax, -1, "rgba(190,242,100,0.22)", 1, true)
  plotRange(0, Math.min(L, xMax), cosT, C_RES, 2.2, false)
  plotRange(Math.min(L, xMax), xMax, cosT, "rgba(190,242,100,0.55)", 1.6, true)

  // node + antinode markers of the column shape
  const lx = cxPlot - ampPx - 11
  ctx.fillStyle = C_NODE
  for (const xn of tubeNodes(f, v, Math.min(L, xMax))) {
    ctx.beginPath()
    ctx.arc(cxPlot, yOf(xn), 2.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillText("N", lx, yOf(xn) + 3)
  }
  const antis = tubeAntinodes(f, v, xMax)
  for (const xa of antis) {
    const near = Math.abs(xa - (L + cEnd)) < 0.006 * lam
    ctx.fillStyle = near ? "#fde68a" : C_ANTI
    ctx.beginPath()
    ctx.arc(cxPlot, yOf(xa), near ? 3.6 : 2.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillText("A", lx, yOf(xa) + 3)
  }

  // bottom strip
  ctx.fillStyle = "#475569"
  ctx.fillText(
    `L = ${L.toFixed(3)} · L+c = ${(L + cEnd).toFixed(3)} · λ/4 = ${(lam / 4).toFixed(3)} m`,
    6,
    h - 4,
  )

  if (!showInset) return

  // ---- mouth inset ----------------------------------------------------------
  const px0 = mainW + 12
  const pw = w - px0
  ctx.fillStyle = "#0d1524"
  ctx.fillRect(px0, 0, pw, h)
  ctx.strokeStyle = "rgba(148,163,184,0.18)"
  ctx.strokeRect(px0 + 0.5, 0.5, pw - 1, h - 1)

  const inTop = 22
  const inBot = h - 26
  const span = Math.min(0.18, Math.max(0.035, 9 * cEnd))
  const ppmIn = (inBot - inTop) / span
  const yRimIn = inTop + 0.62 * (inBot - inTop)
  const yIn = (x: number) => yRimIn - (x - L) * ppmIn
  const cxIn = px0 + pw * 0.46
  const rIn = Math.max(6, Math.min(r * ppmIn, pw * 0.3))

  ctx.fillStyle = "#64748b"
  ctx.fillText(`MOUTH ×${fmt(ppmIn / ppm)}`, px0 + 8, 14)

  // glass walls of the mouth
  ctx.fillStyle = "rgba(148,163,184,0.06)"
  ctx.fillRect(cxIn - rIn, yRimIn, 2 * rIn, inBot + 26 - yRimIn)
  ctx.strokeStyle = "rgba(148,163,184,0.5)"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cxIn - rIn, yRimIn)
  ctx.lineTo(cxIn - rIn, h)
  ctx.moveTo(cxIn + rIn, yRimIn)
  ctx.lineTo(cxIn + rIn, h)
  ctx.stroke()
  ctx.lineWidth = 1

  // air particles — they keep moving above the rim, which is the whole point
  const rows = 26
  const xTop = L + (yRimIn - inTop) / ppmIn
  const xBot = L - (inBot - yRimIn) / ppmIn
  const ampIn = 0.075 * (inBot - inTop) * resp
  if (xBot < 0) {
    ctx.fillStyle = "rgba(56,189,248,0.22)"
    ctx.fillRect(cxIn - rIn, yIn(0), 2 * rIn, h - yIn(0))
  }
  ctx.fillStyle = C_AIR
  for (let i = 0; i < rows; i++) {
    const x = xBot + ((i + 0.5) / rows) * (xTop - xBot)
    if (x < 0) continue
    const y = yIn(x) - ampIn * tubeShape(x, f, v) * cosT
    const outside = x > L
    const spread = outside ? 1 + 1.3 * ((x - L) / span) : 1
    ctx.globalAlpha = outside ? 0.5 : 0.85
    for (const kOff of [-0.6, 0, 0.6]) {
      ctx.beginPath()
      ctx.arc(cxIn + kOff * rIn * spread, y, 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1

  // rim, effective end, and the nearest antinode of the column shape
  ctx.strokeStyle = "rgba(148,163,184,0.75)"
  ctx.beginPath()
  ctx.moveTo(cxIn - rIn - 12, yRimIn)
  ctx.lineTo(cxIn - rIn, yRimIn)
  ctx.moveTo(cxIn + rIn, yRimIn)
  ctx.lineTo(cxIn + rIn + 12, yRimIn)
  ctx.stroke()
  ctx.fillStyle = "#94a3b8"
  ctx.fillText("rim", px0 + 6, yRimIn + 12)

  const yEff = yIn(L + cEnd)
  ctx.setLineDash([4, 3])
  ctx.strokeStyle = C_ANTI
  ctx.beginPath()
  ctx.moveTo(px0 + 4, yEff)
  ctx.lineTo(px0 + pw - 4, yEff)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = C_ANTI
  ctx.fillText("L + c", cxIn + rIn + 5, yEff - 3)

  let target = antis.length > 0 ? antis[0] : lam / 4
  for (const xa of tubeAntinodes(f, v, L + cEnd + lam))
    if (Math.abs(xa - (L + cEnd)) < Math.abs(target - (L + cEnd))) target = xa
  const yA = yIn(target)
  if (yA > inTop - 8 && yA < h) {
    ctx.setLineDash([2, 4])
    ctx.strokeStyle = C_RES
    ctx.beginPath()
    ctx.moveTo(px0 + 4, yA)
    ctx.lineTo(px0 + pw - 4, yA)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = C_RES
    ctx.fillText("A", px0 + 6, yA - 3)
  }

  // c bracket between the rim and the effective end
  const cbx = cxIn - rIn - 16
  ctx.strokeStyle = C_ANTI
  ctx.beginPath()
  ctx.moveTo(cbx + 3, yRimIn)
  ctx.lineTo(cbx, yRimIn)
  ctx.lineTo(cbx, yEff)
  ctx.lineTo(cbx + 3, yEff)
  ctx.stroke()
  ctx.fillStyle = C_ANTI
  ctx.fillText("c", cbx - 8, (yRimIn + yEff) / 2 + 3)
  ctx.fillStyle = "#64748b"
  ctx.fillText(`c = 0.6r = ${(cEnd * 1000).toFixed(1)} mm`, px0 + 8, h - 8)
}

export interface TubeCurveOpts {
  canvas: HTMLCanvasElement
  L: number
  f: number
  v: number
  r: number
  marks: number[]
}

/** Amplitude of the column against air-column length: the loudness the student hears. */
export function drawTubeResponse(o: TubeCurveOpts): void {
  const prep = prepCanvas(o.canvas)
  if (!prep) return
  const { ctx, w, h } = prep
  const { L, f, v, r } = o
  const padL = 30
  const padR = 10
  const padT = 22
  const padB = 22
  const xOf = (m: number) => padL + (m / RT_LMAX) * (w - padL - padR)
  const yOf = (a: number) => h - padB - a * (h - padT - padB)

  ctx.font = "9px ui-monospace, Menlo, monospace"
  ctx.lineWidth = 1

  // axes
  ctx.strokeStyle = "rgba(148,163,184,0.25)"
  ctx.beginPath()
  ctx.moveTo(padL, padT - 6)
  ctx.lineTo(padL, h - padB)
  ctx.lineTo(w - padR, h - padB)
  ctx.stroke()
  ctx.fillStyle = "#475569"
  for (let m = 0; m <= RT_LMAX + 1e-9; m += 0.1) {
    const px = xOf(m)
    ctx.beginPath()
    ctx.moveTo(px, h - padB)
    ctx.lineTo(px, h - padB + 3)
    ctx.stroke()
    if (Math.round(m * 10) % 2 === 0) centredText(ctx, m.toFixed(1), px, h - padB + 13)
  }
  ctx.fillText("air-column length L / m", w - padR - 108, padT - 10)
  ctx.fillText("1", padL - 12, yOf(1) + 3)
  ctx.fillText("0", padL - 12, yOf(0) + 3)

  // response curve
  const N = Math.max(2, Math.round(w - padL - padR))
  ctx.beginPath()
  for (let i = 0; i <= N; i++) {
    const m = (i / N) * RT_LMAX
    const px = xOf(m)
    const py = yOf(tubeResponse(m, f, v, r))
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.lineTo(xOf(RT_LMAX), yOf(0))
  ctx.lineTo(xOf(0), yOf(0))
  ctx.closePath()
  ctx.fillStyle = "rgba(190,242,100,0.10)"
  ctx.fill()
  ctx.beginPath()
  for (let i = 0; i <= N; i++) {
    const m = (i / N) * RT_LMAX
    const px = xOf(m)
    const py = yOf(tubeResponse(m, f, v, r))
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.strokeStyle = C_RES
  ctx.lineWidth = 1.8
  ctx.lineJoin = "round"
  ctx.stroke()
  ctx.lineWidth = 1

  // true resonance positions
  const peaks = resonanceLengths(f, v, r)
  ctx.setLineDash([2, 4])
  peaks.forEach((p, i) => {
    ctx.strokeStyle = "rgba(251,191,36,0.45)"
    ctx.beginPath()
    ctx.moveTo(xOf(p), yOf(1))
    ctx.lineTo(xOf(p), h - padB)
    ctx.stroke()
    ctx.fillStyle = C_ANTI
    centredText(ctx, `L${sub(i + 1)}`, xOf(p), padT - 1)
  })
  ctx.setLineDash([])

  // the student's marks
  const marks = [...o.marks].sort((a, b) => a - b)
  for (const m of marks) {
    const px = xOf(m)
    ctx.fillStyle = C_NODE
    ctx.beginPath()
    ctx.moveTo(px, h - padB - 1)
    ctx.lineTo(px - 4, h - padB + 7)
    ctx.lineTo(px + 4, h - padB + 7)
    ctx.closePath()
    ctx.fill()
    ctx.setLineDash([1, 3])
    ctx.strokeStyle = "rgba(251,113,133,0.5)"
    ctx.beginPath()
    ctx.moveTo(px, padT)
    ctx.lineTo(px, h - padB)
    ctx.stroke()
    ctx.setLineDash([])
  }

  // λ/2 bracket across the first two marks — the measurement that kills c
  if (marks.length >= 2) {
    const a = xOf(marks[0])
    const b = xOf(marks[1])
    const by = padT + 12
    ctx.strokeStyle = C_NODE
    ctx.beginPath()
    ctx.moveTo(a, by - 4)
    ctx.lineTo(a, by)
    ctx.lineTo(b, by)
    ctx.lineTo(b, by - 4)
    ctx.stroke()
    ctx.fillStyle = C_NODE
    const label = `L₂ − L₁ = ${fmt(marks[1] - marks[0])} m = λ/2`
    const tw = ctx.measureText(label).width
    if (tw + 8 < b - a) centredText(ctx, label, (a + b) / 2, by - 5)
    else ctx.fillText(label, Math.min(w - tw - 4, b + 5), by + 3)
  }

  // where the student is standing right now
  const resp = tubeResponse(L, f, v, r)
  ctx.strokeStyle = "rgba(190,242,100,0.85)"
  ctx.beginPath()
  ctx.moveTo(xOf(L), padT - 6)
  ctx.lineTo(xOf(L), h - padB)
  ctx.stroke()
  ctx.fillStyle = C_RES
  ctx.beginPath()
  ctx.arc(xOf(L), yOf(resp), 3.4, 0, Math.PI * 2)
  ctx.fill()
}
