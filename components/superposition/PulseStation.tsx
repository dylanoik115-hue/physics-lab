"use client";

import { useEffect, useRef, useState } from "react";
import PulseScene, { type PulseHud } from "./PulseScene";
import {
  L,
  T_END,
  T_MEET,
  X0_A,
  X0_B,
  fmt,
  maxAbsDisplacement,
  maxAbsVelocity,
  measuredPeakNear,
  pulseCentre,
  resultantY,
  signedAmp,
  slopeIsDefined,
  type PulseRuntime,
  type PulseShape,
  type PulseSpec,
} from "./physics";
import { Btn, Card, Note, SliderRow, Stat } from "./ui";

const SHAPES: { id: PulseShape; label: string }[] = [
  { id: "gaussian", label: "Gaussian" },
  { id: "square", label: "Square" },
  { id: "triangle", label: "Triangle" },
];

const ST_W = 360; // space–time bitmap columns (x)
const ST_H = 220; // rows (t)

/** Diverging map on the page background: +y → fuchsia, −y → sky, 0 → near-black. */
function stColour(v: number, out: Uint8ClampedArray, o: number) {
  const m = Math.min(1, Math.abs(v));
  const r0 = 11;
  const g0 = 15;
  const b0 = 23;
  const [r1, g1, b1] = v >= 0 ? [232, 121, 249] : [56, 189, 248];
  out[o] = r0 + (r1 - r0) * m;
  out[o + 1] = g0 + (g1 - g0) * m;
  out[o + 2] = b0 + (b1 - b0) * m;
  out[o + 3] = 255;
}

