"use client";

import { useEffect, useRef, useState } from "react";
import {
  TWO_PI,
  makeEllipse,
  recordPhase,
  resetEllipse,
  stepEllipse,
  vFromX,
} from "./physics";
import type { EllipseRuntime } from "./physics";
import {
  AXIS,
  Btn,
  COL_PROBE,
  COL_REF,
  COL_X,
  Card,
  MONO,
  Note,
  SliderRow,
  Stat,
  arrowHead,
  fmt,
  prepCanvas,
} from "./ui";

interface View {
  w: number;
  x0: number;
  gamma: number;
  probeX: number;
}

const PAD = { l: 50, r: 18, t: 18, b: 30 };

function drawPhase(canvas: HTMLCanvasElement, rt: EllipseRuntime, view: View) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const { x0 } = view;
  const size = Math.min(w - PAD.l - PAD.r, h - PAD.t - PAD.b);
  const cx = PAD.l + (w - PAD.l - PAD.r) / 2;
  const cy = PAD.t + (h - PAD.t - PAD.b) / 2;
  const Xr = x0 * 1.3;
  const Vr = view.w * x0 * 1.3;
  const PX = (x: number) => cx + (x / Xr) * (size / 2);
  const PY = (v: number) => cy - (v / Vr) * (size / 2);

  ctx.font = `9px ${MONO}`;
  ctx.lineWidth = 1;

  // axes
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(cx - size / 2, cy);
  ctx.lineTo(cx + size / 2, cy);
  ctx.moveTo(cx, cy - size / 2);
  ctx.lineTo(cx, cy + size / 2);
  ctx.stroke();

  // the formula, drawn as a reference ellipse: v = ±ω√(x0² − x²)
  ctx.strokeStyle = COL_REF;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  const M = 360;
  for (let i = 0; i <= M; i++) {
    const p = (i / M) * TWO_PI;
    const px = PX(x0 * Math.cos(p));
    const py = PY(-view.w * x0 * Math.sin(p));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // direction of travel — clockwise for x rightward, v upward
  for (const p of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const px = PX(x0 * Math.cos(p));
    const py = PY(-view.w * x0 * Math.sin(p));
    const dxs = -Math.sin(p);
    const dys = Math.cos(p);
    arrowHead(ctx, px, py, Math.atan2(dys, dxs), 7, "rgba(148,163,184,0.9)");
  }

  // the simulated trail, faded with age
  const n = rt.trail.length;
  if (n > 1) {
    const bands = 16;
    for (let b = 0; b < bands; b++) {
      const i0 = Math.floor((b * (n - 1)) / bands);
      const i1 = Math.floor(((b + 1) * (n - 1)) / bands);
      if (i1 <= i0) continue;
      ctx.globalAlpha = 0.1 + 0.9 * ((b + 1) / bands);
      ctx.strokeStyle = COL_X;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) {
        const p = rt.trail[i];
        const px = PX(p.x);
        const py = PY(p.v);
        if (i === i0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  }

  // intercepts, marked and labelled
  const marks: [number, number, string][] = [
    [x0, 0, "x₀"],
    [-x0, 0, "−x₀"],
    [0, view.w * x0, "ωx₀"],
    [0, -view.w * x0, "−ωx₀"],
  ];
  for (const [mx, mv, lab] of marks) {
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(PX(mx), PY(mv), 3, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    const off = mv === 0 ? [mx > 0 ? 6 : -6 - ctx.measureText(lab).width, 14] : [8, mv > 0 ? -6 : 12];
    ctx.fillText(lab, PX(mx) + off[0], PY(mv) + off[1]);
  }
  ctx.fillStyle = "#64748b";
  ctx.fillText("released here (v = 0)", PX(x0) - 96, PY(0) - 7);
  ctx.fillText("1st pass through equilibrium", PX(0) + 8, PY(-view.w * x0) + 24);

  // probe: read the two v values off the ellipse at one x
  const vp = vFromX(view.probeX, x0, view.w);
  ctx.strokeStyle = "rgba(251,113,133,0.6)";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(PX(view.probeX), cy - size / 2);
  ctx.lineTo(PX(view.probeX), cy + size / 2);
  ctx.moveTo(cx - size / 2, PY(vp));
  ctx.lineTo(cx + size / 2, PY(vp));
  ctx.moveTo(cx - size / 2, PY(-vp));
  ctx.lineTo(cx + size / 2, PY(-vp));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const s of [1, -1]) {
    ctx.fillStyle = COL_PROBE;
    ctx.beginPath();
    ctx.arc(PX(view.probeX), PY(s * vp), 3.6, 0, TWO_PI);
    ctx.fill();
    ctx.fillText(`${s > 0 ? "+" : "−"}v = ${fmt(s * vp, 2)}`, PX(view.probeX) + 6, PY(s * vp) - 5);
  }

  // where the mass is now
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(PX(rt.x), PY(rt.v), 4, 0, TWO_PI);
  ctx.fill();

  // labels
  ctx.font = `10px ${MONO}`;
  ctx.fillStyle = COL_X;
  ctx.fillText("v / m s⁻¹", 4, 12);
  ctx.fillStyle = "#64748b";
  const xl = "x / m";
  ctx.fillText(xl, w - PAD.r - ctx.measureText(xl).width, h - 8);
  ctx.fillStyle = COL_REF;
  ctx.fillText("── v = ±ω√(x₀² − x²)", 4, h - 8);
}

export default function EllipseStation() {
  const [w, setW] = useState(5);
  const [x0, setX0] = useState(1);
  const [gamma, setGamma] = useState(0);
  const [probeFrac, setProbeFrac] = useState(0.5);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState({ probeV: -1, vAtZero: -1, xAtRest: -1, x: 0, v: 0 });

  const probeX = probeFrac * x0;

  const rtRef = useRef<EllipseRuntime | null>(null);
  if (rtRef.current === null) rtRef.current = makeEllipse(5, 1, 0);

  const viewRef = useRef<View>({ w, x0, gamma, probeX });
  viewRef.current = { w, x0, gamma, probeX };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // ω or x₀ define the ellipse itself — restart. γ is applied live, so the
  // ellipse visibly turns into a spiral without losing the run.
  useEffect(() => {
    const rt = rtRef.current;
    if (!rt) return;
    rt.w = w;
    rt.x0 = x0;
    resetEllipse(rt);
  }, [w, x0]);

  useEffect(() => {
    const rt = rtRef.current;
    if (rt) rt.gamma = gamma;
  }, [gamma]);

  useEffect(() => {
    const rt = rtRef.current;
    if (!rt) return;
    rt.probeX = probeX;
    rt.probeV = -1;
  }, [probeX]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const rt = rtRef.current;
      if (!rt) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      stepEllipse(rt, dt);
      recordPhase(rt);
      if (canvasRef.current) drawPhase(canvasRef.current, rt, viewRef.current);
      if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
        rt.lastReadout = rt.t;
        setLive({
          probeV: rt.probeV,
          vAtZero: rt.vAtZero,
          xAtRest: rt.xAtRest,
          x: rt.x,
          v: rt.v,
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
    if (rt) resetEllipse(rt);
  }

  const vPred = vFromX(probeX, x0, w);
  const probeOk = live.probeV >= 0 && Math.abs(live.probeV - vPred) < 0.02 * w * x0;
  const wd = gamma < w ? Math.sqrt(w * w - gamma * gamma) : 0;
  const undamped = gamma < 1e-9;

  return (
    <Card title="Station 3 — the v–x ellipse" badge="(x/x₀)² + (v/ωx₀)² = 1">
      <canvas
        ref={canvasRef}
        className="block h-[340px] w-full rounded-lg border border-slate-800 sm:h-[400px]"
      />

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
            label="amplitude x₀ (release displacement)"
            value={x0}
            min={0.2}
            max={1.5}
            step={0.01}
            display={`${fmt(x0)} m`}
            onChange={setX0}
          />
          <SliderRow
            label={<span className="text-amber-300">damping γ — a = −ω²x − 2γv</span>}
            value={gamma}
            min={0}
            max={1.2}
            step={0.01}
            display={`${fmt(gamma)} s⁻¹`}
            onChange={setGamma}
          />
          <SliderRow
            label={<span style={{ color: COL_PROBE }}>probe displacement x</span>}
            value={probeFrac}
            min={-0.98}
            max={0.98}
            step={0.01}
            display={`${fmt(probeX)} m = ${fmt(probeFrac, 2)} x₀`}
            onChange={setProbeFrac}
          />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={togglePause} active={paused}>
              {paused ? "Run" : "Pause"}
            </Btn>
            <Btn onClick={handleReset} tone="slate">
              Restart
            </Btn>
            <Btn onClick={() => setGamma(0)} active={undamped} tone="slate">
              γ = 0
            </Btn>
            <Btn onClick={() => setGamma(0.25)} active={Math.abs(gamma - 0.25) < 1e-9} tone="slate">
              γ = 0.25
            </Btn>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="ω√(x₀² − x²) at the probe"
            value={`${fmt(vPred, 3)} m s⁻¹`}
            sub="what the formula predicts"
            tone="rose"
          />
          <Stat
            label="measured |v| passing that x"
            value={live.probeV >= 0 ? `${fmt(live.probeV, 3)} m s⁻¹` : "waiting for a pass…"}
            sub={
              live.probeV < 0
                ? "the mass has not been there yet"
                : probeOk
                  ? "✓ matches the formula"
                  : "below prediction — damping has eaten the amplitude"
            }
            tone={probeOk ? "emerald" : live.probeV >= 0 ? "amber" : "slate"}
          />
          <Stat
            label="measured |v| at x = 0"
            value={live.vAtZero >= 0 ? `${fmt(live.vAtZero, 3)} m s⁻¹` : "…"}
            sub={`ωx₀ = ${fmt(w * x0, 3)} — the v-axis intercept`}
            tone={
              live.vAtZero >= 0 && Math.abs(live.vAtZero - w * x0) < 0.01 * w * x0 ? "emerald" : "sky"
            }
          />
          <Stat
            label="measured |x| when v = 0"
            value={live.xAtRest >= 0 ? `${fmt(live.xAtRest, 3)} m` : "…"}
            sub={`x₀ = ${fmt(x0, 3)} — the x-axis intercept`}
            tone={live.xAtRest >= 0 && Math.abs(live.xAtRest - x0) < 0.01 * x0 ? "emerald" : "teal"}
          />
          <Stat
            label="shape of the trace"
            value={undamped ? "closed ellipse" : "inward spiral"}
            sub={undamped ? "same loop every cycle" : "same centre, shrinking intercepts"}
            tone={undamped ? "teal" : "amber"}
          />
          <Stat
            label="damped ω"
            value={wd > 0 ? `${fmt(wd, 3)} rad s⁻¹` : "overdamped"}
            sub={`√(ω² − γ²) — ${undamped ? "equals ω when γ = 0" : "slightly below ω"}`}
            tone="slate"
          />
        </div>
      </div>

      <Note>
        The dashed curve is the equation v = ±ω√(x₀² − x²) plotted for every x at once; the solid
        curve is where the numerically integrated mass has actually been. With γ = 0 they lie on top
        of one another, and the two intercepts are measured by catching |v| at the instant x crosses 0
        and |x| at the instant v crosses 0 — not read off the formula. There is no time axis anywhere
        on this plot, which is exactly why v = ±ω√(x₀² − x²) is the tool for questions that give you a
        position and no clock. Turn damping up and the closed loop becomes a spiral about the same
        centre: x₀ and ωx₀ shrink together, so the prediction at a fixed probe x drifts above the
        measured value.
      </Note>
    </Card>
  );
}
