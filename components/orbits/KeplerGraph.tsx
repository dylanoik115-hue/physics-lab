"use client"

import { useEffect, useRef } from "react"
import {
  GM,
  KEPLER_K,
  R_MAX,
  R_MIN,
  fitGradient,
  fitLogSlope,
  orbitalPeriod,
  type KeplerPoint,
} from "./physics"

export type KeplerView = { pts: KeplerPoint[]; r: number; logMode: boolean }

const PAD_L = 48
const PAD_R = 14
const PAD_T = 12
const PAD_B = 24

const X3_MAX = R_MAX ** 3 // m³
const Y2_MAX = KEPLER_K * X3_MAX // s² — the theory line hits the top-right corner

const LX_MIN = Math.log10(R_MIN) - 0.08
const LX_MAX = Math.log10(R_MAX) + 0.08
const LY_MIN = Math.log10(orbitalPeriod(R_MIN)) - 0.12
const LY_MAX = Math.log10(orbitalPeriod(R_MAX)) + 0.12
/** log₁₀T = (3/2)log₁₀r + log₁₀(2π/√GM) */
const LOG_C = Math.log10((2 * Math.PI) / Math.sqrt(GM))

/**
 * Raw 2D canvas with its own rAF loop reading a mutable view object through a
 * ref — the r slider can be dragged at full rate with zero React renders here.
 */
