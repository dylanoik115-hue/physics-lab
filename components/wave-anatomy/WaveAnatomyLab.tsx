"use client"

import { useRef, useState } from "react"
import WaveScene from "./WaveScene"
import type { HudApi } from "./WaveScene"
import {
  createRuntime,
  displacement,
  DOMAIN,
  particleVelocity,
  period,
  reducedPhaseDiff,
  wavelength,
} from "./physics"
import type { WaveParams, WaveRuntime } from "./physics"
import { drawSnapshot, drawTraces, fmtSig } from "./graphs"

const DEFAULTS: WaveParams = { f: 1, v: 2, A: 0.3 }

interface Clock {
  phase: number
  t: number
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
  accent = "text-teal-300",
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
  accent?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-300">
          {label} <span className="font-mono text-slate-500">{symbol}</span>
        </span>
        <span className={`font-mono text-xs ${accent}`}>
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

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string
  on: boolean
  onChange: () => void
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={on}
      className={`flex-1 rounded-lg border py-2 text-xs font-medium transition ${
        on
          ? "border-teal-500/40 bg-teal-500/15 text-teal-200"
          : "border-slate-700 bg-slate-800/60 text-slate-400 hover:bg-slate-800"
      }`}
    >
      {label}
    </button>
  )
}

function phaseBadge(dphi: number): { label: string; cls: string } | null {
  const twoPi = 2 * Math.PI
  const near = (a: number, b: number) => Math.abs(a - b) < 0.06
  if (near(dphi, 0) || near(dphi, twoPi))
    return { label: "IN PHASE — Δφ ≡ 0", cls: "border-teal-400/60 bg-teal-500/15 text-teal-200" }
  if (near(dphi, Math.PI))
    return { label: "ANTIPHASE — Δφ = π", cls: "border-rose-400/60 bg-rose-500/15 text-rose-200" }
  if (near(dphi, Math.PI / 2) || near(dphi, (3 * Math.PI) / 2))
    return {
      label: "QUARTER — Δφ = π/2",
      cls: "border-amber-400/60 bg-amber-500/15 text-amber-200",
    }
  return null
}

