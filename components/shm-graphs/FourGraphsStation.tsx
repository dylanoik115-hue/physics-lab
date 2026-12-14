"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TWO_PI, gradAt, localMaxima, reducePhase, xOfT } from "./physics";
import {
  AXIS,
  Btn,
  COL_A,
  COL_PROBE,
  COL_V,
  COL_X,
  Card,
  GRID,
  MONO,
  Note,
  SliderRow,
  Stat,
  arrowHead,
  fmt,
  inPi,
  prepCanvas,
} from "./ui";

const N_SAMPLES = 16; // tangent sample points per construction
const REVEAL_SECONDS = 1.5;
const TIME_SCALE = 0.6; // slow the sweeping cursor down a little

interface PanelDef {
  label: string;
  colour: string;
  f: (t: number) => number;
  scale: number;
}

interface View {
  panels: PanelDef[];
  W: number;
  T: number;
  stage: number;
  probeT: number;
  xPeaks: number[];
  xPeak0: number;
  vPeakNear: number;
}

/** Shift a time offset into (−T/2, +T/2] so "leads/lags" uses the NEAREST peak. */
function wrapHalf(dt: number, T: number): number {
  let d = dt % T;
  if (d > T / 2) d -= T;
  if (d <= -T / 2) d += T;
  return d;
}

interface Anim {
  tNow: number;
  reveal: number;
  playing: boolean;
}

const PAD = { l: 54, r: 14, t: 14, b: 26 };
const GAP = 16;

