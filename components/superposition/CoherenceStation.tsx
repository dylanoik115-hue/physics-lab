"use client";

import { useEffect, useRef, useState } from "react";
import {
  N_SCREEN,
  SCREEN_SPAN,
  TWO_PI,
  fmt,
  inPi,
  intensityAt,
  screenDelta,
  visibility,
} from "./physics";
import { Btn, COL_R, Card, Note, SliderRow, Stat, prepCanvas } from "./ui";

const TRACE_SPAN = 6; // seconds of amplitude history kept

interface CohRuntime {
  coherent: boolean;
  locked: number; // locked relative phase, rad
  intervalMs: number; // randomisation interval when incoherent
  phiRel: number;
  sinceJump: number;
  t: number;
  last: number; // previous rAF timestamp, s
  sum: Float64Array; // Σ I(x) over frames
  inst: Float64Array;
  avg: Float64Array;
  count: number;
  samples: { t: number; r: number }[];
  rSum: number;
  lastReadout: number;
}

function makeRuntime(): CohRuntime {
  return {
    coherent: true,
    locked: 0,
    intervalMs: 300,
    phiRel: 0,
    sinceJump: 0,
    t: 0,
    last: -1,
    sum: new Float64Array(N_SCREEN),
    inst: new Float64Array(N_SCREEN),
    avg: new Float64Array(N_SCREEN),
    count: 0,
    samples: [],
    rSum: 0,
    lastReadout: -1,
  };
}

function resetAverage(rt: CohRuntime) {
  rt.sum.fill(0);
  rt.avg.fill(0);
  rt.count = 0;
  rt.samples.length = 0;
  rt.rSum = 0;
  rt.t = 0;
  rt.lastReadout = -1;
}

function drawPattern(canvas: HTMLCanvasElement, rt: CohRuntime) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const padL = 30;
  const padR = 8;
  const padT = 14;
  const padB = 16;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const I_MAX = 4.3;
  const X = (d: number) => padL + ((d + SCREEN_SPAN) / (2 * SCREEN_SPAN)) * plotW;
  const Y = (I: number) => padT + (1 - I / I_MAX) * plotH;

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.lineWidth = 1;

  // path-difference gridlines: integers = would-be maxima, halves = would-be minima
  for (let d = -2; d <= 2; d++) {
    ctx.strokeStyle = "rgba(232,121,249,0.16)";
    ctx.beginPath();
    ctx.moveTo(X(d), padT);
    ctx.lineTo(X(d), padT + plotH);
    ctx.stroke();
    if (d < 2) {
      ctx.strokeStyle = "rgba(251,113,133,0.14)";
      ctx.beginPath();
      ctx.moveTo(X(d + 0.5), padT);
      ctx.lineTo(X(d + 0.5), padT + plotH);
      ctx.stroke();
    }
    ctx.fillStyle = "#475569";
    const lbl = `${d}λ`;
    ctx.fillText(lbl, X(d) - ctx.measureText(lbl).width / 2, h - 4);
  }

  // I axis
  ctx.strokeStyle = "rgba(148,163,184,0.14)";
  ctx.fillStyle = "#475569";
  for (const I of [0, 2, 4]) {
    const py = Y(I);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
    ctx.fillText(`${I}I₀`, 4, py + 3);
  }

  // incoherent limit: ⟨I⟩ = I₁ + I₂ = 2I₀ (the interference term averages to zero)
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(52,211,153,0.55)";
  ctx.beginPath();
  ctx.moveTo(padL, Y(2));
  ctx.lineTo(w - padR, Y(2));
  ctx.stroke();
  ctx.setLineDash([]);

  const curve = (arr: Float64Array, colour: string, width: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < N_SCREEN; i++) {
      const px = X(screenDelta(i));
      const py = Y(arr[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  };

  curve(rt.inst, "#94a3b8", 1.2, 0.45); // this instant
  if (rt.count > 0) curve(rt.avg, COL_R, 2.2, 1); // what a detector/eye actually sees

  ctx.font = "10px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("this instant", padL + 4, 11);
  ctx.fillStyle = COL_R;
  ctx.fillText("time-averaged", padL + 74, 11);
  ctx.fillStyle = "#34d399";
  const nl = "2I₀ = no-interference level";
  ctx.fillText(nl, w - padR - ctx.measureText(nl).width, 11);
}

function drawTrace(canvas: HTMLCanvasElement, rt: CohRuntime) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const padL = 30;
  const padR = 8;
  const padT = 12;
  const padB = 14;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const t0 = Math.max(0, rt.t - TRACE_SPAN);
  const X = (t: number) => padL + ((t - t0) / TRACE_SPAN) * plotW;
  const Y = (r: number) => padT + (1 - r / 2.15) * plotH;

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.strokeStyle = "rgba(148,163,184,0.14)";
  ctx.fillStyle = "#475569";
  for (const r of [0, 1, 2]) {
    const py = Y(r);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
    ctx.fillText(`${r}A`, 6, py + 3);
  }

  ctx.strokeStyle = COL_R;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let started = false;
  for (const s of rt.samples) {
    if (s.t < t0) continue;
    const px = X(s.t);
    const py = Y(s.r);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else ctx.lineTo(px, py);
  }
  if (started) ctx.stroke();
  ctx.lineWidth = 1;

  ctx.font = "10px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.fillText("resultant amplitude at the centre vs time", padL + 4, 10);
}

