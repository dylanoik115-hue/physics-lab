"use client";

import { useEffect, useRef, useState } from "react";
import {
  fmtE,
  fmtI,
  intensityWm2,
  particleEnergyJ,
  RHO,
  V_MEDIUM,
} from "./physics";
import { Btn, Card, SliderRow, Stat } from "./ui";

const A_MIN = 0.2;
const A_MAX = 4.0;
const F_MIN = 0.5;
const F_MAX = 4.0;

/** ring buffer for the source-particle y–t strip */
const RING = 300;
const SAMPLE_DT = 1 / 50;

interface Snapshot {
  a: number;
  f: number;
  i: number;
}

const I_LOG_MIN = Math.log10(intensityWm2(F_MIN, A_MIN));
const I_LOG_MAX = Math.log10(intensityWm2(F_MAX, A_MAX));

export default function IntensityStation() {
  const [a, setA] = useState(1.0);
  const [f, setF] = useState(1.0);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [warn, setWarn] = useState<string | null>(null);

  const aRef = useRef(a);
  const fRef = useRef(f);
  aRef.current = a;
  fRef.current = f;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);
  const ringRef = useRef<Float32Array>(new Float32Array(RING));
  const ringIdx = useRef(0);
  const sampleAcc = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const av = aRef.current;
      const fv = fRef.current;
      const w0 = 2 * Math.PI * fv;
      // phase accumulator → frequency slider changes stay continuous
      phaseRef.current += w0 * dt;

      // fixed-dt resampling of the source particle into the ring buffer
      sampleAcc.current += dt;
      while (sampleAcc.current >= SAMPLE_DT) {
        sampleAcc.current -= SAMPLE_DT;
        ringRef.current[ringIdx.current] = av * Math.sin(phaseRef.current);
        ringIdx.current = (ringIdx.current + 1) % RING;
      }

      const { w, h } = resize();
      ctx.clearRect(0, 0, w, h);

      const barW = 54;
      const waveW = w - barW - 16;
      const waveH = h * 0.62;
      const midY = waveH / 2;
      const pxPerMm = Math.min(26, (waveH / 2 - 6) / A_MAX);

      // ---- travelling wave leaving the source ----
      // drawn medium speed fixed at 120 px/s → λ_px = 120/f (λ shrinks as f rises)
      const vPx = 120;
      const kPx = w0 / vPx;
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= waveW; x += 2) {
        const y = midY - av * pxPerMm * Math.sin(phaseRef.current - kPx * x);
        if (x === 0) ctx.moveTo(12 + x, y);
        else ctx.lineTo(12 + x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(12, midY);
      ctx.lineTo(12 + waveW, midY);
      ctx.stroke();

      // source particle
      const ySrc = midY - av * pxPerMm * Math.sin(phaseRef.current);
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(12, ySrc, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.font = "10px monospace";
      ctx.fillText("source particle (SHM)", 22, 12);

      // ---- ring-buffer y–t strip of the source particle ----
      const stripTop = waveH + 8;
      const stripH = h - stripTop - 4;
      const stripMid = stripTop + stripH / 2;
      const yScale = (stripH / 2 - 3) / A_MAX;
      ctx.strokeStyle = "#0f766e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < RING; i++) {
        const idx = (ringIdx.current + i) % RING;
        const x = 12 + (i / (RING - 1)) * waveW;
        const y = stripMid - ringRef.current[idx] * yScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.fillText("y–t of source particle (ring buffer)", 22, stripTop + 10);

      // ---- log-scale intensity meter ----
      const iNow = intensityWm2(fv, av);
      const fill =
        (Math.log10(iNow) - I_LOG_MIN) / (I_LOG_MAX - I_LOG_MIN);
      const bx = w - barW;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(bx, 6, barW - 8, h - 12);
      const fh = Math.max(2, fill * (h - 16));
      const grad = ctx.createLinearGradient(0, h - 8, 0, h - 8 - fh);
      grad.addColorStop(0, "#065f46");
      grad.addColorStop(1, "#34d399");
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 2, h - 8 - fh, barW - 12, fh);
      ctx.strokeStyle = "#334155";
      ctx.strokeRect(bx, 6, barW - 8, h - 12);
      ctx.fillStyle = "#94a3b8";
      ctx.save();
      ctx.translate(bx + barW - 14, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillText("I  (log scale)", 0, 0);
      ctx.restore();

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const iNow = intensityWm2(f, a);
  const eNow = particleEnergyJ(f, a);

  const takeSnapshot = () => {
    setSnap({ a, f, i: iNow });
    setWarn(null);
  };

  const doubled = (which: "a" | "f" | "both") => {
    // snapshot BEFORE doubling so the ratio panel shows exactly the jump
    setSnap({ a, f, i: intensityWm2(f, a) });
    let clamped = false;
    if (which === "a" || which === "both") {
      const na = a * 2;
      if (na > A_MAX) clamped = true;
      setA(Math.min(na, A_MAX));
    }
    if (which === "f" || which === "both") {
      const nf = f * 2;
      if (nf > F_MAX) clamped = true;
      setF(Math.min(nf, F_MAX));
    }
    setWarn(
      clamped
        ? "hit slider max — drag A or f lower first, then press again for the clean ×4 / ×16"
        : null,
    );
  };

  const rA = snap ? a / snap.a : 1;
  const rF = snap ? f / snap.f : 1;
  const rI = snap ? iNow / snap.i : 1;

  return (
    <Card title="Station 2 — The Intensity Chain" badge="I ∝ f²A²">
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div>
          <canvas ref={canvasRef} className="h-[240px] w-full rounded-lg border border-slate-800 bg-[#0b0f17]" />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <SliderRow
              label="amplitude A"
              value={a}
              min={A_MIN}
              max={A_MAX}
              step={0.05}
              display={`${a.toFixed(2)} mm`}
              onChange={(v) => {
                setA(v);
                setWarn(null);
              }}
            />
            <SliderRow
              label="frequency f"
              value={f}
              min={F_MIN}
              max={F_MAX}
              step={0.05}
              display={`${f.toFixed(2)} Hz`}
              onChange={(v) => {
                setF(v);
                setWarn(null);
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Btn onClick={takeSnapshot}>Snapshot (A₁, f₁, I₁)</Btn>
            <Btn onClick={() => doubled("a")}>A ×2 → meter ×4</Btn>
            <Btn onClick={() => doubled("f")}>f ×2 → meter ×4</Btn>
            <Btn onClick={() => doubled("both")}>both ×2 → meter ×16</Btn>
          </div>
          {warn ? (
            <p className="mt-2 text-xs text-amber-400">{warn}</p>
          ) : null}
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-semibold text-slate-400 hover:text-emerald-300">
              ⓘ why the squares
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Every particle of the medium does SHM with energy{" "}
            <span className="font-mono text-slate-200">E = ½mω²y₀²</span>. ω =
            2πf and y₀ = A, so the energy each particle carries — and the rate
            the wave delivers it through unit area — scales as{" "}
            <span className="font-mono text-emerald-300">f²A²</span>. Meter
            computes the real thing:{" "}
            <span className="font-mono text-slate-200">I = ½ρvω²A²</span> with ρ
            = {RHO} kg/m³, v = {V_MEDIUM} m/s fixed.
            </p>
          </details>
        </div>

        <div className="flex flex-col gap-2">
          <Stat label="intensity I = ½ρvω²A²" value={fmtI(iNow)} />
          <Stat
            label="E per particle = ½mω²y₀² (m = 1.0 g)"
            value={fmtE(eNow)}
            tone="sky"
          />
          <div className="rounded-lg border border-emerald-900/70 bg-emerald-950/30 px-3 py-2">
            <div className="text-[11px] uppercase tracking-wide text-emerald-400">
              ratio panel {snap ? "" : "— take a snapshot"}
            </div>
            {snap ? (
              <div className="mt-1 space-y-1 font-mono text-sm text-slate-200">
                <div className="text-[11px] text-slate-400">
                  snapshot: A₁ = {snap.a.toFixed(2)} mm · f₁ ={" "}
                  {snap.f.toFixed(2)} Hz · I₁ = {fmtI(snap.i)}
                </div>
                <div>
                  (A₂/A₁)² = ({rA.toFixed(2)})² ={" "}
                  <span className="text-emerald-300">
                    {(rA * rA).toFixed(2)}
                  </span>
                </div>
                <div>
                  (f₂/f₁)² = ({rF.toFixed(2)})² ={" "}
                  <span className="text-emerald-300">
                    {(rF * rF).toFixed(2)}
                  </span>
                </div>
                <div className="border-t border-emerald-900/70 pt-1">
                  product ={" "}
                  <span className="text-emerald-300">
                    {(rA * rA * rF * rF).toFixed(2)}
                  </span>
                </div>
                <div>
                  meter I₂/I₁ ={" "}
                  <span className="text-amber-300">{rI.toFixed(2)}</span>{" "}
                  <span className="text-[11px] text-slate-500">
                    (always equal — that IS I ∝ f²A²)
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Snapshot, then drag — I₂/I₁ computes live.
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
