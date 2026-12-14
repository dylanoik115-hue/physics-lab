"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { drawCro, PAD } from "./cro-draw"
import { fmtFreq, fmtTime, randomSignal, TIMEBASES, VDIVS } from "./physics"
import type { CroSignal } from "./physics"

interface Checked {
  fTrue: number
  fMeas: number
  vppTrue: number
  vppMeas: number
}

function Knob({
  label,
  unit,
  options,
  active,
  onPick,
}: {
  label: string
  unit: string
  options: string[]
  active: number
  onPick: (i: number) => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className="font-mono text-xs text-orange-300">
          {options[active]} <span className="text-slate-500">{unit}</span>
        </span>
      </div>
      <div className="flex overflow-hidden rounded-lg border border-slate-700">
        {options.map((opt, i) => (
          <button
            key={opt}
            onClick={() => onPick(i)}
            className={`flex-1 py-1.5 font-mono text-[11px] transition-colors ${
              i === active
                ? "bg-orange-500/20 text-orange-300"
                : "text-slate-400 hover:bg-slate-800"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function verdict(errPct: number): { cls: string; msg: string } {
  if (errPct <= 2) return { cls: "text-emerald-400", msg: "within 2% — confirmed" }
  if (errPct <= 6)
    return { cls: "text-amber-400", msg: "close — put cursors exactly on matching crossings" }
  return { cls: "text-red-400", msg: "off — recount the WHOLE cycles between the cursors" }
}

export default function CroExperiment() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cursorsRef = useRef({ a: 2.5, b: 7.5 })
  const draggingRef = useRef<"a" | "b" | null>(null)
  const lastSyncRef = useRef(0)

  // fixed initial signal keeps SSR/CSR markup identical; randomised on mount
  const [signal, setSignal] = useState<CroSignal>({ f: 440, amp: 2.4 })
  const [tbIdx, setTbIdx] = useState(3) // 1 ms/div
  const [vdivIdx, setVdivIdx] = useState(2) // 1 V/div
  const [nCycles, setNCycles] = useState(1)
  const [ppDivs, setPpDivs] = useState(4)
  const [dtDiv, setDtDiv] = useState(5) // throttled mirror of |A−B|, ~5 Hz
  const [checked, setChecked] = useState<Checked | null>(null)

  useEffect(() => {
    setSignal(randomSignal())
  }, [])

  const tb = TIMEBASES[tbIdx].s
  const vdiv = VDIVS[vdivIdx].v

  const redraw = useCallback(() => {
    const c = canvasRef.current
    if (!c) return
    drawCro(c, {
      timebase: tb,
      voltsPerDiv: vdiv,
      signal,
      cursorA: cursorsRef.current.a,
      cursorB: cursorsRef.current.b,
    })
  }, [tb, vdiv, signal])

  useEffect(() => {
    redraw()
  }, [redraw])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ro = new ResizeObserver(() => redraw())
    ro.observe(c)
    return () => ro.disconnect()
  }, [redraw])

  const syncReadout = useCallback((force: boolean) => {
    const now = performance.now()
    if (!force && now - lastSyncRef.current < 200) return
    lastSyncRef.current = now
    setDtDiv(Math.abs(cursorsRef.current.a - cursorsRef.current.b))
  }, [])

  function divAt(e: React.PointerEvent<HTMLCanvasElement>): number {
    const r = e.currentTarget.getBoundingClientRect()
    const frac = (e.clientX - r.left - PAD) / (r.width - 2 * PAD)
    return Math.min(10, Math.max(0, frac * 10))
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = divAt(e)
    const { a, b } = cursorsRef.current
    const which: "a" | "b" = Math.abs(d - a) <= Math.abs(d - b) ? "a" : "b"
    draggingRef.current = which
    cursorsRef.current[which] = d
    setChecked(null)
    e.currentTarget.setPointerCapture(e.pointerId)
    redraw()
    syncReadout(true)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const which = draggingRef.current
    if (!which) return
    cursorsRef.current[which] = divAt(e)
    redraw()
    syncReadout(false)
  }

  const endDrag = () => {
    draggingRef.current = null
    syncReadout(true)
  }

  const dt = dtDiv * tb
  const T = nCycles > 0 && dt > 0 ? dt / nCycles : NaN
  const fMeas = dt > 0 ? nCycles / dt : NaN
  const canCheck = Number.isFinite(fMeas) && fMeas > 0
  const cyclesOnScreen = signal.f * 10 * tb
  const vppMeas = ppDivs * vdiv
  const clipped = 2 * signal.amp > 8 * vdiv

  const fErr = checked ? (Math.abs(checked.fMeas - checked.fTrue) / checked.fTrue) * 100 : 0
  const vppErr = checked ? (Math.abs(checked.vppMeas - checked.vppTrue) / checked.vppTrue) * 100 : 0
  const fv = verdict(fErr)
  const vv = verdict(vppErr)

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-400">
        Experiment 1 — CRO: frequency of sound · LO (j)
      </h2>
      <p className="mb-4 text-xs text-slate-400">
        Find the hidden loudspeaker&rsquo;s frequency from the trace — the lab grades you.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="aspect-[10/8] w-full touch-none cursor-crosshair rounded-lg border border-slate-800"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-slate-500">
              hidden source: f = <span className="text-slate-300">???</span> · trigger locked, 0 V
              rising edge at left
            </span>
            <button
              onClick={() => {
                setSignal(randomSignal())
                setChecked(null)
              }}
              className="rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-300 hover:bg-orange-500/20"
            >
              ↻ randomise hidden source
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {cyclesOnScreen < 1 && (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">
                under one full cycle on screen — increase the time-base (ms div⁻¹)
              </span>
            )}
            {cyclesOnScreen > 40 && (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">
                trace cramped — decrease the time-base
              </span>
            )}
            {clipped && (
              <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">
                trace clipped top/bottom — increase VOLTS/DIV before reading amplitude
              </span>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <b>Try first:</b> drag cursors A and B onto matching zero-crossings.
          </div>
          <Knob
            label="TIME-BASE"
            unit="ms div⁻¹"
            options={TIMEBASES.map((t) => t.label)}
            active={tbIdx}
            onPick={(i) => {
              setTbIdx(i)
              setChecked(null)
            }}
          />
          <Knob
            label="VOLTS/DIV"
            unit="V div⁻¹"
            options={VDIVS.map((d) => d.label)}
            active={vdivIdx}
            onPick={(i) => {
              setVdivIdx(i)
              setChecked(null)
            }}
          />

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              whole cycles between A↔B <span className="font-mono text-slate-500">n</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setNCycles((v) => Math.max(1, v - 1))
                  setChecked(null)
                }}
                className="h-7 w-7 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                −
              </button>
              <span className="w-8 text-center font-mono text-sm text-orange-300">{nCycles}</span>
              <button
                onClick={() => {
                  setNCycles((v) => Math.min(40, v + 1))
                  setChecked(null)
                }}
                className="h-7 w-7 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                +
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-2.5 text-[11px] leading-snug text-orange-200">
            Bracket <b>WHOLE cycles</b> only — divide by that count.
          </div>

          <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3 font-mono text-xs text-slate-300">
            <div>
              Δt = {dtDiv.toFixed(2)} div × {TIMEBASES[tbIdx].label} ms ={" "}
              <span className="text-slate-100">{fmtTime(dt)}</span>
            </div>
            <div>
              T = Δt / {nCycles} = <span className="text-slate-100">{fmtTime(T)}</span>
            </div>
            <div>
              f = 1/T = <span className="text-orange-300">{fmtFreq(fMeas)}</span>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-300">
                amplitude read-off — peak-to-peak divisions
              </span>
              <span className="font-mono text-xs text-orange-300">{ppDivs.toFixed(1)} div</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={8}
              step={0.1}
              value={ppDivs}
              onChange={(e) => {
                setPpDivs(Number(e.target.value))
                setChecked(null)
              }}
              className="w-full cursor-pointer"
            />
            <div className="mt-1 font-mono text-[11px] text-slate-400">
              V<sub>pp</sub> = {ppDivs.toFixed(1)} div × {VDIVS[vdivIdx].label} V div⁻¹ ={" "}
              <span className="text-slate-200">{vppMeas.toFixed(2)} V</span>
            </div>
          </div>

          <button
            onClick={() =>
              setChecked({
                fTrue: signal.f,
                fMeas,
                vppTrue: 2 * signal.amp,
                vppMeas,
              })
            }
            disabled={!canCheck}
            className="w-full rounded-lg bg-orange-500/90 py-2 text-sm font-semibold text-slate-950 hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Check against hidden source
          </button>

          {checked && (
            <div className="space-y-1 rounded-lg border border-slate-700 bg-slate-950/60 p-3 font-mono text-xs">
              <div className="text-slate-400">
                true f = <span className="text-slate-100">{fmtFreq(checked.fTrue)}</span> · yours ={" "}
                <span className="text-orange-300">{fmtFreq(checked.fMeas)}</span>
              </div>
              <div className={fv.cls}>
                frequency error {fErr.toFixed(1)}% — {fv.msg}
              </div>
              <div className="pt-1 text-slate-400">
                true V<sub>pp</sub> ={" "}
                <span className="text-slate-100">{checked.vppTrue.toFixed(2)} V</span> · read-off ={" "}
                <span className="text-orange-300">{checked.vppMeas.toFixed(2)} V</span>
              </div>
              <div className={vv.cls}>
                amplitude error {vppErr.toFixed(1)}% — {vv.msg}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
