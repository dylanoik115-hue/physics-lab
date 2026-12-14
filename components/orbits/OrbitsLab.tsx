"use client"

import { useEffect, useRef, useState } from "react"
import {
  DRAG_AM,
  DRAG_CD,
  GM,
  H_GEO,
  KEPLER_K,
  OrbitSim,
  PRESETS,
  R_DECAY_START,
  R_EARTH,
  R_GEO,
  R_MAX_RE,
  R_MIN,
  R_MIN_RE,
  R_REENTRY,
  T_SIDEREAL,
  TIME_SCALE,
  V_GEO,
  centripetalAccel,
  dragAccel,
  fitGradient,
  fitLogSlope,
  gField,
  keOrbit,
  longitudeDriftPerDay,
  orbitalPeriod,
  orbitalSpeed,
  peOrbit,
  radiusLossPerOrbit,
  teOrbit,
  type KeplerPoint,
} from "./physics"
import OrbitsScene from "./OrbitsScene"
import KeplerGraph, { type KeplerView } from "./KeplerGraph"
import DecayGraph from "./DecayGraph"
import { Card, Chip, Row, Slider, fmtAuto, fmtSci, fmtTime } from "./ui"

const DROP_GAP = 0.12 * R_EARTH
const MAX_PTS = 80
/** period tolerance: 2 min off the sidereal day ≈ 0.5° of longitude drift per day */
const T_TOL = 120
const DRIFT_TOL = 0.5

/** above this fraction of r lost per revolution the quasi-circular picture is being pushed */
const QUASI_TOL = 0.01

const isGeostationary = (T: number, incDeg: number, prograde: boolean) =>
  incDeg < 0.5 && Math.abs(T - T_SIDEREAL) < T_TOL && prograde

const signedSci = (v: number) => (v > 0 ? `+${fmtSci(v)}` : fmtSci(v))
const signedAuto = (v: number, sig = 4) => (v > 0 ? `+${fmtAuto(v, sig)}` : fmtAuto(v, sig))

function EnergyBars({ m, r }: { m: number; r: number }) {
  const scale = (GM * m) / R_MIN // largest |PE| in the slider range
  const ke = keOrbit(m, r)
  const pe = peOrbit(m, r)
  const te = teOrbit(m, r)
  const rows: { label: string; v: number; bar: string; text: string }[] = [
    { label: "KE = +GMm/2r", v: ke, bar: "bg-emerald-400", text: "text-emerald-300" },
    { label: "PE = −GMm/r", v: pe, bar: "bg-violet-400", text: "text-violet-300" },
    { label: "E = −GMm/2r", v: te, bar: "bg-cyan-400", text: "text-cyan-300" },
  ]
  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const w = Math.min(50, (Math.abs(row.v) / scale) * 50)
        const pos = row.v >= 0
        return (
          <div key={row.label}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="font-mono text-[11px] text-slate-300">{row.label}</span>
              <span className={`font-mono text-xs ${row.text}`}>{fmtSci(row.v)} J</span>
            </div>
            <div className="relative h-4 overflow-hidden rounded border border-slate-800 bg-slate-950">
              <div className="absolute left-1/2 top-0 h-full w-px bg-slate-600" />
              <div
                className={`absolute top-0 h-full ${row.bar}`}
                style={pos ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
              />
            </div>
          </div>
        )
      })}
      <p className="text-[10px] leading-snug text-slate-500">
        Zero is the middle line. Bars shrink towards zero as r grows — every energy tends to 0 at
        infinity.
      </p>
    </div>
  )
}

