"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FieldCanvas, { type FieldView } from "./FieldCanvas";
import ScreenGraph, { type ScreenView } from "./ScreenGraph";
import {
  PRESETS,
  PRESET_ORDER,
  findPeaks,
  pathDifference,
  pathLengths,
  screenProfile,
  visibility,
  wavelengthToRGB,
  yForOrder,
  type PresetId,
} from "./physics";

/* ── small shared bits, matched to the other labs ───────────────────────── */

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

function Row({
  k,
  v,
  tone = "text-slate-200",
}: {
  k: string;
  v: string;
  tone?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-400">{k}</dt>
      <dd className={`font-mono text-sm ${tone}`}>{v}</dd>
    </div>
  );
}

const PROBE_MS = 120;

function fmtFreq(f: number): string {
  if (f >= 1e12) return `${(f / 1e12).toFixed(0)} THz`;
  if (f >= 1e9) return `${(f / 1e9).toFixed(2)} GHz`;
  if (f >= 1e3) return `${(f / 1e3).toFixed(2)} kHz`;
  return `${f.toFixed(0)} Hz`;
}

export default function InterferenceLab() {
  const [presetId, setPresetId] = useState<PresetId>("water");
  const preset = PRESETS[presetId];

  const [lamD, setLamD] = useState(preset.def.lam);
  const [aD, setAD] = useState(preset.def.a);
  const [dD, setDD] = useState(preset.def.d);

  const [breakFreq, setBreakFreq] = useState(false);
  const [breakPhase, setBreakPhase] = useState(false);
  const [breakAmp, setBreakAmp] = useState(false);
  const [showLines, setShowLines] = useState(true);
  const [showRings, setShowRings] = useState(true);
  const [showApprox, setShowApprox] = useState(true);
  const [paused, setPaused] = useState(false);

  const lamSI = lamD * preset.lamSI;
  const aSI = aD * preset.aSI;
  const dSI = dD * preset.dSI;
  const yHalf = preset.yHalfSI;

  const A1 = 1;
  const A2 = breakAmp ? 0.25 : 1;
  const gamma = breakFreq || breakPhase ? 0 : 1;

  // probe lives in a ref (drawn at 60 fps) with a throttled copy for readouts
  const probeRef = useRef(0);
  const [probeY, setProbeY] = useState(0);
  const lastPush = useRef(0);
  const onProbe = useCallback((y: number, final: boolean) => {
    const now = performance.now();
    if (!final && now - lastPush.current < PROBE_MS) return;
    lastPush.current = now;
    setProbeY(y);
  }, []);

  // switching experiment resets the geometry to that experiment's defaults
  const choosePreset = (id: PresetId) => {
    const p = PRESETS[id];
    setPresetId(id);
    setLamD(p.def.lam);
    setAD(p.def.a);
    setDD(p.def.d);
    setShowRings(p.rings);
    probeRef.current = 0;
    setProbeY(0);
  };

  /* ── measurement taken off the computed pattern ─────────────────────── */
  const analysis = useMemo(() => {
    const prof = screenProfile(2401, yHalf, aSI, lamSI, dSI, A1, A2, gamma);
    const V = visibility(prof.exact);
    const peaks = V > 1e-3 ? findPeaks(prof.ys, prof.exact) : [];
    let measured: number | null = null;
    if (peaks.length >= 2) {
      let i0 = 0;
      for (let i = 1; i < peaks.length; i++) {
        if (Math.abs(peaks[i].y) < Math.abs(peaks[i0].y)) i0 = i;
      }
      const nb = i0 + 1 < peaks.length ? peaks[i0 + 1] : peaks[i0 - 1];
      measured = Math.abs(nb.y - peaks[i0].y);
    }
    return { V, measured, peakYs: peaks.map((p) => p.y) };
  }, [yHalf, aSI, lamSI, dSI, A1, A2, gamma]);

  const formulaX = (lamSI * dSI) / aSI;
  const lamFromFringes = analysis.measured !== null ? (aSI * analysis.measured) / dSI : null;
  const pctDiff =
    analysis.measured !== null ? ((analysis.measured - formulaX) / formulaX) * 100 : null;

  /* ── probe numbers ──────────────────────────────────────────────────── */
  const [r1, r2] = pathLengths(aSI, dSI, probeY);
  const delta = pathDifference(aSI, dSI, probeY);
  const mSigned = delta / lamSI;
  const m = Math.abs(mSigned);
  const nearInt = Math.abs(m - Math.round(m));
  const nearHalf = Math.abs(m - (Math.round(m - 0.5) + 0.5));

  let verdict: { text: string; cls: string };
  if (gamma === 0) {
    verdict = {
      text: "NO STEADY FRINGE — sources not coherent",
      cls: "border-slate-600 bg-slate-800/70 text-slate-300",
    };
  } else if (nearInt < 0.04) {
    const n = Math.round(m);
    verdict = {
      text: n === 0 ? "BRIGHT (Δ = 0, equal paths)" : `BRIGHT (Δ = ${n}λ)`,
      cls: "border-rose-400/60 bg-rose-400/15 text-rose-200",
    };
  } else if (nearHalf < 0.04) {
    verdict = {
      text: `DARK (Δ = ${(Math.round(m - 0.5) + 0.5).toFixed(1)}λ)`,
      cls: "border-slate-500 bg-slate-800 text-slate-300",
    };
  } else {
    verdict = {
      text: `PARTIAL (Δ = ${m.toFixed(2)}λ)`,
      cls: "border-sky-400/50 bg-sky-400/10 text-sky-200",
    };
  }

  const snapTo = (kind: "bright" | "dark") => {
    const mNow = pathDifference(aSI, dSI, probeRef.current) / lamSI;
    const sign = mNow >= 0 ? 1 : -1;
    const lim = aSI / lamSI;
    const start = Math.abs(kind === "bright" ? Math.round(mNow) : Math.round(mNow - 0.5) + 0.5);
    const minMag = kind === "bright" ? 0 : 0.5;
    let y = 0;
    for (let mag = start; mag >= minMag; mag -= 1) {
      if (mag >= lim - 1e-9) continue;
      const yy = yForOrder(sign * mag, aSI, lamSI, dSI);
      if (yy !== null && Math.abs(yy) <= yHalf) {
        y = yy;
        break;
      }
    }
    probeRef.current = y;
    setProbeY(y);
  };

  /* ── mutable bridges into the two canvases ──────────────────────────── */
  const fieldView = useRef<FieldView>({
    lam: lamSI,
    a: aSI,
    D: dSI,
    A1,
    A2,
    gamma,
    breakFreq,
    breakPhase,
    showLines,
    showRings,
    spectral: preset.spectral,
    lamNm: lamSI / 1e-9,
    paused,
    xMin: -0.06 * preset.xMaxSI,
    xMax: preset.xMaxSI,
    yHalf,
    xUnit: preset.dUnit,
    xUnitSI: preset.dSI,
  });
  const screenView = useRef<ScreenView>({
    lam: lamSI,
    a: aSI,
    D: dSI,
    A1,
    A2,
    gamma,
    yHalf,
    spectral: preset.spectral,
    lamNm: lamSI / 1e-9,
    showApprox,
    yUnit: preset.aUnit,
    yUnitSI: preset.aSI,
    measured: analysis.measured,
    peaks: analysis.peakYs,
  });

  useEffect(() => {
    fieldView.current = {
      lam: lamSI,
      a: aSI,
      D: dSI,
      A1,
      A2,
      gamma,
      breakFreq,
      breakPhase,
      showLines,
      showRings: showRings && preset.rings,
      spectral: preset.spectral,
      lamNm: lamSI / 1e-9,
      paused,
      xMin: -0.06 * preset.xMaxSI,
      xMax: preset.xMaxSI,
      yHalf,
      xUnit: preset.dUnit,
      xUnitSI: preset.dSI,
    };
    screenView.current = {
      lam: lamSI,
      a: aSI,
      D: dSI,
      A1,
      A2,
      gamma,
      yHalf,
      spectral: preset.spectral,
      lamNm: lamSI / 1e-9,
      showApprox,
      yUnit: preset.aUnit,
      yUnitSI: preset.aSI,
      measured: analysis.measured,
      peaks: analysis.peakYs,
    };
  });

  /* ── formatting ─────────────────────────────────────────────────────── */
  const inA = (v: number, dp = 2) => `${(v / preset.aSI).toFixed(dp)} ${preset.aUnit}`;
  const inLam = (v: number) => `${(v / preset.lamSI).toFixed(preset.lamDp)} ${preset.lamUnit}`;
  const inD = (v: number) => `${(v / preset.dSI).toPrecision(8)} ${preset.dUnit}`;
  const ratio = aSI / lamSI;
  const swatch = preset.spectral ? wavelengthToRGB(lamD) : null;
  const freq = preset.speed !== null ? preset.speed / lamSI : null;
  const ordersEachSide = Math.floor(ratio - 1e-9);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Two-Source Interference Lab
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">
              H2 Physics · Superposition — two sources, one pattern, every fringe from Δ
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
            <Card title="Top-down field · S₁ and S₂ radiating · screen at x = D">
              <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#080c14]">
                <FieldCanvas
                  view={fieldView}
                  probe={probeRef}
                  onProbe={onProbe}
                  className="h-[340px] sm:h-[420px]"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-rose-300" />
                  antinodal, Δ = nλ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0 w-4 border-b border-dashed border-slate-400" />
                  nodal, Δ = (n+½)λ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-sky-400" />S₁P
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-amber-400" />S₂P · thick = Δ
                </span>
                <span className="ml-auto hidden sm:inline text-slate-600">
                  drag anywhere to move P
                </span>
              </div>
            </Card>

            <Card title="Along the screen — intensity and the measured fringe spacing">
              <ScreenGraph view={screenView} probe={probeRef} className="h-[230px]" />
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-rose-400" />
                  exact, from true S₁P and S₂P
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0 w-4 border-b border-dashed border-slate-400" />I ∝ cos²(πay/λD)
                </span>
                <button
                  onClick={() => setShowApprox((s) => !s)}
                  className={`ml-auto rounded-md border px-2 py-1 font-medium transition-colors ${
                    showApprox
                      ? "border-rose-400/60 bg-rose-400/10 text-rose-300"
                      : "border-slate-700 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  formula curve {showApprox ? "ON" : "OFF"}
                </button>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  Solid curve uses the exact path lengths S₁P = √(D² + (y − a/2)²) and S₂P = √(D² +
                  (y + a/2)²). Dashed curve uses the syllabus small-angle form, which replaces Δ with
                  ay/D. They sit on top of each other while D ≫ a; push a up or D down and the
                  dashed one starts to lag, which is exactly the limit of λ = ax/D.
                </p>
              </details>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> drag P until Δ = 2λ — it turns BRIGHT.
            </div>

            <Card title="Experiment">
              <div className="grid grid-cols-2 gap-1.5">
                {PRESET_ORDER.map((id) => (
                  <button
                    key={id}
                    onClick={() => choosePreset(id)}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                      presetId === id
                        ? "border-rose-400/60 bg-rose-400/10 text-rose-300"
                        : "border-slate-700 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {PRESETS[id].name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">{preset.context}</p>
            </Card>

            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Wavelength λ"
                  value={lamD}
                  min={preset.lamRange[0]}
                  max={preset.lamRange[1]}
                  step={preset.lamRange[2]}
                  display={`${lamD.toFixed(preset.lamDp)} ${preset.lamUnit}`}
                  hint="↑ λ → wider fringes"
                  onChange={setLamD}
                />
                <Slider
                  label="Source separation a"
                  value={aD}
                  min={preset.aRange[0]}
                  max={preset.aRange[1]}
                  step={preset.aRange[2]}
                  display={`${aD.toFixed(preset.aDp)} ${preset.aUnit}`}
                  hint="↑ a → narrower fringes"
                  onChange={setAD}
                />
                <Slider
                  label="Screen distance D"
                  value={dD}
                  min={preset.dRange[0]}
                  max={preset.dRange[1]}
                  step={preset.dRange[2]}
                  display={`${dD.toFixed(preset.dDp)} ${preset.dUnit}`}
                  hint="↑ D → wider fringes"
                  onChange={setDD}
                />
                <div className="rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                  <Row
                    k="a / λ"
                    v={ratio < 10 ? ratio.toFixed(2) : ratio.toFixed(0)}
                    tone="text-rose-300"
                  />
                  <Row k="orders each side" v={`${ordersEachSide}`} />
                  {freq !== null && <Row k="frequency f = v/λ" v={fmtFreq(freq)} />}
                  {swatch && (
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className="h-3 w-10 rounded"
                        style={{ backgroundColor: `rgb(${swatch[0]},${swatch[1]},${swatch[2]})` }}
                      />
                      <span className="text-[10px] text-slate-500">colour of {lamD} nm light</span>
                    </div>
                  )}
                  {ratio < 1 && (
                    <p className="mt-2 text-[10px] leading-snug text-amber-300/90">
                      a &lt; λ — only the central maximum exists, nowhere has Δ = λ.
                    </p>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setShowLines((s) => !s)}
                    className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      showLines
                        ? "border-rose-400/50 bg-rose-400/10 text-rose-300"
                        : "border-slate-700 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    loci {showLines ? "ON" : "OFF"}
                  </button>
                  {preset.rings && (
                    <button
                      onClick={() => setShowRings((s) => !s)}
                      className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        showRings
                          ? "border-rose-400/50 bg-rose-400/10 text-rose-300"
                          : "border-slate-700 text-slate-400 hover:bg-slate-800"
                      }`}
                    >
                      crests {showRings ? "ON" : "OFF"}
                    </button>
                  )}
                </div>
              </div>
            </Card>

            <Card title="Probe P on the screen">
              <div
                className={`mb-3 rounded-md border px-2.5 py-2 text-center text-xs font-bold tracking-wide ${verdict.cls}`}
              >
                {verdict.text}
              </div>
              <dl className="space-y-2">
                <Row k="position y" v={inA(probeY, preset.aDp + 1)} />
                <Row k="S₁P" v={inD(r1)} tone="text-sky-300" />
                <Row k="S₂P" v={inD(r2)} tone="text-amber-300" />
                <Row k="Δ = |S₂P − S₁P|" v={inLam(Math.abs(delta))} tone="text-amber-300" />
                <Row k="Δ / λ" v={m.toFixed(3)} tone="text-rose-300" />
              </dl>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => snapTo("bright")}
                  className="rounded-md border border-rose-400/50 bg-rose-400/10 px-1 py-1.5 text-[11px] font-medium text-rose-300 transition-colors hover:bg-rose-400/20"
                >
                  → bright
                </button>
                <button
                  onClick={() => snapTo("dark")}
                  className="rounded-md border border-slate-600 bg-slate-800/70 px-1 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-700"
                >
                  → dark
                </button>
                <button
                  onClick={() => {
                    probeRef.current = 0;
                    setProbeY(0);
                  }}
                  className="rounded-md border border-slate-700 px-1 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800"
                >
                  centre
                </button>
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                Δ is the thick amber piece of the longer path. Integer Δ/λ → crests meet crests.
              </p>
            </Card>

            <Card title="Fringe spacing — measured vs formula">
              <dl className="space-y-2">
                <Row
                  k="measured off the pattern"
                  v={analysis.measured !== null ? inA(analysis.measured, 3) : "—"}
                  tone="text-emerald-400"
                />
                <Row k="λD / a" v={inA(formulaX, 3)} tone="text-rose-300" />
                <Row
                  k="difference"
                  v={pctDiff !== null ? `${pctDiff >= 0 ? "+" : ""}${pctDiff.toFixed(2)} %` : "—"}
                  tone={
                    pctDiff !== null && Math.abs(pctDiff) > 4 ? "text-amber-300" : "text-slate-400"
                  }
                />
                <Row
                  k="λ back out: λ = ax/D"
                  v={lamFromFringes !== null ? inLam(lamFromFringes) : "—"}
                  tone="text-emerald-400"
                />
                <Row k="λ actually set" v={inLam(lamSI)} tone="text-rose-300" />
              </dl>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                {analysis.measured === null
                  ? "No second maximum inside the view — widen a or shorten D."
                  : pctDiff !== null && Math.abs(pctDiff) > 4
                    ? `Small-angle form off by ${Math.abs(pctDiff).toFixed(1)}% — D is no longer ≫ a.`
                    : `Measured spacing matches λD/a to ${Math.abs(pctDiff ?? 0).toFixed(1)}% — the formula is the small-angle case.`}
              </p>
            </Card>

            <Card title="Conditions for fringes to be seen">
              <div className="space-y-1.5">
                {(
                  [
                    {
                      on: !breakFreq,
                      set: () => setBreakFreq((b) => !b),
                      label: "Same frequency",
                      broken: "f₂ = 1.02 f₁ → pattern sweeps, average is flat",
                    },
                    {
                      on: !breakPhase,
                      set: () => setBreakPhase((b) => !b),
                      label: "Constant phase difference",
                      broken: "phase jumps at random → pattern jumps, average is flat",
                    },
                    {
                      on: !breakAmp,
                      set: () => setBreakAmp((b) => !b),
                      label: "Similar amplitude",
                      broken: "A₂ = 0.25 A₁ → dark fringes never reach zero",
                    },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.label}
                    onClick={c.set}
                    className={`w-full rounded-md border px-2.5 py-2 text-left transition-colors ${
                      c.on
                        ? "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15"
                        : "border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/15"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-xs font-medium ${c.on ? "text-emerald-300" : "text-amber-300"}`}
                      >
                        {c.label}
                      </span>
                      <span
                        className={`font-mono text-[10px] ${c.on ? "text-emerald-400" : "text-amber-400"}`}
                      >
                        {c.on ? "met" : "broken"}
                      </span>
                    </span>
                    {!c.on && (
                      <span className="mt-0.5 block text-[10px] leading-snug text-amber-200/80">
                        {c.broken}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                <Row
                  k="contrast recorded"
                  v={analysis.V.toFixed(3)}
                  tone={
                    analysis.V > 0.9
                      ? "text-emerald-400"
                      : analysis.V > 0.05
                        ? "text-amber-300"
                        : "text-slate-500"
                  }
                />
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  (I_max − I_min) / (I_max + I_min). 1.000 = perfect fringes, 0.000 = no pattern
                  recorded at all.
                </p>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-[10px] text-slate-500">
                  ⓘ the other two conditions
                </summary>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  Same wave type and same plane of polarisation — two waves that cannot cancel each
                  other never make a dark fringe. And a must be small enough that λD/a is wide enough
                  to see; drag a to its top end and the fringes crowd together until the pattern
                  greys out on its own.
                </p>
              </details>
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
                  <span className="font-semibold text-slate-100">LO (a) — superposition only</span>{" "}
                  — every pixel is A₁² + A₂² + 2A₁A₂cos(2πΔ/λ), i.e. the two displacements added and
                  squared. Bright is A₁+A₂, dark is A₁−A₂. Nothing new is created; energy is only
                  redistributed.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (b) — path difference and phase difference
                  </span>{" "}
                  — the probe reads S₁P, S₂P and Δ from true geometry. Δ = nλ gives BRIGHT, Δ =
                  (n+½)λ gives DARK, every time, at any preset.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (h) — conditions for observable fringes
                  </span>{" "}
                  — break same-frequency or constant-phase and the contrast readout falls to 0.000:
                  a pattern still exists at each instant but nothing steady is recorded. Break equal
                  amplitude and the fringes survive with contrast 0.471 — poor, not absent.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (i) — λ = ax/D</span> — the
                  fringe spacing is found by locating adjacent maxima on the computed curve, not by
                  the formula. It matches λD/a, and feeding it back through λ = ax/D returns the λ
                  you set — the actual double-slit measurement.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (g) — same physics for every wave
                  </span>{" "}
                  — water, microwaves, sound and light differ only in λ, a and D. The pattern
                  depends on the ratios a/λ and D/a, which is why light needs slits a fraction of a
                  millimetre apart to give fringes millimetres wide.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Antinodal and nodal lines are hyperbolae
                  </span>{" "}
                  — each drawn locus is the exact set of points with constant Δ, so it has S₁ and S₂
                  as foci. They fan out from the sources and cut the screen at the bright and dark
                  fringes.
                </span>
              </li>
              <li className="flex gap-2 md:col-span-2">
                <span className="text-rose-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Idealisations kept honest</span> —
                  both sources are modelled as point sources of constant amplitude (no 1/√r fall-off
                  and no single-slit envelope), so the fringes stay equally bright across the field.
                  Where fringes get finer than one screen pixel the shading fades to grey rather than
                  faking detail — that is genuinely what an instrument of that resolution records.
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