export default function PulseStation() {
  const [shapeA, setShapeA] = useState<PulseShape>("gaussian");
  const [shapeB, setShapeB] = useState<PulseShape>("gaussian");
  const [ampA, setAmpA] = useState(0.3);
  const [ampB, setAmpB] = useState(0.3);
  const [widA, setWidA] = useState(0.6);
  const [widB, setWidB] = useState(0.6);
  const [invB, setInvB] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const [showComp, setShowComp] = useState(true);
  const [tick, setTick] = useState(0); // 5 Hz mirror of sim time

  const a: PulseSpec = {
    shape: shapeA,
    A: ampA,
    w: widA,
    x0: X0_A,
    dir: 1,
    inverted: false,
  };
  const b: PulseSpec = {
    shape: shapeB,
    A: ampB,
    w: widB,
    x0: X0_B,
    dir: -1,
    inverted: invB,
  };

  const runtime = useRef<PulseRuntime>({
    a,
    b,
    t: 0,
    playing: true,
    slow: false,
    showComponents: true,
    lastReadout: -1,
  });
  const hud = useRef<PulseHud>({ update: () => {} });

  // mirror React state into the ref the 60 fps loop reads
  runtime.current.a = a;
  runtime.current.b = b;
  runtime.current.playing = playing;
  runtime.current.slow = slow;
  runtime.current.showComponents = showComp;

  const timeInputRef = useRef<HTMLInputElement | null>(null);
  const markerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const stCanvasRef = useRef<HTMLCanvasElement | null>(null);

  hud.current.update = (rt: PulseRuntime) => {
    if (timeInputRef.current && !draggingRef.current)
      timeInputRef.current.value = String(rt.t);
    if (markerRef.current)
      markerRef.current.style.top = `${(rt.t / T_END) * 100}%`;
    if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
      rt.lastReadout = rt.t;
      setTick(rt.t);
    }
  };

  // space–time map: y(x, t) over the whole run. Redrawn only when a pulse
  // parameter changes — never inside the animation loop.
  useEffect(() => {
    const canvas = stCanvasRef.current;
    if (!canvas) return;
    canvas.width = ST_W;
    canvas.height = ST_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(ST_W, ST_H);
    // rebuilt from primitives so this effect fires on parameter change only,
    // never on the 5 Hz readout re-render
    const pa: PulseSpec = {
      shape: shapeA,
      A: ampA,
      w: widA,
      x0: X0_A,
      dir: 1,
      inverted: false,
    };
    const pb: PulseSpec = {
      shape: shapeB,
      A: ampB,
      w: widB,
      x0: X0_B,
      dir: -1,
      inverted: invB,
    };
    const norm = Math.max(1e-9, ampA + ampB);
    for (let j = 0; j < ST_H; j++) {
      const tRow = (j / (ST_H - 1)) * T_END;
      for (let i = 0; i < ST_W; i++) {
        const x = (i / (ST_W - 1)) * L;
        stColour(resultantY(pa, pb, x, tRow) / norm, img.data, (j * ST_W + i) * 4);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [shapeA, shapeB, ampA, ampB, widA, widB, invB]);

  function setTime(t: number) {
    const c = Math.max(0, Math.min(T_END, t));
    runtime.current.t = c;
    runtime.current.lastReadout = -1;
    setTick(c);
    if (timeInputRef.current) timeInputRef.current.value = String(c);
  }

  function jump(t: number) {
    setPlaying(false);
    runtime.current.playing = false;
    setTime(t);
  }

  function makeEqualOpposite() {
    setShapeB(shapeA);
    setAmpB(ampA);
    setWidB(widA);
    setInvB(true);
  }

  const t = tick;
  const xcA = pulseCentre(a, t);
  const xcB = pulseCentre(b, t);
  const separated = Math.abs(xcA - xcB) > 1.5 * (a.w + b.w);
  const peakA = measuredPeakNear(a, b, a, t);
  const peakB = measuredPeakNear(a, b, b, t);
  const maxY = maxAbsDisplacement(a, b, t);
  const vDefined = slopeIsDefined(shapeA) && slopeIsDefined(shapeB);
  const maxV = vDefined ? maxAbsVelocity(a, b, t) : NaN;
  const flat = maxY < 5e-4;
  const restoredA = separated && Math.abs(Math.abs(peakA) - ampA) < 1e-3;
  const restoredB = separated && Math.abs(Math.abs(peakB) - ampB) < 1e-3;

  return (
    <Card title="Station 1 — Pulses pass through each other" badge="resultant = y₁ + y₂">
      <div className="relative h-[38vh] min-h-[280px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0b0f17]">
        <PulseScene runtime={runtime} hud={hud} />
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-1.5">
          <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2 py-1 font-mono text-[10px] text-sky-300 backdrop-blur">
            — pulse 1
          </span>
          <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2 py-1 font-mono text-[10px] text-amber-300 backdrop-blur">
            — pulse 2
          </span>
          <span className="rounded-md border border-fuchsia-700/60 bg-fuchsia-950/60 px-2 py-1 font-mono text-[10px] font-bold text-fuchsia-300 backdrop-blur">
            — resultant (what the string does)
          </span>
        </div>
        {flat && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-md border border-fuchsia-500/70 bg-fuchsia-500/20 px-3 py-1.5 text-xs font-bold text-fuchsia-200 backdrop-blur">
            STRING IS FLAT — |y| &lt; 0.5 mm everywhere
          </div>
        )}
        <span className="pointer-events-none absolute bottom-2 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
          drag — orbit · scroll — zoom
        </span>
      </div>

      {/* time scrub */}
      <div className="mt-4">
        <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
          <span className="text-slate-300">time t</span>
          <span className="font-mono text-fuchsia-300">
            {fmt(t, 3)} s{" "}
            <span className="text-slate-500">
              (centres meet at t = {fmt(T_MEET, 3)} s)
            </span>
          </span>
        </div>
        <input
          ref={timeInputRef}
          type="range"
          min={0}
          max={T_END}
          step={0.005}
          defaultValue={0}
          onPointerDown={() => {
            draggingRef.current = true;
            setPlaying(false);
            runtime.current.playing = false;
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onChange={(e) => setTime(Number(e.target.value))}
          className="w-full cursor-pointer"
          style={{ accentColor: "#e879f9" }}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Btn onClick={() => setPlaying((p) => !p)} active={playing}>
            {playing ? "⏸ pause" : "▶ play"}
          </Btn>
          <Btn onClick={() => setSlow((s) => !s)} active={slow}>
            slow-mo ¼×
          </Btn>
          <Btn onClick={() => jump(runtime.current.t - 0.05)}>− 0.05 s</Btn>
          <Btn onClick={() => jump(runtime.current.t + 0.05)}>+ 0.05 s</Btn>
          <Btn onClick={() => jump(T_MEET)}>⟶ jump to full overlap</Btn>
          <Btn onClick={() => jump(T_END)}>⟶ after crossing</Btn>
          <Btn onClick={() => jump(0)}>reset t</Btn>
          <Btn onClick={() => setShowComp((s) => !s)} active={showComp}>
            components {showComp ? "on" : "off"}
          </Btn>
          <Btn onClick={makeEqualOpposite} tone="slate">
            set equal &amp; opposite
          </Btn>
        </div>
      </div>

      {/* controls */}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-sky-900/60 bg-slate-950/40 p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-sky-300">
            Pulse 1 — travelling +x
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SHAPES.map((s) => (
              <Btn key={s.id} onClick={() => setShapeA(s.id)} active={shapeA === s.id}>
                {s.label}
              </Btn>
            ))}
          </div>
          <div className="space-y-3">
            <SliderRow
              label="amplitude A₁"
              value={ampA}
              min={0.05}
              max={0.5}
              step={0.01}
              display={`${fmt(ampA)} m`}
              onChange={setAmpA}
            />
            <SliderRow
              label="half-width w₁"
              value={widA}
              min={0.25}
              max={1.2}
              step={0.05}
              display={`${fmt(widA)} m`}
              onChange={setWidA}
            />
          </div>
        </div>

        <div className="rounded-lg border border-amber-900/60 bg-slate-950/40 p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-300">
            Pulse 2 — travelling −x
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SHAPES.map((s) => (
              <Btn key={s.id} onClick={() => setShapeB(s.id)} active={shapeB === s.id}>
                {s.label}
              </Btn>
            ))}
            <Btn onClick={() => setInvB((v) => !v)} active={invB}>
              {invB ? "inverted ↓" : "upright ↑"}
            </Btn>
          </div>
          <div className="space-y-3">
            <SliderRow
              label="amplitude A₂"
              value={ampB}
              min={0.05}
              max={0.5}
              step={0.01}
              display={`${invB ? "−" : "+"}${fmt(ampB)} m`}
              onChange={setAmpB}
            />
            <SliderRow
              label="half-width w₂"
              value={widB}
              min={0.25}
              max={1.2}
              step={0.05}
              display={`${fmt(widB)} m`}
              onChange={setWidB}
            />
          </div>
        </div>
      </div>

      {/* readouts */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          label="largest |y| on string"
          value={`${fmt(maxY, 4)} m`}
          sub={flat ? "flat — the two displacements cancel exactly" : "peak of the sum"}
          tone={flat ? "emerald" : "fuchsia"}
        />
        <Stat
          label="largest |∂y/∂t|"
          value={vDefined ? `${fmt(maxV, 3)} m s⁻¹` : "—"}
          sub={
            vDefined
              ? "peaks when the string is flat → energy is all kinetic"
              : "square pulse has vertical sides — slope undefined there"
          }
          tone="amber"
        />
        <Stat
          label="pulse 1 peak, measured off the resultant"
          value={`${fmt(peakA, 3)} m`}
          sub={
            restoredA
              ? `= A₁ = ${fmt(ampA)} m ✓ unchanged`
              : separated
                ? `launched at ${fmt(signedAmp(a))} m`
                : "overlapping — not a clean reading"
          }
          tone={restoredA ? "emerald" : "sky"}
        />
        <Stat
          label="pulse 2 peak, measured off the resultant"
          value={`${fmt(peakB, 3)} m`}
          sub={
            restoredB
              ? `= ${invB ? "−" : ""}A₂ = ${fmt(signedAmp(b))} m ✓ unchanged`
              : separated
                ? `launched at ${fmt(signedAmp(b))} m`
                : "overlapping — not a clean reading"
          }
          tone={restoredB ? "emerald" : "amber"}
        />
      </div>

      {/* space–time map */}
      <div className="mt-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Space–time map of the resultant
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            x → across (0…{L} m) · t ↓ down (0…{T_END} s) · pink +y · blue −y
          </span>
        </div>
        <div className="relative w-full overflow-hidden rounded-lg border border-slate-800">
          <canvas ref={stCanvasRef} className="block h-[190px] w-full" />
          <div
            ref={markerRef}
            className="pointer-events-none absolute left-0 h-px w-full bg-fuchsia-300/80"
            style={{ top: "0%" }}
          />
        </div>
        <Note>
          Two straight tracks with opposite gradients: each pulse keeps a constant speed and a
          constant shape right through the crossing. Where the tracks meet, the colour is the
          SUM — for equal-and-opposite pulses that row goes black across the whole width, which
          is the flat string. Above and below that row the two tracks continue with their
          original colour and width, unbent and undimmed.
        </Note>
      </div>
    </Card>
  );
}