export default function OrbitsLab() {
  const simRef = useRef<OrbitSim | null>(null)
  if (simRef.current === null) simRef.current = new OrbitSim()
  const sim = simRef.current

  const [mounted, setMounted] = useState(false)
  const [rRe, setRRe] = useState(R_GEO / R_EARTH)
  const [incDeg, setIncDeg] = useState(0)
  const [prograde, setPrograde] = useState(true)
  const [mass, setMass] = useState(1000)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [logMode, setLogMode] = useState(false)
  const [showRace, setShowRace] = useState(false)
  const [showAstronaut, setShowAstronaut] = useState(false)
  const [showGeoRing, setShowGeoRing] = useState(true)
  const [dragOn, setDragOn] = useState(false)
  const [dragExp, setDragExp] = useState(2)
  const [pts, setPts] = useState<KeplerPoint[]>(() => [
    { r: R_GEO, T: orbitalPeriod(R_GEO) },
  ])
  const [live, setLive] = useState({
    lat: 0,
    lon: 0,
    days: 0,
    rDecay: R_DECAY_START,
    tDecay: 0,
    decayed: false,
  })

  const r = rRe * R_EARTH
  const T = orbitalPeriod(r)
  const v = orbitalSpeed(r)

  const viewRef = useRef<KeplerView>({ pts, r, logMode })

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    viewRef.current = { pts, r, logMode }
  }, [pts, r, logMode])

  // orbit geometry → sim; any change invalidates the old ground track
  useEffect(() => {
    const rNew = rRe * R_EARTH
    sim.r = rNew
    sim.inc = (incDeg * Math.PI) / 180
    sim.dir = prograde ? 1 : -1
    // all three conditions met → park it over the marked spot so the point is unmissable
    if (isGeostationary(orbitalPeriod(rNew), incDeg, prograde)) sim.phi = sim.theta
    sim.clearTrack()
  }, [sim, rRe, incDeg, prograde])

  useEffect(() => {
    sim.paused = paused
    sim.speed = speed
  }, [sim, paused, speed])

  // drag: every switch-on starts a fresh run from 400 km
  useEffect(() => {
    sim.dragOn = dragOn
    if (dragOn) sim.resetDecay()
  }, [sim, dragOn])

  useEffect(() => {
    sim.dragBoost = 10 ** dragExp
  }, [sim, dragExp])

  // ~5 Hz — the only render-loop → React bridge
  useEffect(() => {
    const id = window.setInterval(() => {
      const { lat, lon } = sim.subPointLatLon()
      setLive({
        lat,
        lon,
        days: sim.t / T_SIDEREAL,
        rDecay: sim.rDecay,
        tDecay: sim.tDecay,
        decayed: sim.decayed,
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [sim])

  const dropPoint = (rNew: number) => {
    setPts((prev) => {
      if (prev.some((p) => Math.abs(p.r - rNew) < DROP_GAP)) return prev
      const next = [...prev, { r: rNew, T: orbitalPeriod(rNew) }]
      return next.length > MAX_PTS ? next.slice(next.length - MAX_PTS) : next
    })
  }

  const onR = (val: number) => {
    setRRe(val)
    dropPoint(val * R_EARTH)
  }

  const applyPreset = (rRe2: number, inc2: number, pro: boolean) => {
    setRRe(rRe2)
    setIncDeg(inc2)
    setPrograde(pro)
    dropPoint(rRe2 * R_EARTH)
  }

  // ── Kepler III check ─────────────────────────────────────────────────────
  const gradFit = fitGradient(pts)
  const slopeFit = fitLogSlope(pts)
  const gradErr = gradFit === null ? null : ((gradFit - KEPLER_K) / KEPLER_K) * 100

  // ── geostationary conditions ─────────────────────────────────────────────
  const condPlane = incDeg < 0.5
  const condPeriod = Math.abs(T - T_SIDEREAL) < T_TOL
  const condDir = prograde
  const geoOk = condPlane && condPeriod && condDir
  const drift = longitudeDriftPerDay(r, prograde)
  const driftText = Math.abs(drift) < 1e-6 ? "0.000" : fmtAuto(drift, 3)

  // ── higher-orbit comparison (the counter-intuitive one) ──────────────────
  const rHi = r + R_EARTH
  const vHi = orbitalSpeed(rHi)
  const teNow = teOrbit(mass, r)
  const teHi = teOrbit(mass, rHi)

  // ── decay readouts — start vs now, all computed from the live radius ─────
  const boost = 10 ** dragExp
  const rD = live.rDecay
  const vD = orbitalSpeed(rD)
  const keD = keOrbit(mass, rD)
  const peD = peOrbit(mass, rD)
  const teD = teOrbit(mass, rD)
  const ke0 = keOrbit(mass, R_DECAY_START)
  const pe0 = peOrbit(mass, R_DECAY_START)
  const te0 = teOrbit(mass, R_DECAY_START)
  const dKE = keD - ke0
  const dPE = peD - pe0
  const dTE = teD - te0
  const lossFrac = radiusLossPerOrbit(rD, boost)
  const quasiOk = lossFrac < QUASI_TOL
  /** arrows only once there is a change to point at */
  const arrow = (s: string) => (rD < R_DECAY_START ? ` ${s}` : "")

  const decayRows: { q: string; start: string; now: string; change: string; tone: string }[] = [
    {
      q: "r / m",
      start: fmtSci(R_DECAY_START),
      now: fmtSci(rD),
      change: `${signedAuto((rD - R_DECAY_START) / 1000, 3)} km${arrow("↓")}`,
      tone: "text-violet-300",
    },
    {
      q: "v / m s⁻¹",
      start: fmtAuto(orbitalSpeed(R_DECAY_START), 5),
      now: fmtAuto(vD, 5),
      change: `${signedAuto(vD - orbitalSpeed(R_DECAY_START), 3)}${arrow("↑")}`,
      tone: "text-emerald-300",
    },
    {
      q: "KE / J",
      start: fmtSci(ke0),
      now: fmtSci(keD),
      change: `${signedSci(dKE)}${arrow("↑")}`,
      tone: "text-emerald-300",
    },
    {
      q: "PE / J",
      start: fmtSci(pe0),
      now: fmtSci(peD),
      change: `${signedSci(dPE)}${arrow("↓↓")}`,
      tone: "text-violet-300",
    },
    {
      q: "E total / J",
      start: fmtSci(te0),
      now: fmtSci(teD),
      change: `${signedSci(dTE)}${arrow("↓")}`,
      tone: "text-cyan-300",
    },
  ]

  const conditions: { ok: boolean; text: string; value: string; fix: () => void }[] = [
    {
      ok: condPlane,
      text: "Orbit lies in the equatorial plane",
      value: `i = ${incDeg.toFixed(0)}°`,
      fix: () => setIncDeg(0),
    },
    {
      ok: condPeriod,
      text: "Period = Earth's spin, 23 h 56 min",
      value: `T = ${fmtTime(T)}`,
      fix: () => applyPreset(R_GEO / R_EARTH, incDeg, prograde),
    },
    {
      ok: condDir,
      text: "Same direction as the spin (W → E)",
      value: prograde ? "prograde" : "retrograde",
      fix: () => setPrograde(true),
    },
  ]

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Circular Orbits &amp; Satellites Lab
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">
              H2 Physics · Gravitation — GMm/r² = mv²/r, and everything that falls out of it
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[0.25, 1, 4].map((s) => (
              <Chip key={s} active={speed === s} onClick={() => setSpeed(s)}>
                {s}×
              </Chip>
            ))}
            <Chip active={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? "Resume" : "Pause"}
            </Chip>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* ── left: scene, geostationary panel, Kepler builder, energies ── */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="h-[420px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 lg:h-[500px]">
              {mounted && (
                <OrbitsScene
                  sim={sim}
                  r={r}
                  showRace={showRace}
                  showAstronaut={showAstronaut}
                  showGeoRing={showGeoRing}
                  showDecay={dragOn}
                />
              )}
            </div>
            <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[10px] text-slate-500">
              <span>
                Time ×{(TIME_SCALE * speed).toFixed(0)} — Earth spins once per{" "}
                {(12 / speed).toFixed(1)} s
              </span>
              <span className="text-rose-300">▲ pin = one fixed spot on the equator</span>
              <span className="text-cyan-300">— cyan trace = ground track</span>
              {showGeoRing && (
                <span className="text-violet-300">— violet ring = geostationary radius</span>
              )}
              {showRace && <span className="text-amber-300">— amber = LEO racer</span>}
              {dragOn && (
                <span className="text-orange-300">
                  — orange = decaying satellite, faint ring = where it started
                </span>
              )}
              <span>satellites drawn oversized · orbit radii to scale</span>
            </div>

            <Card
              title="Geostationary — all three conditions, or nothing"
              right={
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    geoOk ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {geoOk ? "parked" : "drifting"}
                </span>
              }
            >
              <ul className="space-y-1.5">
                {conditions.map((c) => (
                  <li
                    key={c.text}
                    className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-slate-800 bg-slate-950/50 px-2.5 py-1.5"
                  >
                    <span className={c.ok ? "text-emerald-400" : "text-rose-400"}>
                      {c.ok ? "✓" : "✗"}
                    </span>
                    <span className="min-w-0 flex-1 text-xs text-slate-300">{c.text}</span>
                    <span className="font-mono text-[11px] text-slate-400">{c.value}</span>
                    {!c.ok && (
                      <button
                        onClick={c.fix}
                        className="rounded border border-cyan-400/50 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 hover:bg-cyan-400/10"
                      >
                        fix
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                <Row
                  k="ground-track drift"
                  v={`${driftText} °/day`}
                  tone={Math.abs(drift) < DRIFT_TOL ? "text-emerald-300" : "text-rose-300"}
                />
                <Row
                  k="latitude swing"
                  v={`±${incDeg.toFixed(0)}°`}
                  tone={incDeg < 0.5 ? "text-emerald-300" : "text-rose-300"}
                />
                <Row k="sub-satellite point" v={`${live.lat.toFixed(1)}°, ${live.lon.toFixed(1)}°`} />
                <Row k="elapsed" v={`${live.days.toFixed(2)} days`} />
              </dl>

              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-300">
                  Where 4.22×10⁷ m comes from
                </summary>
                <div className="mt-2 space-y-1.5">
                  <p className="font-mono text-[11px] text-slate-300">
                    T = 86 164 s → r = ∛(GM T² / 4π²) = {fmtSci(R_GEO)} m
                  </p>
                  <p className="font-mono text-[11px] text-slate-300">
                    height = r − R_E = {fmtSci(H_GEO)} m ≈ 3.6×10⁴ km above the surface
                  </p>
                  <p className="font-mono text-[11px] text-slate-300">
                    v = √(GM/r) = {fmtAuto(V_GEO, 4)} m s⁻¹
                  </p>
                  <p className="text-[11px] leading-snug text-slate-500">
                    Notes usually quote 24 h. Strictly it is the sidereal day, 23 h 56 min 4 s — one
                    spin relative to the stars. Both give r = 4.22×10⁷ m to 3 s.f. Break any one
                    condition and the cyan trace stops being a dot: tilt it and you get a figure-8,
                    change T and it walks in longitude, reverse it and it races backwards.
                  </p>
                </div>
              </details>
            </Card>

            <Card
              title={logMode ? "log T vs log r — the slope is 3/2" : "T² vs r³ — Kepler III builder"}
              right={
                <button
                  onClick={() => setLogMode((m) => !m)}
                  className={`rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                    logMode
                      ? "border-cyan-400/60 bg-cyan-400/10 text-cyan-300"
                      : "border-slate-700 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  log–log {logMode ? "ON" : "OFF"}
                </button>
              }
            >
              <KeplerGraph view={viewRef} />
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="font-mono text-[11px] text-cyan-300">{pts.length} points</span>
                {!logMode ? (
                  <>
                    <span className="font-mono text-[11px] text-emerald-300">
                      gradient = {gradFit === null ? "—" : `${fmtSci(gradFit, 4)} s² m⁻³`}
                    </span>
                    <span className="font-mono text-[11px] text-violet-300">
                      4π²/GM = {fmtSci(KEPLER_K, 4)} s² m⁻³
                    </span>
                    {gradErr !== null && (
                      <span className="font-mono text-[11px] text-slate-400">
                        difference {Math.abs(gradErr) < 0.005 ? "< 0.01" : Math.abs(gradErr).toFixed(2)} %
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[11px] text-emerald-300">
                      measured slope = {slopeFit === null ? "—" : slopeFit.toFixed(3)}
                    </span>
                    <span className="font-mono text-[11px] text-violet-300">theory = 1.500</span>
                  </>
                )}
                <button
                  onClick={() => setPts([])}
                  className="ml-auto rounded-md border border-slate-700 px-2 py-1 text-[10px] font-medium text-slate-300 hover:bg-slate-800"
                >
                  clear points
                </button>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold text-slate-300">
                  Why the line must pass through the origin
                </summary>
                <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                  GMm/r² = mr(2π/T)² rearranges to T² = (4π²/GM) r³. That is y = mx with no
                  intercept, so the plot is a straight line through the origin whose gradient is a
                  property of the Earth alone — the satellite&rsquo;s mass cancels. Take logs
                  instead and lg T = 1.5 lg r + lg(2π/√GM): a straight line of gradient 3/2.
                </p>
              </details>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card title="Energy of the satellite">
                <EnergyBars m={mass} r={r} />
                <dl className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                  <Row k="KE" v={`${fmtSci(keOrbit(mass, r))} J`} tone="text-emerald-300" />
                  <Row
                    k="−½ PE"
                    v={`${fmtSci(-peOrbit(mass, r) / 2)} J`}
                    tone="text-emerald-400"
                  />
                  <Row k="E total" v={`${fmtSci(teNow)} J`} tone="text-cyan-300" />
                  <Row k="−KE" v={`${fmtSci(-keOrbit(mass, r))} J`} tone="text-cyan-400" />
                </dl>
                <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
                  Rows pair up at every r: KE = −½PE and E = −KE.
                </p>
              </Card>

              <Card title="Higher orbit = slower, yet more energy">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                        <th className="pb-1 font-medium">quantity</th>
                        <th className="pb-1 font-medium">this orbit</th>
                        <th className="pb-1 font-medium">+1 R_E higher</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      <tr className="border-t border-slate-800">
                        <td className="py-1.5 text-slate-400">r / m</td>
                        <td className="py-1.5 text-slate-200">{fmtSci(r)}</td>
                        <td className="py-1.5 text-slate-200">{fmtSci(rHi)}</td>
                      </tr>
                      <tr className="border-t border-slate-800">
                        <td className="py-1.5 text-slate-400">v / m s⁻¹</td>
                        <td className="py-1.5 text-slate-200">{fmtAuto(v, 4)}</td>
                        <td className="py-1.5 text-amber-300">{fmtAuto(vHi, 4)} ↓</td>
                      </tr>
                      <tr className="border-t border-slate-800">
                        <td className="py-1.5 text-slate-400">T</td>
                        <td className="py-1.5 text-slate-200">{fmtTime(T)}</td>
                        <td className="py-1.5 text-slate-200">{fmtTime(orbitalPeriod(rHi))}</td>
                      </tr>
                      <tr className="border-t border-slate-800">
                        <td className="py-1.5 text-slate-400">E total / J</td>
                        <td className="py-1.5 text-slate-200">{fmtSci(teNow)}</td>
                        <td className="py-1.5 text-emerald-300">{fmtSci(teHi)} ↑</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[10px] leading-snug text-slate-500">
                  Slower (v = √(GM/r)) but less negative total energy — you still had to put energy
                  in to get there.
                </p>
              </Card>
            </div>

            {dragOn && (
              <Card
                title="Air resistance — friction acts, and the satellite speeds UP"
                right={
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      live.decayed
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-orange-500/15 text-orange-300"
                    }`}
                  >
                    {live.decayed ? "re-entered" : "decaying"}
                  </span>
                }
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                        <th className="pb-1 font-medium">quantity</th>
                        <th className="pb-1 font-medium">start · 400 km</th>
                        <th className="pb-1 font-medium">now</th>
                        <th className="pb-1 font-medium">change</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      {decayRows.map((row) => (
                        <tr key={row.q} className="border-t border-slate-800">
                          <td className="py-1.5 text-slate-400">{row.q}</td>
                          <td className="py-1.5 text-slate-200">{row.start}</td>
                          <td className="py-1.5 text-slate-200">{row.now}</td>
                          <td className={`py-1.5 ${row.tone}`}>{row.change}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3">
                  <DecayGraph sim={sim} />
                </div>

                <dl className="mt-2 grid gap-x-6 gap-y-1.5 border-t border-slate-800 pt-3 sm:grid-cols-2">
                  <Row
                    k="ΔPE ÷ ΔKE"
                    v={dKE === 0 ? "—" : (dPE / dKE).toFixed(3)}
                    tone="text-violet-300"
                  />
                  <Row
                    k="ΔE ÷ ΔKE"
                    v={dKE === 0 ? "—" : (dTE / dKE).toFixed(3)}
                    tone="text-cyan-300"
                  />
                  <Row
                    k="energy removed by drag"
                    v={`${fmtSci(-dTE)} J`}
                    tone="text-orange-300"
                  />
                  <Row
                    k="r lost per revolution"
                    v={`${fmtAuto(lossFrac * 100, 3)} %`}
                    tone={quasiOk ? "text-emerald-300" : "text-rose-300"}
                  />
                  <Row k="a of drag" v={`${fmtSci(dragAccel(rD, boost))} m s⁻²`} />
                  <Row k="elapsed" v={`${fmtAuto(live.tDecay / 86400, 3)} days`} />
                </dl>

                <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
                  KE rises while E falls: PE drops by exactly twice what KE gains.
                </p>
                {!quasiOk && !live.decayed && (
                  <p className="mt-1 text-[10px] leading-snug text-rose-300/90">
                    Over {(QUASI_TOL * 100).toFixed(0)}% of r per revolution — this deep, the
                    quasi-circular assumption stops describing it well. Read this last stretch as
                    indicative, or lower the drag strength.
                  </p>
                )}

                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-300">
                    What is being integrated, and what is assumed
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    <p className="text-[11px] leading-snug text-slate-400">
                      Quasi-circular: drag per revolution is small (row above), so the orbit is
                      taken as circular at every instant and only r shrinks — the standard A-level
                      treatment, not a full spiral integration.
                    </p>
                    <p className="font-mono text-[11px] text-slate-300">
                      E = −GMm/2r, power lost = −m a_d v ⟹ dr/dt = −2 a_d r / v
                    </p>
                    <p className="font-mono text-[11px] text-slate-300">
                      a_d = ½ρv²C_D(A/m), C_D = {DRAG_CD}, A/m = {DRAG_AM} m² kg⁻¹
                    </p>
                    <p className="font-mono text-[11px] text-slate-300">
                      ρ = 2.0×10⁻¹¹ exp(−(h − 300 km)/60 km) kg m⁻³ · re-entry taken at h ={" "}
                      {fmtAuto((R_REENTRY - R_EARTH) / 1000, 3)} km
                    </p>
                    <p className="text-[11px] leading-snug text-slate-500">
                      Drag strength ×{fmtAuto(boost, 3)} is the same satellite with{" "}
                      {fmtAuto(boost, 3)}× the area-to-mass ratio — the physics is untouched, only
                      the film speed. The density fit is calibrated for 300–500 km; below ~150 km
                      the real atmosphere is far denser, so the final plunge is indicative only.
                      Mass cancels out of dr/dt, so every satellite on this orbit decays alike.
                    </p>
                  </div>
                </details>
              </Card>
            )}
          </div>

          {/* ── right: controls + live numbers ────────────────────────────── */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> drag r — points land on one straight line.
            </div>

            <Card title="Presets">
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
                {PRESETS.map((p) => (
                  <Chip
                    key={p.id}
                    active={Math.abs(rRe - p.rRe) < 0.01 && incDeg === p.incDeg && prograde === p.prograde}
                    onClick={() => applyPreset(p.rRe, p.incDeg, p.prograde)}
                  >
                    {p.label}
                  </Chip>
                ))}
              </div>
            </Card>

            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Orbit radius r"
                  value={rRe}
                  min={R_MIN_RE}
                  max={R_MAX_RE}
                  step={0.01}
                  display={`${rRe.toFixed(2)} R_E`}
                  hint={`r = ${fmtSci(r)} m · altitude ${fmtAuto((r - R_EARTH) / 1000, 4)} km`}
                  onChange={onR}
                />
                <Slider
                  label="Inclination i"
                  value={incDeg}
                  min={0}
                  max={60}
                  step={1}
                  display={`${incDeg.toFixed(0)}°`}
                  hint="Tilt out of the equatorial plane — condition 1."
                  onChange={setIncDeg}
                />
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-300">
                    Direction — condition 3
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Chip active={prograde} onClick={() => setPrograde(true)}>
                      prograde W→E
                    </Chip>
                    <Chip active={!prograde} onClick={() => setPrograde(false)}>
                      retrograde E→W
                    </Chip>
                  </div>
                </div>
                <Slider
                  label="Satellite mass m"
                  value={mass}
                  min={100}
                  max={5000}
                  step={100}
                  display={`${mass} kg`}
                  hint="Changes every energy. Changes v and T by nothing — m cancels."
                  onChange={setMass}
                />
                <div className="grid grid-cols-1 gap-1.5">
                  <Chip active={showRace} onClick={() => setShowRace((s) => !s)}>
                    race a LEO satellite {showRace ? "ON" : "OFF"}
                  </Chip>
                  <Chip active={showAstronaut} onClick={() => setShowAstronaut((s) => !s)}>
                    astronaut / weightlessness {showAstronaut ? "ON" : "OFF"}
                  </Chip>
                  <Chip active={showGeoRing} onClick={() => setShowGeoRing((s) => !s)}>
                    geostationary ring {showGeoRing ? "ON" : "OFF"}
                  </Chip>
                  <Chip active={dragOn} onClick={() => setDragOn((s) => !s)}>
                    air resistance / decay {dragOn ? "ON" : "OFF"}
                  </Chip>
                </div>
                {dragOn && (
                  <div className="space-y-2 rounded-md border border-orange-500/30 bg-orange-500/5 p-2.5">
                    <Slider
                      label="Drag strength"
                      value={dragExp}
                      min={0}
                      max={5}
                      step={0.5}
                      display={`×${fmtAuto(boost, 3)}`}
                      hint="×1 = a real 400 km satellite, which takes months. Higher is the same physics with a bigger area-to-mass ratio."
                      onChange={setDragExp}
                    />
                    <button
                      onClick={() => sim.resetDecay()}
                      className="w-full rounded-md border border-slate-700 px-2 py-1 text-[10px] font-medium text-slate-300 hover:bg-slate-800"
                    >
                      restart from 400 km
                    </button>
                  </div>
                )}
              </div>
            </Card>

            <Card title="This orbit — live">
              <dl className="space-y-2">
                <Row k="v = √(GM/r)" v={`${fmtAuto(v, 4)} m s⁻¹`} tone="text-cyan-300" />
                <Row k="T = 2π√(r³/GM)" v={fmtTime(T)} tone="text-cyan-300" />
                <Row k="T (seconds)" v={`${fmtSci(T, 4)} s`} />
                <Row k="orbits per day" v={fmtAuto(T_SIDEREAL / T, 3)} />
                <Row k="g = GM/r²" v={`${fmtAuto(gField(r), 4)} m s⁻²`} tone="text-violet-300" />
                <Row
                  k="a = v²/r"
                  v={`${fmtAuto(centripetalAccel(r), 4)} m s⁻²`}
                  tone="text-emerald-400"
                />
              </dl>
              <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
                Last two rows are always equal — that equality IS the orbit condition.
              </p>
            </Card>

            {showAstronaut && (
              <Card title="Apparent weightlessness">
                <p className="text-xs leading-snug text-slate-300">
                  Only force on the astronaut is gravity, so the floor pushes with N = 0 — apparent
                  weight zero.
                </p>
                <dl className="mt-2 space-y-1.5">
                  <Row
                    k="a of astronaut"
                    v={`${fmtAuto(gField(r), 4)} m s⁻²`}
                    tone="text-amber-300"
                  />
                  <Row
                    k="a of satellite"
                    v={`${fmtAuto(centripetalAccel(r), 4)} m s⁻²`}
                    tone="text-amber-300"
                  />
                  <Row k="true weight mg" v={`${fmtSci(mass * gField(r))} N`} />
                  <Row k="normal contact force N" v="0 N" tone="text-emerald-300" />
                </dl>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-300">
                    Why it is not zero gravity
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                    g at this radius is {fmtAuto(gField(r), 3)} m s⁻², nowhere near zero. Astronaut
                    and satellite share the same acceleration because it does not depend on mass, so
                    they fall together and never press on each other. Apparent weight is the contact
                    force, and that is what has gone to zero.
                  </p>
                </details>
              </Card>
            )}
          </div>
        </div>

        <Card className="mt-4">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-300">
              What this confirms
            </summary>
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-xs leading-relaxed text-slate-300 md:grid-cols-2">
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (i) — circular orbits</span>: the
                  &ldquo;g = GM/r²&rdquo; and &ldquo;a = v²/r&rdquo; readouts stay identical at every
                  radius, which is the derivation GMm/r² = mv²/r running live.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">v = √(GM/r)</span>: the speed
                  readout falls as r grows, and the LEO racer laps the outer satellite because its
                  period is shorter.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Kepler III, T² ∝ r³</span>: every
                  point dropped by the r slider lands on one straight line through the origin, and
                  the fitted gradient matches 4π²/GM = {fmtSci(KEPLER_K, 4)} s² m⁻³ to within
                  rounding.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">log–log check</span>: the same data
                  on lg T against lg r gives gradient 3/2 — the standard way an exam asks you to
                  verify a power law.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (j) — geostationary orbits</span>
                  : equatorial plane, T = 23 h 56 min, and W→E. Break any one and the ground track
                  stops being a fixed dot; all three give r = 4.22×10⁷ m, about 3.6×10⁷ m up.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Orbital energies</span>: KE =
                  +GMm/2r, PE = −GMm/r, E = −GMm/2r — the paired rows show KE = −½PE and E = −KE hold
                  at every radius, and E is negative because the satellite is bound.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">The classic trap</span>: a higher
                  orbit is SLOWER yet has MORE total energy. Both numbers sit side by side in the
                  comparison table.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Orbital decay</span>: with drag on,
                  r falls and v RISES — friction speeds the satellite up. The change columns show
                  why: ΔPE = −2ΔKE, so the total energy the drag removed, ΔE = −ΔKE, is exactly the
                  kinetic energy gained.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-cyan-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Apparent weightlessness</span>: g is
                  far from zero in orbit; the astronaut floats because astronaut and satellite share
                  one acceleration, so the contact force N is zero.
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  )
}
