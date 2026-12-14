"use client";

import { useEffect, useRef, useState } from "react";
import {
  A_AT_R0,
  DAMP_A0,
  DAMP_F,
  DAMP_M,
  DAMP_T,
  DAMP_WINDOW,
  dampedY,
  deltaEJ,
  fmtE,
  fmtI,
  peakAmpMm,
  spreadAmpMm,
  spreadIntensity,
  spreadPowerW,
  R0,
} from "./physics";
import { Card, SliderRow, Stat } from "./ui";

const R_MAX = 10;
/** drawn wave parameters for the spreading snapshot (visual scale only) */
const SPREAD_LAMBDA = 1.5; // m
const SPREAD_FREQ = 0.8; // Hz

function setupCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

export default function SpreadDampStation() {
  const [probeR, setProbeR] = useState(2.0);
  const [gamma, setGamma] = useState(0.2);
  const [p1, setP1] = useState(1);
  const [p2, setP2] = useState(5);

  const probeRef = useRef(probeR);
  const gammaRef = useRef(gamma);
  const p1Ref = useRef(p1);
  const p2Ref = useRef(p2);
  probeRef.current = probeR;
  gammaRef.current = gamma;
  p1Ref.current = p1;
  p2Ref.current = p2;

  const leftCanvas = useRef<HTMLCanvasElement | null>(null);
  const rightCanvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const lc = leftCanvas.current;
    const rc = rightCanvas.current;
    if (!lc || !rc) return;
    const lctx = lc.getContext("2d");
    const rctx = rc.getContext("2d");
    if (!lctx || !rctx) return;

    let raf = 0;
    let last = performance.now();
    let t = 0;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;

      /* ---------- LEFT: y–x snapshot, envelope ∝ 1/r ---------- */
      {
        const { w, h } = setupCanvas(lc, lctx);
        lctx.clearRect(0, 0, w, h);
        const x0 = 34;
        const plotW = w - x0 - 8;
        const midY = h / 2;
        const rToX = (r: number) => x0 + ((r - R0) / (R_MAX - R0)) * plotW;
        const ampPx = 52; // A(r0) in px
        const k = (2 * Math.PI) / SPREAD_LAMBDA;
        const om = 2 * Math.PI * SPREAD_FREQ;

        // envelope ±A0·r0/r (dashed)
        lctx.strokeStyle = "#475569";
        lctx.setLineDash([4, 4]);
        for (const sgn of [1, -1]) {
          lctx.beginPath();
          for (let r = R0; r <= R_MAX; r += 0.05) {
            const y = midY - sgn * ampPx * (R0 / r);
            if (r === R0) lctx.moveTo(rToX(r), y);
            else lctx.lineTo(rToX(r), y);
          }
          lctx.stroke();
        }
        lctx.setLineDash([]);

        // wave y(r,t) = A0·(r0/r)·sin(kr − ωt)
        lctx.strokeStyle = "#34d399";
        lctx.lineWidth = 2;
        lctx.beginPath();
        for (let r = R0; r <= R_MAX; r += 0.02) {
          const y =
            midY - ampPx * (R0 / r) * Math.sin(k * (r - R0) - om * t);
          if (r === R0) lctx.moveTo(rToX(r), y);
          else lctx.lineTo(rToX(r), y);
        }
        lctx.stroke();

        // axis
        lctx.strokeStyle = "#1e293b";
        lctx.beginPath();
        lctx.moveTo(x0, midY);
        lctx.lineTo(x0 + plotW, midY);
        lctx.stroke();

        // probe marker
        const pr = probeRef.current;
        const px = rToX(pr);
        lctx.strokeStyle = "#fbbf24";
        lctx.beginPath();
        lctx.moveTo(px, 8);
        lctx.lineTo(px, h - 8);
        lctx.stroke();
        const py =
          midY - ampPx * (R0 / pr) * Math.sin(k * (pr - R0) - om * t);
        lctx.fillStyle = "#fbbf24";
        lctx.beginPath();
        lctx.arc(px, py, 4.5, 0, Math.PI * 2);
        lctx.fill();

        lctx.fillStyle = "#64748b";
        lctx.font = "10px monospace";
        lctx.fillText("y", x0 - 14, 12);
        lctx.fillText("r (m)", w - 42, midY - 6);
        lctx.fillStyle = "#34d399";
        lctx.fillText("A ∝ 1/r  — SPREADING (energy NOT lost)", x0 + 4, 12);
      }

      /* ---------- RIGHT: y–t of one damped particle ---------- */
      {
        const { w, h } = setupCanvas(rc, rctx);
        rctx.clearRect(0, 0, w, h);
        const x0 = 34;
        const plotW = w - x0 - 8;
        const midY = h / 2;
        const g = gammaRef.current;
        const tToX = (tt: number) => x0 + (tt / DAMP_WINDOW) * plotW;
        const yScale = (h / 2 - 12) / DAMP_A0;

        // envelope ±A0·e^(−γt)
        rctx.strokeStyle = "#475569";
        rctx.setLineDash([4, 4]);
        for (const sgn of [1, -1]) {
          rctx.beginPath();
          for (let tt = 0; tt <= DAMP_WINDOW; tt += 0.05) {
            const y = midY - sgn * DAMP_A0 * Math.exp(-g * tt) * yScale;
            if (tt === 0) rctx.moveTo(tToX(tt), y);
            else rctx.lineTo(tToX(tt), y);
          }
          rctx.stroke();
        }
        rctx.setLineDash([]);

        // trace
        rctx.strokeStyle = "#fb7185";
        rctx.lineWidth = 2;
        rctx.beginPath();
        for (let tt = 0; tt <= DAMP_WINDOW; tt += 0.01) {
          const y = midY - dampedY(tt, g) * yScale;
          if (tt === 0) rctx.moveTo(tToX(tt), y);
          else rctx.lineTo(tToX(tt), y);
        }
        rctx.stroke();

        rctx.strokeStyle = "#1e293b";
        rctx.beginPath();
        rctx.moveTo(x0, midY);
        rctx.lineTo(x0 + plotW, midY);
        rctx.stroke();

        // peak markers at t = n·T; picked two highlighted
        const n1 = Math.min(p1Ref.current, p2Ref.current);
        const n2 = Math.max(p1Ref.current, p2Ref.current);
        for (let n = 0; n < DAMP_WINDOW / DAMP_T; n++) {
          const tt = n * DAMP_T;
          const y = midY - peakAmpMm(g, n) * yScale;
          const picked = n === n1 || n === n2;
          rctx.fillStyle = picked
            ? n === n1
              ? "#34d399"
              : "#fbbf24"
            : "#334155";
          rctx.beginPath();
          rctx.arc(tToX(tt), y - 5, picked ? 4.5 : 2.5, 0, Math.PI * 2);
          rctx.fill();
        }

        // sweeping "now" dot — the particle really moving
        const tNow = t % DAMP_WINDOW;
        rctx.fillStyle = "#f8fafc";
        rctx.beginPath();
        rctx.arc(tToX(tNow), midY - dampedY(tNow, g) * yScale, 4, 0, Math.PI * 2);
        rctx.fill();

        rctx.fillStyle = "#64748b";
        rctx.font = "10px monospace";
        rctx.fillText("y", x0 - 14, 12);
        rctx.fillText("t (s)", w - 42, midY - 6);
        rctx.fillStyle = "#fb7185";
        rctx.fillText("y = A₀e^(−γt)cos ωt — DAMPING (energy IS lost)", x0 + 4, 12);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const n1 = Math.min(p1, p2);
  const n2 = Math.max(p1, p2);
  const dE = deltaEJ(gamma, n1, n2);
  const iProbe = spreadIntensity(probeR);
  const pProbe = spreadPowerW(probeR);

  return (
    <Card title="Station 3 — Spreading vs Damping" badge="two opposite stories">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* -------- spreading column -------- */}
        <div>
          <canvas ref={leftCanvas} className="h-[200px] w-full rounded-lg border border-slate-800 bg-[#0b0f17]" />
          <div className="mt-3">
            <SliderRow
              label="probe radius r"
              value={probeR}
              min={R0}
              max={R_MAX}
              step={0.1}
              display={`${probeR.toFixed(1)} m`}
              onChange={setProbeR}
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat
              label="A(r) = A₀r₀/r"
              value={`${spreadAmpMm(probeR).toFixed(1)} mm`}
              tone="emerald"
            />
            <Stat
              label="I(r) ∝ 1/r²"
              value={fmtI(iProbe)}
              tone="emerald"
            />
            <Stat
              label="P = I·4πr²"
              value={`${pProbe.toFixed(3)} W`}
              sub="constant — drag r, it never moves"
              tone="amber"
            />
          </div>
          <details className="mt-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-emerald-300 hover:text-emerald-200">
              ⓘ exam phrasing
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
            The source&apos;s power is spread over wavefronts of increasing area
            4πr², so intensity falls as 1/r² and, since I ∝ A², amplitude falls
            as 1/r. <span className="text-slate-100">No energy is lost</span> —
            it is only spread more thinly; total power through every wavefront
            stays constant (A here = {A_AT_R0} mm at r₀ = {R0} m).
            </p>
          </details>
        </div>

        {/* -------- damping column -------- */}
        <div>
          <canvas ref={rightCanvas} className="h-[200px] w-full rounded-lg border border-slate-800 bg-[#0b0f17]" />
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <SliderRow
              label="damping γ"
              value={gamma}
              min={0.05}
              max={0.6}
              step={0.01}
              display={`${gamma.toFixed(2)} s⁻¹`}
              onChange={setGamma}
            />
            <SliderRow
              label="peak ① (green)"
              value={p1}
              min={0}
              max={11}
              step={1}
              display={`n = ${p1}`}
              onChange={setP1}
            />
            <SliderRow
              label="peak ② (amber)"
              value={p2}
              min={0}
              max={11}
              step={1}
              display={`n = ${p2}`}
              onChange={setP2}
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat
              label={`y₀₁ at peak ${n1}`}
              value={`${peakAmpMm(gamma, n1).toFixed(1)} mm`}
              tone="emerald"
            />
            <Stat
              label={`y₀₂ at peak ${n2}`}
              value={`${peakAmpMm(gamma, n2).toFixed(1)} mm`}
              tone="amber"
            />
            <Stat
              label="ΔE = ½mω²(y₀₁²−y₀₂²)"
              value={fmtE(dE)}
              sub={`m = ${(DAMP_M * 1e3).toFixed(0)} g, f = ${DAMP_F.toFixed(1)} Hz`}
              tone="rose"
            />
          </div>
          <details className="mt-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-rose-300 hover:text-rose-200">
              ⓘ exam phrasing
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              The particle does work against resistive forces, so oscillation
              energy <span className="text-slate-100">is progressively lost</span>{" "}
              as thermal energy; amplitude decays exponentially with time. Energy
              lost between two peaks = ½mω²(y₀₁² − y₀₂²).
            </p>
          </details>
        </div>
      </div>
    </Card>
  );
}
