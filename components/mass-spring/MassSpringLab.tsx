"use client"

import { useRef, useState } from "react"
import type { RefObject } from "react"
import SpringScene from "./SpringScene"
import type { HudApi } from "./SpringScene"
import {
  accel,
  createRuntime,
  envelopeAmp,
  omega,
  resetRuntime,
} from "./physics"
import type { SimParams, SimRuntime } from "./physics"
import { drawGraph, fmtSig } from "./graphs"

const DEFAULTS: SimParams = { m: 1, k: 25, x0: 0.3, b: 0 }

interface Readout {
  x: number
  v: number
  a: number
}

function initialReadout(p: SimParams): Readout {
  return { x: p.x0, v: 0, a: (-p.k * p.x0) / p.m }
}

function setBarWidth(el: HTMLDivElement | null, frac: number) {
  if (el) el.style.width = `${Math.min(1.02, Math.max(0, frac)) * 100}%`
}

function toggleBadge(el: HTMLDivElement | null, on: boolean) {
  if (el && el.dataset.on !== String(on)) el.dataset.on = String(on)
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
        <span className="font-mono text-xs text-cyan-300">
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

function EnergyRow({
  label,
  formula,
  barClass,
  textClass,
  barRef,
  value,
}: {
  label: string
  formula: string
  barClass: string
  textClass: string
  barRef: RefObject<HTMLDivElement | null>
  value: string
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-24 shrink-0">
        <span className={`text-xs font-semibold ${textClass}`}>{label}</span>
        <span className="ml-1.5 font-mono text-[10px] text-slate-500">{formula}</span>
      </div>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
        <div ref={barRef} className={`h-full rounded-full ${barClass}`} style={{ width: "0%" }} />
      </div>
      <span className="w-20 shrink-0 text-right font-mono text-[11px] text-slate-300">
        {value}
      </span>
    </div>
  )
}

const BADGE_BASE =
  "rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-500 opacity-50 backdrop-blur transition-all duration-150"

export default function MassSpringLab() {
  const [params, setParams] = useState<SimParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [readout, setReadout] = useState<Readout>(() => initialReadout(DEFAULTS))

  // Stable ref-boxes shared with the r3f loop (mutated at 60 fps, never re-created).
  const [runtime] = useState<{ current: SimRuntime }>(() => ({
    current: createRuntime(DEFAULTS),
  }))
  const [hud] = useState<{ current: HudApi }>(() => ({
    current: { update: () => {} },
  }))

  const xCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const vCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const aCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const keBarRef = useRef<HTMLDivElement | null>(null)
  const peBarRef = useRef<HTMLDivElement | null>(null)
  const totBarRef = useRef<HTMLDivElement | null>(null)
  const vBadgeRef = useRef<HTMLDivElement | null>(null)
  const aBadgeRef = useRef<HTMLDivElement | null>(null)

  // Reassigned every render so the loop always sees fresh DOM refs; reads sim
  // state from the runtime object only — no React state at 60 fps.
  hud.current.update = (rt: SimRuntime) => {
    const { state, params: p, samples } = rt
    const t = state.t

    if (xCanvasRef.current)
      drawGraph({
        canvas: xCanvasRef.current,
        samples,
        pick: (s) => s.x,
        yMax: rt.yScales.x,
        color: "#22d3ee",
        label: "x / m",
        tNow: t,
        span: rt.span,
        timeAxis: false,
      })
    if (vCanvasRef.current)
      drawGraph({
        canvas: vCanvasRef.current,
        samples,
        pick: (s) => s.v,
        yMax: rt.yScales.v,
        color: "#a78bfa",
        label: "v / m s⁻¹",
        tNow: t,
        span: rt.span,
        timeAxis: false,
      })
    if (aCanvasRef.current)
      drawGraph({
        canvas: aCanvasRef.current,
        samples,
        pick: (s) => s.a,
        yMax: rt.yScales.a,
        color: "#fbbf24",
        label: "a / m s⁻²",
        tNow: t,
        span: rt.span,
        timeAxis: true,
      })

    const ke = 0.5 * p.m * state.v * state.v
    const pe = 0.5 * p.k * state.x * state.x
    setBarWidth(keBarRef.current, ke / rt.e0)
    setBarWidth(peBarRef.current, pe / rt.e0)
    setBarWidth(totBarRef.current, (ke + pe) / rt.e0)

    const env = envelopeAmp(p, t)
    const w = omega(p)
    // guards: don't light "v max" once a damped oscillator has settled,
    // nor "a max" when the envelope has decayed to nothing
    if (Math.abs(state.x) < 0.03 * p.x0 && Math.abs(state.v) > 0.05 * p.x0 * w)
      rt.vMaxUntil = t + 0.4
    if (Math.abs(state.x) > 0.97 * env && env > 0.02 * p.x0) rt.aMaxUntil = t + 0.4
    toggleBadge(vBadgeRef.current, t <= rt.vMaxUntil)
    toggleBadge(aBadgeRef.current, t <= rt.aMaxUntil)

    // throttle React readouts to ~5 Hz
    if (t - rt.lastReadout > 0.2 || t < rt.lastReadout) {
      rt.lastReadout = t
      setReadout({ x: state.x, v: state.v, a: accel(state.x, state.v, p) })
    }
  }

  function setParam(key: keyof SimParams, value: number) {
    const next = { ...params, [key]: value }
    const rt = runtime.current
    rt.params = next
    if (key !== "b") {
      resetRuntime(rt)
      setReadout(initialReadout(next))
    }
    setParams(next)
  }

  function togglePause() {
    runtime.current.paused = !runtime.current.paused
    setPaused(runtime.current.paused)
  }

  function handleReset() {
    resetRuntime(runtime.current)
    setReadout(initialReadout(params))
  }

  const w = omega(params)
  const period = (2 * Math.PI) / w
  const freq = 1 / period
  const ke = 0.5 * params.m * readout.v * readout.v
  const pe = 0.5 * params.k * readout.x * readout.x
  const e0 = 0.5 * params.k * params.x0 * params.x0

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-cyan-400/80">
            Oscillations · Simple Harmonic Motion
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">Mass–Spring Lab</h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          T = 2π√(m/k)
        </div>
      </header>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        {/* 3D viewport */}
        <div className="relative h-[46vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] lg:sticky lg:top-[72px] lg:h-[calc(100vh-104px)] lg:flex-[3]">
          <SpringScene runtime={runtime} hud={hud} params={params} />

          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              ω = {fmtSig(w)} <span className="text-slate-500">rad s⁻¹</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              T = {fmtSig(period)} <span className="text-slate-500">s</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              f = {fmtSig(freq)} <span className="text-slate-500">Hz</span>
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-wrap justify-center gap-2 px-3">
            <div
              ref={vBadgeRef}
              data-on="false"
              className={`${BADGE_BASE} data-[on=true]:border-cyan-400/70 data-[on=true]:bg-cyan-500/15 data-[on=true]:text-cyan-200 data-[on=true]:opacity-100 data-[on=true]:shadow-[0_0_18px_-4px_rgba(34,211,238,0.6)]`}
            >
              v max — passing equilibrium
            </div>
            <div
              ref={aBadgeRef}
              data-on="false"
              className={`${BADGE_BASE} data-[on=true]:border-amber-400/70 data-[on=true]:bg-amber-500/15 data-[on=true]:text-amber-200 data-[on=true]:opacity-100 data-[on=true]:shadow-[0_0_18px_-4px_rgba(251,191,36,0.6)]`}
            >
              a max — at extreme, restoring toward centre
            </div>
          </div>

          <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
            drag — orbit · scroll — zoom
          </span>
        </div>

        {/* control + instrument column */}
        <div className="flex w-full flex-col gap-4 lg:flex-[2]">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> slide Amplitude — T never changes.
          </div>
          <Card title="Controls">
            <div className="space-y-4">
              <Slider
                label="Mass"
                symbol="m"
                value={params.m}
                min={0.1}
                max={5}
                step={0.05}
                unit="kg"
                display={params.m.toFixed(2)}
                onChange={(v) => setParam("m", v)}
              />
              <Slider
                label="Spring constant"
                symbol="k"
                value={params.k}
                min={1}
                max={100}
                step={1}
                unit="N m⁻¹"
                display={params.k.toFixed(0)}
                onChange={(v) => setParam("k", v)}
              />
              <Slider
                label="Amplitude"
                symbol="x₀"
                value={params.x0}
                min={0.05}
                max={0.5}
                step={0.01}
                unit="m"
                display={params.x0.toFixed(2)}
                onChange={(v) => setParam("x0", v)}
              />
              <Slider
                label="Damping"
                symbol="b"
                value={params.b}
                min={0}
                max={3}
                step={0.05}
                unit="kg s⁻¹"
                display={params.b.toFixed(2)}
                onChange={(v) => setParam("b", v)}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/25"
              >
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">
              m, k, x₀ restart from rest; b applies live; x positive downward.
            </p>
          </Card>

          <Card title="Live readouts">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">x / m</p>
                <p className="font-mono text-sm text-cyan-300">{fmtSig(readout.x)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">v / m s⁻¹</p>
                <p className="font-mono text-sm text-violet-300">{fmtSig(readout.v)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">a / m s⁻²</p>
                <p className="font-mono text-sm text-amber-300">{fmtSig(readout.a)}</p>
              </div>
            </div>
          </Card>

          <Card title="Graphs — shared time axis">
            <div className="space-y-2">
              <canvas ref={xCanvasRef} className="block h-[86px] w-full rounded-md" />
              <canvas ref={vCanvasRef} className="block h-[86px] w-full rounded-md" />
              <canvas ref={aCanvasRef} className="block h-[100px] w-full rounded-md" />
            </div>
          </Card>

          <Card title="Energy">
            <div className="space-y-2.5">
              <EnergyRow
                label="KE"
                formula="½mv²"
                barClass="bg-cyan-400"
                textClass="text-cyan-300"
                barRef={keBarRef}
                value={`${fmtSig(ke)} J`}
              />
              <EnergyRow
                label="PE"
                formula="½kx²"
                barClass="bg-violet-400"
                textClass="text-violet-300"
                barRef={peBarRef}
                value={`${fmtSig(pe)} J`}
              />
              <EnergyRow
                label="Total"
                formula="KE + PE"
                barClass="bg-slate-200"
                textClass="text-slate-200"
                barRef={totBarRef}
                value={`${fmtSig(ke + pe)} J`}
              />
            </div>
            <details className="mt-2.5">
              <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
              <p className="mt-1 text-[10px] text-slate-500">
                PE is elastic, measured about equilibrium. E₀ = ½kx₀² = {fmtSig(e0)} J.
                With b = 0 the Total bar stays constant; with b &gt; 0 it decays.
              </p>
            </details>
          </Card>

          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <details>
              <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400 text-[11px]">
                What to notice
              </summary>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
              <li>
                <span className="font-semibold text-cyan-300">v leads x by π/2 (a quarter period).</span>{" "}
                v is greatest as the block passes equilibrium and zero at the extremes — watch the graphs.
              </li>
              <li>
                <span className="font-semibold text-amber-300">a is antiphase with x.</span>{" "}
                a = −ω²x: acceleration is largest at the extremes and always points back toward equilibrium.
              </li>
              <li>
                <span className="font-semibold text-slate-200">Isochronism.</span>{" "}
                Change x₀ and T does not change — amplitude never appears in T = 2π√(m/k).
              </li>
              <li>
                <span className="font-semibold text-slate-200">g does not appear.</span>{" "}
                A vertical spring has the same period as a horizontal one: gravity only shifts the
                equilibrium position, not the restoring force per unit displacement.
              </li>
              <li>
                <span className="font-semibold text-slate-200">Add damping.</span>{" "}
                With b &gt; 0, x(t) decays inside an exponential envelope and the Total energy bar falls.
              </li>
              </ul>
            </details>
          </section>
        </div>
      </div>
    </div>
  )
}
