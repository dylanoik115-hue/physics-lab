"use client"

import { useEffect, useRef, useState } from "react"
import type { RefObject } from "react"
import RadarScene from "./RadarScene"
import type { RadarHud } from "./RadarScene"
import {
  C,
  F_RED,
  F_VIOLET,
  STAGE_DONE,
  STAGE_OUT,
  STAGE_RET,
  VISIBLE_HI,
  VISIBLE_LO,
  bandFor,
  colourName,
  createRadarRuntime,
  intensityAt,
  pushPoint,
  radarSteps,
  restartPulse,
  stageFrac,
  wavelengthToRGB,
} from "./physics"
import type { RadarParams, RadarRuntime } from "./physics"
import { drawReturnPlot, drawSpectrumStrip, drawVisibleStrip, fmtExp, fmtSig } from "./graphs"
import EmWaveScene from "./EmWaveScene"

const DEFAULTS: RadarParams = { P: 2e6, tau: 3e-6, S: 1, k: 0.3, d: 10000 }

const D_LOG_MAX = Math.log10(50) // slider spans 1–50 km on a log scale

const STATUS_MSGS = [
  "① pulse expanding — intensity at the front falls as P/4πr²",
  "② target intercepts power = I × S (its area, nothing more)",
  "③ target re-emits k × (I·S) as a NEW point source",
  "④ return pulse spreads again — a second 1/4πr² dilution",
  "received — returned intensity ∝ 1/d⁴ (two inverse-square trips)",
]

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
        <span className="font-mono text-xs text-indigo-300">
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

const ROW_CLASS =
  "rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 transition-all duration-200 " +
  "data-[state=active]:border-indigo-400/70 data-[state=active]:bg-indigo-500/10 " +
  "data-[state=active]:shadow-[0_0_16px_-6px_rgba(129,140,248,0.7)] " +
  "data-[state=done]:border-slate-700 data-[state=done]:bg-slate-800/40 data-[state=off]:opacity-50"

function StepRow({
  index,
  title,
  formula,
  value,
  rowRef,
  liveRef,
}: {
  index: string
  title: string
  formula: string
  value: string
  rowRef: RefObject<HTMLDivElement | null>
  liveRef?: RefObject<HTMLSpanElement | null>
}) {
  return (
    <div ref={rowRef} data-state="off" className={ROW_CLASS}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          <span className="mr-1 text-indigo-400">{index}</span>
          {title}
        </span>
        <span className="whitespace-nowrap font-mono text-xs text-indigo-300">{value}</span>
      </div>
      <p className="mt-0.5 font-mono text-[10px] text-slate-500">{formula}</p>
      {liveRef ? (
        <p className="mt-1 font-mono text-[10px] text-slate-400">
          <span ref={liveRef} />
        </p>
      ) : null}
    </div>
  )
}

