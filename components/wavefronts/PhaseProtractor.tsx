"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { TWO_PI } from "./sim"

const SKY = "#38bdf8"
const AMBER = "#f59e0b"
const READOUT_MS = 150

type MarkerId = "P" | "Q"

interface Readout {
  phiP: number // degrees 0..360
  phiQ: number
}

const SNAPS = [
  { label: "y = y₀/2 → 30°", phi: 30, name: "half amplitude" },
  { label: "y = y₀/√2 → 45°", phi: 45, name: "y₀/√2" },
  { label: "y = y₀ → 90°", phi: 90, name: "full amplitude" },
]

function fracName(frac: number): string | null {
  const a = Math.abs(frac)
  if (Math.abs(a - 0.5) < 0.01) return "half amplitude"
  if (Math.abs(a - Math.SQRT1_2) < 0.01) return "y₀/√2"
  if (Math.abs(a - 1) < 0.01) return "full amplitude"
  if (a < 0.01) return "zero displacement"
  return null
}

// Layout of the plot area inside the canvas (CSS px)
const ML = 46
const MR = 18
const MT = 30
const MB = 40

export default function PhaseProtractor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const phiRef = useRef<Readout>({ phiP: 0, phiQ: 30 })
  const draggingRef = useRef<MarkerId | null>(null)
  const lastPushRef = useRef(0)

  const [readout, setReadout] = useState<Readout>({ phiP: 0, phiQ: 30 })
  const [selected, setSelected] = useState<MarkerId>("Q")

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (w === 0 || h === 0) return
    const wDev = Math.round(w * dpr)
    const hDev = Math.round(h * dpr)
    if (canvas.width !== wDev || canvas.height !== hDev) {
      canvas.width = wDev
      canvas.height = hDev
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = "#0a101c"
    ctx.fillRect(0, 0, w, h)

    const pw = w - ML - MR
    const midY = MT + (h - MT - MB) / 2
    const amp = (h - MT - MB) / 2 - 6
    const xOf = (phi: number) => ML + (phi / 360) * pw
    const yOf = (s: number) => midY - s * amp

    // amplitude guide lines (the snap targets — no axis numbers needed)
    const guides: [number, string][] = [
      [1, "y₀"],
      [Math.SQRT1_2, "y₀/√2"],
      [0.5, "y₀/2"],
      [-1, "−y₀"],
    ]
    ctx.font = "9px ui-monospace, Menlo, monospace"
    for (const [s, lbl] of guides) {
      ctx.strokeStyle = "rgba(148,163,184,0.14)"
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(ML, yOf(s))
      ctx.lineTo(w - MR, yOf(s))
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = "#64748b"
      ctx.fillText(lbl, 4, yOf(s) + 3)
    }

    // zero line + phase-angle axis
    ctx.strokeStyle = "rgba(148,163,184,0.35)"
    ctx.beginPath()
    ctx.moveTo(ML, midY)
    ctx.lineTo(w - MR, midY)
    ctx.stroke()

    const lamFracs = ["0", "λ/4", "λ/2", "3λ/4", "λ"]
    for (let degTick = 0; degTick <= 360; degTick += 45) {
      const x = xOf(degTick)
      ctx.strokeStyle = "rgba(148,163,184,0.12)"
      ctx.beginPath()
      ctx.moveTo(x, MT)
      ctx.lineTo(x, h - MB)
      ctx.stroke()
      ctx.fillStyle = "#64748b"
      const t = `${degTick}°`
      ctx.fillText(t, x - ctx.measureText(t).width / 2, h - MB + 12)
      if (degTick % 90 === 0) {
        const lf = lamFracs[degTick / 90]
        ctx.fillStyle = "#475569"
        ctx.fillText(lf, x - ctx.measureText(lf).width / 2, h - MB + 24)
      }
    }
    ctx.fillStyle = "#475569"
    ctx.fillText("phase angle (one λ = 360°)", w - MR - 150, h - 4)

    // sine curve
    ctx.strokeStyle = SKY
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let px = 0; px <= pw; px += 2) {
      const phi = (px / pw) * 360
      const y = yOf(Math.sin((phi * Math.PI) / 180))
      if (px === 0) ctx.moveTo(ML + px, y)
      else ctx.lineTo(ML + px, y)
    }
    ctx.stroke()
    ctx.lineWidth = 1

    // Δφ bracket between markers, near the top
    const { phiP, phiQ } = phiRef.current
    const xP = xOf(phiP)
    const xQ = xOf(phiQ)
    const yBr = MT - 12
    ctx.strokeStyle = "rgba(226,232,240,0.6)"
    ctx.beginPath()
    ctx.moveTo(xP, yBr)
    ctx.lineTo(xQ, yBr)
    ctx.moveTo(xP, yBr - 4)
    ctx.lineTo(xP, yBr + 4)
    ctx.moveTo(xQ, yBr - 4)
    ctx.lineTo(xQ, yBr + 4)
    ctx.stroke()
    const dphi = Math.abs(phiQ - phiP)
    ctx.fillStyle = "#e2e8f0"
    const brTxt = `Δφ = ${dphi.toFixed(0)}°`
    ctx.fillText(brTxt, (xP + xQ) / 2 - ctx.measureText(brTxt).width / 2, yBr - 7)

    // markers
    const markers: { id: MarkerId; phi: number; color: string }[] = [
      { id: "P", phi: phiP, color: AMBER },
      { id: "Q", phi: phiQ, color: SKY },
    ]
    for (const m of markers) {
      const x = xOf(m.phi)
      const s = Math.sin((m.phi * Math.PI) / 180)
      const y = yOf(s)
      // drop line to the phase axis + horizontal line showing the y-fraction
      ctx.strokeStyle = m.color
      ctx.setLineDash([3, 3])
      ctx.globalAlpha = 0.5
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, midY)
      ctx.moveTo(x, y)
      ctx.lineTo(ML, y)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, TWO_PI)
      ctx.fillStyle = m.color
      ctx.fill()
      if (selected === m.id) {
        ctx.strokeStyle = "#f8fafc"
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(x, y, 8.5, 0, TWO_PI)
        ctx.stroke()
        ctx.lineWidth = 1
      }
      ctx.fillStyle = m.color
      ctx.font = "bold 11px ui-monospace, Menlo, monospace"
      ctx.fillText(m.id, x + 9, y - 8)
      ctx.font = "9px ui-monospace, Menlo, monospace"
      const fr = `y/y₀ = ${s >= 0 ? "+" : "−"}${Math.abs(s).toFixed(2)}`
      ctx.fillText(fr, x + 9, y + 4)
    }
  }, [selected])

  useEffect(() => {
    draw()
    const onResize = () => draw()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [draw])

  const phiFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): number => {
    const canvas = canvasRef.current
    if (!canvas) return 0
    const rect = canvas.getBoundingClientRect()
    const pw = rect.width - ML - MR
    const phi = ((e.clientX - rect.left - ML) / pw) * 360
    return Math.max(0, Math.min(360, phi))
  }

  const pushReadout = (force: boolean) => {
    const now = performance.now()
    if (!force && now - lastPushRef.current < READOUT_MS) return
    lastPushRef.current = now
    setReadout({ ...phiRef.current })
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const phi = phiFromEvent(e)
    const { phiP, phiQ } = phiRef.current
    const id: MarkerId = Math.abs(phi - phiP) <= Math.abs(phi - phiQ) ? "P" : "Q"
    setSelected(id)
    draggingRef.current = id
    e.currentTarget.setPointerCapture(e.pointerId)
    if (id === "P") phiRef.current.phiP = phi
    else phiRef.current.phiQ = phi
    draw()
    pushReadout(true)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const id = draggingRef.current
    if (!id) return
    const phi = phiFromEvent(e)
    if (id === "P") phiRef.current.phiP = phi
    else phiRef.current.phiQ = phi
    draw()
    pushReadout(false) // throttled — no setState at pointer-move rate
  }

  const onPointerUp = () => {
    draggingRef.current = null
    pushReadout(true)
  }

  const snapTo = (phi: number) => {
    if (selected === "P") phiRef.current.phiP = phi
    else phiRef.current.phiQ = phi
    draw()
    pushReadout(true)
  }

  // ---- worked lines (derived from throttled readout only)
  const phiSel = selected === "P" ? readout.phiP : readout.phiQ
  const sSel = Math.sin((phiSel * Math.PI) / 180)
  const frac = Math.abs(sSel)
  const refAngle = (Math.asin(Math.min(1, frac)) * 180) / Math.PI
  const name = fracName(sSel)
  const dphiDeg = Math.abs(readout.phiQ - readout.phiP)
  const dphiRad = (dphiDeg * Math.PI) / 180
  const dphiLam = dphiDeg / 360

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="mr-2 flex overflow-hidden rounded-md border border-slate-700">
          {(["P", "Q"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              className={`px-2.5 py-1 font-mono text-xs transition-colors ${
                selected === id
                  ? id === "P"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {id}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500">snap {selected} to:</span>
        {SNAPS.map((s) => (
          <button
            key={s.phi}
            type="button"
            onClick={() => snapTo(s.phi)}
            className="rounded-md border border-slate-700 bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-sky-500 hover:text-white"
          >
            {s.label}
          </button>
        ))}
        <span className="ml-auto hidden text-[11px] text-slate-600 sm:inline">
          drag P and Q along the curve
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="h-[260px] w-full cursor-crosshair touch-none rounded-lg"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 grid gap-2 text-[12px] leading-relaxed sm:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 font-mono">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            trig method — marker {selected}
          </p>
          <p className="mt-1 text-slate-200">
            y/y₀ = {sSel >= 0 ? "+" : "−"}
            {frac.toFixed(2)} → sin θ = {frac.toFixed(2)} → θ ={" "}
            <span className={selected === "P" ? "text-amber-300" : "text-sky-300"}>
              {refAngle.toFixed(1)}°
            </span>
          </p>
          <p className="mt-0.5 text-slate-500">
            {name
              ? `${selected} at ${name} → ${refAngle.toFixed(0)}°`
              : "no axis values needed — the fraction alone fixes the angle"}
            {" · "}actual position on axis: {phiSel.toFixed(0)}°
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 font-mono">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">phase difference P ↔ Q</p>
          <p className="mt-1 text-slate-200">
            Δφ = |φ_Q − φ_P| = <span className="text-sky-300">{dphiDeg.toFixed(0)}°</span> ={" "}
            {dphiRad.toFixed(2)} rad
          </p>
          <p className="mt-0.5 text-slate-500">
            separation = {dphiLam.toFixed(3)} λ{" "}
            {Math.abs(dphiDeg - 180) < 2
              ? "→ antiphase"
              : dphiDeg < 2 || Math.abs(dphiDeg - 360) < 2
                ? "→ in phase"
                : ""}
          </p>
        </div>
      </div>
    </div>
  )
}