function drawPanels(canvas: HTMLCanvasElement, view: View, anim: Anim) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const { panels, W, T, stage } = view;
  const plotW = w - PAD.l - PAD.r;
  const plotH = h - PAD.t - PAD.b;
  const rowH = (plotH - 2 * GAP) / 3;
  const top = (i: number) => PAD.t + i * (rowH + GAP);
  const midY = (i: number) => top(i) + rowH / 2;
  const PX = (t: number) => PAD.l + (t / W) * plotW;
  const PY = (i: number, val: number) => {
    const half = rowH / 2 - 5;
    const y = midY(i) - (val / panels[i].scale) * half;
    return Math.max(top(i) - 3, Math.min(top(i) + rowH + 3, y));
  };
  const drawn = (i: number) =>
    i === 0 || i < stage || (i === stage && anim.reveal >= 1);

  ctx.font = `9px ${MONO}`;
  ctx.lineWidth = 1;

  // panel frames, quarter-period gridlines, zero lines
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = "rgba(148,163,184,0.14)";
    ctx.strokeRect(PAD.l, top(i), plotW, rowH);
    ctx.strokeStyle = GRID;
    for (let k = 1; k * (T / 4) < W; k++) {
      const px = PX(k * (T / 4));
      ctx.beginPath();
      ctx.moveTo(px, top(i));
      ctx.lineTo(px, top(i) + rowH);
      ctx.stroke();
    }
    ctx.strokeStyle = AXIS;
    ctx.beginPath();
    ctx.moveTo(PAD.l, midY(i));
    ctx.lineTo(PAD.l + plotW, midY(i));
    ctx.stroke();
    ctx.fillStyle = drawn(i) ? panels[i].colour : "#475569";
    ctx.font = `10px ${MONO}`;
    ctx.fillText(panels[i].label, 3, top(i) + 10);
    ctx.font = `9px ${MONO}`;
  }

  // shared time axis labels, in units of T
  ctx.fillStyle = "#475569";
  for (let k = 1; k * (T / 2) < W; k++) {
    const px = PX(k * (T / 2));
    const lab =
      k % 2 === 0 ? (k === 2 ? "T" : `${k / 2}T`) : k === 1 ? "T/2" : `${k}T/2`;
    ctx.fillText(lab, px - ctx.measureText(lab).width / 2, h - 12);
  }
  ctx.fillText("t", w - PAD.r - 4, h - 12);

  // the curves themselves
  for (let i = 0; i < 3; i++) {
    if (!drawn(i)) {
      if (i > stage) {
        ctx.fillStyle = "#64748b";
        ctx.fillText(
          i === stage + 1 ? "take the gradient of the graph above ↑" : "…then this one",
          PAD.l + 10,
          midY(i) + 3,
        );
      }
      continue;
    }
    ctx.strokeStyle = panels[i].colour;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const M = 480;
    for (let s = 0; s <= M; s++) {
      const t = (s / M) * W;
      const px = PX(t);
      const py = PY(i, panels[i].f(t));
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // T measured peak-to-peak on the x–t graph
  if (view.xPeaks.length >= 2) {
    const y = top(0) + 9;
    const p1 = PX(view.xPeaks[0]);
    const p2 = PX(view.xPeaks[1]);
    ctx.strokeStyle = "rgba(45,212,191,0.75)";
    ctx.beginPath();
    ctx.moveTo(p1, y);
    ctx.lineTo(p2, y);
    ctx.stroke();
    arrowHead(ctx, p1, y, Math.PI, 5, "rgba(45,212,191,0.75)");
    arrowHead(ctx, p2, y, 0, 5, "rgba(45,212,191,0.75)");
    ctx.fillStyle = "#5eead4";
    const lab = `T = ${fmt(view.xPeaks[1] - view.xPeaks[0], 3)} s`;
    ctx.fillText(lab, (p1 + p2) / 2 - ctx.measureText(lab).width / 2, y - 3);
  }

  // Δt between the x peak and the NEAREST v peak, measured across the panel boundary
  if (stage >= 1 && anim.reveal >= 1 && view.xPeaks.length >= 1) {
    const y = top(1) - GAP / 2;
    const p1 = PX(view.vPeakNear);
    const p2 = PX(view.xPeak0);
    ctx.strokeStyle = "rgba(56,189,248,0.8)";
    ctx.beginPath();
    ctx.moveTo(p1, y);
    ctx.lineTo(p2, y);
    ctx.stroke();
    arrowHead(ctx, p1, y, Math.PI, 5, "rgba(56,189,248,0.8)");
    arrowHead(ctx, p2, y, 0, 5, "rgba(56,189,248,0.8)");
    ctx.fillStyle = "#7dd3fc";
    const dt = Math.abs(view.xPeak0 - view.vPeakNear);
    const lab = `Δt = ${fmt(dt / T, 3)} T`;
    const cx = (p1 + p2) / 2 - ctx.measureText(lab).width / 2;
    ctx.fillText(lab, Math.max(PAD.l, cx), y - 3);
  }

  // ---- the gradient construction ------------------------------------------
  const drawConstruction = (src: number, alpha: number, reveal: number) => {
    const tgt = src + 1;
    const shown = Math.floor(reveal * N_SAMPLES + 1e-9);
    const dtHalf = W / (N_SAMPLES * 1.8);
    const dots: [number, number][] = [];
    ctx.globalAlpha = alpha;
    for (let i = 0; i < N_SAMPLES; i++) {
      const t = (W * (i + 0.5)) / N_SAMPLES;
      const g = gradAt(panels[src].f, t);
      dots.push([t, g]);
      if (i >= shown) continue;
      const val = panels[src].f(t);
      // the tangent, drawn on the source graph
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(PX(t - dtHalf), PY(src, val - g * dtHalf));
      ctx.lineTo(PX(t + dtHalf), PY(src, val + g * dtHalf));
      ctx.stroke();
      ctx.lineWidth = 1;
      // drop its gradient value onto the graph below
      ctx.strokeStyle = "rgba(244,114,182,0.4)";
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(PX(t), PY(src, val));
      ctx.lineTo(PX(t), PY(tgt, g));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = panels[tgt].colour;
      ctx.beginPath();
      ctx.arc(PX(t), PY(tgt, g), 2.8, 0, TWO_PI);
      ctx.fill();
      if (i % 4 === 1) {
        ctx.fillStyle = "#f472b6";
        ctx.fillText(fmt(g, 1), PX(t) + 4, PY(tgt, g) - 4);
      }
    }
    // once every point is down, join them: that polyline IS the next graph
    if (shown >= N_SAMPLES) {
      ctx.strokeStyle = panels[tgt].colour;
      ctx.setLineDash([5, 3]);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      dots.forEach(([t, g], i) => {
        const px = PX(t);
        const py = PY(tgt, g);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
    }
    ctx.globalAlpha = 1;
  };

  if (stage >= 2) drawConstruction(0, 0.22, 1);
  if (stage >= 1) drawConstruction(stage - 1, 1, anim.reveal);

  // ---- probe: a movable tangent on x–t ------------------------------------
  const tp = view.probeT;
  ctx.strokeStyle = "rgba(251,113,133,0.55)";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(PX(tp), PAD.t);
  ctx.lineTo(PX(tp), PAD.t + plotH);
  ctx.stroke();
  ctx.setLineDash([]);
  {
    const g = gradAt(panels[0].f, tp);
    const val = panels[0].f(tp);
    const dtHalf = W / 18;
    ctx.strokeStyle = COL_PROBE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PX(tp - dtHalf), PY(0, val - g * dtHalf));
    ctx.lineTo(PX(tp + dtHalf), PY(0, val + g * dtHalf));
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      if (!drawn(i)) continue;
      ctx.fillStyle = COL_PROBE;
      ctx.beginPath();
      ctx.arc(PX(tp), PY(i, panels[i].f(tp)), 3.4, 0, TWO_PI);
      ctx.fill();
    }
  }

  // ---- the live sweeping cursor -------------------------------------------
  const tn = anim.tNow;
  ctx.strokeStyle = "rgba(226,232,240,0.35)";
  ctx.beginPath();
  ctx.moveTo(PX(tn), PAD.t);
  ctx.lineTo(PX(tn), PAD.t + plotH);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    if (!drawn(i)) continue;
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(PX(tn), PY(i, panels[i].f(tn)), 3.2, 0, TWO_PI);
    ctx.fill();
  }
}