export default function WaveAnatomyLab() {
  const [params, setParams] = useState<WaveParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [ghost, setGhost] = useState(true)
  const [signFlip, setSignFlip] = useState(false)
  const [xP, setXPState] = useState(2)
  const [xQ, setXQState] = useState(3)
  const [pickTarget, setPickTarget] = useState<"P" | "Q">("Q")
  const [clock, setClock] = useState<Clock>({ phase: 0, t: 0 })

  // Stable ref-boxes shared with the r3f loop (mutated at 60 fps, never re-created).
  const [runtime] = useState<{ current: WaveRuntime }>(() => ({
    current: createRuntime(DEFAULTS),
  }))
  const [hud] = useState<{ current: HudApi }>(() => ({
    current: { update: () => {} },
  }))

  const snapshotCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const tracesCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Reassigned every render so the loop always sees fresh DOM refs + state; the
  // loop reads sim state from the runtime only — React readouts throttled to ~5 Hz.
  hud.current.update = (rt: WaveRuntime) => {
    if (snapshotCanvasRef.current)
      drawSnapshot({
        canvas: snapshotCanvasRef.current,
        params: rt.params,
        phase: rt.phase,
        xP: rt.xP,
        xQ: rt.xQ,
        signFlip,
      })
    if (tracesCanvasRef.current)
      drawTraces({
        canvas: tracesCanvasRef.current,
        samples: rt.samples,
        params: rt.params,
        tNow: rt.t,
        span: rt.span,
        signFlip,
      })
    if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
      rt.lastReadout = rt.t
      setClock({ phase: rt.phase, t: rt.t })
    }
  }

  function setParam(key: keyof WaveParams, value: number) {
    const next = { ...params, [key]: value }
    runtime.current.params = next
    setParams(next)
  }

  // Moving a probe invalidates its recorded biography — clear the traces.
  function setXP(x: number) {
    const c = Math.min(DOMAIN, Math.max(0, x))
    runtime.current.xP = c
    runtime.current.samples.length = 0
    setXPState(c)
  }
  function setXQ(x: number) {
    const c = Math.min(DOMAIN, Math.max(0, x))
    runtime.current.xQ = c
    runtime.current.samples.length = 0
    setXQState(c)
  }

  function handlePick(x: number) {
    if (pickTarget === "P") {
      setXP(x)
      setPickTarget("Q")
    } else {
      setXQ(x)
      setPickTarget("P")
    }
  }

  // Place Q an exact fraction of λ from P (prefers +x, falls back to −x, else clamps).
  function snapQ(mult: number) {
    const d = wavelength(params) * mult
    let target = xP + d
    if (target > DOMAIN) target = xP - d
    if (target < 0) target = Math.min(DOMAIN, xP + d)
    setXQ(target)
  }

  function togglePause() {
    runtime.current.paused = !runtime.current.paused
    setPaused(runtime.current.paused)
  }

  // Advance exactly T/8 (φ += π/4) for freeze-frame study. Pauses first.
  function stepEighth() {
    const rt = runtime.current
    if (!rt.paused) {
      rt.paused = true
      setPaused(true)
    }
    rt.phase += Math.PI / 4
    rt.t += period(rt.params) / 8
    rt.samples.push({
      t: rt.t,
      yP: displacement(rt.xP, rt.phase, rt.params),
      yQ: displacement(rt.xQ, rt.phase, rt.params),
    })
    rt.lastReadout = rt.t
    setClock({ phase: rt.phase, t: rt.t })
  }

  function handleReset() {
    const rt = runtime.current
    rt.phase = 0
    rt.t = 0
    rt.samples.length = 0
    rt.lastReadout = -1
    setClock({ phase: 0, t: 0 })
  }

  function toggleGhost() {
    runtime.current.ghost = !runtime.current.ghost
    setGhost(runtime.current.ghost)
  }

  const lam = wavelength(params)
  const T = period(params)
  const dx = Math.abs(xQ - xP)
  const dphi = reducedPhaseDiff(dx, params)
  const badge = phaseBadge(dphi)
  const leader =
    dx < 1e-9
      ? "P and Q are the same point — identical motion."
      : xP < xQ
        ? "P is nearer the source — P leads Q on the y–t graph."
        : "Q is nearer the source — Q leads P on the y–t graph."

  const yP = displacement(xP, clock.phase, params)
  const vP = particleVelocity(xP, clock.phase, params)
  const tOverT = clock.t / T

  const lamSnapImpossible = lam > DOMAIN

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-teal-400/80">
            Waves · Progressive Transverse Wave
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">Wave Anatomy Lab</h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          v = fλ · Δφ = 2πΔx/λ
        </div>
      </header>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        {/* 3D viewport */}
        <div className="relative h-[46vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] lg:sticky lg:top-[72px] lg:h-[calc(100vh-104px)] lg:flex-[3]">
          <WaveScene runtime={runtime} hud={hud} onPick={handlePick} />

          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              λ = v/f = {fmtSig(lam)} <span className="text-slate-500">m</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              T = 1/f = {fmtSig(T)} <span className="text-slate-500">s</span>
            </span>
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              t/T = {fmtSig(tOverT)}
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-[70%]">
            <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 text-[10px] text-slate-400 backdrop-blur">
              click a bead → sets <span className="font-bold text-teal-300">{pickTarget}</span>
            </span>
          </div>

          <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
            drag — orbit · scroll — zoom
          </span>
        </div>

        {/* control + instrument column */}
        <div className="flex w-full flex-col gap-4 lg:flex-[2]">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> Pause, then press Step +T/8 eight times.
          </div>
          <Card title="Controls">
            <div className="space-y-4">
              <Slider
                label="Frequency"
                symbol="f"
                value={params.f}
                min={0.5}
                max={3}
                step={0.05}
                unit="Hz"
                display={params.f.toFixed(2)}
                onChange={(v) => setParam("f", v)}
              />
              <Slider
                label="Wave speed"
                symbol="v"
                value={params.v}
                min={1}
                max={6}
                step={0.1}
                unit="m s⁻¹"
                display={params.v.toFixed(1)}
                onChange={(v) => setParam("v", v)}
              />
              <Slider
                label="Amplitude"
                symbol="A"
                value={params.A}
                min={0.05}
                max={0.6}
                step={0.01}
                unit="m"
                display={params.A.toFixed(2)}
                onChange={(v) => setParam("A", v)}
              />
            </div>
            <p className="mt-3 rounded-lg bg-slate-800/50 px-3 py-2 font-mono text-xs text-teal-300">
              λ = v/f = {params.v.toFixed(1)}/{params.f.toFixed(2)} ={" "}
              <span className="font-semibold">{fmtSig(lam)} m</span>{" "}
              <span className="text-slate-500">(derived — λ is not a free knob)</span>
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 rounded-lg border border-teal-500/40 bg-teal-500/15 py-2 text-sm font-medium text-teal-200 transition hover:bg-teal-500/25"
              >
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stepEighth}
                className="flex-1 rounded-lg border border-slate-600 bg-slate-800/80 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Step +T/8
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              <Toggle label={ghost ? "Ghost profile ON" : "Ghost profile OFF"} on={ghost} onChange={toggleGhost} />
              <Toggle
                label={signFlip ? "Graphs: downward +" : "Graphs: upward +"}
                on={signFlip}
                onChange={() => setSignFlip(!signFlip)}
              />
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
              <p className="mt-1 text-[10px] text-slate-500">
                8 steps = one period exactly — watch the crest marker land one λ to the right. Ghost =
                translucent profile T/8 ahead + each bead&apos;s velocity arrow. Sign toggle flips the
                plotted graphs only; the 3D motion is untouched.
              </p>
            </details>
          </Card>

          <Card title="Phase — pick two particles P and Q">
            <div className="space-y-3">
              <Slider
                label="Position of P"
                symbol="xₚ"
                value={xP}
                min={0}
                max={DOMAIN}
                step={0.01}
                unit="m"
                display={xP.toFixed(2)}
                onChange={setXP}
              />
              <Slider
                label="Position of Q"
                symbol="x_Q"
                value={xQ}
                min={0}
                max={DOMAIN}
                step={0.01}
                unit="m"
                display={xQ.toFixed(2)}
                accent="text-violet-300"
                onChange={setXQ}
              />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => snapQ(1)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Q = P + λ
              </button>
              <button
                type="button"
                onClick={() => snapQ(0.5)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Q = P + λ/2
              </button>
              <button
                type="button"
                onClick={() => snapQ(0.25)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800/60 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Q = P + λ/4
              </button>
            </div>
            {lamSnapImpossible && (
              <p className="mt-1.5 text-[10px] text-amber-400/80">
                λ = {fmtSig(lam)} m &gt; string ({DOMAIN} m) — full-λ snap clamps to the edge.
              </p>
            )}
            <div className="mt-3 rounded-lg bg-slate-800/50 px-3 py-2.5">
              <p className="font-mono text-sm text-slate-200">
                Δφ = (Δx/λ)·2π = ({fmtSig(dx)}/{fmtSig(lam)})·2π ={" "}
                <span className="font-semibold text-teal-300">{fmtSig(dphi)} rad</span>{" "}
                <span className="text-slate-500">= {fmtSig(dphi / Math.PI)}π (reduced to 0–2π)</span>
              </p>
              {badge && (
                <span
                  className={`mt-2 inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${badge.cls}`}
                >
                  {badge.label}
                </span>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{leader}</p>
            </div>
          </Card>

          <Card title="Live readouts">
            <div className="grid grid-cols-4 gap-2">
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">f / Hz</p>
                <p className="font-mono text-sm text-slate-200">{fmtSig(params.f)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">T / s</p>
                <p className="font-mono text-sm text-slate-200">{fmtSig(T)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">λ / m</p>
                <p className="font-mono text-sm text-slate-200">{fmtSig(lam)}</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">fλ / m s⁻¹</p>
                <p className="font-mono text-sm text-teal-300">{fmtSig(params.f * lam)}</p>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-teal-500/25 bg-teal-500/5 px-3 py-2">
                <p className="text-[10px] text-slate-500">
                  particle P: v_y = −v·∂y/∂x <span className="text-slate-600">(oscillates)</span>
                </p>
                <p className="font-mono text-sm text-teal-300">{fmtSig(vP)} m s⁻¹</p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                  y_P = {fmtSig(yP)} m
                </p>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] text-slate-500">
                  wave speed v <span className="text-slate-600">(constant)</span>
                </p>
                <p className="font-mono text-sm text-slate-200">{fmtSig(params.v)} m s⁻¹</p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-500">= λ/T = fλ</p>
              </div>
            </div>
          </Card>

          <Card title="Graphs — snapshot above, biographies below">
            <div className="space-y-2">
              <canvas ref={snapshotCanvasRef} className="block h-[130px] w-full rounded-md" />
              <canvas ref={tracesCanvasRef} className="block h-[130px] w-full rounded-md" />
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
              <p className="mt-1 text-[10px] text-slate-500">
                Top: whole string at ONE instant — the ruler ticks are spaced λ; the dashed line
                tracks one crest. Bottom: TWO points over time — the gridlines are spaced T. Moving a
                probe restarts its trace.
              </p>
            </details>
          </Card>

          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <details>
              <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
                What this confirms
              </summary>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
              <li>
                <span className="font-semibold text-teal-300">“Progressive wave”.</span>{" "}
                Every bead oscillates in y on its own faint equilibrium tick — no bead ever drifts
                along x. Only the shape (and the energy) travels; the matter does not.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“Snapshot vs biography”.</span>{" "}
                The y–x graph is the whole string at one instant — read λ off it. The y–t graph is
                one particle&apos;s full history — read T off it. Same shape, different axes, different
                information.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“v = fλ — and its derivation”.</span>{" "}
                Pause and press Step +T/8 eight times: the crest marker lands exactly one λ-ruler tick
                to the right. One λ per T ⇒ v = λ/T = fλ, and the fλ readout equals the v slider.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“Wave velocity ≠ particle velocity”.</span>{" "}
                Side-by-side readout: wave v is constant while particle v_y oscillates — zero at
                crests/troughs, maximum (Aω) crossing equilibrium. They are different quantities with
                different values.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“Wave-shift trick”.</span>{" "}
                The ghost profile is the wave T/8 later. Each bead moves toward the ghost: on a rising
                limb (y increasing with x) the arrow points DOWN, exactly v_y = −v·∂y/∂x for a
                rightward wave.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“The two phase formulas”.</span>{" "}
                Δφ = 2πΔx/λ is computed live from P and Q&apos;s separation — and the same Δφ appears as
                the time offset 2πΔt/T between their two y–t traces.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“Who leads whom”.</span>{" "}
                The particle nearer the source (smaller x) reaches each crest earlier on the y–t
                graph — it leads; the further one lags.
              </li>
              <li>
                <span className="font-semibold text-teal-300">“In phase / antiphase”.</span>{" "}
                Snap Q = P + λ: traces overlap exactly (Δφ ≡ 0). Q = P + λ/2: perfect mirror images
                (Δφ = π). Q = P + λ/4: quarter-period offset (Δφ = π/2).
              </li>
              <li>
                <span className="font-semibold text-teal-300">“Sign conventions flip graphs”.</span>{" "}
                Toggle “downward +”: both plotted graphs invert while the 3D motion is unchanged —
                the physics is identical, only the plotting convention flips.
              </li>
              </ul>
            </details>
          </section>
        </div>
      </div>
    </div>
  )
}
