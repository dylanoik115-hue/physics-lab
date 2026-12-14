"use client"

import { useEffect, useRef, useState } from "react"
import {
  W1,
  formEnvelopeFactor,
  formNodes,
  formPeriod,
  measureNodes,
  meanPowerTheory,
  nodeDrift,
  powerLeft,
  powerRight,
  powerSum,
  probeX,
} from "./physics"
import type { FormParams } from "./physics"
import { drawFormation } from "./draw"
import { Btn, Card, More, Slider, Stat, fmtFine, fmtSig } from "./ui"

export interface FormReadout {
  t: number
  tOverT: number
  env: number
  measured: number[]
  nodeCount: number
  driftMax: number
  driftTime: number
  pR: number
  pL: number
  pS: number
  avgR: number
  avgL: number
  avgS: number
  avgTime: number
  probe: number
  theory: number
}

export const EMPTY_READOUT: FormReadout = {
  t: 0,
  tOverT: 0,
  env: 1,
  measured: [],
  nodeCount: 0,
  driftMax: 0,
  driftTime: 0,
  pR: 0,
  pL: 0,
  pS: 0,
  avgR: 0,
  avgL: 0,
  avgS: 0,
  avgTime: 0,
  probe: 0,
  theory: 0,
}

interface FormRuntime {
  p: FormParams
  t: number
  paused: boolean
  showComponents: boolean
  // running energy integrals, and the snapshot taken at the last exact cycle boundary
  accStart: number
  accR: number
  accL: number
  accS: number
  snapR: number
  snapL: number
  snapS: number
  snapT: number
  driftMax: number
  driftTime: number
  lastReadout: number
}

const DEFAULTS: FormParams = { A: 0.15, lambda: 1.0, v: 2.0 }
const SNAPS: Array<[string, number]> = [
  ["t = 0", 0],
  ["T/8", 0.125],
  ["T/4", 0.25],
  ["3T/8", 0.375],
  ["T/2", 0.5],
]

