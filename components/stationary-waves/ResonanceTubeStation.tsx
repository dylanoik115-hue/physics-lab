"use client"

import { memo, useEffect, useRef, useState } from "react"
import {
  RT_LMAX,
  RT_VIS,
  analyseMarks,
  createTubeRuntime,
  effectiveLength,
  endCorrection,
  nearestResonance,
  resonanceLengths,
  tubeLambda,
  tubeLevel,
  tubeResponse,
} from "./physics"
import type { TubeRuntime } from "./physics"
import { drawTube, drawTubeResponse } from "./draw"
import { Btn, Card, More, Slider, Stat } from "./ui"

/** A mark only counts as a resonance once the column is genuinely loud. */
const MARK_GATE = 0.9
const MAX_MARKS = 4
const SUB = ["₁", "₂", "₃", "₄"]

function ResonanceTubeStationInner() {
  const [L, setLState] = useState(0.1)
  const [f, setFState] = useState(512)
  const [v, setVState] = useState(340)
  const [r, setRState] = useState(0.02)
  const [paused, setPaused] = useState(false)
  const [marks, setMarksState] = useState<number[]>([])

  const [runtime] = useState<{ current: TubeRuntime }>(() => ({ current: createTubeRuntime() }))
  const tubeRef = useRef<HTMLCanvasElement | null>(null)
  const curveRef = useRef<HTMLCanvasElement | null>(null)

  // The loop only advances the phase and repaints. Nothing here touches React
  // state, and every number below is recomputed from the control values instead.
  useEffect(() => {
    let raf = 0
    let prev = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      const rt = runtime.current
      if (!rt.paused) rt.phase += 2 * Math.PI * RT_VIS * dt
      if (tubeRef.current)
        drawTube({
          canvas: tubeRef.current,
          L: rt.L,
          f: rt.f,
          v: rt.v,
          r: rt.r,
          phase: rt.phase,
        })
      if (curveRef.current)
        drawTubeResponse({
          canvas: curveRef.current,
          L: rt.L,
          f: rt.f,
          v: rt.v,
          r: rt.r,
          marks: rt.marks,
        })
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [runtime])

  function setL(next: number) {
    runtime.current.L = next
    setLState(next)
  }
  function setF(next: number) {
    runtime.current.f = next
    setFState(next)
  }
  function setV(next: number) {
    runtime.current.v = next
    setVState(next)
  }
  function setR(next: number) {
    runtime.current.r = next
    setRState(next)
  }
  function setMarks(next: number[]) {
    runtime.current.marks = next
    setMarksState(next)
  }

  const lam = tubeLambda(f, v)
  const c = endCorrection(r)
  const resp = tubeResponse(L, f, v, r)
  const level = tubeLevel(resp)
  const near = nearestResonance(L, f, v, r)
  const peaks = resonanceLengths(f, v, r)
  const a = analyseMarks(marks, f, v, r)
  const { L1: m1, L2: m2, lamDiff, lamNaive, cMeas, vDiff, vNaive, diffErr, naiveErr } = a
  const atRes = resp >= 0.995
  const canMark = resp >= MARK_GATE && marks.length < MAX_MARKS

  function addMark() {
    if (!canMark) return
    if (marks.some((m) => Math.abs(m - L) < 0.01)) return
    setMarks([...marks, L].sort((x, y) => x - y))
  }

  return (
    <section className="mb-6">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-md bg-lime-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-lime-300">
          Station 4
        </span>
        <h2 className="text-lg font-semibold text-slate-100">
          Resonance tube and the end correction
        </h2>
        <span className="font-mono text-xs text-slate-500">L + c = (2n − 1)λ/4</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <Card
            title="Fixed frequency, adjustable air column"
            right={
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                  atRes
                    ? "border-lime-400/60 bg-lime-500/15 text-lime-200"
                    : resp >= MARK_GATE
                      ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                      : "border-slate-600/60 bg-slate-700/20 text-slate-400"
                }`}
              >
                {atRes && near
                  ? `RESONANCE · n = ${near.n}`
                  : resp >= MARK_GATE
                    ? "nearly there"
                    : "quiet"}
              </span>
            }
          >
            <canvas ref={tubeRef} className="block h-[300px] w-full rounded-md sm:h-[360px]" />
            <p className="mt-2 text-[11px] leading-snug text-slate-400">
              The air above the rim still moves, so the antinode sits{" "}
              <b className="text-amber-200">c beyond the mouth</b>, not at it.
            </p>
            <More>
              The column can only hold s(x) = B sin(kx), because the water surface is rigid and
              forces a displacement node there. Its antinodes therefore sit at fixed heights
              (2m − 1)λ/4 above the water, set by λ alone. Sliding the water level moves the rim
              relative to those fixed antinodes; the column roars when the rim plus c lands exactly
              on one. Off resonance the driver is fighting the column, B collapses, and the sideways
              plot shrinks — the pattern has not moved, it has just gone quiet.
            </More>
          </Card>

          <Card title="Loudness against air-column length">
            <canvas ref={curveRef} className="block h-[180px] w-full rounded-md" />
            <More>
              Plotted amplitude is γ/√(cos²(k·L_eff) + γ²) with a loss factor γ = 0.05, which is
              what stops a driven column going infinite. γ sets only how sharp each peak is; the
              peak POSITIONS come from cos(k(L + c)) = 0 alone, so they are exactly the quarter-wave
              lengths and nothing about them was put in by hand.
            </More>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> drag L until it roars, Mark it, then find the next one.
          </div>

          <Card title="Driver and tube">
            <div className="space-y-4">
              <Slider
                label="Driving frequency"
                symbol="f"
                value={f}
                min={300}
                max={900}
                step={1}
                unit="Hz"
                display={f.toFixed(0)}
                onChange={setF}
              />
              <Slider
                label="Speed of sound"
                symbol="v"
                value={v}
                min={300}
                max={360}
                step={1}
                unit="m s⁻¹"
                display={v.toFixed(0)}
                onChange={setV}
              />
              <Slider
                label="Tube radius"
                symbol="r"
                value={r}
                min={0.005}
                max={0.05}
                step={0.001}
                unit="mm"
                display={(r * 1000).toFixed(0)}
                onChange={setR}
              />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label="λ = v/f" value={lam.toFixed(4)} unit="m" accent />
              <Stat label="λ/4" value={(lam / 4).toFixed(4)} unit="m" />
              <Stat label="c = 0.6 r" value={(c * 1000).toFixed(1)} unit="mm" />
            </div>
            <More>
              c ≈ 0.6 r is an approximation, not a law: the exact value for an unflanged pipe is
              0.61 a, a flanged one is nearer 0.82 a, and it drifts slightly with frequency. That is
              precisely why no measurement below is allowed to depend on it.
            </More>
          </Card>

          <Card title="Air column">
            <Slider
              label="Length of air column"
              symbol="L"
              value={L}
              min={0.02}
              max={RT_LMAX}
              step={0.001}
              unit="m"
              display={L.toFixed(3)}
              onChange={setL}
            />
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  atRes ? "bg-lime-400" : "bg-lime-500/50"
                }`}
                style={{ width: `${(resp * 100).toFixed(1)}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat label="amplitude ÷ peak" value={`${(resp * 100).toFixed(1)}`} unit="%" accent />
              <Stat label="level re peak" value={level.toFixed(1)} unit="dB" />
              <Stat label="L + c" value={effectiveLength(L, r).toFixed(4)} unit="m" />
              <Stat
                label="(L + c) ÷ (λ/4)"
                value={(effectiveLength(L, r) / (lam / 4)).toFixed(3)}
                accent
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Btn
                onClick={() => near && setL(near.L)}
                active={atRes}
                disabled={!near}
                className="py-2 text-sm"
              >
                Tune to loudest
              </Btn>
              <Btn
                onClick={addMark}
                disabled={!canMark}
                title={
                  marks.length >= MAX_MARKS
                    ? "Four marks is plenty"
                    : "Only available while the column is actually loud"
                }
                className="py-2 text-sm"
              >
                Mark resonance
              </Btn>
              <Btn
                onClick={() => {
                  const next = !paused
                  runtime.current.paused = next
                  setPaused(next)
                }}
                active
                className="py-2 text-sm"
              >
                {paused ? "Play" : "Pause"}
              </Btn>
              <Btn onClick={() => setMarks([])} disabled={marks.length === 0} className="py-2 text-sm">
                Clear marks
              </Btn>
            </div>
            <p className="mt-2 font-mono text-[11px] text-slate-400">
              {near
                ? `nearest resonance n = ${near.n} at L = ${near.L.toFixed(3)} m · you are ${(near.delta * 1000).toFixed(1)} mm ${near.delta >= 0 ? "past" : "short of"} it`
                : "no resonance of this frequency fits inside the tube"}
            </p>
            <More>
              Marking is blocked below {(MARK_GATE * 100).toFixed(0)} % of peak amplitude, the same
              way a real experiment refuses to give you a length until you can hear the maximum.
              Whatever length you mark is recorded exactly as it stands, so a sloppy peak-hunt shows
              up honestly in the wavelength below. Tune to loudest lands on the exact quarter-wave
              length if you want the clean numbers.
            </More>
          </Card>

          <Card title="Marks → λ, v and c">
            {marks.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                {peaks.length < 2
                  ? "Only one resonance fits this tube — raise f until a second peak appears."
                  : "No marks yet. Find the first loud length and mark it."}
              </p>
            ) : (
              <ol className="mb-3 space-y-1 font-mono text-[11px] text-slate-400">
                {marks.map((m, i) => {
                  const nr = nearestResonance(m, f, v, r)
                  return (
                    <li key={m}>
                      L{SUB[i] ?? i + 1} = {m.toFixed(3)} m
                      {nr && (
                        <span className="text-slate-600">
                          {" "}
                          · {Math.abs(nr.delta * 1000).toFixed(1)} mm off the true peak
                        </span>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}

            {m1 !== null &&
            m2 !== null &&
            lamDiff !== null &&
            lamNaive !== null &&
            cMeas !== null &&
            vDiff !== null &&
            vNaive !== null &&
            diffErr !== null &&
            naiveErr !== null ? (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-lime-500/30 bg-lime-500/5 px-3 py-2">
                    <p className="text-[10px] leading-tight text-slate-500">
                      λ = 2(L₂ − L₁) — c cancels
                    </p>
                    <p className="font-mono text-base text-lime-300">{lamDiff.toFixed(4)} m</p>
                    <p className="font-mono text-[10px] text-lime-300/70">
                      v = fλ = {vDiff.toFixed(1)} m s⁻¹ · {diffErr >= 0 ? "+" : ""}
                      {diffErr.toFixed(2)} %
                    </p>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 py-2">
                    <p className="text-[10px] leading-tight text-slate-500">
                      λ = 4L₁ — c swallowed whole
                    </p>
                    <p className="font-mono text-base text-rose-300">{lamNaive.toFixed(4)} m</p>
                    <p className="font-mono text-[10px] text-rose-300/70">
                      v = fλ = {vNaive.toFixed(1)} m s⁻¹ · {naiveErr >= 0 ? "+" : ""}
                      {naiveErr.toFixed(2)} %
                    </p>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label="λ = v/f (the truth)" value={a.lamTrue.toFixed(4)} unit="m" />
                  <Stat label="L₂ − L₁" value={(m2 - m1).toFixed(4)} unit="m" />
                  <Stat
                    label="c = (L₂ − 3L₁)/2 recovered"
                    value={(cMeas * 1000).toFixed(1)}
                    unit="mm"
                    accent
                  />
                  <Stat label="0.6 r that was used" value={(a.cModel * 1000).toFixed(1)} unit="mm" />
                </div>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-400">
                  difference route is off by {Math.abs(diffErr).toFixed(2)} % · naive 4L₁ is off by{" "}
                  <span className="text-rose-300">{Math.abs(naiveErr).toFixed(2)} %</span>
                  {a.gaps.length > 1 &&
                    ` · further gaps ${a.gaps
                      .slice(1)
                      .map((g) => g.toFixed(3))
                      .join(" · ")} m`}
                </p>
              </>
            ) : (
              marks.length > 0 && (
                <p className="text-[11px] text-slate-400">
                  One more resonance and the wavelength drops out.
                </p>
              )
            )}
            <More>
              Both resonance conditions carry the same unknown c: L₁ + c = λ/4 and L₂ + c = 3λ/4.
              Subtracting kills it — L₂ − L₁ = λ/2 whatever c happens to be — which is why the
              experiment is always written as a difference of two lengths. Change the radius slider
              and watch the two lengths both shift while their difference does not move at all. Once
              λ is known, c comes back for free from c = λ/4 − L₁ = (L₂ − 3L₁)/2, and it agrees with
              the 0.6 r that was fed in. The naive route never recovers: 4L₁ is short by exactly 4c,
              so it reports a speed of sound that is too low by 4c/λ.
            </More>
          </Card>
        </div>
      </div>
    </section>
  )
}

// No props, so the Station-1 readout re-render in the parent never reaches here.
const ResonanceTubeStation = memo(ResonanceTubeStationInner)
export default ResonanceTubeStation
