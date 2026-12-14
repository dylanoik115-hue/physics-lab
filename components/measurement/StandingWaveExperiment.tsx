"use client"

import { useEffect, useRef, useState } from "react"
import WaveScene from "./WaveScene"
import type { FlagMark } from "./WaveScene"
import { MIC_MAX, MIC_MIN, VIS_HZ, V_SOUND } from "./physics"

function levelAt(f: number, d: number): number {
  return Math.abs(Math.cos((2 * Math.PI * f * d) / V_SOUND))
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
        <span className="font-mono text-xs text-orange-300">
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

export default function StandingWaveExperiment() {
  const [f, setF] = useState(1200)
  const [micVal, setMicVal] = useState(0.4) // slider mirror of micRef, ~5 Hz
  const [flags, setFlags] = useState<number[]>([])
  const [showHonesty, setShowHonesty] = useState(false)
  const [meter, setMeter] = useState({ d: 0.4, level: levelAt(1200, 0.4) })

  const micRef = useRef(0.4)
  const paramsRef = useRef({ f: 1200 })
  const meterCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    paramsRef.current.f = f
  }, [f])

  // throttled React readouts (~5 Hz) — the 3D drag mutates micRef at frame rate
  useEffect(() => {
    const id = window.setInterval(() => {
      const d = micRef.current
      const level = levelAt(paramsRef.current.f, d)
      setMeter((prev) =>
        Math.abs(prev.d - d) < 5e-5 && Math.abs(prev.level - level) < 1e-3
          ? prev
          : { d, level },
      )
      setMicVal((prev) => (Math.abs(prev - d) < 1e-4 ? prev : d))
    }, 200)
    return () => window.clearInterval(id)
  }, [])

  const setMic = (v: number) => {
    micRef.current = v
    setMicVal(v)
    setMeter({ d: v, level: levelAt(f, v) })
  }

  const dropFlag = () => {
    const d = Math.round(micRef.current * 1e4) / 1e4
    setFlags((prev) =>
      prev.length >= 8 || prev.some((x) => Math.abs(x - d) < 0.005) ? prev : [...prev, d],
    )
  }

  const sorted = [...flags].sort((a, b) => a - b)
  const marks: FlagMark[] = sorted.map((d, i) => ({ d, label: `A${i + 1}` }))
  const n = sorted.length

  let result: { dAvg: number; lambda: number; v: number; diffPct: number } | null = null
  if (n >= 2) {
    const span = sorted[n - 1] - sorted[0]
    const dAvg = span / (n - 1)
    const lambda = 2 * dAvg
    const v = f * lambda
    result = { dAvg, lambda, v, diffPct: ((v - V_SOUND) / V_SOUND) * 100 }
  }

  const absDiff = result ? Math.abs(result.diffPct) : 0
  const vCls =
    absDiff <= 2 ? "text-emerald-400" : absDiff <= 6 ? "text-amber-400" : "text-red-400"
  const vMsg =
    absDiff <= 2
      ? "v = fλ confirmed against 340 m s⁻¹"
      : absDiff <= 6
        ? "close — were the flags exactly on the maxima?"
        : "off — skipped a maximum, or flags not on successive maxima?"

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-400">
        Experiment 2 — stationary sound wave: measuring λ · LO (k)
      </h2>
      <p className="mb-4 text-xs text-slate-400">
        Flag successive mic maxima — the lab computes λ = 2d̄ and v = fλ.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="relative h-[420px] overflow-hidden rounded-lg border border-slate-800">
            <WaveScene
              micRef={micRef}
              paramsRef={paramsRef}
              f={f}
              flags={marks}
              showEnvelopes={showHonesty}
              meterRef={meterCanvasRef}
            />
            <div className="pointer-events-none absolute left-2 top-2 rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1 font-mono text-[10px] text-slate-400">
              slow motion ≈ ×{Math.round(f / VIS_HZ).toLocaleString()} · spatial structure exact
            </div>
          </div>
          <div className="mt-3">
            <Slider
              label="microphone — distance from reflector"
              symbol="d"
              value={micVal}
              min={MIC_MIN}
              max={MIC_MAX}
              step={0.001}
              unit="cm"
              display={(micVal * 100).toFixed(1)}
              onChange={setMic}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              drag the mic in 3D or use the slider · orbit with the mouse to inspect
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <Slider
            label="signal generator frequency"
            symbol="f"
            value={f}
            min={500}
            max={3000}
            step={10}
            unit="kHz"
            display={(f / 1000).toFixed(2)}
            onChange={setF}
          />

          <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <canvas ref={meterCanvasRef} className="h-48 w-16 shrink-0 rounded-md" />
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                detector CRO — time-base OFF
              </div>
              <div className="font-mono text-xl text-emerald-400">
                {(meter.level * 100).toFixed(0)}
                <span className="text-sm text-slate-500">%</span>
              </div>
              <p className="text-[11px] leading-snug text-slate-500">
                line length ∝ pressure amplitude at mic
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                onClick={dropFlag}
                disabled={flags.length >= 8}
                className="flex-1 rounded-lg bg-orange-500/90 py-2 text-sm font-semibold text-slate-950 hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ⚑ drop flag at mic
              </button>
              <button
                onClick={() => setFlags((prev) => prev.slice(0, -1))}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                undo
              </button>
              <button
                onClick={() => setFlags([])}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                clear
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              flag SUCCESSIVE maxima only — skipping one doubles your λ
            </p>
            {n > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {marks.map((m) => (
                  <span
                    key={m.label}
                    className="rounded-md border border-slate-700 bg-slate-950/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                  >
                    {m.label} · {(m.d * 100).toFixed(1)} cm
                  </span>
                ))}
              </div>
            )}
          </div>

          {result ? (
            <div className="space-y-1 rounded-lg border border-slate-700 bg-slate-950/60 p-3 font-mono text-xs text-slate-300">
              <div className="text-orange-300">
                {n} flags → {n - 1} interval{n - 1 > 1 ? "s" : ""} — divide the span by {n - 1},
                not {n}
              </div>
              <div>
                d̄ = (A{n} − A1) / {n - 1} ={" "}
                <span className="text-slate-100">{(result.dAvg * 100).toFixed(2)} cm</span>
              </div>
              <div>
                λ = 2d̄ = <span className="text-slate-100">{(result.lambda * 100).toFixed(2)} cm</span>
              </div>
              <div>
                v = fλ = <span className="text-orange-300">{result.v.toFixed(1)} m s⁻¹</span>{" "}
                <span className="text-slate-500">
                  (Δ {result.diffPct >= 0 ? "+" : ""}
                  {result.diffPct.toFixed(1)}% vs 340)
                </span>
              </div>
              <div className={vCls}>{vMsg}</div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-[11px] text-slate-500">
              drop ≥ 2 flags on successive maxima to get d̄, λ = 2d̄ and v = fλ
            </div>
          )}

          <div>
            <button
              onClick={() => setShowHonesty((s) => !s)}
              className="w-full rounded-lg border border-orange-500/40 bg-orange-500/10 py-2 text-xs font-semibold text-orange-300 hover:bg-orange-500/20"
            >
              what is the mic actually sensing? {showHonesty ? "▴" : "▾"}
            </button>
            {showHonesty && (
              <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-[11px] leading-snug text-slate-300">
                <li>
                  · The mic diaphragm responds to <b className="text-orange-300">PRESSURE</b>{" "}
                  variation, not particle displacement.
                </li>
                <li>
                  · Its maxima sit at pressure antinodes ={" "}
                  <b className="text-cyan-300">displacement NODES</b> — the reflector wall is one.
                </li>
                <li>
                  · Both envelopes are now drawn in 3D: offset by λ/4 (phase π/2), each repeating
                  every λ/2.
                </li>
                <li>
                  · So adjacent mic maxima are λ/2 apart <i>whichever</i> quantity you plot — λ =
                  2d̄ stands.
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