export default function FourGraphsStation() {
  const [w, setW] = useState(5);
  const [x0, setX0] = useState(1);
  const [sinStart, setSinStart] = useState(true);
  const [stage, setStage] = useState(0);
  const [probeFrac, setProbeFrac] = useState(0.12);
  const [playing, setPlaying] = useState(true);
  const [nowT, setNowT] = useState(0);

  const meas = useMemo(() => {
    const T = TWO_PI / w;
    const W = 2.25 * T;
    const fx = (t: number) => xOfT(t, x0, w, sinStart);
    const fv = (t: number) => gradAt(fx, t, 5e-4);
    const fa = (t: number) => gradAt(fv, t, 5e-4);
    const xPeaks = localMaxima(fx, 0, W);
    const vPeaks = localMaxima(fv, 0, W);
    const aPeaks = localMaxima(fa, 0, W);
    // scan for the measured maxima and for the a/x ratio
    let vMax = 0;
    let aMax = 0;
    let ratioSum = 0;
    let ratioN = 0;
    let ratioMin = Infinity;
    let ratioMax = -Infinity;
    for (let i = 0; i <= 2000; i++) {
      const t = (i / 2000) * W;
      const xv = fx(t);
      const vv = fv(t);
      const av = fa(t);
      if (Math.abs(vv) > vMax) vMax = Math.abs(vv);
      if (Math.abs(av) > aMax) aMax = Math.abs(av);
      if (Math.abs(xv) > 0.25 * x0) {
        const r = av / xv;
        ratioSum += r;
        ratioN++;
        if (r < ratioMin) ratioMin = r;
        if (r > ratioMax) ratioMax = r;
      }
    }
    // pair each peak with the NEAREST peak of the other curve, so "leads/lags"
    // is judged on adjacent features rather than on whichever came first
    const xPeak0 = xPeaks.length ? xPeaks[0] : 0;
    const dtXV = vPeaks.length ? wrapHalf(xPeak0 - vPeaks[0], T) : 0;
    const dtXA = aPeaks.length ? wrapHalf(xPeak0 - aPeaks[0], T) : 0;
    return {
      T,
      W,
      fx,
      fv,
      fa,
      xPeaks,
      xPeak0,
      vPeakNear: xPeak0 - dtXV,
      dtXV,
      dtXA,
      vMax,
      aMax,
      ratio: ratioN > 0 ? ratioSum / ratioN : 0,
      ratioSpread: ratioN > 0 ? ratioMax - ratioMin : 0,
    };
  }, [w, x0, sinStart]);

  const panels: PanelDef[] = useMemo(
    () => [
      { label: "x / m", colour: COL_X, f: meas.fx, scale: x0 * 1.2 },
      { label: "v / m s⁻¹", colour: COL_V, f: meas.fv, scale: w * x0 * 1.2 },
      { label: "a / m s⁻²", colour: COL_A, f: meas.fa, scale: w * w * x0 * 1.2 },
    ],
    [meas, w, x0],
  );

  const probeT = probeFrac * meas.W;

  const animRef = useRef<Anim>({ tNow: 0, reveal: 1, playing: true });
  animRef.current.playing = playing;

  const nextView: View = {
    panels,
    W: meas.W,
    T: meas.T,
    stage,
    probeT,
    xPeaks: meas.xPeaks,
    xPeak0: meas.xPeak0,
    vPeakNear: meas.vPeakNear,
  };
  const viewRef = useRef<View>(nextView);
  viewRef.current = nextView;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const a = animRef.current;
      const v = viewRef.current;
      if (a.playing) a.tNow = (a.tNow + dt * TIME_SCALE) % v.W;
      if (a.reveal < 1) a.reveal = Math.min(1, a.reveal + dt / REVEAL_SECONDS);
      if (canvasRef.current) drawPanels(canvasRef.current, v, a);
      acc += dt;
      if (acc > 0.2) {
        acc = 0;
        setNowT(a.tNow); // React readouts refresh at 5 Hz, never at 60
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  function goStage(s: number) {
    animRef.current.reveal = s > stage ? 0 : 1;
    setStage(s);
  }

  // live values at the sweeping cursor
  const xNow = meas.fx(nowT);
  const vNow = meas.fv(nowT);
  const aNow = meas.fa(nowT);

  // probe verdict — the "which way is it going" MCQ, live
  const xP = meas.fx(probeT);
  const gP = gradAt(meas.fx, probeT, 1e-3);
  const aP = meas.fa(probeT);
  const towards = xP * gP < 0;
  const speeding = gP * aP > 0;

  // phase measured off the graphs, never asserted
  const dtXV = meas.dtXV;
  const phiXV = reducePhase((TWO_PI * Math.abs(dtXV)) / meas.T);
  const dtXA = meas.dtXA;
  const phiXA = reducePhase((TWO_PI * Math.abs(dtXA)) / meas.T);
  const Tmeas = meas.xPeaks.length >= 2 ? meas.xPeaks[1] - meas.xPeaks[0] : -1;

  const x00 = meas.fx(0);
  const v00 = meas.fv(0);

  const stageLabel =
    stage === 0 ? "Take the gradient of x–t → v–t" : stage === 1 ? "Take the gradient of v–t → a–t" : "All three built";

  return (
    <Card title="Station 2 — the four graphs, built by taking gradients" badge="v = dx/dt · a = dv/dt">
      <div className="mb-3 flex flex-wrap gap-2">
        <Btn onClick={() => setSinStart(true)} active={sinStart}>
          x = x₀ sin ωt (released from equilibrium)
        </Btn>
        <Btn onClick={() => setSinStart(false)} active={!sinStart}>
          x = x₀ cos ωt (released from an extreme)
        </Btn>
      </div>

      <canvas
        ref={canvasRef}
        className="block h-[430px] w-full rounded-lg border border-slate-800 sm:h-[480px]"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <Btn onClick={() => goStage(Math.min(2, stage + 1))} active={false}>
          {stage < 2 ? stageLabel : "Built ✓"}
        </Btn>
        <Btn onClick={() => goStage(0)} tone="slate">
          Reset construction
        </Btn>
        <Btn onClick={() => setPlaying(!playing)} tone="slate" active={!playing}>
          {playing ? "Freeze cursor" : "Run cursor"}
        </Btn>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <SliderRow
            label="angular frequency ω"
            value={w}
            min={2}
            max={9}
            step={0.05}
            display={`${fmt(w)} rad s⁻¹`}
            onChange={setW}
          />
          <SliderRow
            label="amplitude x₀"
            value={x0}
            min={0.2}
            max={1.5}
            step={0.01}
            display={`${fmt(x0)} m`}
            onChange={setX0}
          />
          <SliderRow
            label={<span style={{ color: COL_PROBE }}>probe — put the tangent anywhere</span>}
            value={probeFrac}
            min={0}
            max={1}
            step={0.002}
            display={`t = ${fmt(probeT, 3)} s = ${fmt(probeT / meas.T, 3)} T`}
            onChange={setProbeFrac}
          />
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] leading-relaxed text-rose-200">
            at the probe: gradient of x–t = <b>{fmt(gP, 2)} m s⁻¹</b> = v, and x = {fmt(xP, 2)} m,
            a = {fmt(aP, 1)} m s⁻² ({aP * xP < 0 ? "opposite sign to x — always inward" : "…"}).
            <br />
            v and a are <b>{speeding ? "the same sign → speeding up" : "opposite → slowing down"}</b>, so
            the mass is moving <b>{towards ? "TOWARDS" : "AWAY from"}</b> equilibrium.
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="at t = 0"
            value={`x = ${fmt(x00, 2)} m`}
            sub={`v = ${fmt(v00, 2)} m s⁻¹ — ${sinStart ? "at equilibrium, moving: sin" : "at rest at the extreme: cos"}`}
            tone="teal"
          />
          <Stat
            label="T peak → peak"
            value={Tmeas > 0 ? `${fmt(Tmeas, 3)} s` : "—"}
            sub={`2π/ω = ${fmt(meas.T, 3)} s`}
            tone="teal"
          />
          <Stat
            label="v peak vs x peak"
            value={stage >= 1 ? `${fmt(dtXV / meas.T, 3)} T` : "build v–t"}
            sub={
              stage >= 1
                ? `φ = ${inPi(phiXV)} — v ${dtXV > 0 ? "leads" : "lags"} x by a quarter cycle`
                : "measured peak-to-peak once the graph exists"
            }
            tone={stage >= 1 ? "sky" : "slate"}
          />
          <Stat
            label="a peak vs x peak"
            value={stage >= 2 ? `${fmt(Math.abs(dtXA) / meas.T, 3)} T` : "build a–t"}
            sub={stage >= 2 ? `φ = ${inPi(phiXA)} — antiphase` : "half a cycle apart"}
            tone={stage >= 2 ? "amber" : "slate"}
          />
          <Stat
            label="v_max measured"
            value={`${fmt(meas.vMax, 2)} m s⁻¹`}
            sub={`ωx₀ = ${fmt(w * x0, 2)} — at x = 0`}
            tone="sky"
          />
          <Stat
            label="a_max measured"
            value={`${fmt(meas.aMax, 1)} m s⁻²`}
            sub={`ω²x₀ = ${fmt(w * w * x0, 1)} — at x = ±x₀`}
            tone="amber"
          />
          <Stat
            label="a ÷ x from the graphs"
            value={stage >= 2 ? `${fmt(meas.ratio, 1)} s⁻²` : "build a–t"}
            sub={stage >= 2 ? `spread ${fmt(meas.ratioSpread, 3)} — constant ⇒ −ω² = ${fmt(-w * w, 1)}` : ""}
            tone={stage >= 2 ? "emerald" : "slate"}
          />
          <Stat
            label="live at the cursor"
            value={`x = ${fmt(xNow, 2)} m`}
            sub={`v = ${fmt(vNow, 2)} · a = ${fmt(aNow, 1)}`}
            tone="slate"
          />
        </div>
      </div>

      <Note>
        The v–t and a–t curves here are not typed in from formulas: each point is a central-difference
        gradient of the curve above it, computed at that instant. That is the exam technique — given
        one graph, get the next by taking gradients. Every quantity in the panel on the right is
        measured off those curves by scanning them (peak positions, maxima, a ÷ x), so the phase
        results are found, not recalled. Flip the sin/cos toggle: all three graphs shift together, the
        gaps between their peaks do not move, and the a ÷ x ratio is untouched — the start convention
        sets where the clock starts, nothing else.
      </Note>
    </Card>
  );
}
