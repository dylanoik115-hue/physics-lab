"use client"

import { useRef, useState } from "react"
import TubeScene from "./TubeScene"
import type { HudApi } from "./TubeScene"
import {
  RHO_AIR,
  TUBE_L,
  createRuntime,
  displacement,
  dpMaxOf,
  lambdaOf,
  periodOf,
  pressureDelta,
  visualGain,
} from "./physics"
import type { WaveParams, WaveRuntime } from "./physics"
import { drawSpatial, fmtSig } from "./graphs"

const DEFAULTS: WaveParams = { f: 170, v: 340, s0: 0.03 }

interface Meas {
  lambda: number
  speed: number
}

function Card({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Slider({
  label,
  symbol,
  value,
  min,
  max,
  step,
  unit,
  display,
  onChange,
}: {
  label: string
  symbol: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  display: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-300">
          {label} <span className="font-mono text-slate-500">{symbol}</span>
        </span>
        <span className="font-mono text-xs text-amber-300">
          {display} <span className="text-slate-500">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
      />
    </label>
  )
}

function MeasRow({
  label,
  value,
  ok,
  okText,
}: {
  label: string
  value: string
  ok?: boolean
  okText?: string
}) {
  return (
    <div className="flex items-baseline justify-between rounded-lg bg-slate-800/50 px-3 py-2">
      <span className="text-[10px] text-slate-500">{label}</span>
      <span className="font-mono text-xs text-slate-200">
        {value}
        {ok && okText ? (
          <span className="ml-1.5 text-emerald-400">{okText}</span>
        ) : null}
      </span>
    </div>
  )
}

export default function LongitudinalLab() {
  const [params, setParams] = useState<WaveParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [showTransverse, setShowTransverse] = useState(false)
  const [meas, setMeas] = useState<Meas>({ lambda: 0, speed: 0 })

  // Stable ref-boxes shared with the r3f loop (mutated at 60 fps, never re-created).
  const [runtime] = useState<{ current: WaveRuntime }>(() => ({
    current: createRuntime(DEFAULTS),
  }))
  const [hud] = useState<{ current: HudApi }>(() => ({
    current: { update: () => {} },
  }))

  const sCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const pCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const tCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Reassigned every render so the loop sees fresh DOM refs; draws graphs from
  // runtime only — no React state at 60 fps, readouts throttled to ~5 Hz.
  hud.current.update = (rt: WaveRuntime) => {
    const p = rt.params
    const crossings = { x: rt.crossX, type: rt.crossType, count: rt.crossCount }

    if (sCanvasRef.current)
      drawSpatial({
        canvas: sCanvasRef.current,
        fn: (x) => displacement(p, x, rt.t),
        yMax: p.s0,
        color: "#fbbf24",
        label: "s / m  (+ = displaced right)",
        scaleText: `±${(p.s0 * 100).toFixed(1)} cm`,
        L: TUBE_L,
        crossings,
        letters: true,
        brackets: true,
      })
    if (pCanvasRef.current)
      drawSpatial({
        canvas: pCanvasRef.current,
        fn: (x) => pressureDelta(p, x, rt.t),
        yMax: dpMaxOf(p),
        color: "#f472b6",
        label: "Δp / Pa",
        scaleText: `±${(dpMaxOf(p) / 1000).toFixed(1)} kPa`,
        L: TUBE_L,
        crossings,
        letters: true,
        xAxis: true,
      })
    if (tCanvasRef.current)
      drawSpatial({
        canvas: tCanvasRef.current,
        fn: (x) => displacement(p, x, rt.t),
        yMax: p.s0,
        color: "#67e8f9",
        label: "y / m  (read as transverse)",
        scaleText: `±${(p.s0 * 100).toFixed(1)} cm`,
        L: TUBE_L,
      })

    const now = performance.now()
    if (now - rt.lastWallReadout > 200) {
      rt.lastWallReadout = now
      setMeas({ lambda: rt.measLambda, speed: rt.measSpeed })
    }
  }

  function setParam(key: keyof WaveParams, value: number) {
    const next = { ...params, [key]: value }
    const rt = runtime.current
    rt.params = next
    rt.trackX = null
    rt.measSpeed = 0
    rt.measLambda = 0
    setMeas({ lambda: 0, speed: 0 })
    setParams(next)
  }

  function togglePause() {
    const rt = runtime.current
    rt.paused = !rt.paused
    rt.trackX = null
    setPaused(rt.paused)
  }

  function step() {
    const rt = runtime.current
    rt.paused = true
    rt.trackX = null
    rt.t += periodOf(rt.params) / 8
    setPaused(true)
  }

  function reset() {
    const rt = runtime.current
    rt.t = 0
    rt.trackX = null
    rt.measSpeed = 0
    rt.measLambda = 0
    setMeas({ lambda: 0, speed: 0 })
  }

  const lambda = lambdaOf(params)
  const T = periodOf(params)
  const dp0 = dpMaxOf(params)
  const gain = visualGain(params)
  const lamOk = meas.lambda > 0 && Math.abs(meas.lambda - lambda) / lambda < 0.03
  const speedOk =
    meas.speed > 0 && Math.abs(meas.speed - params.v) / params.v < 0.03

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-amber-400/80">
            Waves · Longitudinal &amp; Sound
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">
            Longitudinal &amp; Sound Lab
          </h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          s(x, t) = s₀ sin 2π(x/λ − t/T)
        </div>
      </header>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        {/* scene + aligned graphs column */}
        <div className="flex w-full flex-col gap-4 lg:flex-[3]">
          <div className="relative h-[42vh] min-h-[340px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17]">
            <TubeScene runtime={runtime} hud={hud} />

            <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
                λ = v/f = {fmtSig(lambda)} <span className="text-slate-500">m</span>
              </span>
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
                T = {(T * 1000).toFixed(2)} <span className="text-slate-500">ms</span>
              </span>
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-amber-300/90 backdrop-blur">
                display ×{gain.toFixed(1)} visual gain
              </span>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap gap-2">
              <span className="rounded-md border border-red-500/40 bg-slate-900/75 px-2.5 py-1 text-[10px] text-red-300 backdrop-blur">
                red ring = compression C
              </span>
              <span className="rounded-md border border-green-500/40 bg-slate-900/75 px-2.5 py-1 text-[10px] text-green-300 backdrop-blur">
                green ring = rarefaction R
              </span>
              <span className="rounded-md border border-amber-500/40 bg-slate-900/75 px-2.5 py-1 text-[10px] text-amber-300 backdrop-blur">
                amber column = watched particle · ticks = equilibrium
              </span>
            </div>

            <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
              drag — orbit · scroll — zoom
            </span>
          </div>

          <Card title="Graphs — same x-axis as the tube (0 → 4 m)">
            <div className="space-y-2">
              <canvas ref={sCanvasRef} className="block h-[190px] w-full rounded-md" />
              <canvas ref={pCanvasRef} className="block h-[140px] w-full rounded-md" />
            </div>
            <p className="mt-2.5 font-mono text-[11px] text-pink-300/90">
              Δp–x = s–x shifted λ/4 = {fmtSig(lambda / 4)} m along +x (Δφ = π/2).
            </p>
            <details className="mt-1">
              <summary className="cursor-pointer text-[10px] text-slate-500">
                ⓘ more
              </summary>
              <p className="mt-1 text-[10px] text-slate-500">
                Dashed guides drop from every C / R halo: on s–x they land exactly on
                zero crossings; on Δp–x they land on the extrema. Δp computed from
                Δp₀ = ρvωs₀ (ρ = {RHO_AIR} kg m⁻³) — huge only because s₀ is
                exaggerated; real speech is ≈ 0.02 Pa.
              </p>
            </details>

            <div className="mt-3 border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowTransverse((s) => !s)}
                className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20"
              >
                {showTransverse ? "hide" : "plot this longitudinal wave as a y–x sinusoid"}
              </button>
              {showTransverse ? (
                <div className="mt-2">
                  <canvas ref={tCanvasRef} className="block h-[110px] w-full rounded-md" />
                  <p className="mt-1.5 text-[11px] text-cyan-200/80">
                    Identical sinusoid — only the axis meaning says longitudinal
                    (along x) vs transverse (across, y).
                  </p>
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        {/* control + instrument column */}
        <div className="flex w-full flex-col gap-4 lg:flex-[2]">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> Pause, then Step T⁄8 — watch a C halo march right.
          </div>
          <Card title="Controls">
            <div className="space-y-4">
              <Slider
                label="Frequency"
                symbol="f"
                value={params.f}
                min={85}
                max={255}
                step={5}
                unit="Hz"
                display={params.f.toFixed(0)}
                onChange={(v) => setParam("f", v)}
              />
              <Slider
                label="Wave speed"
                symbol="v"
                value={params.v}
                min={170}
                max={500}
                step={5}
                unit="m s⁻¹"
                display={params.v.toFixed(0)}
                onChange={(v) => setParam("v", v)}
              />
              <Slider
                label="Amplitude"
                symbol="s₀"
                value={params.s0}
                min={0.005}
                max={0.045}
                step={0.0025}
                unit="cm"
                display={(params.s0 * 100).toFixed(1)}
                onChange={(v) => setParam("s0", v)}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 rounded-lg border border-amber-500/40 bg-amber-500/15 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/25"
              >
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={step}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Step T⁄8
              </button>
              <button
                type="button"
                onClick={reset}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Reset t
              </button>
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] text-slate-500">
                ⓘ more
              </summary>
              <p className="mt-1 text-[10px] text-slate-500">
                340 m s⁻¹ = sound in air. s₀ is exaggerated (real audible sound ≈ µm)
                so bunching is visible; screen shifts get an auto-capped extra visual
                gain, all maths uses true SI values. At low f + high v, λ = v/f can
                exceed the 4 m tube — then less than one full wave fits.
              </p>
            </details>
          </Card>

          <Card title="Live measurements — read off the lattice, not the formula">
            <div className="space-y-2">
              <MeasRow label="λ set by sliders (v/f)" value={`${fmtSig(lambda)} m`} />
              <MeasRow
                label="λ measured C → next C"
                value={meas.lambda > 0 ? `${fmtSig(meas.lambda)} m` : "—"}
                ok={lamOk}
                okText="= v/f ✓"
              />
              <MeasRow label="v set by slider" value={`${fmtSig(params.v)} m s⁻¹`} />
              <MeasRow
                label="pattern speed, tracking one C"
                value={meas.speed > 0 ? `${fmtSig(meas.speed)} m s⁻¹` : "—"}
                ok={speedOk}
                okText="= v ✓"
              />
              <MeasRow
                label="max travel of any column"
                value={`s₀ = ${(params.s0 * 100).toFixed(1)} cm`}
              />
              <MeasRow
                label="Δp₀ = ρvωs₀"
                value={`${(dp0 / 1000).toFixed(1)} kPa`}
              />
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] text-slate-500">
                ⓘ more
              </summary>
              <p className="mt-1 text-[10px] text-slate-500">
                C / R centres are found each frame by neighbour analysis on the 48
                columns (sign change of displacement), then tracked between frames —
                a genuine measurement that keeps agreeing with v and v/f.
              </p>
            </details>
          </Card>
        </div>
      </div>

      {/* bottom, full width */}
      <div className="mt-4">
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <details>
            <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
              What this confirms — Wave Motion: Everything to Memorise
            </summary>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
            <li>
              <span className="font-semibold text-amber-300">“Longitudinal wave”</span>{" "}
              — every column oscillates ALONG the direction of energy travel (x);
              nothing moves sideways. “Displacement” here means shift along the tube.
            </li>
            <li>
              <span className="font-semibold text-amber-300">
                “C and R live at ZERO displacement”
              </span>{" "}
              — every red/green guide line lands exactly on a zero crossing of the
              s–x graph, never on a peak.
            </li>
            <li>
              <span className="font-semibold text-amber-300">“Neighbour analysis”</span>{" "}
              — the halos are computed from the columns themselves: left neighbour
              displaced +x and right neighbour −x → converging → compression;
              diverging → rarefaction.
            </li>
            <li>
              <span className="font-semibold text-amber-300">
                “Pressure graphs — two flavours”
              </span>{" "}
              — Δp–x is the s–x curve shifted λ/4 along +x (Δφ = π/2); its maxima
              sit under the C halos, minima under the R halos.
            </li>
            <li>
              <span className="font-semibold text-amber-300">
                “Longitudinal bookkeeping”
              </span>{" "}
              — the rose bracket (C → adjacent R) is λ/2, NOT λ; a full λ is C →
              next C (amber bracket).
            </li>
            <li>
              <span className="font-semibold text-amber-300">
                “Sign conventions / graph shape ≠ wave type”
              </span>{" "}
              — toggle the y–x plot: an identical sinusoid; only the axis meaning
              says longitudinal vs transverse.
            </li>
            <li>
              <span className="font-semibold text-amber-300">“Progressive wave”</span>{" "}
              — the C/R pattern travels at v (measured live ≈ set v) while the amber
              column only shuffles about its equilibrium tick: energy travels, the
              medium does not.
            </li>
            </ul>
          </details>
        </section>
      </div>
    </div>
  )
}
