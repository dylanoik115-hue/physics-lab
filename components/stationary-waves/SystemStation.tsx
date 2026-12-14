"use client"

import { memo, useRef, useState } from "react"
import HarmonicScene from "./HarmonicScene"
import type { SysHud } from "./HarmonicScene"
import {
  HARMONIC_SLOTS,
  SYSTEM_ENDS,
  SYSTEM_LABEL,
  SYSTEM_SHORT,
  antinodesOf,
  createSysRuntime,
  freqOf,
  fundamental,
  isAllowed,
  nodesOf,
  phaseRelation,
  shape,
  slowFactor,
  spacings,
  visualFreq,
  wavelengthOf,
} from "./physics"
import type { SysRuntime, SystemKind } from "./physics"
import { drawSystem } from "./draw"
import { Btn, Card, More, Slider, Stat, fmtSig } from "./ui"

const KINDS: SystemKind[] = ["string", "closed", "open"]

function HarmonicChip({
  h,
  f,
  allowed,
  active,
  onClick,
}: {
  h: number
  f: number
  allowed: boolean
  active: boolean
  onClick: () => void
}) {
  if (!allowed)
    return (
      <div
        title="This harmonic cannot exist in a pipe closed at one end"
        className="cursor-not-allowed rounded-lg border border-dashed border-slate-800 bg-slate-900/40 px-1 py-1.5 text-center"
      >
        <p className="font-mono text-[11px] text-slate-600 line-through">{h}f₁</p>
        <p className="text-[9px] text-slate-700">absent</p>
      </div>
    )
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-lg border px-1 py-1.5 text-center transition ${
        active
          ? "border-lime-500/50 bg-lime-500/15"
          : "border-slate-700 bg-slate-800/60 hover:bg-slate-800"
      }`}
    >
      <p className={`font-mono text-[11px] ${active ? "text-lime-200" : "text-slate-300"}`}>
        {h}f₁
      </p>
      <p className="text-[9px] text-slate-500">{fmtSig(f)} Hz</p>
    </button>
  )
}

function SystemStationInner() {
  const [kind, setKindState] = useState<SystemKind>("string")
  const [h, setHState] = useState(3)
  const [L, setLState] = useState(1.0)
  const [v, setVState] = useState(340)
  const [paused, setPaused] = useState(false)
  const [longitudinal, setLongitudinal] = useState(true)
  const [brackets, setBrackets] = useState(true)
  const [x1, setX1State] = useState(0.1)
  const [x2, setX2State] = useState(0.45)
  const [clock, setClock] = useState({ phase: 0, t: 0 })

  const [runtime] = useState<{ current: SysRuntime }>(() => ({ current: createSysRuntime() }))
  const [hud] = useState<{ current: SysHud }>(() => ({ current: { update: () => {} } }))
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Reassigned each render so the loop always sees live DOM refs; the loop reads
  // simulation state from the runtime only. React readouts throttled to ~5 Hz.
  hud.current.update = (rt: SysRuntime) => {
    if (canvasRef.current)
      drawSystem({
        canvas: canvasRef.current,
        kind: rt.kind,
        h: rt.h,
        L: rt.L,
        phase: rt.phase,
        brackets: rt.brackets,
        x1: rt.x1,
        x2: rt.x2,
      })
    if (rt.t - rt.lastReadout > 0.2 || rt.t < rt.lastReadout) {
      rt.lastReadout = rt.t
      setClock({ phase: rt.phase, t: rt.t })
    }
  }

  function setKind(next: SystemKind) {
    // keep the selected harmonic inside the new system's list
    let nh = h
    if (next === "closed") {
      if (nh % 2 === 0) nh = Math.max(1, nh - 1)
    } else if (nh > 5) {
      nh = 5
    }
    runtime.current.kind = next
    runtime.current.h = nh
    setKindState(next)
    setHState(nh)
  }
  function setH(next: number) {
    runtime.current.h = next
    setHState(next)
  }
  function setL(next: number) {
    runtime.current.L = next
    setLState(next)
    const c1 = Math.min(x1, next)
    const c2 = Math.min(x2, next)
    runtime.current.x1 = c1
    runtime.current.x2 = c2
    setX1State(c1)
    setX2State(c2)
  }
  function setV(next: number) {
    runtime.current.v = next
    setVState(next)
  }
  function setX1(next: number) {
    runtime.current.x1 = next
    setX1State(next)
  }
  function setX2(next: number) {
    runtime.current.x2 = next
    setX2State(next)
  }

  const lam = wavelengthOf(kind, h, L)
  const f = freqOf(kind, h, L, v)
  const f1 = fundamental(kind, L, v)
  const sp = spacings(kind, h, L)
  const nodes = nodesOf(kind, h, L)
  const antis = antinodesOf(kind, h, L)
  const verdict = phaseRelation(kind, h, L, x1, x2)
  const cosNow = Math.cos(clock.phase)
  const s1 = shape(kind, h, L, x1) * cosNow
  const s2 = shape(kind, h, L, x2) * cosNow
  const slow = slowFactor(kind, h, L, v)
  const isPipe = kind !== "string"

  return (
    <section className="mb-6">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-md bg-lime-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-lime-300">
          Station 2
        </span>
        <h2 className="text-lg font-semibold text-slate-100">Vibrating systems and harmonics</h2>
        <span className="font-mono text-xs text-slate-500">f = v/λ</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <div className="relative h-[38vh] min-h-[280px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17]">
            <HarmonicScene kind={kind} h={h} L={L} runtime={runtime} hud={hud} />
            <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
                {SYSTEM_SHORT[kind]} · {h}f₁
              </span>
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
                λ = {fmtSig(lam)} m · f = {fmtSig(f)} Hz
              </span>
              <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 backdrop-blur">
                slow motion ×1/{fmtSig(slow)}
              </span>
            </div>
            <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
              drag — orbit · scroll — zoom
            </span>
          </div>

          <Card title="Measurement overlay">
            <canvas ref={canvasRef} className="block h-[210px] w-full rounded-md" />
            {isPipe && (
              <p className="mt-2 text-[11px] leading-snug text-slate-400">
                The blue particles move <b className="text-slate-200">along</b> the pipe; the green
                curve plots that same displacement sideways, which is the only way to see where it
                is zero.
              </p>
            )}
            <More>
              Nodes and antinodes are computed from ψ(x) = 0 and |ψ(x)| = 1 for the selected mode,
              then the brackets simply subtract their positions. λ/2 and λ/4 come out as results,
              not as inputs. Where the particles bunch up sits a displacement node — that is a
              pressure antinode, which is what a microphone actually hears.
            </More>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="System">
            <div className="grid grid-cols-3 gap-1.5">
              {KINDS.map((k) => (
                <Btn key={k} onClick={() => setKind(k)} active={kind === k} className="py-2">
                  {SYSTEM_SHORT[k]}
                </Btn>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {SYSTEM_LABEL[kind]} — {SYSTEM_ENDS[kind]}.
            </p>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {HARMONIC_SLOTS[kind].map((slot) => (
                <HarmonicChip
                  key={slot}
                  h={slot}
                  f={freqOf(kind, slot, L, v)}
                  allowed={isAllowed(kind, slot)}
                  active={h === slot}
                  onClick={() => setH(slot)}
                />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {kind === "closed"
                ? "Even harmonics are struck out because they cannot fit a node at the closed end and an antinode at the open end."
                : "Every whole-number harmonic fits, so the series is f₁, 2f₁, 3f₁, …"}
            </p>
          </Card>

          <Card title="Controls">
            <div className="space-y-4">
              <Slider
                label="Length"
                symbol="L"
                value={L}
                min={0.4}
                max={1.6}
                step={0.01}
                unit="m"
                display={L.toFixed(2)}
                onChange={setL}
              />
              <Slider
                label="Wave speed"
                symbol="v"
                value={v}
                min={40}
                max={400}
                step={1}
                unit="m s⁻¹"
                display={v.toFixed(0)}
                onChange={setV}
              />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label={`λ = ${kind === "closed" ? "4L/h" : "2L/h"}`} value={fmtSig(lam)} unit="m" accent />
              <Stat label="f = v/λ" value={fmtSig(f)} unit="Hz" accent />
              <Stat label="f / f₁" value={(f / f1).toFixed(2)} unit="×" />
            </div>
            <div className="mt-2 flex gap-2">
              <Btn
                onClick={() => {
                  const next = !paused
                  runtime.current.paused = next
                  setPaused(next)
                }}
                active
                className="flex-1 py-2 text-sm"
              >
                {paused ? "Play" : "Pause"}
              </Btn>
              <Btn
                onClick={() => {
                  const next = !brackets
                  runtime.current.brackets = next
                  setBrackets(next)
                }}
                active={brackets}
                className="flex-1 py-2 text-sm"
              >
                Brackets
              </Btn>
              <Btn
                onClick={() => {
                  const next = !longitudinal
                  runtime.current.longitudinal = next
                  setLongitudinal(next)
                }}
                active={longitudinal}
                disabled={!isPipe}
                className="flex-1 py-2 text-sm"
              >
                Air particles
              </Btn>
            </div>
            <More>
              Real f₁ here is {fmtSig(f1)} Hz, far too fast to watch, so time is scaled by
              1/{fmtSig(slow)}. The shape, the phase and every number quoted are the true ones; only
              the playback rate is slowed. Higher harmonics still vibrate visibly faster (on-screen{" "}
              {fmtSig(visualFreq(h))} Hz).
            </More>
          </Card>

          <Card title="Spacing measured off the markers">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="nodes in mode" value={String(nodes.length)} />
              <Stat label="antinodes in mode" value={String(antis.length)} />
              <Stat
                label="N → N"
                value={sp.nn === null ? "—" : fmtSig(sp.nn)}
                unit="m"
                accent
              />
              <Stat
                label="A → A"
                value={sp.aa === null ? "—" : fmtSig(sp.aa)}
                unit="m"
                accent
              />
              <Stat label="N → nearest A" value={sp.na === null ? "—" : fmtSig(sp.na)} unit="m" />
              <Stat label="λ/4" value={fmtSig(lam / 4)} unit="m" />
            </div>
            <p className="mt-2 font-mono text-[11px] text-slate-400">
              λ/2 = {fmtSig(lam / 2)} m
              {sp.nn !== null && ` · N→N ÷ (λ/2) = ${(sp.nn / (lam / 2)).toFixed(3)}`}
              {sp.na !== null && ` · N→A ÷ (λ/4) = ${(sp.na / (lam / 4)).toFixed(3)}`}
            </p>
          </Card>

          <Card title="Phase check inside the stationary wave">
            <div className="space-y-3">
              <Slider
                label="Marker M₁"
                symbol="x₁"
                value={x1}
                min={0}
                max={L}
                step={0.005}
                unit="m"
                display={x1.toFixed(3)}
                onChange={setX1}
              />
              <Slider
                label="Marker M₂"
                symbol="x₂"
                value={x2}
                min={0}
                max={L}
                step={0.005}
                unit="m"
                display={x2.toFixed(3)}
                onChange={setX2}
              />
            </div>
            <div className="mt-3 rounded-lg bg-slate-800/50 px-3 py-2.5">
              <span
                className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                  verdict.atNode
                    ? "border-slate-500/60 bg-slate-500/15 text-slate-300"
                    : verdict.dphi === 0
                      ? "border-lime-400/60 bg-lime-500/15 text-lime-200"
                      : "border-rose-400/60 bg-rose-500/15 text-rose-200"
                }`}
              >
                {verdict.label}
              </span>
              <p className="mt-2 font-mono text-[11px] text-slate-400">{verdict.detail}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Stat label="ψ(x₁) · s₁/a₀ now" value={`${verdict.psi1.toFixed(3)} · ${s1.toFixed(3)}`} />
                <Stat label="ψ(x₂) · s₂/a₀ now" value={`${verdict.psi2.toFixed(3)} · ${s2.toFixed(3)}`} />
              </div>
            </div>
            <More>
              Drag both markers inside one loop: the two live displacements always share a sign, so
              Δφ = 0. Drag one across a node: they always carry opposite signs, so Δφ = π. Every
              point in a stationary wave is therefore either exactly in phase or exactly antiphase
              with every other — never anything between.
            </More>
          </Card>
        </div>
      </div>
    </section>
  )
}

// No props, so a parent re-render (the 5 Hz Station-1 readout) never reaches here.
const SystemStation = memo(SystemStationInner)
export default SystemStation