export default function CoherenceStation() {
  const [coherent, setCoherent] = useState(true);
  const [locked, setLocked] = useState(0);
  const [intervalMs, setIntervalMs] = useState(300);
  const [readout, setReadout] = useState({ phi: 0, r: 2, iCentre: 4, vis: 1, n: 0 });

  const rt = useRef<CohRuntime>(makeRuntime());
  rt.current.coherent = coherent;
  rt.current.locked = locked;
  rt.current.intervalMs = intervalMs;

  const patternRef = useRef<HTMLCanvasElement | null>(null);
  const traceRef = useRef<HTMLCanvasElement | null>(null);

  // changing the regime invalidates the running average
  useEffect(() => {
    resetAverage(rt.current);
  }, [coherent, locked, intervalMs]);

  useEffect(() => {
    let raf = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const r = rt.current;
      const now = ms / 1000;
      const dt = r.last < 0 ? 0 : Math.min(0.05, now - r.last);
      r.last = now;
      r.t += dt;

      if (r.coherent) {
        r.phiRel = r.locked; // locked ⇒ constant phase difference ⇒ coherent
        r.sinceJump = 0;
      } else {
        r.sinceJump += dt * 1000;
        if (r.sinceJump >= r.intervalMs) {
          r.sinceJump = 0;
          r.phiRel = Math.random() * TWO_PI; // random re-phasing, as real independent sources do
        }
      }

      for (let i = 0; i < N_SCREEN; i++) {
        const I = intensityAt(screenDelta(i), r.phiRel);
        r.inst[i] = I;
        r.sum[i] += I;
      }
      r.count += 1;
      for (let i = 0; i < N_SCREEN; i++) r.avg[i] = r.sum[i] / r.count;

      const amp = Math.abs(2 * Math.cos(r.phiRel / 2)); // in units of A (A₁ = A₂ = A)
      r.rSum += amp;
      r.samples.push({ t: r.t, r: amp });
      while (r.samples.length > 0 && r.samples[0].t < r.t - TRACE_SPAN - 0.2)
        r.samples.shift();

      if (patternRef.current) drawPattern(patternRef.current, r);
      if (traceRef.current) drawTrace(traceRef.current, r);

      if (r.t - r.lastReadout > 0.2 || r.t < r.lastReadout) {
        r.lastReadout = r.t;
        const centre = Math.floor(N_SCREEN / 2);
        setReadout({
          phi: r.phiRel,
          r: amp,
          iCentre: r.count > 0 ? r.avg[centre] : 0,
          vis: r.count > 0 ? visibility(r.avg) : 0,
          n: r.count,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const barPct = Math.max(0, Math.min(100, (readout.iCentre / 4) * 100));

  return (
    <Card title="Station 3 — Coherence" badge="why the sources must be coherent">
      <div className="grid gap-3 lg:grid-cols-2">
        <canvas
          ref={patternRef}
          className="block h-[190px] w-full rounded-lg border border-slate-800"
        />
        <canvas
          ref={traceRef}
          className="block h-[190px] w-full rounded-lg border border-slate-800"
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => setCoherent(true)} active={coherent}>
              coherent — phase LOCKED
            </Btn>
            <Btn onClick={() => setCoherent(false)} active={!coherent}>
              incoherent — phase RANDOM
            </Btn>
            <Btn onClick={() => resetAverage(rt.current)} tone="slate">
              reset average
            </Btn>
          </div>
          <SliderRow
            label="locked phase difference of the sources"
            value={locked}
            min={0}
            max={TWO_PI}
            step={0.01}
            display={`${fmt(locked, 2)} rad = ${inPi(locked)}`}
            disabled={!coherent}
            onChange={setLocked}
          />
          <SliderRow
            label="re-phasing interval (incoherent only)"
            value={intervalMs}
            min={80}
            max={1000}
            step={20}
            display={`${intervalMs} ms`}
            disabled={coherent}
            onChange={(v) => setIntervalMs(Math.round(v))}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="phase difference now"
            value={`${fmt(readout.phi, 2)} rad`}
            sub={coherent ? "constant — that IS coherence" : "jumps at random"}
            tone={coherent ? "emerald" : "rose"}
          />
          <Stat
            label="resultant amplitude now"
            value={`${fmt(readout.r, 3)} A`}
            sub="2A|cos(Δφ/2)| at the centre"
            tone={coherent ? "fuchsia" : "rose"}
          />
          <Stat
            label="time-averaged ⟨I⟩ at centre"
            value={`${fmt(readout.iCentre, 2)} I₀`}
            sub={`${readout.n} frames averaged`}
            tone="fuchsia"
          />
          <Stat
            label="fringe visibility of the average"
            value={fmt(readout.vis, 3)}
            sub="(I_max − I_min)/(I_max + I_min)"
            tone={readout.vis > 0.5 ? "emerald" : "rose"}
          />
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-baseline justify-between text-[11px] text-slate-400">
          <span>running average of the central intensity</span>
          <span className="font-mono">
            {fmt(readout.iCentre, 2)} I₀ <span className="text-slate-600">/ 4I₀ max</span>
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900">
          <div
            className="h-full rounded-full bg-fuchsia-400 transition-[width] duration-200"
            style={{ width: `${barPct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
          <span>0</span>
          <span className="text-emerald-400">2I₀ — no interference</span>
          <span className="text-fuchsia-400">4I₀ — full constructive</span>
        </div>
      </div>

      <Note>
        Incoherent sources still produce fringes at every single instant — but the pattern jumps
        to a new position every few hundred milliseconds, so an eye or a detector, which
        averages over time, records the smooth 2I₀ line: exactly I₁ + I₂, the plain sum of the
        two separate intensities with no interference term left. That is why observable
        two-source interference requires a constant phase difference. Same reason two separate
        lamps never produce fringes, while one laser through a double slit does.
      </Note>
    </Card>
  );
}
