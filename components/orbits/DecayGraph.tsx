"use client"

import { useEffect, useRef } from "react"
import { OrbitSim, R_DECAY_START, R_EARTH, R_REENTRY, orbitalSpeed } from "./physics"

const PAD_L = 46
const PAD_R = 48
const PAD_T = 12
const PAD_B = 22

const V_START = orbitalSpeed(R_DECAY_START)
const V_END = orbitalSpeed(R_REENTRY)
const V_PAD = (V_END - V_START) * 0.14
const V_LO = V_START - V_PAD
const V_HI = V_END + V_PAD

const H_START = R_DECAY_START - R_EARTH
const H_END = R_REENTRY - R_EARTH
const H_PAD = (H_START - H_END) * 0.14
const H_LO = H_END - H_PAD
const H_HI = H_START + H_PAD

/**
 * Raw 2D canvas with its own rAF loop reading the sim's decay history arrays —
 * v climbs on the left axis while altitude falls on the right, no React renders.
 */
export default function DecayGraph({ sim, height = "h-48" }: { sim: OrbitSim; height?: string }) {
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

      const plotW = w - PAD_L - PAD_R
      const plotH = h - PAD_T - PAD_B

      const tMax = Math.max(sim.tDecay, 3600)
      const useDays = tMax >= 1.5 * 86400
      const unit = useDays ? 86400 : 3600

      const X = (t: number) => PAD_L + (t / tMax) * plotW
      const Yv = (v: number) => PAD_T + (1 - (v - V_LO) / (V_HI - V_LO)) * plotH
      const Yh = (a: number) => PAD_T + (1 - (a - H_LO) / (H_HI - H_LO)) * plotH

      ctx.lineWidth = 1
      ctx.font = "9px ui-monospace, monospace"

      // ── left axis: v ─────────────────────────────────────────────────────
      ctx.textAlign = "right"
      ctx.textBaseline = "middle"
      for (let k = 0; k <= 4; k++) {
        const v = V_LO + (k / 4) * (V_HI - V_LO)
        const yy = Yv(v)
        ctx.strokeStyle = "#1e293b"
        ctx.beginPath()
        ctx.moveTo(PAD_L, yy)
        ctx.lineTo(w - PAD_R, yy)
        ctx.stroke()
        ctx.fillStyle = "#22d3ee"
        ctx.fillText(v.toFixed(0), PAD_L - 5, yy)
      }

      // ── right axis: altitude ─────────────────────────────────────────────
      ctx.textAlign = "left"
      ctx.fillStyle = "#a78bfa"
      for (let k = 0; k <= 4; k++) {
        const a = H_LO + (k / 4) * (H_HI - H_LO)
        ctx.fillText((a / 1000).toFixed(0), w - PAD_R + 5, Yh(a))
      }

      // ── time ticks ───────────────────────────────────────────────────────
      ctx.textAlign = "center"
      ctx.textBaseline = "top"
      ctx.fillStyle = "#64748b"
      for (let k = 0; k <= 4; k++) {
        const t = (k / 4) * tMax
        const xx = X(t)
        ctx.strokeStyle = "#1e293b"
        ctx.beginPath()
        ctx.moveTo(xx, PAD_T)
        ctx.lineTo(xx, PAD_T + plotH)
        ctx.stroke()
        ctx.fillText((t / unit).toFixed(unit === 86400 ? 2 : 1), xx, PAD_T + plotH + 5)
      }

      // ── the speed it started with, for comparison ────────────────────────
      ctx.strokeStyle = "#475569"
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(PAD_L, Yv(V_START))
      ctx.lineTo(w - PAD_R, Yv(V_START))
      ctx.stroke()
      ctx.setLineDash([])

      // ── traces ───────────────────────────────────────────────────────────
      const n = sim.decayCount
      if (n >= 2) {
        ctx.lineWidth = 1.8
        ctx.strokeStyle = "#a78bfa"
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const xx = X(sim.decayT[i])
          const yy = Yh(sim.decayR[i] - R_EARTH)
          if (i === 0) ctx.moveTo(xx, yy)
          else ctx.lineTo(xx, yy)
        }
        ctx.stroke()

        ctx.strokeStyle = "#22d3ee"
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const xx = X(sim.decayT[i])
          const yy = Yv(sim.decayV[i])
          if (i === 0) ctx.moveTo(xx, yy)
          else ctx.lineTo(xx, yy)
        }
        ctx.stroke()
      }

      // ── live head ────────────────────────────────────────────────────────
      const xNow = X(sim.tDecay)
      ctx.fillStyle = "#67e8f9"
      ctx.beginPath()
      ctx.arc(xNow, Yv(orbitalSpeed(sim.rDecay)), 3.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#c4b5fd"
      ctx.beginPath()
      ctx.arc(xNow, Yh(sim.rDecay - R_EARTH), 3.2, 0, Math.PI * 2)
      ctx.fill()

      // ── labels ───────────────────────────────────────────────────────────
      ctx.font = "9px ui-monospace, monospace"
      ctx.textAlign = "left"
      ctx.textBaseline = "top"
      ctx.fillStyle = "#22d3ee"
      ctx.fillText("v / m s⁻¹  ↑", PAD_L + 2, PAD_T + 1)
      ctx.textAlign = "right"
      ctx.fillStyle = "#a78bfa"
      ctx.fillText("↓  altitude / km", w - PAD_R - 2, PAD_T + 1)
      ctx.fillStyle = "#64748b"
      ctx.textAlign = "right"
      ctx.textBaseline = "top"
      ctx.fillText(useDays ? "t / days" : "t / hours", w - PAD_R, PAD_T + plotH + 5)

      if (n < 2) {
        ctx.fillStyle = "#94a3b8"
        ctx.font = "11px ui-sans-serif, system-ui, sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("waiting for the orbit to decay", PAD_L + plotW / 2, PAD_T + plotH * 0.4)
      }
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [sim])

  return <canvas ref={canvasRef} className={`${height} w-full`} />
}
