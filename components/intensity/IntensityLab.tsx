"use client";

import { useEffect, useRef, useState } from "react";
import {
  BEAM_AREA,
  GEOMETRIES,
  GEOMETRY_ORDER,
  R_MAX,
  R_MIN,
  WaveField,
  amplitudeRel,
  beamClamped,
  collectedPower,
  intensityAt,
  wavefrontMeasure,
  type Geometry,
} from "./physics";
import IntensityScene from "./IntensityScene";
import SpreadGraph, { type GraphView } from "./SpreadGraph";

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className="font-mono text-xs text-rose-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-rose-400"
      />
      {hint && <p className="mt-1 text-[10px] leading-snug text-slate-500">{hint}</p>}
    </label>
  );
}

function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}>
      {title && (
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function fmtVal(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return "—";
  if (v !== 0 && (Math.abs(v) < 0.01 || Math.abs(v) >= 1e4)) return v.toExponential(2);
  return v.toFixed(digits);
}

type Flash = { key: number; text: string };

export default function IntensityLab() {
  const fieldRef = useRef<WaveField | null>(null);
  if (fieldRef.current === null) fieldRef.current = new WaveField();
  const field = fieldRef.current;

  const [mounted, setMounted] = useState(false);
  const [geometry, setGeometry] = useState<Geometry>("sphere");
  const [P, setP] = useState(2.0);
  const [rDet, setRDet] = useState(5.0);
  const [detSize, setDetSize] = useState(0.25);
  const [logMode, setLogMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rFront, setRFront] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);

  // mutable bridge to the canvas graphs — no re-render needed per drag frame
  const viewRef = useRef<GraphView>({ rDet: 5.0, geometry: "sphere", logMode: false });

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    viewRef.current = { rDet, geometry, logMode };
  }, [rDet, geometry, logMode]);

  useEffect(() => {
    field.paused = paused;
  }, [field, paused]);

  // ~5 Hz poll — the only render-loop → React bridge (front-shell radius)
  useEffect(() => {
    const id = window.setInterval(() => setRFront(field.frontRadius()), 200);
    return () => window.clearInterval(id);
  }, [field]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 3500);
    return () => window.clearTimeout(id);
  }, [flash]);

  const geo = GEOMETRIES[geometry];
  const isRipple = geometry === "ripple";

  // ── exact values, straight from the laws ────────────────────────────────
  const I = intensityAt(geometry, P, rDet);
  const I1 = intensityAt(geometry, P, 1);
  const aRel = amplitudeRel(geometry, rDet); // A(r)/A(1 m)
  const sqrtIRatio = Math.sqrt(I / I1); // must equal aRel — the SHM chain
  const Prx = collectedPower(geometry, P, rDet, detSize);
  const clamped = beamClamped(geometry, detSize);

  const front = Math.max(rFront, 0.2);
  const frontMeasure = wavefrontMeasure(geometry, front);
  const frontPower = intensityAt(geometry, P, front) * frontMeasure; // ≡ P

  const canDoubleR = rDet * 2 <= R_MAX;
  const canDoubleA = detSize * 2 <= 1;

  const doubleR = () => {
    const rNew = rDet * 2;
    const f = intensityAt(geometry, P, rNew) / intensityAt(geometry, P, rDet);
    const fa = amplitudeRel(geometry, rNew) / amplitudeRel(geometry, rDet);
    setRDet(rNew);
    setFlash({
      key: Date.now(),
      text:
        f === 1
          ? "r ×2 → I ×1, A ×1 — a beam doesn't spread. Pure ratio, no absolute numbers needed."
          : `r ×2 → I ÷${(1 / f).toFixed(1 / f % 1 === 0 ? 0 : 2)} · A ÷${(1 / fa).toFixed(1 / fa % 1 === 0 ? 0 : 2)} — pure ratio, no absolute numbers needed.`,
    });
  };

  const doubleA = () => {
    const before = collectedPower(geometry, P, rDet, detSize);
    const after = collectedPower(geometry, P, rDet, detSize * 2);
    const f = after / before;
    setDetSize(detSize * 2);
    setFlash({
      key: Date.now(),
      text:
        geometry === "beam" && f < 1.999
          ? `${isRipple ? "width" : "area"} ×2 → P_rx ×${f.toFixed(2)} (already catching the whole beam, capped at P) · I UNCHANGED.`
          : `${isRipple ? "width" : "area"} ×2 → P_rx ×2 · I at detector UNCHANGED — detector size changes power collected, never intensity.`,
    });
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Intensity &amp; Spreading Lab
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">
              H2 Physics · Waves — one source power P, four geometries, four spreading laws
            </p>
          </div>
          <button
            onClick={() => setPaused((p) => !p)}
            className="rounded-md border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
          >
            {paused ? "Resume waves" : "Pause waves"}
          </button>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="h-[400px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 lg:h-[440px]">
              {mounted && (
                <IntensityScene
                  field={field}
                  geometry={geometry}
                  rDet={rDet}
                  detSize={detSize}
                  P={P}
                />
              )}
            </div>

            <Card title="I vs r — all four geometries, relative to the value at 1 m">
              <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                {GEOMETRY_ORDER.map((g) => (
                  <span key={g} className="flex items-center gap-1.5">
                    <span
                      className={`h-0.5 w-4 rounded ${g === "hemisphere" ? "border-b border-dashed" : ""}`}
                      style={
                        g === "hemisphere"
                          ? { borderColor: GEOMETRIES[g].color }
                          : { backgroundColor: GEOMETRIES[g].color }
                      }
                    />
                    {GEOMETRIES[g].short}
                  </span>
                ))}
                <button
                  onClick={() => setLogMode((m) => !m)}
                  className={`ml-auto rounded-md border px-2 py-1 font-medium transition-colors ${
                    logMode
                      ? "border-rose-400/60 bg-rose-400/10 text-rose-300"
                      : "border-slate-700 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  log–log {logMode ? "ON" : "OFF"}
                </button>
              </div>
              <SpreadGraph view={viewRef} kind="I" height="h-48" />
              <details className="mt-1">
                <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  {logMode
                    ? "Power laws are straight lines in log–log: gradient −2 (sphere & hemisphere), −1 (ripple), 0 (beam). Hemisphere is dashed — same slope as the sphere, but its absolute I is ×2 at every r."
                    : "Normalised to I(1 m) so all four overlay. Hemisphere is dashed — same 1/r² shape as the sphere, but its absolute I is ×2 at every r. Flip to log–log to see the slopes."}
                </p>
              </details>
              <div className="mt-3 border-t border-slate-800 pt-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  A vs r — amplitude, relative to 1 m (A ∝ √I)
                </p>
                <SpreadGraph view={viewRef} kind="A" height="h-28" />
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    Same overlay for amplitude: A ∝ 1/r (sphere, hemisphere), 1/√r (ripple),
                    constant (beam) — log–log slopes −1, −½, 0.
                  </p>
                </details>
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> press r ×2 — watch I divide by 4.
            </div>
            <Card title="Geometry — the core control">
              <div className="grid grid-cols-2 gap-1.5">
                {GEOMETRY_ORDER.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGeometry(g)}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                      geometry === g
                        ? "border-rose-400/60 bg-rose-400/10 text-rose-300"
                        : "border-slate-700 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {GEOMETRIES[g].name}
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                <p className="font-mono text-sm text-rose-300">{geo.law}</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-300">{geo.ampLaw}</p>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">{geo.lawNote}</p>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  Valid for: point source · uniform emission · no absorption
                </p>
              </div>
            </Card>

            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Source power P"
                  value={P}
                  min={0.5}
                  max={10}
                  step={0.1}
                  display={`${P.toFixed(1)} W`}
                  onChange={setP}
                />
                <Slider
                  label="Detector distance r"
                  value={rDet}
                  min={R_MIN}
                  max={R_MAX}
                  step={0.1}
                  display={`${rDet.toFixed(1)} m`}
                  hint="Drag out — watch I fall on the curve."
                  onChange={setRDet}
                />
                <Slider
                  label={isRipple ? "Detector width w" : "Detector area A_det"}
                  value={detSize}
                  min={0.01}
                  max={1}
                  step={0.01}
                  display={`${detSize.toFixed(2)} ${isRipple ? "m" : "m²"}`}
                  hint="Changes power collected, never I."
                  onChange={setDetSize}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={doubleR}
                    disabled={!canDoubleR}
                    className="rounded-md border border-rose-400/50 bg-rose-400/10 px-2 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-transparent disabled:text-slate-600"
                  >
                    r ×2
                  </button>
                  <button
                    onClick={doubleA}
                    disabled={!canDoubleA}
                    className="rounded-md border border-rose-400/50 bg-rose-400/10 px-2 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-400/20 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-transparent disabled:text-slate-600"
                  >
                    {isRipple ? "width" : "area"} ×2
                  </button>
                </div>
                {flash && (
                  <p
                    key={flash.key}
                    className="animate-pulse rounded-md border border-rose-400/40 bg-rose-400/10 p-2 text-[11px] leading-snug text-rose-200"
                  >
                    {flash.text}
                  </p>
                )}
              </div>
            </Card>

            <Card title="At the detector">
              <dl className="space-y-2 font-mono text-sm">
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">I ({geo.unitI.split(" ")[0]})</dt>
                  <dd className="text-rose-300">{fmtVal(I)}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">A(r) / A(1 m)</dt>
                  <dd className="text-slate-200">{fmtVal(aRel)}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">√( I(r) / I(1 m) )</dt>
                  <dd className="text-emerald-400">{fmtVal(sqrtIRatio)}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">
                    P_rx = I × {isRipple ? "w" : "A_det"}
                  </dt>
                  <dd className="text-sky-300">{fmtVal(Prx)} W</dd>
                </div>
              </dl>
              {isRipple && (
                <p className="mt-2 text-[10px] leading-snug text-slate-500">
                  Ripple I is W/m — detector counts by width, not area.
                </p>
              )}
              {clamped && (
                <p className="mt-2 text-[10px] leading-snug text-amber-300/90">
                  Detector wider than the beam ({BEAM_AREA} m²) — it catches the whole beam, so
                  P_rx = P.
                </p>
              )}
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                Middle rows always agree: A ∝ √I.
              </p>
            </Card>

            <Card title="Power through the current wavefront">
              <dl className="space-y-2 font-mono text-sm">
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">wavefront radius</dt>
                  <dd className="text-slate-200">{front.toFixed(1)} m</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">
                    {geometry === "sphere" && "area 4πr²"}
                    {geometry === "hemisphere" && "area 2πr²"}
                    {geometry === "ripple" && "ring length 2πr"}
                    {geometry === "beam" && "cross-section"}
                  </dt>
                  <dd className="text-slate-200">
                    {fmtVal(frontMeasure, 1)} {isRipple ? "m" : "m²"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">I × {isRipple ? "length" : "area"}</dt>
                  <dd className="text-emerald-400">{fmtVal(frontPower)} W</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">source P</dt>
                  <dd className="text-rose-300">{fmtVal(P)} W</dd>
                </div>
              </dl>
              <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
                Equal at every radius — spread thinner, never lost.
              </p>
            </Card>
          </div>
        </div>

        <Card className="mt-4">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-300">
              What this confirms
            </summary>
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-xs leading-relaxed text-slate-300 md:grid-cols-2">
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">&ldquo;Intensity, I&rdquo;</span> — I
                is rate of energy per unit area: every I readout here is literally P divided by the
                wavefront it crosses.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">
                  &ldquo;Geometry decides the law&rdquo;
                </span>{" "}
                — the toggle proves each case: sphere 1/r², hemisphere 1/r² at double strength,
                ripple 1/r, beam constant — log–log slopes −2, −1, 0.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">
                  &ldquo;The intensity chain from SHM&rdquo;
                </span>{" "}
                — A ∝ √I: the A readout and √(I/I₁) stay identical no matter what you drag.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">
                  &ldquo;Receiver questions&rdquo;
                </span>{" "}
                — the area ×2 button doubles power collected while I sits still: detector size
                changes P_rx, never intensity.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">
                  &ldquo;Boundary/dilution: energy NOT lost&rdquo;
                </span>{" "}
                — I × wavefront area equals P exactly as the shell expands: dimmer only because the
                same power is spread thinner.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-rose-400">›</span>
              <span>
                <span className="font-semibold text-slate-100">
                  &ldquo;Proportionality → ratio, always&rdquo;
                </span>{" "}
                — the doubling buttons answer with pure ratios (÷4, ÷2, ×2) — no absolute numbers
                needed, exactly how exam questions want it.
              </span>
            </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
