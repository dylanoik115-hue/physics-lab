"use client";

import { useEffect, useRef, useState } from "react";
import {
  TWO_PI,
  equalAmpFormula,
  fmt,
  inPi,
  measuredPeak,
  pathVerdict,
  phasorAmp,
  resultantPhase,
  y1At,
  y2At,
} from "./physics";
import { Btn, COL_A, COL_B, COL_R, Card, Note, SliderRow, Stat, prepCanvas } from "./ui";

interface View {
  A1: number;
  A2: number;
  dphi: number;
}

const CYCLES = 2; // wavelengths shown across the graph

function drawWaves(canvas: HTMLCanvasElement, v: View) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const padL = 8;
  const padR = 8;
  const padT = 16;
  const padB = 16;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const mid = padT + plotH / 2;
  const yMax = Math.max(1e-6, v.A1 + v.A2);
  const X = (u: number) => padL + (u / CYCLES) * plotW;
  const Y = (y: number) => mid - (y / yMax) * (plotH / 2);

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.lineWidth = 1;

  // λ gridlines
  ctx.strokeStyle = "rgba(148,163,184,0.10)";
  for (let u = 0; u <= CYCLES + 1e-9; u += 0.25) {
    const px = X(u);
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + plotH);
    ctx.stroke();
  }
  ctx.fillStyle = "#475569";
  for (const u of [0, 0.5, 1, 1.5, 2]) {
    const label = u === 0 ? "0" : u === 1 ? "λ" : `${u}λ`;
    ctx.fillText(label, X(u) + 2, h - 4);
  }

  // zero line
  ctx.strokeStyle = "rgba(148,163,184,0.30)";
  ctx.beginPath();
  ctx.moveTo(padL, mid);
  ctx.lineTo(w - padR, mid);
  ctx.stroke();

  const trace = (f: (u: number) => number, colour: string, width: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const N = 480;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * CYCLES;
      const px = X(u);
      const py = Y(f(u));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  };

  trace((u) => y1At(u, v.A1), COL_A, 1.3, 0.5);
  trace((u) => y2At(u, v.A2, v.dphi), COL_B, 1.3, 0.5);

  // measured envelope of the SUM — scanned, not assumed
  const R = measuredPeak(v.A1, v.A2, v.dphi, 2001);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(232,121,249,0.55)";
  for (const s of [1, -1]) {
    const py = Y(s * R);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  trace((u) => y1At(u, v.A1) + y2At(u, v.A2, v.dphi), COL_R, 2.2, 1);

  ctx.font = "10px ui-monospace, Menlo, monospace";
  ctx.fillStyle = COL_A;
  ctx.fillText("y₁", padL + 2, 11);
  ctx.fillStyle = COL_B;
  ctx.fillText("y₂", padL + 20, 11);
  ctx.fillStyle = COL_R;
  ctx.fillText("y₁ + y₂", padL + 38, 11);
  ctx.fillStyle = "#64748b";
  const rt = `measured peak = ${fmt(R, 3)} m`;
  ctx.fillText(rt, w - padR - ctx.measureText(rt).width, 11);
}

