"use client";

import { useEffect, useRef, useState } from "react";
import {
  EMPTY_FIT,
  MODELS,
  MODEL_BY_ID,
  TWO_PI,
  fitLine,
  fullyTraced,
  makeTester,
  recordPoint,
  resetTester,
  stepTester,
  verdictOf,
} from "./physics";
import type { Fit, ModelId, ModelSpec, TesterRuntime } from "./physics";
import {
  AXIS,
  Btn,
  COL_FIT,
  COL_REF,
  COL_X,
  Card,
  GRID,
  MONO,
  Note,
  SliderRow,
  Stat,
  arrowHead,
  fmt,
  prepCanvas,
} from "./ui";

interface View {
  spec: ModelSpec;
  amp: number;
  w: number;
}

const PAD = { l: 50, r: 16, t: 18, b: 30 };

function drawTester(canvas: HTMLCanvasElement, rt: TesterRuntime, fit: Fit, view: View) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const { amp } = view;
  const X = amp * 1.18;
  const A = view.w * view.w * amp * 1.18;
  const plotW = w - PAD.l - PAD.r;
  const plotH = h - PAD.t - PAD.b;
  const PX = (x: number) => PAD.l + ((x + X) / (2 * X)) * plotW;
  const PY = (a: number) => PAD.t + ((A - a) / (2 * A)) * plotH;

  ctx.font = `9px ${MONO}`;
  ctx.lineWidth = 1;

  // frame
  ctx.strokeStyle = "rgba(148,163,184,0.16)";
  ctx.strokeRect(PAD.l, PAD.t, plotW, plotH);

  // amplitude / a_max gridlines
  ctx.strokeStyle = GRID;
  ctx.setLineDash([3, 3]);
  for (const xv of [-amp, amp]) {
    ctx.beginPath();
    ctx.moveTo(PX(xv), PAD.t);
    ctx.lineTo(PX(xv), PAD.t + plotH);
    ctx.stroke();
  }
  for (const av of [-view.w * view.w * amp, view.w * view.w * amp]) {
    ctx.beginPath();
    ctx.moveTo(PAD.l, PY(av));
    ctx.lineTo(PAD.l + plotW, PY(av));
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // axes through the origin
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(PAD.l, PY(0));
  ctx.lineTo(PAD.l + plotW, PY(0));
  ctx.moveTo(PX(0), PAD.t);
  ctx.lineTo(PX(0), PAD.t + plotH);
  ctx.stroke();

  // ideal SHM reference: a = −ω²x
  ctx.strokeStyle = COL_REF;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(PX(-X), PY(view.w * view.w * X));
  ctx.lineTo(PX(X), PY(-view.w * view.w * X));
  ctx.stroke();
  ctx.setLineDash([]);

  // the traced locus — one dot per animation frame, nothing interpolated
  ctx.fillStyle = COL_X;
  for (const p of rt.pts) {
    if (Math.abs(p.x) > X || Math.abs(p.a) > A) continue;
    ctx.fillRect(PX(p.x) - 1, PY(p.a) - 1, 2.2, 2.2);
  }

  // best-fit straight line through those dots
  if (fit.n > 2) {
    ctx.strokeStyle = COL_FIT;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(PX(-X), PY(fit.m * -X + fit.c));
    ctx.lineTo(PX(X), PY(fit.m * X + fit.c));
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // where the oscillator is right now
  if (Math.abs(rt.x) <= X && Math.abs(rt.a) <= A) {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(PX(rt.x), PY(rt.a), 3.6, 0, TWO_PI);
    ctx.fill();
  }

  // tick labels
  ctx.font = `9px ${MONO}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText(`${view.spec.xSym}₀`, PX(amp) - 5, PY(0) + 12);
  ctx.fillText(`−${view.spec.xSym}₀`, PX(-amp) - 8, PY(0) + 12);
  const aMaxLabel = view.spec.id === "sine" ? "ω²θ₀" : "ω²x₀";
  ctx.fillText(aMaxLabel, 6, PY(view.w * view.w * amp) + 3);
  ctx.fillText(`−${aMaxLabel}`, 4, PY(-view.w * view.w * amp) + 3);

  // headings
  ctx.font = `10px ${MONO}`;
  ctx.fillStyle = COL_X;
  ctx.fillText(`${view.spec.aSym} / ${view.spec.aUnit}`, 4, 11);
  ctx.fillStyle = "#64748b";
  const xl = `${view.spec.xSym} / ${view.spec.xUnit}`;
  ctx.fillText(xl, w - PAD.r - ctx.measureText(xl).width, h - 6);

  // legend
  const legend: [string, string][] = [
    ["── ideal a = −ω²x", COL_REF],
    ["·· traced locus", COL_X],
    ["── best-fit line", COL_FIT],
  ];
  let ly = PAD.t + 12;
  for (const [txt, col] of legend) {
    ctx.fillStyle = col;
    ctx.fillText(txt, PAD.l + 8, ly);
    ly += 12;
  }
}

function drawTrack(canvas: HTMLCanvasElement, rt: TesterRuntime, view: View) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const amp = view.amp;
  const X = amp * 1.2;
  const padL = 50;
  const padR = 16;
  const plotW = w - padL - padR;
  const mid = h * 0.55;
  const PX = (x: number) => padL + ((x + X) / (2 * X)) * plotW;

  ctx.font = `9px ${MONO}`;
  ctx.strokeStyle = "rgba(148,163,184,0.3)";
  ctx.beginPath();
  ctx.moveTo(PX(-X), mid);
  ctx.lineTo(PX(X), mid);
  ctx.stroke();

  for (const [xv, lab] of [
    [-amp, `−${view.spec.xSym}₀`],
    [0, "0"],
    [amp, `${view.spec.xSym}₀`],
  ] as [number, string][]) {
    ctx.strokeStyle = "rgba(148,163,184,0.4)";
    ctx.beginPath();
    ctx.moveTo(PX(xv), mid - 6);
    ctx.lineTo(PX(xv), mid + 6);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.fillText(lab, PX(xv) - ctx.measureText(lab).width / 2, h - 4);
  }

  // velocity arrow (sky) above, acceleration arrow (amber) below — a always inward
  const vScale = 34 / Math.max(1e-9, view.w * amp);
  const aScale = 26 / Math.max(1e-9, view.w * view.w * amp);
  const px = PX(rt.x);
  const drawArrow = (len: number, y: number, colour: string, label: string) => {
    if (Math.abs(len) < 1.5) return;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px + len, y);
    ctx.stroke();
    ctx.lineWidth = 1;
    arrowHead(ctx, px + len, y, len > 0 ? 0 : Math.PI, 6, colour);
    ctx.fillStyle = colour;
    ctx.fillText(label, px + len + (len > 0 ? 6 : -6 - ctx.measureText(label).width), y + 3);
  };
  drawArrow(rt.v * vScale, mid - 14, "#38bdf8", "v");
  drawArrow(rt.a * aScale, mid + 16, "#fbbf24", view.spec.aSym);

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(px, mid, 5.5, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = "#475569";
  ctx.fillText("the oscillator", 4, 11);
}

export default function DefiningEquationStation() {
  const [model, setModel] = useState<ModelId>("shm");
  const [w, setW] = useState(5);
  const [x0, setX0] = useState(1);
  const [th0, setTh0] = useState(1.6);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState({
    fit: EMPTY_FIT,
    traced: false,
    x: 0,
    v: 0,
    a: 0,
    period: -1,
  });

  const spec = MODEL_BY_ID[model];
  const amp = model === "sine" ? th0 : x0;

  const rtRef = useRef<TesterRuntime | null>(null);
  if (rtRef.current === null) rtRef.current = makeTester("shm", 5, 1);

  const viewRef = useRef<View>({ spec, amp, w });
  viewRef.current = { spec, amp, w };

  const axRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLCanvasElement | null>(null);

  // any change of law, ω or amplitude invalidates the recorded locus
  useEffect(() => {
    const rt = rtRef.current;
    if (!rt) return;
    rt.model = model;
    rt.w = w;
    rt.x0 = amp;
    resetTester(rt);
  }, [model, w, amp]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const rt = rtRef.current;
      if (!rt) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      stepTester(rt, dt);
      recordPoint(rt);
      const fit = fitLine(rt.pts);
      const v = viewRef.current;
      if (axRef.current) drawTester(axRef.current, rt, fit, v);
      if (trackRef.current) drawTrack(trackRef.current, rt, v);
      if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
        rt.lastReadout = rt.t;
        setLive({
          fit,
          traced: fullyTraced(rt),
          x: rt.x,
          v: rt.v,
          a: rt.a,
          period: rt.period,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  function togglePause() {
    const rt = rtRef.current;
    if (!rt) return;
    rt.paused = !rt.paused;
    setPaused(rt.paused);
  }

  function handleReset() {
    const rt = rtRef.current;
    if (!rt) return;
    resetTester(rt);
  }

  const aScale = w * w * amp;
  const verdict = verdictOf(live.fit, aScale, live.traced);
  const wFit = live.fit.m < 0 ? Math.sqrt(-live.fit.m) : 0;
  const tIdeal = TWO_PI / w;
  const sinErr = Math.abs(Math.sin(amp) - amp) / amp;

  return (
    <Card title="Station 1 — the defining-equation tester" badge="is a ∝ −x ?">
      <div className="mb-3 flex flex-wrap gap-2">
        {MODELS.map((m) => (
          <Btn key={m.id} onClick={() => setModel(m.id)} active={model === m.id}>
            {m.short}
          </Btn>
        ))}
      </div>

      <p className="mb-3 font-mono text-xs text-slate-400">
        running: <span className="text-teal-300">{spec.eq}</span>{" "}
        <span className="text-slate-600">— {spec.real}</span>
      </p>

      <canvas
        ref={axRef}
        className="block h-[300px] w-full rounded-lg border border-slate-800 sm:h-[340px]"
      />
      <canvas ref={trackRef} className="mt-2 block h-[62px] w-full rounded-lg border border-slate-800" />

      <div
        className={`mt-3 rounded-lg border px-3 py-2 text-sm font-bold ${
          verdict.headline.startsWith("TRACING")
            ? "border-slate-600 bg-slate-800/60 text-slate-300"
            : verdict.shm
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/60 bg-rose-500/15 text-rose-200"
        }`}
      >
        {verdict.headline}
        <div className="mt-0.5 text-[11px] font-normal opacity-80">{verdict.detail}</div>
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
            label={
              model === "sine" ? (
                <span>
                  {spec.ampLabel} <span className="text-amber-300">— shrink me</span>
                </span>
              ) : (
                spec.ampLabel
              )
            }
            value={amp}
            min={spec.ampMin}
            max={spec.ampMax}
            step={spec.ampStep}
            display={
              model === "sine"
                ? `${fmt(amp, 2)} rad = ${fmt((amp * 180) / Math.PI, 0)}°`
                : `${fmt(amp)} m`
            }
            onChange={model === "sine" ? setTh0 : setX0}
          />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={togglePause} active={paused}>
              {paused ? "Run" : "Pause"}
            </Btn>
            <Btn onClick={handleReset} tone="slate">
              Clear trace
            </Btn>
          </div>
          {model === "sine" && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              sin θ₀ = {fmt(Math.sin(amp), 4)} vs θ₀ = {fmt(amp, 4)} rad → they differ by{" "}
              <b>{fmt(sinErr * 100, 2)}%</b>
              {sinErr < 0.005 ? " — the curve is now a straight line to within the trace width." : "."}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="fitted gradient"
            value={`${fmt(live.fit.m, 1)} s⁻²`}
            sub={live.traced ? "read straight off the line" : "collecting points…"}
            tone="pink"
          />
          <Stat
            label="intercept c"
            value={fmt(live.fit.c, 2)}
            sub={`${fmt((Math.abs(live.fit.c) / aScale) * 100, 1)}% of a_max`}
            tone={Math.abs(live.fit.c) / aScale < 0.02 ? "emerald" : "rose"}
          />
          <Stat
            label="ω from −gradient"
            value={wFit > 0 ? `${fmt(wFit)} rad s⁻¹` : "—"}
            sub={`slider ω = ${fmt(w)}`}
            tone={verdict.shm ? "emerald" : "slate"}
          />
          <Stat
            label="worst stray from line"
            value={`${fmt((live.fit.maxDev / aScale) * 100, 1)}%`}
            sub="of a_max — under 2% counts as straight"
            tone={live.fit.maxDev / aScale < 0.02 ? "emerald" : "rose"}
          />
          <Stat
            label="T measured"
            value={live.period > 0 ? `${fmt(live.period, 3)} s` : "…"}
            sub="between successive upward zero-crossings"
            tone="sky"
          />
          <Stat
            label="2π/ω"
            value={`${fmt(tIdeal, 3)} s`}
            sub={
              live.period > 0 && Math.abs(live.period - tIdeal) / tIdeal < 0.005
                ? "✓ matches — isochronous"
                : "only SHM matches this"
            }
            tone={
              live.period > 0 && Math.abs(live.period - tIdeal) / tIdeal < 0.005 ? "emerald" : "amber"
            }
          />
        </div>
      </div>

      <Note>
        Every candidate is integrated numerically (velocity-Verlet, 600 steps s⁻¹) from rest at{" "}
        {spec.xSym}₀, and the dots are simply where it went — one dot per frame. The non-SHM laws are
        scaled so they reach the SAME acceleration at the SAME extreme as true SHM, so all the loci
        share both end points: only the shape in between can give them away. Drag the amplitude with a
        non-SHM law selected and watch T change — SHM is the only one of the five whose period does
        not depend on amplitude.
      </Note>
    </Card>
  );
}