export default function RadarEmLab() {
  const [params, setParams] = useState<RadarParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [lamLog, setLamLog] = useState(Math.log10(5.5e-7)) // start at 550 nm green
  const [quizOpen, setQuizOpen] = useState(false)

  // Stable ref-boxes shared with the r3f loop (mutated at 60 fps, never re-created).
  const [runtime] = useState<{ current: RadarRuntime }>(() => ({
    current: createRadarRuntime(DEFAULTS),
  }))
  const [hud] = useState<{ current: RadarHud }>(() => ({
    current: { update: () => {} },
  }))

  const row1Ref = useRef<HTMLDivElement | null>(null)
  const row2Ref = useRef<HTMLDivElement | null>(null)
  const row3Ref = useRef<HTMLDivElement | null>(null)
  const row4Ref = useRef<HTMLDivElement | null>(null)
  const row1LiveRef = useRef<HTMLSpanElement | null>(null)
  const row4LiveRef = useRef<HTMLSpanElement | null>(null)
  const statusRef = useRef<HTMLParagraphElement | null>(null)
  const plotRef = useRef<HTMLCanvasElement | null>(null)
  const stripRef = useRef<HTMLCanvasElement | null>(null)
  const visRef = useRef<HTMLCanvasElement | null>(null)

  // Reassigned every render so the loop sees fresh DOM refs. Reads sim state
  // from the runtime object only — no setState at 60 fps, DOM + canvas writes only.
  hud.current.update = (rt: RadarRuntime) => {
    const p = rt.params
    const activeRow = [0, 1, 2, 3, 3][rt.stage]
    const rows = [row1Ref.current, row2Ref.current, row3Ref.current, row4Ref.current]
    for (let i = 0; i < rows.length; i++) {
      const el = rows[i]
      if (!el) continue
      const state = i === activeRow ? "active" : i < activeRow ? "done" : "off"
      if (el.dataset.state !== state) el.dataset.state = state
    }

    const frac = stageFrac(rt)
    const steps = radarSteps(p)

    if (row1LiveRef.current) {
      row1LiveRef.current.textContent =
        rt.stage === STAGE_OUT
          ? `pulse front r = ${(Math.max(50, frac * p.d) / 1000).toFixed(1)} km → I(r) = ${fmtExp(
              intensityAt(p.P, Math.max(50, frac * p.d)),
            )} W m⁻²`
          : `arrived at r = d = ${(p.d / 1000).toFixed(1)} km`
    }
    if (row4LiveRef.current) {
      row4LiveRef.current.textContent =
        rt.stage === STAGE_RET
          ? `return front r = ${(Math.max(50, frac * p.d) / 1000).toFixed(1)} km → I(r) = ${fmtExp(
              intensityAt(steps.Pre, Math.max(50, frac * p.d)),
            )} W m⁻²`
          : rt.stage === STAGE_DONE
            ? "received — compare against the −2 curve on the plot"
            : "waiting for re-emission…"
    }
    if (statusRef.current && statusRef.current.dataset.stage !== String(rt.stage)) {
      statusRef.current.dataset.stage = String(rt.stage)
      statusRef.current.textContent = STATUS_MSGS[rt.stage]
    }
    if (plotRef.current) {
      drawReturnPlot({
        canvas: plotRef.current,
        P: p.P,
        k: p.k,
        S: p.S,
        d: p.d,
        points: rt.points,
        pulseR: rt.stage === STAGE_OUT ? Math.max(50, frac * p.d) : null,
      })
    }
  }

  function setParam(key: keyof RadarParams, value: number) {
    const next = { ...params, [key]: value }
    const rt = runtime.current
    rt.params = next
    if (key === "d") {
      pushPoint(rt) // lay a dot on the −4 curve
    } else if (key === "P" || key === "S" || key === "k") {
      rt.points.length = 0 // old points belong to the old curve
      pushPoint(rt)
    }
    setParams(next)
  }

  function togglePause() {
    runtime.current.paused = !runtime.current.paused
    setPaused(runtime.current.paused)
  }

  // ---- spectrum derived values (updates at slider rate, not 60 fps) ----
  const lam = 10 ** lamLog
  const freq = C / lam
  const band = bandFor(lam)
  const nm = lam * 1e9
  const inVisible = lam >= VISIBLE_LO && lam <= VISIBLE_HI
  const rgb = inVisible ? wavelengthToRGB(nm) : null

  useEffect(() => {
    const draw = () => {
      if (stripRef.current) drawSpectrumStrip(stripRef.current, lamLog)
      if (visRef.current) drawVisibleStrip(visRef.current, inVisible ? nm : null)
    }
    draw()
    window.addEventListener("resize", draw)
    return () => window.removeEventListener("resize", draw)
  }, [lamLog, inVisible, nm])

  const steps = radarSteps(params)
  const pulseEnergy = params.P * params.tau
  const dLog = Math.log10(params.d / 1000)

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-indigo-400/80">
            Waves · Radar & Electromagnetic Spectrum
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">Radar & EM Spectrum Lab</h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          I<sub>ret</sub> = PkS / 16π²d⁴
        </div>
      </header>

      {/* ------------------------------------------------ PART 1 — RADAR */}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="relative h-[46vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] lg:sticky lg:top-[72px] lg:h-[calc(100vh-104px)] lg:flex-[3]">
          <RadarScene runtime={runtime} hud={hud} params={params} />

          <div className="pointer-events-none absolute left-3 top-3 z-20 max-w-[85%]">
            <p
              ref={statusRef}
              data-stage=""
              className="rounded-md border border-indigo-500/40 bg-slate-900/80 px-2.5 py-1.5 font-mono text-[11px] text-indigo-200 backdrop-blur"
            >
              {STATUS_MSGS[0]}
            </p>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-md border border-slate-700/60 bg-slate-900/80 px-2.5 py-1.5 text-[10px] text-slate-400 backdrop-blur">
            scene spacing is log-compressed — every number uses the real d
          </div>

          <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
            drag — orbit · scroll — zoom
          </span>
        </div>

        <div className="flex w-full flex-col gap-4 lg:flex-[2]">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> drag Distance d — watch dots land on −4 line.
          </div>
          <Card title="Radar controls">
            <div className="space-y-4">
              <Slider
                label="Transmitted power"
                symbol="P"
                value={params.P / 1e6}
                min={0.1}
                max={10}
                step={0.1}
                unit="MW"
                display={(params.P / 1e6).toFixed(1)}
                onChange={(v) => setParam("P", v * 1e6)}
              />
              <Slider
                label="Target area"
                symbol="S"
                value={params.S}
                min={0.1}
                max={5}
                step={0.1}
                unit="m²"
                display={params.S.toFixed(1)}
                onChange={(v) => setParam("S", v)}
              />
              <Slider
                label="Reflected fraction"
                symbol="k"
                value={params.k}
                min={0.02}
                max={1}
                step={0.02}
                unit=""
                display={params.k.toFixed(2)}
                onChange={(v) => setParam("k", v)}
              />
              <Slider
                label="Distance (log scale)"
                symbol="d"
                value={dLog}
                min={0}
                max={D_LOG_MAX}
                step={0.01}
                unit="km"
                display={(params.d / 1000).toFixed(1)}
                onChange={(v) => setParam("d", 10 ** v * 1000)}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => restartPulse(runtime.current)}
                className="flex-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 py-2 text-sm font-medium text-indigo-200 transition hover:bg-indigo-500/25"
              >
                Replay pulse
              </button>
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                {paused ? "Resume" : "Pause"}
              </button>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">
              Each drag of d lays a dot on the −4 line below.
            </p>
          </Card>

          <Card title="The d⁴ machine — four steps, one per stage">
            <div className="space-y-2">
              <StepRow
                index="①"
                title="Intensity at target"
                formula="I = P / 4πd²  — first inverse-square trip"
                value={`${fmtExp(steps.I1)} W m⁻²`}
                rowRef={row1Ref}
                liveRef={row1LiveRef}
              />
              <StepRow
                index="②"
                title="Power intercepted"
                formula="P_int = I × S  — target collects intensity × its area"
                value={`${fmtExp(steps.Pint)} W`}
                rowRef={row2Ref}
              />
              <StepRow
                index="③"
                title="Re-emitted power"
                formula="P_re = k × P_int  — target becomes a NEW point source"
                value={`${fmtExp(steps.Pre)} W`}
                rowRef={row3Ref}
              />
              <StepRow
                index="④"
                title="Intensity back at transmitter"
                formula="I_ret = P_re / 4πd² = PkS / 16π²d⁴  — second inverse-square trip"
                value={`${fmtExp(steps.I2)} W m⁻²`}
                rowRef={row4Ref}
                liveRef={row4LiveRef}
              />
            </div>
            <div className="mt-3 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-[11px] leading-relaxed text-indigo-200">
              Re-emitted power = k × <span className="font-semibold">INTERCEPTED</span> (I × S), not k × P.
            </div>
          </Card>

          <Card title="Returned intensity vs distance — log–log">
            <canvas ref={plotRef} className="block h-[210px] w-full rounded-md" />
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
              <p className="mt-1 text-[10px] text-slate-500">
                Doubling d on the −2 line costs ×4 in intensity; on the −4 line it costs ×16. The
                white dot rides the single-trip curve with the outbound pulse front.
              </p>
            </details>
          </Card>

          <Card title="Pulse energy — E = mean power × pulse duration">
            <Slider
              label="Pulse duration"
              symbol="τ"
              value={params.tau * 1e6}
              min={0.5}
              max={10}
              step={0.1}
              unit="µs"
              display={(params.tau * 1e6).toFixed(1)}
              onChange={(v) => setParam("tau", v * 1e-6)}
            />
            <div className="mt-3 rounded-lg bg-slate-800/50 px-3 py-2 font-mono text-xs text-slate-300">
              E = P̄ × τ = {fmtExp(params.P)} W × {fmtExp(params.tau)} s ={" "}
              <span className="text-indigo-300">{fmtSig(pulseEnergy)} J</span>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">
              Defaults match worked example: 2 MW × 3 µs = 6 J.
            </p>
          </Card>
        </div>
      </div>

      {/* ------------------------------------- PART 2 — EM SPECTRUM EXPLORER */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card title="EM spectrum explorer — sweep λ from 10⁻¹⁴ m to 10³ m">
            <Slider
              label="Wavelength (log scale)"
              symbol="λ"
              value={lamLog}
              min={-14}
              max={3}
              step={0.01}
              unit="m"
              display={fmtExp(lam)}
              onChange={(v) => setLamLog(v)}
            />
            <canvas ref={stripRef} className="mt-3 block h-[88px] w-full rounded-md" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">band</p>
                <p className="font-mono text-sm text-indigo-300">{band.name}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">λ / m</p>
                <p className="font-mono text-sm text-slate-200">{fmtExp(lam)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">f = c/λ / Hz</p>
                <p className="font-mono text-sm text-slate-200">{fmtExp(freq)}</p>
              </div>
            </div>

            <h3 className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Visible band — 400 nm violet → 700 nm red
            </h3>
            <canvas ref={visRef} className="block h-[44px] w-full rounded-md" />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
              <span>
                400 nm · f = {fmtExp(F_VIOLET, 2)} Hz <span className="text-violet-300">(violet, max f)</span>
              </span>
              <span>
                700 nm · f = {fmtExp(F_RED, 2)} Hz <span className="text-red-300">(red, min f)</span>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {rgb ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-300">
                  <span
                    className="inline-block h-3.5 w-3.5 rounded-full border border-slate-600"
                    style={{ backgroundColor: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` }}
                  />
                  λ = {nm.toFixed(0)} nm → {colourName(nm)}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-[11px] text-slate-500">
                  outside the visible band — no colour to render
                </span>
              )}
              <button
                type="button"
                onClick={() => setQuizOpen(!quizOpen)}
                className="rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-[11px] font-medium text-indigo-200 transition hover:bg-indigo-500/20"
              >
                Quiz: minimum visible frequency pairs with…?
              </button>
            </div>
            {quizOpen ? (
              <p className="mt-2 rounded-lg border border-indigo-500/30 bg-indigo-500/5 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
                …the <span className="font-semibold text-indigo-300">LONGEST wavelength</span> — 700 nm
                red, f = c/λ = {fmtExp(F_RED, 2)} Hz. Because f = c/λ with c fixed, frequency and
                wavelength always swap ends of the band: max f lives at 400 nm violet.
              </p>
            ) : null}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card title="EM wave structure — E ⊥ B ⊥ direction of travel">
            <div className="h-[260px] overflow-hidden rounded-lg border border-slate-800 bg-[#0b0f17]">
              <EmWaveScene />
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-[11px] text-slate-500">ⓘ more</summary>
              <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
              <li>
                <span className="font-semibold text-indigo-300">Transverse:</span> E and B oscillate at
                right angles to the travel direction (+x) and to each other, in phase.
              </li>
              <li>
                <span className="font-semibold text-slate-200">No medium:</span> nothing material
                oscillates — the fields themselves do, so EM waves cross vacuum.
              </li>
              <li>
                <span className="font-semibold text-slate-200">One speed:</span> every band travels at
                c = 3.00×10⁸ m s⁻¹ in vacuum, from γ-rays to radio.
              </li>
              </ul>
            </details>
          </Card>
        </div>
      </div>

      {/* ------------------------------------------------ WHAT THIS CONFIRMS */}
      <div className="mt-6">
        <details className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-300">
            What this confirms — Wave Motion notes cards
          </summary>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
            <li>
              <span className="font-semibold text-indigo-300">Radar / reflection — the d⁴ pattern.</span>{" "}
              The four-step assembler chains two inverse-square trips into I<sub>ret</sub> = PkS/16π²d⁴ —
              the log–log plot shows your dragged points landing on slope −4, next to the −2 single-trip line.
            </li>
            <li>
              <span className="font-semibold text-indigo-300">Receiver questions.</span>{" "}
              Step ② is the whole trick: power collected by any surface = I × S (its area). The target
              then re-emits k × (I·S) — k × what it intercepted, never k × P.
            </li>
            <li>
              <span className="font-semibold text-indigo-300">Electromagnetic wave.</span>{" "}
              The 3D wave shows E ⊥ B ⊥ direction of travel, in phase, transverse, needing no medium,
              moving at c = 3.00×10⁸ m s⁻¹ in vacuum.
            </li>
            <li>
              <span className="font-semibold text-indigo-300">EM spectrum.</span>{" "}
              Sweeping the λ slider walks the fixed order γ → X-ray → UV → visible → IR → microwave →
              radio, with wavelength growing from 10⁻¹⁴ m to 10³ m and f = c/λ falling to match.
            </li>
            <li>
              <span className="font-semibold text-indigo-300">Visible-band numbers.</span>{" "}
              400 nm violet ↔ 7.5×10¹⁴ Hz and 700 nm red ↔ 4.3×10¹⁴ Hz via f = c/λ — so the minimum
              visible frequency pairs with the longest wavelength (quiz chip).
            </li>
          </ul>
        </details>
      </div>
    </div>
  )
}