export default function KeplerGraph({
  view,
  height = "h-56",
}: {
  view: { current: KeplerView }
  height?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let raf = 0

    const draw = () => {
      raf = requestAnimationFrame(draw)
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (w === 0 || h === 0) return
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const { pts, r, logMode } = view.current
      const plotW = w - PAD_L - PAD_R
      const plotH = h - PAD_T - PAD_B

      const X = (v: number) =>
        logMode
          ? PAD_L + ((v - LX_MIN) / (LX_MAX - LX_MIN)) * plotW
          : PAD_L + (v / X3_MAX) * plotW
      const Y = (v: number) =>
        logMode
          ? PAD_T + (1 - (v - LY_MIN) / (LY_MAX - LY_MIN)) * plotH
          : PAD_T + (1 - v / Y2_MAX) * plotH

      ctx.lineWidth = 1
      ctx.strokeStyle = "#1e293b"
      ctx.font = "9px ui-monospace, monospace"
      ctx.fillStyle = "#64748b"

      // ── axes + ticks ───────────────────────────────────────────────────
      if (logMode) {
        ctx.textAlign = "center"
        ctx.textBaseline = "top"
        for (let t = 6.9; t <= 7.9; t += 0.2) {
          const xx = X(t)
          if (xx < PAD_L - 1 || xx > w - PAD_R + 1) continue
          ctx.beginPath()
          ctx.moveTo(xx, PAD_T)
          ctx.lineTo(xx, PAD_T + plotH)
          ctx.stroke()
          ctx.fillText(t.toFixed(1), xx, PAD_T + plotH + 5)
        }
        ctx.textAlign = "right"
        ctx.textBaseline = "middle"
        for (let t = 3.8; t <= 5.2; t += 0.2) {
          const yy = Y(t)
          if (yy < PAD_T - 1 || yy > PAD_T + plotH + 1) continue
          ctx.beginPath()
          ctx.moveTo(PAD_L, yy)
          ctx.lineTo(w - PAD_R, yy)
          ctx.stroke()
          ctx.fillText(t.toFixed(1), PAD_L - 5, yy)
        }
        ctx.textAlign = "left"
        ctx.textBaseline = "top"
        ctx.fillStyle = "#64748b"
        ctx.fillText("log₁₀(T / s)", PAD_L + 2, PAD_T + 1)
        ctx.textAlign = "right"
        ctx.fillText("log₁₀(r / m)", w - PAD_R, PAD_T + plotH + 5)
      } else {
        ctx.textAlign = "center"
        ctx.textBaseline = "top"
        for (let k = 0; k <= 5; k++) {
          const v = (k / 5) * X3_MAX
          const xx = X(v)
          ctx.beginPath()
          ctx.moveTo(xx, PAD_T)
          ctx.lineTo(xx, PAD_T + plotH)
          ctx.stroke()
          ctx.fillText((v / 1e23).toFixed(1), xx, PAD_T + plotH + 5)
        }
        ctx.textAlign = "right"
        ctx.textBaseline = "middle"
        for (let k = 0; k <= 5; k++) {
          const v = (k / 5) * Y2_MAX
          const yy = Y(v)
          ctx.beginPath()
          ctx.moveTo(PAD_L, yy)
          ctx.lineTo(w - PAD_R, yy)
          ctx.stroke()
          ctx.fillText((v / 1e10).toFixed(1), PAD_L - 5, yy)
        }
        ctx.textAlign = "left"
        ctx.textBaseline = "top"
        ctx.fillStyle = "#64748b"
        ctx.fillText("T² / 10¹⁰ s²", PAD_L + 2, PAD_T + 1)
        ctx.textAlign = "right"
        ctx.fillText("r³ / 10²³ m³", w - PAD_R, PAD_T + plotH + 5)
      }

      // ── theory line ────────────────────────────────────────────────────
      ctx.strokeStyle = "#a78bfa"
      ctx.lineWidth = 1.6
      ctx.beginPath()
      if (logMode) {
        ctx.moveTo(X(LX_MIN), Y(1.5 * LX_MIN + LOG_C))
        ctx.lineTo(X(LX_MAX), Y(1.5 * LX_MAX + LOG_C))
      } else {
        ctx.moveTo(X(0), Y(0))
        ctx.lineTo(X(X3_MAX), Y(Y2_MAX))
      }
      ctx.stroke()

      ctx.fillStyle = "#a78bfa"
      ctx.font = "10px ui-monospace, monospace"
      ctx.textAlign = "left"
      ctx.textBaseline = "bottom"
      if (logMode) {
        const xm = LX_MIN + (LX_MAX - LX_MIN) * 0.52
        ctx.fillText("slope = 3/2", X(xm) + 6, Y(1.5 * xm + LOG_C) + 22)
        ctx.fillText("theory: T ∝ r³ᐟ²", X(LX_MIN) + 6, Y(1.5 * LX_MIN + LOG_C) - 6)
      } else {
        ctx.fillText("gradient = 4π²/GM", X(X3_MAX * 0.42) + 6, Y(Y2_MAX * 0.42) + 26)
      }

      // ── best-fit through the dropped points ────────────────────────────
      if (pts.length >= 2) {
        ctx.strokeStyle = "#34d399"
        ctx.lineWidth = 1.4
        ctx.setLineDash([5, 4])
        ctx.beginPath()
        if (logMode) {
          const m = fitLogSlope(pts)
          if (m !== null) {
            let sx = 0
            let sy = 0
            for (const p of pts) {
              sx += Math.log10(p.r)
              sy += Math.log10(p.T)
            }
            const mx = sx / pts.length
            const my = sy / pts.length
            ctx.moveTo(X(LX_MIN), Y(my + m * (LX_MIN - mx)))
            ctx.lineTo(X(LX_MAX), Y(my + m * (LX_MAX - mx)))
          }
        } else {
          const g = fitGradient(pts)
          if (g !== null) {
            ctx.moveTo(X(0), Y(0))
            ctx.lineTo(X(X3_MAX), Y(g * X3_MAX))
          }
        }
        ctx.stroke()
        ctx.setLineDash([])
      }

      // ── the points the student dropped ─────────────────────────────────
      ctx.fillStyle = "#22d3ee"
      for (const p of pts) {
        const xx = logMode ? X(Math.log10(p.r)) : X(p.r ** 3)
        const yy = logMode ? Y(Math.log10(p.T)) : Y(p.T ** 2)
        ctx.beginPath()
        ctx.arc(xx, yy, 3, 0, Math.PI * 2)
        ctx.fill()
      }

      // ── live marker for the current radius ─────────────────────────────
      const T = orbitalPeriod(r)
      const mx = logMode ? X(Math.log10(r)) : X(r ** 3)
      const my = logMode ? Y(Math.log10(T)) : Y(T ** 2)
      ctx.strokeStyle = "#475569"
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(mx, PAD_T + plotH)
      ctx.lineTo(mx, my)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2)
      ctx.strokeStyle = "#67e8f9"
      ctx.lineWidth = 2
      ctx.stroke()

      if (pts.length < 2) {
        ctx.fillStyle = "#94a3b8"
        ctx.font = "11px ui-sans-serif, system-ui, sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("drag r to drop points", PAD_L + plotW / 2, PAD_T + plotH * 0.32)
      }
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [view])

  return <canvas ref={canvasRef} className={`${height} w-full`} />
}