function drawPhasors(canvas: HTMLCanvasElement, v: View) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const cx = w * 0.28;
  const cy = h / 2;
  const span = Math.max(1e-6, v.A1 + v.A2);
  const s = (Math.min(w * 0.62, h * 0.42) / span) * 0.95;

  const arrow = (x0: number, y0: number, dx: number, dy: number, colour: string, wid: number) => {
    const x1 = x0 + dx;
    const y1 = y0 + dy;
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = wid;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    const ang = Math.atan2(dy, dx);
    const hl = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - hl * Math.cos(ang - 0.4), y1 - hl * Math.sin(ang - 0.4));
    ctx.lineTo(x1 - hl * Math.cos(ang + 0.4), y1 - hl * Math.sin(ang + 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1;
  };

  const a1x = v.A1 * s;
  const a2x = v.A2 * Math.cos(v.dphi) * s;
  const a2y = -v.A2 * Math.sin(v.dphi) * s;

  arrow(cx, cy, a1x, 0, COL_A, 2);
  arrow(cx + a1x, cy, a2x, a2y, COL_B, 2);
  arrow(cx, cy, a1x + a2x, a2y, COL_R, 2.6);

  const R = phasorAmp(v.A1, v.A2, v.dphi);
  ctx.font = "10px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.fillText("phasors", 6, 12);
  ctx.fillStyle = COL_R;
  ctx.fillText(`R = ${fmt(R, 3)} m`, 6, h - 6);
  ctx.fillStyle = "#64748b";
  ctx.fillText(
    `∠ ${fmt(resultantPhase(v.A1, v.A2, v.dphi) / Math.PI, 2)}π`,
    w - 52,
    h - 6,
  );
}