export default function FormationStation({
  readout,
  onReadout,
}: {
  readout: FormReadout
  onReadout: (r: FormReadout) => void
}) {
  const [params, setParams] = useState<FormParams>(DEFAULTS)
  const [paused, setPaused] = useState(false)
  const [showComponents, setShowComponents] = useState(true)
  const [scrub, setScrub] = useState(0)

  const [runtime] = useState<{ current: FormRuntime }>(() => ({
    current: {
      p: DEFAULTS,
      t: 0,
      paused: false,
      showComponents: true,
      accStart: 0,
      accR: 0,
      accL: 0,
      accS: 0,
      snapR: 0,
      snapL: 0,
      snapS: 0,
      snapT: 0,
      driftMax: 0,
      driftTime: 0,
      lastReadout: -1,
    },
  }))

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cbRef = useRef(onReadout)
  cbRef.current = onReadout
  const scrubRef = useRef(setScrub)
  scrubRef.current = setScrub

  useEffect(() => {
    let raf = 0
    let prev = performance.now()
    const NSUB = 12 // midpoint substeps per frame for the power integral

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dtRaw = Math.min((now - prev) / 1000, 0.05)
      prev = now
      const rt = runtime.current
      const p = rt.p

      // Integrate the power through one cross-section. The frame is split at exact
      // period boundaries so the reported average always covers whole cycles —
      // that is what makes the resultant's zero a real zero and not a 1/t decay.
      if (!rt.paused && dtRaw > 0) {
        const x = probeX(p)
        const T = formPeriod(p)
        let tCur = rt.t
        let remaining = dtRaw
        let guard = 0
        while (remaining > 1e-12 && guard++ < 64) {
          const k = Math.floor((tCur - rt.accStart) / T + 1e-9) + 1
          const boundary = rt.accStart + k * T
          const toBoundary = boundary - tCur
          const step = toBoundary > 0 ? Math.min(remaining, toBoundary) : remaining
          const dt = step / NSUB
          for (let i = 0; i < NSUB; i++) {
            const tm = tCur + (i + 0.5) * dt
            rt.accR += powerRight(x, tm, p) * dt
            rt.accL += powerLeft(x, tm, p) * dt
            rt.accS += powerSum(x, tm, p) * dt
          }
          tCur += step
          remaining -= step
          if (toBoundary > 0 && step >= toBoundary - 1e-12) {
            rt.snapR = rt.accR
            rt.snapL = rt.accL
            rt.snapS = rt.accS
            rt.snapT = k * T
          }
        }
        rt.t = tCur
      }

      // node positions are MEASURED off the summed curve every frame
      const measured = measureNodes(rt.t, p)
      const d = nodeDrift(measured, formNodes(p))
      if (Number.isFinite(d)) {
        rt.driftMax = Math.max(rt.driftMax, d)
        if (!rt.paused) rt.driftTime += dtRaw
      }

      if (canvasRef.current)
        drawFormation({
          canvas: canvasRef.current,
          p,
          t: rt.t,
          showComponents: rt.showComponents,
          measured,
        })

      if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
        rt.lastReadout = rt.t
        const T = formPeriod(p)
        const frac = ((rt.t / T) % 1 + 1) % 1
        const x = probeX(p)
        const inv = rt.snapT > 0 ? 1 / rt.snapT : 0
        cbRef.current({
          t: rt.t,
          tOverT: frac,
          env: formEnvelopeFactor(rt.t, p),
          measured: measured.slice(0, 5),
          nodeCount: measured.length,
          driftMax: rt.driftMax,
          driftTime: rt.driftTime,
          pR: powerRight(x, rt.t, p),
          pL: powerLeft(x, rt.t, p),
          pS: powerSum(x, rt.t, p),
          avgR: rt.snapR * inv,
          avgL: rt.snapL * inv,
          avgS: rt.snapS * inv,
          avgTime: rt.snapT,
          probe: x,
          theory: meanPowerTheory(p),
        })
        if (!rt.paused) scrubRef.current(frac)
      }
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [runtime])

  function resetMeters() {
    const rt = runtime.current
    rt.accStart = rt.t
    rt.accR = 0
    rt.accL = 0
    rt.accS = 0
    rt.snapR = 0
    rt.snapL = 0
    rt.snapS = 0
    rt.snapT = 0
    rt.driftMax = 0
    rt.driftTime = 0
  }

  function setParam(key: keyof FormParams, value: number) {
    const next = { ...params, [key]: value }
    runtime.current.p = next
    resetMeters()
    setParams(next)
  }

  function goToFraction(frac: number) {
    const rt = runtime.current
    rt.paused = true
    rt.t = frac * formPeriod(rt.p)
    rt.lastReadout = -1
    resetMeters()
    setPaused(true)
    setScrub(frac)
  }

  function togglePause() {
    runtime.current.paused = !runtime.current.paused
    setPaused(runtime.current.paused)
  }

  const T = formPeriod(params)
  const f = 1 / T
  const theory = formNodes(params)
  const resultantAmp = Math.abs(2 * params.A * readout.env)
  const flat = Math.abs(readout.env) < 0.02

  return (
    <section className="mb-6">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-md bg-lime-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-lime-300">
          Station 1
        </span>
        <h2 className="text-lg font-semibold text-slate-100">
          Formation by the graphical method
        </h2>
        <span className="font-mono text-xs text-slate-500">
          y₁ = A sin(kx − ωt) · y₂ = A sin(kx + ωt)
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <Card
            title="Two identical waves, opposite directions — and their sum"
            right={
              flat ? (
                <span className="rounded-full border border-lime-400/60 bg-lime-500/15 px-2 py-0.5 text-[10px] font-semibold text-lime-200">
                  FLAT
                </span>
              ) : null
            }
          >
            <canvas
              ref={canvasRef}
              className="block h-[240px] w-full rounded-md sm:h-[300px]"
            />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="t / T" value={readout.tOverT.toFixed(3)} />
              <Stat label="cos ωt" value={readout.env.toFixed(3)} />
              <Stat
                label="resultant amplitude"
                value={fmtSig(resultantAmp)}
                unit="m"
                accent
              />
              <Stat
                label="× each wave's A"
                value={(resultantAmp / params.A).toFixed(2)}
                unit="×"
                accent
              />
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> Hit t = T/4 — the whole string goes flat.
          </div>

          <Card title="Time scrubber">
            <label className="block">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-300">
                  Instant <span className="font-mono text-slate-500">t/T</span>
                </span>
                <span className="font-mono text-xs text-lime-300">{scrub.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.001}
                value={scrub}
                onChange={(e) => goToFraction(Number(e.target.value))}
                className="w-full cursor-pointer accent-lime-400"
              />
            </label>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {SNAPS.map(([label, frac]) => (
                <Btn
                  key={label}
                  onClick={() => goToFraction(frac)}
                  active={Math.abs(scrub - frac) < 0.004}
                  className="px-1"
                >
                  {label}
                </Btn>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Btn onClick={togglePause} active className="flex-1 py-2 text-sm">
                {paused ? "Play" : "Pause"}
              </Btn>
              <Btn
                onClick={() => {
                  const next = !showComponents
                  runtime.current.showComponents = next
                  setShowComponents(next)
                }}
                active={showComponents}
                className="flex-1 py-2 text-sm"
              >
                {showComponents ? "Components ON" : "Components OFF"}
              </Btn>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-400">
              {flat
                ? "y₁ and y₂ are exactly antiphase everywhere — every point cancels."
                : Math.abs(readout.env) > 0.98
                  ? readout.env > 0
                    ? "y₁ and y₂ are in phase everywhere — full constructive, double amplitude."
                    : "In phase again but inverted — same 2A, opposite sign."
                  : "Partly out of step — the resultant sits between 0 and 2A."}
            </p>
            <More>
              The snap sequence 0 → T/8 → T/4 → 3T/8 → T/2 is the graphical construction the
              syllabus asks for. Only the two component waves move; the resultant just breathes
              between +2A and −2A on a fixed frame of nodes.
            </More>
          </Card>

          <Card title="Controls">
            <div className="space-y-4">
              <Slider
                label="Wavelength of each wave"
                symbol="λ"
                value={params.lambda}
                min={0.4}
                max={2}
                step={0.02}
                unit="m"
                display={params.lambda.toFixed(2)}
                onChange={(v) => setParam("lambda", v)}
              />
              <Slider
                label="Wave speed"
                symbol="v"
                value={params.v}
                min={0.5}
                max={4}
                step={0.05}
                unit="m s⁻¹"
                display={params.v.toFixed(2)}
                onChange={(v) => setParam("v", v)}
              />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label="f = v/λ" value={fmtSig(f)} unit="Hz" />
              <Stat label="T = λ/v" value={fmtSig(T)} unit="s" />
              <Stat label="node spacing λ/2" value={fmtSig(params.lambda / 2)} unit="m" accent />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Each wave has A = {params.A.toFixed(2)} m fixed, so the resultant maxes at 2A ={" "}
              {(2 * params.A).toFixed(2)} m.
            </p>
          </Card>

          <Card title="Do the nodes ever move?">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="predicted nodes m·λ/2" value={String(theory.length)} unit="in view" />
              <Stat
                label="zeros measured now"
                value={readout.nodeCount === 0 ? "all x" : String(readout.nodeCount)}
              />
              <Stat
                label="worst node drift"
                value={fmtFine(readout.driftMax)}
                unit="m"
                accent
              />
              <Stat label="watched for" value={fmtSig(readout.driftTime)} unit="s" />
            </div>
            <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-400">
              measured x:{" "}
              {readout.measured.length
                ? readout.measured.map((m) => m.toFixed(3)).join(" · ")
                : "— every point is a zero at the flat instant"}
            </p>
            <More>
              Each frame the resultant is bisected to find its actual zeros, then each is compared
              with the predicted m·λ/2. The worst mismatch ever seen is the drift figure — it stays
              at the bisection tolerance, so the nodes are pinned in place while the loops flip.
            </More>
          </Card>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Window {W1.toFixed(1)} m wide. Both component waves have identical A, λ and v — that is
        what &quot;identical waves&quot; means in the syllabus statement.
      </p>
    </section>
  )
}
