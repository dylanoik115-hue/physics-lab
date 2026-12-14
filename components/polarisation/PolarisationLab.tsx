"use client"

import { useRef, useState } from "react"
import PolarisationScene from "./PolarisationScene"
import type { HudApi } from "./PolarisationScene"
import {
  A0,
  A_LONG,
  WAVE_SPEED,
  createRuntime,
  detectorSignal,
  malus,
  resetRuntime,
} from "./physics"
import type { Mode, SimParams, SimRuntime } from "./physics"
import { drawHeadOn, drawMalusCurve, drawTrace, fmtSig } from "./insets"

const DEFAULTS: SimParams = {
  mode: "transverse",
  alphaDeg: 30,
  theta1Deg: 0,
  theta2Deg: 30,
  freq: 0.6,
  preset: false,
  middleIn: true,
}

interface Readout {
  t: number
  det: number
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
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
        <span className="font-mono text-xs text-violet-300">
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

function MeterRow({
  label,
  frac,
  value,
  barClass,
  note,
}: {
  label: string
  frac: number
  value: string
  barClass: string
  note?: string
}) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="w-24 shrink-0 text-xs font-medium text-slate-300">{label}</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-[width] duration-75 ${barClass}`}
            style={{ width: `${Math.min(100, Math.max(0, frac * 100))}%` }}
          />
        </div>
        <span className="w-24 shrink-0 text-right font-mono text-[11px] text-slate-300">
          {value}
        </span>
      </div>
      {note && <p className="ml-[6.75rem] mt-1 text-[10px] font-medium text-violet-300/90">{note}</p>}
    </div>
  )
}

const MODES: { id: Mode; label: string }[] = [
  { id: "transverse", label: "1 · Transverse rope" },
  { id: "longitudinal", label: "2 · Longitudinal (sound)" },
  { id: "light", label: "3 · Unpolarised light — Malus" },
]

export default function PolarisationLab() {
  const [params, setParams] = useState<SimParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [readout, setReadout] = useState<Readout>({ t: 0, det: 0 })

  // Stable ref-boxes shared with the r3f loop (mutated at 60 fps, never re-created).
  const [runtime] = useState<{ current: SimRuntime }>(() => ({
    current: createRuntime(DEFAULTS),
  }))
  const [hud] = useState<{ current: HudApi }>(() => ({
    current: { update: () => {} },
  }))

  const headOnRef = useRef<HTMLCanvasElement | null>(null)
  const traceRef = useRef<HTMLCanvasElement | null>(null)
  const malusRef = useRef<HTMLCanvasElement | null>(null)

  // Reassigned every render so the loop sees fresh DOM refs; reads sim state
  // from the runtime object only — no React state at 60 fps.
  hud.current.update = (rt: SimRuntime) => {
    const p = rt.params
    if (headOnRef.current) drawHeadOn(headOnRef.current, p, rt.t, rt.flickerPlane)
    if (traceRef.current) {
      const traceOpts =
        p.mode === "light"
          ? { yMin: 0, yMax: 0.55, label: "transmitted I / I₀" }
          : p.mode === "transverse"
            ? { yMin: -A0, yMax: A0, label: "detector displacement / m" }
            : { yMin: -A_LONG, yMax: A_LONG, label: "detector u along x / m" }
      drawTrace({
        canvas: traceRef.current,
        samples: rt.samples,
        color: "#a78bfa",
        tNow: rt.t,
        span: rt.span,
        ...traceOpts,
      })
    }
    if (p.mode === "light" && malusRef.current) drawMalusCurve(malusRef.current, p)

    // throttle React readouts to ~5 Hz
    if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
      rt.lastReadout = rt.t
      setReadout({ t: rt.t, det: detectorSignal(p, rt.t, rt.flickerPlane) })
    }
  }

  function apply(next: SimParams, reset: boolean) {
    runtime.current.params = next
    if (reset) resetRuntime(runtime.current)
    setParams(next)
  }

  function setParam(key: "alphaDeg" | "theta1Deg" | "theta2Deg" | "freq", value: number) {
    apply({ ...params, [key]: value }, false)
  }

  function setMode(mode: Mode) {
    // trace units change between modes → clear the ring buffer
    apply({ ...params, mode }, true)
  }

  function setPreset(on: boolean) {
    apply({ ...params, preset: on, theta2Deg: on ? 45 : params.theta2Deg }, true)
  }

  function setMiddleIn(on: boolean) {
    apply({ ...params, middleIn: on }, false)
  }

  function togglePause() {
    runtime.current.paused = !runtime.current.paused
    setPaused(runtime.current.paused)
  }

  function handleReset() {
    resetRuntime(runtime.current)
    setReadout({ t: 0, det: detectorSignal(params, 0, runtime.current.flickerPlane) })
  }

  const p = params
  const isLight = p.mode === "light"
  const lambda = WAVE_SPEED / p.freq
  const mal = malus(p)
  const dRope = p.alphaDeg - p.theta1Deg
  const ropeCos = Math.cos((dRope * Math.PI) / 180)
  const ropeBlocked = Math.abs(ropeCos) < 0.02

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-violet-400/80">
            Waves · Polarisation
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">Polarisation Lab</h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          I = I₀ cos²θ
        </div>
      </header>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        {/* 3D viewport */}
        <div className="relative h-[46vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] lg:sticky lg:top-[72px] lg:h-[calc(100vh-104px)] lg:flex-[3]">
          <PolarisationScene runtime={runtime} hud={hud} params={params} />

          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              f = {p.freq.toFixed(2)} <span className="text-slate-500">Hz</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              v = {WAVE_SPEED.toFixed(1)} <span className="text-slate-500">m s⁻¹</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              λ = v/f = {fmtSig(lambda)} <span className="text-slate-500">m</span>
            </span>
          </div>

          {p.mode === "longitudinal" && (
            <div className="pointer-events-none absolute bottom-10 left-1/2 z-20 w-[min(92%,560px)] -translate-x-1/2 rounded-lg border border-amber-400/50 bg-amber-500/10 px-4 py-2.5 text-center text-[12px] leading-relaxed text-amber-200 backdrop-blur">
            Rotate the slot to any angle — wave unchanged:{" "}
            <span className="font-semibold">longitudinal waves cannot be polarised.</span>
            </div>
          )}
          {p.mode === "transverse" && ropeBlocked && (
            <div className="pointer-events-none absolute bottom-10 left-1/2 z-20 -translate-x-1/2 rounded-full border border-red-400/60 bg-red-500/15 px-4 py-1.5 text-[12px] font-medium text-red-200 backdrop-blur">
              Δθ = 90° — nothing gets through: rope downstream is flat
            </div>
          )}

          <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
            wave travels +x → · drag — orbit · scroll — zoom
          </span>
        </div>

        {/* control + instrument column */}
        <div className="flex w-full flex-col gap-4 lg:flex-[2]">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> drag Polariser 1 to 90° — rope goes flat.
          </div>
          <Card title="Mode">
            <div className="flex flex-col gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${
                    p.mode === m.id
                      ? "border-violet-500/60 bg-violet-500/15 text-violet-200"
                      : "border-slate-700 bg-slate-800/50 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {isLight && (
              <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={p.preset}
                    onChange={(e) => setPreset(e.target.checked)}
                    className="accent-violet-500"
                  />
                  Preset: crossed polars (θ₁ = 0°, θ₃ = 90°) + middle filter
                </label>
                {p.preset && (
                  <label className="ml-5 flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={p.middleIn}
                      onChange={(e) => setMiddleIn(e.target.checked)}
                      className="accent-violet-500"
                    />
                    middle filter present (untick → crossed pair alone → I = 0)
                  </label>
                )}
              </div>
            )}
          </Card>

          <Card title="Controls">
            <div className="space-y-4">
              {p.mode === "transverse" && (
                <Slider
                  label="Source oscillation plane"
                  symbol="α"
                  value={p.alphaDeg}
                  min={0}
                  max={180}
                  step={1}
                  unit="° from vertical"
                  display={String(p.alphaDeg)}
                  onChange={(v) => setParam("alphaDeg", v)}
                />
              )}
              {!(isLight && p.preset) && (
                <Slider
                  label={p.mode === "longitudinal" ? "Slot angle (try anything)" : "Polariser 1 axis"}
                  symbol="θ₁"
                  value={p.theta1Deg}
                  min={0}
                  max={180}
                  step={1}
                  unit="°"
                  display={String(p.theta1Deg)}
                  onChange={(v) => setParam("theta1Deg", v)}
                />
              )}
              {isLight && (
                <Slider
                  label={p.preset ? "Middle filter axis" : "Analyser 2 axis"}
                  symbol="θ₂"
                  value={p.theta2Deg}
                  min={0}
                  max={p.preset ? 180 : 360}
                  step={1}
                  unit="°"
                  display={String(p.theta2Deg)}
                  onChange={(v) => setParam("theta2Deg", v)}
                />
              )}
              <Slider
                label="Frequency"
                symbol="f"
                value={p.freq}
                min={0.3}
                max={1.2}
                step={0.05}
                unit="Hz"
                display={p.freq.toFixed(2)}
                onChange={(v) => setParam("freq", v)}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2 text-sm font-medium text-violet-200 transition hover:bg-violet-500/25"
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
            {isLight && p.preset && (
              <p className="mt-2 text-[10px] text-slate-500">
                θ₁ = 0°, θ₃ = 90° locked — only middle filter rotates.
              </p>
            )}
          </Card>

          {p.mode === "transverse" && (
            <Card title="Amplitude after the slit">
              <MeterRow
                label="A out / A₀"
                frac={Math.abs(ropeCos)}
                value={`${fmtSig(Math.abs(ropeCos) * A0)} m`}
                barClass={ropeBlocked ? "bg-red-400" : "bg-violet-400"}
              />
              <p className="mt-2.5 font-mono text-[11px] text-slate-400">
                A = A₀ cos(α − θ₁) = {fmtSig(A0)} × cos({dRope}°) ={" "}
                <span className="text-violet-300">{fmtSig(A0 * ropeCos)} m</span>
              </p>
              <p className="mt-1.5 text-[10px] text-slate-500">
                Set |α − θ₁| = 90° → rope downstream goes flat.
              </p>
            </Card>
          )}

          {isLight && (
            <Card title="Intensity meters — after each element">
              <div className="space-y-2.5">
                <MeterRow label="I₀ in" frac={1} value="1.00 I₀" barClass="bg-slate-300" />
                <MeterRow
                  label="after P1"
                  frac={mal.afterP1}
                  value={`${mal.afterP1.toFixed(3)} I₀`}
                  barClass="bg-violet-400"
                  note={
                    p.preset
                      ? "= I₀/2 exactly (unpolarised in)"
                      : "= I₀/2 exactly — drag θ₁: this meter does NOT move"
                  }
                />
                {mal.afterP2 !== null && (
                  <MeterRow
                    label={p.preset ? "after P2" : "after analyser"}
                    frac={mal.afterP2}
                    value={`${mal.afterP2.toFixed(3)} I₀`}
                    barClass="bg-fuchsia-400"
                  />
                )}
                {mal.afterP3 !== null && (
                  <MeterRow
                    label="after P3"
                    frac={mal.afterP3}
                    value={`${mal.afterP3.toFixed(3)} I₀`}
                    barClass="bg-pink-400"
                  />
                )}
              </div>
              <div className="mt-3 space-y-1 border-t border-slate-800 pt-2.5 font-mono text-[11px] text-slate-400">
                {p.preset ? (
                  <>
                    <p>
                      I = I₀/2 · cos²θ₂ · cos²(90°−θ₂) ={" "}
                      <span className="text-violet-300">{mal.out.toFixed(4)} I₀</span>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Each cos² uses the angle to the PREVIOUS axis.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      Δθ = θ₂ − θ₁ = {p.theta2Deg}° − {p.theta1Deg}° ={" "}
                      <span className="text-violet-300">{mal.dTheta}°</span>{" "}
                      <span className="text-slate-600">(consecutive axes!)</span>
                    </p>
                    <p>
                      amplitude ∝ cos Δθ = <span className="text-violet-300">{fmtSig(mal.ampFactor)}</span>
                    </p>
                    <p>
                      I = I₀/2 · cos²Δθ ={" "}
                      <span className="text-violet-300">{mal.out.toFixed(4)} I₀</span>
                    </p>
                  </>
                )}
              </div>
            </Card>
          )}

          {isLight && (
            <Card title="Malus curve — live as you drag θ₂">
              <canvas ref={malusRef} className="block h-[150px] w-full rounded-md" />
              <p className="mt-2 text-[10px] text-slate-500">
                cos² curve, period 180° — dot tracks your θ₂.
              </p>
            </Card>
          )}

          <Card title="Head-on view — oscillation plane at each stage">
            <canvas ref={headOnRef} className="block h-[132px] w-full rounded-md" />
            <p className="mt-2 text-[10px] text-slate-500">
              {p.mode === "longitudinal"
                ? "Motion is into/out of screen (⊙) — nothing transverse to polarise."
                : "Arrow = oscillation plane, length ∝ amplitude — projected onto each axis."}
            </p>
          </Card>

          <Card title="Detector trace">
            <canvas ref={traceRef} className="block h-[92px] w-full rounded-md" />
            <p className="mt-2 text-[10px] text-slate-500">
              {isLight
                ? "Transmitted intensity vs time — drag θ₂ to write out the cos² curve."
                : p.mode === "longitudinal"
                  ? "Detector displacement — rotate the slot, trace never changes."
                  : "Detector displacement in the θ₁ plane."}
            </p>
          </Card>

          <Card title="Live readouts">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">t / s</p>
                <p className="font-mono text-sm text-slate-300">{fmtSig(readout.t)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">
                  {isLight ? "I at detector / I₀" : "s at detector / m"}
                </p>
                <p className="font-mono text-sm text-violet-300">{fmtSig(readout.det)}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-4">
        <details className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
            What this confirms — cards from &quot;Wave Motion — Everything to Memorise&quot;
          </summary>
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-xs leading-relaxed text-slate-400 md:grid-cols-2">
            <li>
              <span className="font-semibold text-violet-300">Plane polarisation.</span>{" "}
              After the slit the rope oscillates in ONE plane (θ₁) perpendicular to travel — Mode 1,
              amplitude A₀cos(α − θ₁), flat rope at Δθ = 90°.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Why sound cannot be polarised.</span>{" "}
              Mode 2 IS the proof: oscillation lies along the travel direction, so the slot has no
              perpendicular component to restrict — any slot angle, zero effect.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Unpolarised → polariser: HALF.</span>{" "}
              Mode 3: the after-P1 meter is frozen at exactly I₀/2 while you drag θ₁ — the average
              of cos² over all random planes is ½.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Malus discipline.</span>{" "}
              θ in I = I₀cos²θ is between CONSECUTIVE transmission axes — the meters card computes
              Δθ = θ₂ − θ₁ explicitly before squaring the cosine.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Crossed polars + middle filter paradox.</span>{" "}
              Preset: crossed pair alone transmits zero, yet inserting a middle filter at 45° lets
              I₀/2 · cos²45° · cos²45° = I₀/8 through — adding a filter INCREASES the light.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Rotating-analyser graph.</span>{" "}
              The live Malus curve is cos² with period 180°: maxima at Δθ = 0°/180°/360°, zeros at
              90°/270° — never a sine, never period 360°.
            </li>
            <li>
              <span className="font-semibold text-violet-300">Test for plane polarisation.</span>{" "}
              Rotate the analyser: intensity swinging max → zero → max means plane polarised light;
              a steady meter (like after the unpolarised source) means unpolarised.
            </li>
          </ul>
        </details>
      </div>
    </div>
  )
}
