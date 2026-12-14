"use client";

import { useEffect, useRef, useState } from "react";
import { SimEngine, TWO_PI, deg2rad } from "./physics";
import PendulumScene from "./PendulumScene";
import ThetaGraph from "./ThetaGraph";

const G_PRESETS = [
  { name: "Earth", g: 9.81 },
  { name: "Moon", g: 1.62 },
  { name: "Jupiter", g: 24.79 },
] as const;

type Readout = {
  tMeas: number;
  tShm: number;
  diffPct: number;
  f: number;
  w: number;
  cycles: number;
};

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
        <span className="font-mono text-xs text-amber-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-amber-400"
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
    <section
      className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}
    >
      {title && (
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function fmt(v: number, digits: number, unit: string): string {
  return Number.isFinite(v) ? `${v.toFixed(digits)} ${unit}` : "measuring…";
}

export default function PendulumLab() {
  const engineRef = useRef<SimEngine | null>(null);
  if (engineRef.current === null) engineRef.current = new SimEngine();
  const engine = engineRef.current;

  const [mounted, setMounted] = useState(false);
  const [L, setL] = useState(1.0);
  const [theta0Deg, setTheta0Deg] = useState(30);
  const [mass, setMass] = useState(1.0);
  const [g, setG] = useState(9.81);
  const [paused, setPaused] = useState(false);
  const [compare, setCompare] = useState(false);
  const [readout, setReadout] = useState<Readout>({
    tMeas: Number.NaN,
    tShm: TWO_PI * Math.sqrt(1.0 / 9.81),
    diffPct: Number.NaN,
    f: Number.NaN,
    w: Number.NaN,
    cycles: 0,
  });

  useEffect(() => setMounted(true), []);

  // Physics-defining parameters restart the run; mass deliberately does NOT.
  useEffect(() => {
    engine.L = L;
    engine.g = g;
    engine.theta0 = deg2rad(theta0Deg);
    engine.compare = compare;
    engine.reset();
  }, [engine, L, g, theta0Deg, compare]);

  useEffect(() => {
    engine.mass = mass;
  }, [engine, mass]);

  useEffect(() => {
    engine.paused = paused;
  }, [engine, paused]);

  // ~5 Hz readout poll — the only render-loop → React bridge.
  useEffect(() => {
    const id = window.setInterval(() => {
      const tShm = engine.shmPeriod;
      const tMeas = engine.measuredT;
      const has = Number.isFinite(tMeas);
      setReadout({
        tMeas,
        tShm,
        diffPct: has ? ((tMeas - tShm) / tShm) * 100 : Number.NaN,
        f: has ? 1 / tMeas : Number.NaN,
        w: has ? TWO_PI / tMeas : Number.NaN,
        cycles: engine.cycleCount,
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [engine]);

  const preset = G_PRESETS.find((p) => Math.abs(p.g - g) < 0.005);
  const earthFactor = Math.sqrt(9.81 / g);
  const gLine =
    preset?.name === "Earth"
      ? "Home turf: T is the familiar 2π√(L/9.81)."
      : preset
        ? `Same pendulum on ${preset.name === "Moon" ? "the Moon" : preset.name}: T ×${earthFactor.toFixed(2)} vs Earth.`
        : `At g = ${g.toFixed(2)} m/s²: T ×${earthFactor.toFixed(2)} vs Earth.`;

  const diffAbs = Math.abs(readout.diffPct);
  const diffColor = !Number.isFinite(readout.diffPct)
    ? "text-slate-500"
    : diffAbs < 1
      ? "text-emerald-400"
      : diffAbs < 4
        ? "text-amber-300"
        : "text-rose-400";

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Pendulum Lab
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">
              H2 Physics · Oscillations — exact θ″ = −(g/L)·sin θ vs the SHM
              approximation
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPaused((p) => !p)}
              className="rounded-md border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
            >
              {paused ? "Resume" : "Pause"}
            </button>
            <button
              onClick={() => engine.reset()}
              className="rounded-md border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-400/20"
            >
              Reset
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="h-[420px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 lg:h-[480px]">
              {mounted && (
                <PendulumScene
                  engine={engine}
                  L={L}
                  theta0Deg={theta0Deg}
                  compare={compare}
                />
              )}
            </div>

            <Card title="θ(t) — exact vs small-angle prediction">
              <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-amber-400" /> θ(t) exact (RK4)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded border-b border-dashed border-sky-400" />{" "}
                  θ₀·cos(ωt) SHM approx
                </span>
                {compare && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 rounded bg-emerald-400" /> 5° twin
                  </span>
                )}
              </div>
              <ThetaGraph engine={engine} />
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> drag θ₀ to 60° — watch the two periods split.
            </div>
            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Length L"
                  value={L}
                  min={0.2}
                  max={2.0}
                  step={0.05}
                  display={`${L.toFixed(2)} m`}
                  onChange={setL}
                />
                <Slider
                  label="Release angle θ₀"
                  value={theta0Deg}
                  min={2}
                  max={75}
                  step={1}
                  display={`${theta0Deg}°`}
                  hint="SHM holds below ~10°; splits by 60°."
                  onChange={setTheta0Deg}
                />
                <Slider
                  label="Bob mass m"
                  value={mass}
                  min={0.1}
                  max={2.0}
                  step={0.05}
                  display={`${mass.toFixed(2)} kg`}
                  hint="m is not in T = 2π√(L/g) — period won't budge."
                  onChange={setMass}
                />
                <div>
                  <Slider
                    label="Gravity g"
                    value={g}
                    min={1}
                    max={30}
                    step={0.01}
                    display={`${g.toFixed(2)} m/s²`}
                    onChange={setG}
                  />
                  <div className="mt-2 flex gap-1.5">
                    {G_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        onClick={() => setG(p.g)}
                        className={`flex-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                          Math.abs(p.g - g) < 0.005
                            ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
                            : "border-slate-700 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-snug text-slate-500">{gLine}</p>
                </div>

                <button
                  onClick={() => setCompare((c) => !c)}
                  className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    compare
                      ? "border-sky-400/60 bg-sky-400/10 text-sky-300"
                      : "border-slate-700 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${compare ? "bg-sky-400" : "bg-slate-600"}`}
                  />
                  Comparison mode — release a 5° twin alongside
                </button>
                {compare && (
                  <details className="text-[10px] leading-snug text-slate-500">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-400">
                      ⓘ more
                    </summary>
                    <p className="mt-1">
                      Both released together, same L and g. The wide swing runs slow and
                      drifts behind the 5° twin a little more each cycle — isochronism is
                      a small-angle property.
                    </p>
                  </details>
                )}
              </div>
            </Card>

            <Card title="Readout">
              <dl className="space-y-2 font-mono text-sm">
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">T measured</dt>
                  <dd className="text-amber-300">{fmt(readout.tMeas, 4, "s")}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">T = 2π√(L/g)</dt>
                  <dd className="text-sky-300">{fmt(readout.tShm, 4, "s")}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">difference</dt>
                  <dd className={diffColor}>
                    {Number.isFinite(readout.diffPct)
                      ? `${readout.diffPct >= 0 ? "+" : ""}${readout.diffPct.toFixed(2)} %`
                      : "—"}
                  </dd>
                </div>
                <div className="my-1 border-t border-slate-800" />
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">f = 1/T</dt>
                  <dd className="text-slate-200">{fmt(readout.f, 3, "Hz")}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">ω = 2π/T</dt>
                  <dd className="text-slate-200">{fmt(readout.w, 3, "rad/s")}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-xs text-slate-400">cycles timed</dt>
                  <dd className="text-slate-200">{readout.cycles}</dd>
                </div>
              </dl>
              <details className="mt-3 text-[10px] leading-snug text-slate-500">
                <summary className="cursor-pointer text-sm font-semibold text-slate-400">
                  ⓘ more
                </summary>
                <p className="mt-1">
                  T measured averages successive same-direction zero crossings of θ from
                  the RK4 integration — a stopwatch on the real motion, not the formula.
                </p>
              </details>
            </Card>

            <Card>
              <details>
                <summary className="cursor-pointer text-sm font-semibold uppercase tracking-widest text-slate-400">
                  What to notice
                </summary>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                <li className="flex gap-2">
                  <span className="text-amber-400">›</span>
                  <span>
                    <span className="font-mono text-slate-100">T = 2π√(L/g)</span> — mass
                    is absent. Change m mid-swing; nothing happens to the period.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400">›</span>
                  <span>
                    The formula assumes sin θ ≈ θ, so it only holds for small angles. At
                    θ₀ = 5° measured and predicted agree; at 60° the real period runs
                    ~7% long.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400">›</span>
                  <span>
                    On the Moon g drops 9.81 → 1.62 m/s², so T grows by √(9.81/1.62) ≈
                    2.46×. Same pendulum, slower clock.
                  </span>
                </li>
                </ul>
              </details>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
