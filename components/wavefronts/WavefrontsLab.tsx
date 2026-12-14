"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import WaveScene from "./WaveScene"
import PhaseProtractor from "./PhaseProtractor"
import {
  classifyPhase,
  DEFAULTS,
  deltaPhi,
  deltaX,
  freq,
  period,
  WAVE_SPEED,
} from "./sim"
import type { WaveMode, WaveParams, WaveRuntime } from "./sim"

const MODES: { id: WaveMode; label: string }[] = [
  { id: "point", label: "point source" },
  { id: "plane", label: "plane waves" },
  { id: "oblique", label: "oblique incidence" },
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
  onChange,
}: {
  label: string
  symbol: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-300">
          {label} <span className="font-mono text-slate-500">{symbol}</span>
        </span>
        <span className="font-mono text-xs text-sky-300">
          {value.toFixed(2)} <span className="text-slate-500">{unit}</span>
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

function Chip({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string
  sub?: string
  accent?: string
}) {
  return (
    <div
      className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
      style={accent ? { borderLeft: `3px solid ${accent}` } : undefined}
    >
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-sm text-slate-100">{value}</p>
      {sub && <p className="font-mono text-[10px] text-slate-500">{sub}</p>}
    </div>
  )
}

function Confirm({ card, fact }: { card: string; fact: string }) {
  return (
    <li className="flex gap-2">
      <span className="mt-0.5 text-sky-400">✓</span>
      <p className="text-sm text-slate-300">
        <span className="font-medium text-sky-300">&ldquo;{card}&rdquo;</span>
        <span className="text-slate-500"> — </span>
        {fact}
      </p>
    </li>
  )
}

export default function WavefrontsLab() {
  const [params, setParams] = useState<WaveParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)

  // stable box shared with the r3f loop — mutated at 60 fps, never re-created
  const [rt] = useState<WaveRuntime>(() => ({
    t: 0,
    paused: false,
    params: { ...DEFAULTS },
  }))

  const onParams = useCallback(
    (patch: Partial<WaveParams>) => {
      Object.assign(rt.params, patch)
      setParams((p) => ({ ...p, ...patch }))
    },
    [rt],
  )

  const onPause = useCallback(() => {
    rt.paused = !rt.paused
    setPaused(rt.paused)
  }, [rt])

  const onReset = useCallback(() => {
    rt.t = 0
  }, [rt])

  const { mode, lambda, thetaDeg, d } = params
  const dx = deltaX(d, thetaDeg)
  const dphi = deltaPhi(dx, lambda)
  const dphiDeg = (dphi * 180) / Math.PI
  const cls = classifyPhase(dx, lambda)

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-[1500px] px-4 py-6 lg:px-8">
        <header>
          <Link href="/" className="text-xs text-slate-500 transition-colors hover:text-slate-300">
            ← physics sims
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-100">
            Wavefronts, Rays &amp; Phase Geometry
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">
            A wavefront joins <span className="text-sky-300">in-phase</span> points, spaced{" "}
            <span className="text-amber-300">λ apart</span>, with rays perpendicular to fronts.
          </p>
        </header>

        <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section className="relative h-[420px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 sm:h-[500px] xl:h-[560px]">
            <WaveScene rt={rt} params={params} />
            <div className="absolute left-3 top-3 z-10 flex overflow-hidden rounded-md border border-slate-700 bg-slate-900/85 backdrop-blur">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onParams({ mode: m.id })}
                  className={`px-2.5 py-1.5 text-xs transition-colors ${
                    mode === m.id
                      ? "bg-sky-500/20 text-sky-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="absolute right-3 top-3 z-10 flex gap-2">
              <button
                type="button"
                onClick={onPause}
                className="rounded-md border border-slate-700 bg-slate-900/85 px-2.5 py-1.5 text-xs text-slate-300 backdrop-blur transition-colors hover:border-sky-500 hover:text-white"
              >
                {paused ? "▶ play" : "⏸ pause"}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="rounded-md border border-slate-700 bg-slate-900/85 px-2.5 py-1.5 text-xs text-slate-300 backdrop-blur transition-colors hover:border-sky-500 hover:text-white"
              >
                reset t
              </button>
            </div>
            <div className="pointer-events-none absolute bottom-2 left-3 z-10 text-[11px] text-slate-600">
              drag to orbit · scroll to zoom
            </div>
          </section>

          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> pick oblique incidence, slide θ to 0°.
            </div>
            <Card title="controls">
              <div className="space-y-4">
                <Slider
                  label="wavelength"
                  symbol="λ"
                  value={lambda}
                  min={0.3}
                  max={1.4}
                  step={0.01}
                  unit="m"
                  onChange={(v) => onParams({ lambda: v })}
                />
                {mode === "oblique" ? (
                  <>
                    <Slider
                      label="front–wall angle"
                      symbol="θ"
                      value={thetaDeg}
                      min={0}
                      max={75}
                      step={0.5}
                      unit="°"
                      onChange={(v) => onParams({ thetaDeg: v })}
                    />
                    <Slider
                      label="post separation"
                      symbol="d"
                      value={d}
                      min={0.2}
                      max={1.4}
                      step={0.01}
                      unit="m"
                      onChange={(v) => onParams({ d: v })}
                    />
                  </>
                ) : (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    v = {WAVE_SPEED.toFixed(1)} m/s fixed → f = {freq(lambda).toFixed(2)} Hz, T ={" "}
                    {period(lambda).toFixed(2)} s. θ, d: <span className="text-slate-300">oblique</span> mode only.
                  </p>
                )}
              </div>
            </Card>

            {mode === "oblique" ? (
              <Card title="path difference → phase difference (live)">
                <div className="grid grid-cols-2 gap-2">
                  <Chip
                    label="path difference Δx"
                    value={`${dx.toFixed(3)} m`}
                    sub={`d·sinθ = ${d.toFixed(2)} × sin ${thetaDeg.toFixed(1)}°`}
                    accent="#f59e0b"
                  />
                  <Chip
                    label="in wavelengths"
                    value={`${(dx / lambda).toFixed(3)} λ`}
                    sub={`Δx / λ, λ = ${lambda.toFixed(2)} m`}
                  />
                  <Chip
                    label="phase difference Δφ"
                    value={`${dphi.toFixed(2)} rad · ${dphiDeg.toFixed(0)}°`}
                    sub="Δφ = (Δx/λ)·2π"
                    accent="#38bdf8"
                  />
                  <div
                    className={`rounded-lg border px-3 py-2 ${
                      cls.kind === "in"
                        ? "border-sky-500/60 bg-sky-500/10"
                        : cls.kind === "anti"
                          ? "border-rose-500/50 bg-rose-500/10"
                          : "border-slate-800 bg-slate-900/60"
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wide text-slate-500">P₁ vs P₂</p>
                    <p
                      className={`mt-0.5 font-mono text-sm ${
                        cls.kind === "in"
                          ? "text-sky-300"
                          : cls.kind === "anti"
                            ? "text-rose-300"
                            : "text-slate-100"
                      }`}
                    >
                      {cls.kind === "in"
                        ? `IN PHASE (Δx = ${cls.n}λ)`
                        : cls.kind === "anti"
                          ? `ANTIPHASE (Δx = ${cls.n === 0 ? "" : cls.n}½λ)`
                          : "out of phase (general)"}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">watch the two beads</p>
                  </div>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-[11px] text-slate-500 hover:text-slate-300">
                    ⓘ more
                  </summary>
                <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
                  {thetaDeg <= 3 ? (
                    <span className="text-sky-300">
                      θ → 0: fronts are parallel to the wall, so one front passes through both posts
                      at once — Δx = 0 and P₁, P₂ oscillate in phase.
                    </span>
                  ) : (
                    <>
                      The wave reaches P₁ first; it must travel the extra amber leg{" "}
                      <span className="font-mono text-amber-300">Δx = d·sinθ = {dx.toFixed(3)} m</span>{" "}
                      of the right triangle before the same front reaches P₂ — hence{" "}
                      <span className="font-mono text-sky-300">Δφ = {dphi.toFixed(2)} rad</span>.
                      Slide θ to 0° and watch the beads lock in step.
                    </>
                  )}
                </p>
                </details>
              </Card>
            ) : (
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <details>
                  <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-200 text-[11px]">
                    wavefront facts (live)
                  </summary>
                <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-slate-400">
                  <li>
                    <span className="text-amber-300">Sliding amber caliper</span>: consecutive
                    same-type fronts (crest → crest) are exactly{" "}
                    <span className="font-mono text-slate-200">λ = {lambda.toFixed(2)} m</span> apart —
                    the caliper rides outward with the pattern and never changes length. Drag λ and
                    every gap changes together.
                  </li>
                  <li>
                    <span className="text-amber-300">Two amber beads</span> sit on the same front
                    ({mode === "point" ? "same distance from the source" : "same distance along the travel direction"})
                    — they rise and fall in perfect sync: a wavefront joins{" "}
                    <span className="text-sky-300">in-phase</span> points.
                  </li>
                  <li>
                    <span className="text-slate-300">Grey bead</span> sits λ/2 further along the
                    travel direction — it bobs in antiphase, proving the sync of the amber pair is
                    geometry, not coincidence.
                  </li>
                  <li>
                    <span className="text-slate-300">Rays</span>{" "}
                    {mode === "point"
                      ? "point radially outward — perpendicular to every circular front"
                      : "are parallel — perpendicular to the straight parallel fronts"}
                    ; orbit the camera to verify from any angle.
                  </li>
                </ul>
                </details>
              </section>
            )}
          </div>
        </div>

        <div className="mt-4">
          <Card title="phase protractor — the trig method (no axis values needed)">
            <PhaseProtractor />
          </Card>
        </div>

        <div className="mt-4">
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <details>
              <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-200 text-[11px]">
                what this confirms — from &ldquo;Wave Motion — Everything to Memorise&rdquo;
              </summary>
            <ul className="mt-3 space-y-2">
              <Confirm
                card="Wavefront & ray"
                fact="rays are perpendicular to wavefronts (radial arrows cross every ring at 90°, from any camera angle); a front joins in-phase points (the two amber beads on one front bob in sync); consecutive same-type fronts are spaced exactly λ (the sliding caliper)."
              />
              <Confirm
                card="Wavelength, λ"
                fact="λ is the shortest distance between consecutive in-phase points — visible as the constant crest-to-crest gap on the rings; move the λ slider and every gap rescales together while the bead λ/2 off the front stays antiphase."
              />
              <Confirm
                card="Oblique wavefronts → effective separation Δx"
                fact="two points separated by d along a boundary met at angle θ have path difference Δx = d·sinθ (the amber leg of the drawn right triangle), giving Δφ = (Δx/λ)·2π; as θ → 0 the fronts lie parallel to the wall and the posts fall in phase."
              />
              <Confirm
                card="Trig method — no axis values"
                fact="a displacement fraction alone fixes the phase angle via sin θ = y/y₀: half amplitude → 30°, y₀/√2 → 45°, full amplitude → 90° — drag P and Q or use the snap buttons and read the worked line."
              />
            </ul>
            </details>
          </section>
        </div>
      </div>
    </div>
  )
}