export default function SineStation() {
  const [A1, setA1] = useState(0.3);
  const [A2, setA2] = useState(0.3);
  const [dphi, setDphi] = useState(0);

  const view = useRef<View>({ A1, A2, dphi });
  view.current.A1 = A1;
  view.current.A2 = A2;
  view.current.dphi = dphi;

  const waveRef = useRef<HTMLCanvasElement | null>(null);
  const phasorRef = useRef<HTMLCanvasElement | null>(null);

  // own rAF: redraws from a mutable ref, so dragging a slider never fights React
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (waveRef.current) drawWaves(waveRef.current, view.current);
      if (phasorRef.current) drawPhasors(phasorRef.current, view.current);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const measured = measuredPeak(A1, A2, dphi);
  const general = phasorAmp(A1, A2, dphi);
  const equalAmp = equalAmpFormula((A1 + A2) / 2, dphi);
  const ampsEqual = Math.abs(A1 - A2) < 1e-9;
  const agreeGeneral = Math.abs(measured - general) < 1e-3;
  const agreeEqual = ampsEqual && Math.abs(measured - equalAmp) < 1e-3;

  const dxOverLam = dphi / TWO_PI;
  const verdict = pathVerdict(dxOverLam);
  const nOrder = Math.round(dxOverLam);
  const nDest = Math.floor(dxOverLam);

  const verdictBox =
    verdict === "constructive"
      ? {
          cls: "border-fuchsia-500/60 bg-fuchsia-500/15 text-fuchsia-200",
          text: `CONSTRUCTIVE — Δx = ${nOrder}λ = nλ`,
        }
      : verdict === "destructive"
        ? {
            cls: "border-rose-500/60 bg-rose-500/15 text-rose-200",
            text: `DESTRUCTIVE — Δx = ${nDest + 0.5}λ = (n + ½)λ`,
          }
        : {
            cls: "border-slate-600 bg-slate-800/60 text-slate-300",
            text: "PARTIAL — neither nλ nor (n + ½)λ",
          };

  return (
    <Card title="Station 2 — Two sine waves, same frequency" badge="R = 2A cos(Δφ/2)">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <canvas ref={waveRef} className="block h-[210px] w-full rounded-lg border border-slate-800" />
        <canvas
          ref={phasorRef}
          className="block h-[210px] w-full rounded-lg border border-slate-800"
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <SliderRow
            label={<span style={{ color: COL_A }}>amplitude A₁</span>}
            value={A1}
            min={0}
            max={0.5}
            step={0.01}
            display={`${fmt(A1)} m`}
            onChange={setA1}
          />
          <SliderRow
            label={<span style={{ color: COL_B }}>amplitude A₂</span>}
            value={A2}
            min={0}
            max={0.5}
            step={0.01}
            display={`${fmt(A2)} m`}
            onChange={setA2}
          />
          <SliderRow
            label="phase difference Δφ"
            value={dphi}
            min={0}
            max={TWO_PI}
            step={0.005}
            display={`${fmt(dphi, 3)} rad = ${inPi(dphi)}`}
            onChange={setDphi}
          />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => setDphi(0)} active={Math.abs(dphi) < 1e-9}>
              Δφ = 0
            </Btn>
            <Btn
              onClick={() => setDphi(Math.PI / 2)}
              active={Math.abs(dphi - Math.PI / 2) < 1e-9}
            >
              Δφ = π/2
            </Btn>
            <Btn onClick={() => setDphi(Math.PI)} active={Math.abs(dphi - Math.PI) < 1e-9}>
              Δφ = π
            </Btn>
            <Btn onClick={() => setDphi(TWO_PI)} active={Math.abs(dphi - TWO_PI) < 1e-9}>
              Δφ = 2π
            </Btn>
            <Btn onClick={() => setA2(A1)} tone="slate">
              set A₂ = A₁
            </Btn>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
          <Stat
            label="measured peak of y₁+y₂"
            value={`${fmt(measured, 3)} m`}
            sub="brute-force scan of the summed wave"
            tone="fuchsia"
          />
          <Stat
            label="2A cos(Δφ/2)"
            value={ampsEqual ? `${fmt(equalAmp, 3)} m` : "n/a"}
            sub={
              ampsEqual
                ? agreeEqual
                  ? "✓ agrees with the scan"
                  : "…"
                : "needs A₁ = A₂ — press “set A₂ = A₁”"
            }
            tone={agreeEqual ? "emerald" : "slate"}
          />
          <Stat
            label="√(A₁²+A₂²+2A₁A₂cosΔφ)"
            value={`${fmt(general, 3)} m`}
            sub={agreeGeneral ? "✓ agrees with the scan" : "…"}
            tone={agreeGeneral ? "emerald" : "slate"}
          />
        </div>
      </div>

      {/* Δφ ↔ path difference translator */}
      <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Δφ ↔ path difference
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Δφ = 2πΔx/λ ⇒ Δx = (Δφ/2π)λ ={" "}
            <span className="text-fuchsia-300">{fmt(dxOverLam, 3)} λ</span>
          </span>
        </div>

        <div className="relative mt-3 h-9 w-full rounded-md border border-slate-800 bg-slate-900/70">
          {/* constructive marks at nλ, destructive at (n+½)λ */}
          {[0, 1].map((n) => (
            <div
              key={`c${n}`}
              className="absolute top-0 h-full w-px bg-fuchsia-400/70"
              style={{ left: `${n * 100}%` }}
            />
          ))}
          <div className="absolute top-0 h-full w-px bg-rose-400/70" style={{ left: "50%" }} />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-fuchsia-300 shadow"
            style={{ left: `${Math.min(100, Math.max(0, dxOverLam * 100))}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
          <span className="text-fuchsia-400">0 = nλ</span>
          <span>¼λ</span>
          <span className="text-rose-400">½λ = (n+½)λ</span>
          <span>¾λ</span>
          <span className="text-fuchsia-400">λ = nλ</span>
        </div>

        <div
          className={`mt-3 inline-block rounded-md border px-3 py-1.5 text-xs font-bold ${verdictBox.cls}`}
        >
          {verdictBox.text}
        </div>
        {verdict === "destructive" && ampsEqual && (
          <span className="ml-2 text-xs text-rose-300">
            resultant amplitude = {fmt(measured, 3)} m → total cancellation
          </span>
        )}

        <Note>
          Constructive interference needs the two waves to arrive IN PHASE: Δφ = 2πn, i.e.
          path difference Δx = nλ (n = 0, 1, 2 …). Destructive needs antiphase: Δφ = (2n+1)π,
          i.e. Δx = (n + ½)λ. Those conditions assume the two sources themselves start in
          phase — if the sources are in antiphase the two conditions swap over.
        </Note>
      </div>
    </Card>
  );
}
