"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BODIES,
  BODY_ORDER,
  EARTH_MOON_D,
  G,
  Launcher,
  MOON_M,
  U_MAX,
  U_MIN,
  agreeSigFigs,
  classifyLaunch,
  clamp,
  dPhiDrAnalytic,
  dPhiDrNumeric,
  fmtExp,
  fmtFixed,
  gAt,
  gLine,
  mghErrorPct,
  muOf,
  neutralPointClosed,
  phiAt,
  phiLine,
  phiMaxGolden,
  potentialEnergy,
  vCirc,
  vEsc,
  workDone,
  workMgh,
  zeroGradientPoint,
  type BodyKey,
  type LiveView,
} from "./physics";
import WellScene from "./WellScene";
import FieldGraphs from "./FieldGraphs";
import LaunchCanvas from "./LaunchCanvas";

/* ── small shared bits, styled like the other labs ───────────────────────── */

function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}>
      {title && (
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  accent = "accent-sky-400",
  valueClass = "text-sky-300",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  accent?: string;
  valueClass?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className={`font-mono text-xs ${valueClass}`}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full cursor-pointer ${accent}`}
      />
      {hint && <p className="mt-1 text-[10px] leading-snug text-slate-500">{hint}</p>}
    </label>
  );
}

function Row({
  k,
  v,
  tone = "text-slate-200",
}: {
  k: React.ReactNode;
  v: React.ReactNode;
  tone?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="min-w-0 text-[11px] leading-tight text-slate-400">{k}</dt>
      <dd className={`shrink-0 font-mono text-[13px] ${tone}`}>{v}</dd>
    </div>
  );
}

const VERDICT_STYLE: Record<string, { text: string; cls: string; note: string }> = {
  fall: {
    text: "FALLS BACK",
    cls: "border-red-500/50 bg-red-500/10 text-red-300",
    note: "total energy negative → bound, and the path dips below the surface",
  },
  orbit: {
    text: "ORBITS",
    cls: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
    note: "total energy still negative → bound, but the path clears the surface",
  },
  escape: {
    text: "ESCAPES",
    cls: "border-amber-500/50 bg-amber-500/10 text-amber-300",
    note: "total energy ≥ 0 → never returns, however far out you wait",
  },
};

/** Signed percentage, with enough figures to stay honest at both ends. */
function pct(p: number): string {
  const body =
    Math.abs(p) >= 1000
      ? fmtExp(p, 3)
      : Math.abs(p) < 1
        ? p.toFixed(4)
        : p.toFixed(2);
  return `${p > 0 ? "+" : ""}${body.replace("-", "−")} %`;
}

/* ── the lab ─────────────────────────────────────────────────────────────── */

export default function GravityPotentialLab() {
  const [mounted, setMounted] = useState(false);
  const [bodyKey, setBodyKey] = useState<BodyKey>("earth");
  const [u1, setU1] = useState(1.6);
  const [u2, setU2] = useState(3.4);
  const [mExp, setMExp] = useState(2); // m = 10^mExp kg
  const [showWork, setShowWork] = useState(true);
  const [kEsc, setKEsc] = useState(0.8); // launch speed as a fraction of v_esc
  const [angle, setAngle] = useState(90); // degrees above the local horizontal
  const [live, setLive] = useState({ r: 0, v: 0, energy: 0, t: 0, running: false, scale: 1 });
  const [twoBody, setTwoBody] = useState(false);
  const [m2Exp, setM2Exp] = useState(Math.log10(MOON_M)); // M₂ = 10^m2Exp kg
  const [dU, setDU] = useState(EARTH_MOON_D / BODIES.earth.R); // separation in units of R

  const body = BODIES[bodyKey];
  const gm = muOf(body);
  const R = body.R;
  const m = 10 ** mExp;
  const M2 = 10 ** m2Exp;
  const gm2 = G * M2;
  const d = dU * R;

  const launcherRef = useRef<Launcher | null>(null);
  if (launcherRef.current === null) launcherRef.current = new Launcher();
  const launcher = launcherRef.current;

  // mutable bridge: the 3-D well and both canvases read this every frame
  const viewRef = useRef<LiveView>({
    u1: 1.6,
    u2: 3.4,
    gm,
    R,
    m,
    showWork: true,
    twoBody: false,
    gm2,
    d,
  });
  const dragActive = useRef(false);
  const lastFlush = useRef(0);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const v = viewRef.current;
    if (!dragActive.current) {
      v.u1 = u1;
      v.u2 = u2;
    }
    v.gm = gm;
    v.R = R;
    v.m = m;
    v.showWork = showWork;
    v.twoBody = twoBody;
    v.gm2 = gm2;
    v.d = d;
  }, [u1, u2, gm, R, m, showWork, twoBody, gm2, d]);

  useEffect(() => {
    launcher.configure(gm, R);
  }, [launcher, gm, R]);

  // ~5 Hz — the only render-loop → React bridge
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = launcher.sample();
      setLive({
        ...s,
        running: launcher.live && !launcher.frozen,
        scale: launcher.timeScale,
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [launcher]);

  const applyDrag = useCallback((which: 1 | 2, u: number) => {
    const uu = clamp(u, U_MIN, U_MAX);
    dragActive.current = true;
    if (which === 1) viewRef.current.u1 = uu;
    else viewRef.current.u2 = uu;
    const now = performance.now();
    if (now - lastFlush.current < 140) return;
    lastFlush.current = now;
    if (which === 1) setU1(uu);
    else setU2(uu);
  }, []);

  const endDrag = useCallback(() => {
    dragActive.current = false;
    setU1(viewRef.current.u1);
    setU2(viewRef.current.u2);
  }, []);

  const setSlider1 = useCallback((v: number) => {
    viewRef.current.u1 = v;
    setU1(v);
  }, []);
  const setSlider2 = useCallback((v: number) => {
    viewRef.current.u2 = v;
    setU2(v);
  }, []);

  /* ── exact numbers ─────────────────────────────────────────────────── */

  const r1 = u1 * R;
  const r2 = u2 * R;
  const phi1 = phiAt(gm, R, r1);
  const phi2 = phiAt(gm, R, r2);
  const g1 = gAt(gm, R, r1);
  const dphi = dPhiDrAnalytic(gm, R, r1);
  const dphiNum = dPhiDrNumeric(gm, R, r1);
  const sigs = agreeSigFigs(dphi, dphiNum);

  const U1 = potentialEnergy(gm, R, r1, m);
  const U2 = potentialEnergy(gm, R, r2, m);
  const W = workDone(gm, R, r1, r2, m);
  const Walt = gm * m * (1 / r1 - 1 / r2); // GMm(1/r₁ − 1/r₂), the exam form
  const Wmgh = workMgh(gm, R, r1, r2, m); // the naive mgΔr estimate
  const errPct = mghErrorPct(gm, R, r1, r2);
  const errMag = Math.abs(errPct);
  const errTone = errMag < 1 ? "text-emerald-400" : errMag < 10 ? "text-amber-300" : "text-red-300";

  /* ── two-body line: the maximum found two independent ways ─────────── */

  const two = useMemo(() => {
    const grad = zeroGradientPoint(gm, gm2, d); // bisection on dφ/dx = 0
    const gold = phiMaxGolden(gm, gm2, d); // golden-section max of φ, no derivative
    const closed = neutralPointClosed(gm, gm2, d);
    return {
      grad,
      gold,
      closed,
      phiPeak: phiLine(gm, gm2, d, grad.x),
      gPeak: gLine(gm, gm2, d, grad.x),
      sigsPair: agreeSigFigs(grad.x, gold.x),
      sigsClosed: agreeSigFigs(grad.x, closed),
    };
  }, [gm, gm2, d]);

  const escSpeed = vEsc(gm, R);
  const circSpeed = vCirc(gm, R);
  const v0 = kEsc * escSpeed;
  const outcome = useMemo(
    () => classifyLaunch(gm, R, v0, angle),
    [gm, R, v0, angle],
  );
  const verdict = VERDICT_STYLE[outcome.verdict];
  const keNeeded = 0.5 * m * escSpeed * escSpeed;

  const [flightKey, setFlightKey] = useState("");
  const settingsKey = `${bodyKey}|${kEsc}|${angle}`;
  const stale = flightKey !== "" && flightKey !== settingsKey;
  /** fired flat and slower than v_circ: it meets the ground immediately */
  const grazing =
    outcome.verdict === "fall" && outcome.apo !== null && outcome.apo - R < 1e-6 * R;

  const doLaunch = useCallback(() => {
    launcher.launch(kEsc * vEsc(muOf(BODIES[bodyKey]), BODIES[bodyKey].R), angle);
    setFlightKey(`${bodyKey}|${kEsc}|${angle}`);
  }, [launcher, kEsc, angle, bodyKey]);

  const doReset = useCallback(() => {
    launcher.reset();
    setFlightKey("");
  }, [launcher]);

  const label1 = `r₁ = ${u1.toFixed(2)}R · φ = ${fmtExp(phi1, 2)}`;
  const label2 = `r₂ = ${u2.toFixed(2)}R · φ = ${fmtExp(phi2, 2)}`;

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Potential &amp; Energy Lab
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            H2 Physics · Gravitation — the well, the gradient, the work, the escape
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_356px]">
          {/* ── left: the visuals ─────────────────────────────────────── */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="relative h-[360px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 sm:h-[420px] lg:h-[460px]">
              {mounted && (
                <WellScene
                  live={viewRef}
                  crust={body.crust}
                  label1={label1}
                  label2={label2}
                  showWork={showWork}
                  onDrag={applyDrag}
                  onDragEnd={endDrag}
                />
              )}
              <div className="pointer-events-none absolute bottom-2 left-3 font-mono text-[10px] text-slate-500">
                height of the surface = φ(r) · depth bar = |φ| · drag a ball
              </div>
            </div>

            <Card
              title={
                twoBody
                  ? "φ and g along the line joining M₁ and M₂ — one rail, both graphs"
                  : "φ and g on one r-axis — the tangent above is the value below"
              }
            >
              <FieldGraphs
                live={viewRef}
                twoBody={twoBody}
                onDrag={applyDrag}
                onDragEnd={endDrag}
              />
              <details className="mt-2">
                <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">
                  ⓘ how to read these two graphs
                </summary>
                {twoBody ? (
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                    The x-axis now runs along the line joining the two masses, 0 at M₁ and d at M₂.
                    Top: φ = −GM₁/x − GM₂/(d − x), a scalar sum, so the two wells simply add and the
                    curve is a hump between two plunges. The pink line on the hump is the tangent
                    there: it is flat, dφ/dx = 0. Bottom: the net field, signed positive towards M₂,
                    crossing zero on the same green rail. Same x, because g = −dφ/dx.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                    Top: φ = −GM/r, plotted in units of GM/R, so the same curve serves every planet.
                    It sits entirely below the dashed zero line and only reaches it at r = ∞. The
                    pink line is the tangent at r₁; its gradient dφ/dr is the pink bar height on the
                    lower graph, which is g = GM/r². Because φ climbs as r grows, dφ/dr is positive
                    while the field itself points inwards — hence the minus sign in g = −dφ/dr. Drag
                    anywhere on either graph to move the nearest marker.
                  </p>
                )}
              </details>
            </Card>

            <Card title="Escape launcher — real RK4 integration of r̈ = −GM r̂ / r²">
              <LaunchCanvas launcher={launcher} crust={body.crust} />
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-red-400" />
                  falls back
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-emerald-400" />
                  orbits
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-amber-400" />
                  escapes
                </span>
                <span className="ml-auto font-mono">
                  sim clock ×{live.scale >= 10 ? live.scale.toFixed(0) : live.scale.toFixed(2)}
                </span>
              </div>
            </Card>
          </div>

          {/* ── right: controls + live numbers ────────────────────────── */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> drag the ball outward — φ climbs toward zero.
            </div>

            <Card title="Planet">
              <div className="grid grid-cols-2 gap-1.5">
                {BODY_ORDER.map((k) => (
                  <button
                    key={k}
                    onClick={() => setBodyKey(k)}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                      bodyKey === k
                        ? "border-sky-400/60 bg-sky-400/10 text-sky-300"
                        : "border-slate-700 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {BODIES[k].name}
                  </button>
                ))}
              </div>
              <dl className="mt-3 space-y-1.5 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                <Row k="M" v={`${fmtExp(body.M, 3)} kg`} />
                <Row k="R" v={`${fmtExp(body.R, 3)} m`} />
                <Row k="g at surface = GM/R²" v={`${fmtFixed(gAt(gm, R, R), 2)} N kg⁻¹`} />
                <Row k="φ at surface = −GM/R" v={`${fmtExp(-gm / R, 3)} J kg⁻¹`} />
                <Row
                  k="v_esc = √(2GM/R)"
                  v={`${fmtFixed(escSpeed / 1000, 2)} km s⁻¹`}
                  tone="text-sky-300"
                />
              </dl>
            </Card>

            <Card title="Markers">
              <div className="space-y-4">
                <Slider
                  label="r₁ (test mass)"
                  value={u1}
                  min={U_MIN}
                  max={U_MAX}
                  step={0.01}
                  display={`${u1.toFixed(2)} R = ${fmtExp(r1, 3)} m`}
                  hint="Or drag the sky ball on the well / the graphs."
                  onChange={setSlider1}
                />
                <Slider
                  label="r₂ (second position)"
                  value={u2}
                  min={U_MIN}
                  max={U_MAX}
                  step={0.01}
                  display={`${u2.toFixed(2)} R = ${fmtExp(r2, 3)} m`}
                  accent="accent-amber-400"
                  valueClass="text-amber-300"
                  onChange={setSlider2}
                />
                <Slider
                  label="moved mass m"
                  value={mExp}
                  min={0}
                  max={3}
                  step={0.01}
                  display={`${fmtExp(m, 2)} kg`}
                  hint="Only U and W scale with m — φ and g never do."
                  onChange={setMExp}
                />
                <button
                  onClick={() => setShowWork((s) => !s)}
                  className={`w-full rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                    showWork
                      ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
                      : "border-slate-700 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  second marker {showWork ? "ON" : "OFF"}
                </button>
              </div>
            </Card>

            <Card title="Two-body mode — the maximum of φ">
              <button
                onClick={() => setTwoBody((s) => !s)}
                className={`w-full rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                  twoBody
                    ? "border-emerald-400/60 bg-emerald-400/10 text-emerald-300"
                    : "border-slate-700 text-slate-300 hover:bg-slate-800"
                }`}
              >
                second mass on the line {twoBody ? "ON" : "OFF"}
              </button>
              {twoBody && (
                <div className="mt-4 space-y-4">
                  <Slider
                    label="M₂"
                    value={m2Exp}
                    min={20}
                    max={27}
                    step={0.01}
                    display={`${fmtExp(M2, 3)} kg`}
                    hint={`M₂/M₁ = ${fmtExp(M2 / body.M, 3)}`}
                    accent="accent-emerald-400"
                    valueClass="text-emerald-300"
                    onChange={setM2Exp}
                  />
                  <Slider
                    label="separation d, centre to centre"
                    value={dU}
                    min={5}
                    max={150}
                    step={0.1}
                    display={`${dU.toFixed(1)} R = ${fmtExp(d, 3)} m`}
                    accent="accent-emerald-400"
                    valueClass="text-emerald-300"
                    onChange={setDU}
                  />
                  <button
                    onClick={() => {
                      setBodyKey("earth");
                      setM2Exp(Math.log10(MOON_M));
                      setDU(EARTH_MOON_D / BODIES.earth.R);
                    }}
                    className="w-full rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    Earth + Moon
                  </button>

                  <dl className="space-y-2">
                    <Row
                      k="φ maximum — golden section on φ, no derivative used"
                      v={`${(two.gold.x / d).toFixed(6)} d`}
                      tone="text-sky-300"
                    />
                    <Row
                      k="dφ/dx = 0 — bisection, and dφ/dx is exactly −g"
                      v={`${(two.grad.x / d).toFixed(6)} d`}
                      tone="text-emerald-300"
                    />
                    <Row k="the two land on" v={`${two.sigsPair} s.f.`} tone="text-emerald-400" />
                    <Row
                      k="closed form d/(1 + √(M₂/M₁))"
                      v={`${(two.closed / d).toFixed(6)} d`}
                    />
                    <Row k="agrees to" v={`${two.sigsClosed} s.f.`} tone="text-emerald-400" />
                    <div className="border-t border-slate-800 pt-2">
                      <Row k="x at the maximum" v={`${fmtExp(two.grad.x, 4)} m`} />
                      <Row
                        k="φ there — the maximum value"
                        v={`${fmtExp(two.phiPeak, 4)} J kg⁻¹`}
                        tone="text-emerald-300"
                      />
                      <Row
                        k="net g there"
                        v={`${fmtExp(two.gPeak, 2)} N kg⁻¹`}
                        tone="text-emerald-400"
                      />
                    </div>
                  </dl>
                  {two.grad.x < R && (
                    <p className="text-[10px] leading-snug text-amber-300/90">
                      With this mass ratio the peak falls inside M₁ — raise d or lower M₂.
                    </p>
                  )}
                  <details>
                    <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">
                      ⓘ the maximum is not zero
                    </summary>
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                      φ_max = {fmtExp(two.phiPeak, 3)} J kg⁻¹ is still negative, so the peak is the
                      top of the hill between two wells, not an escape point: a mass parked there is
                      still bound, it simply needs no more energy to fall the rest of the way to M₂.
                    </p>
                  </details>
                </div>
              )}
            </Card>

            <Card title="g = −dφ/dr, checked two ways">
              <dl className="space-y-2">
                <Row k="φ(r₁)" v={`${fmtExp(phi1, 4)} J kg⁻¹`} tone="text-sky-300" />
                <Row
                  k="gradient of the tangent, dφ/dr (calculus: GM/r₁²)"
                  v={fmtExp(dphi, 5)}
                  tone="text-pink-300"
                />
                <Row
                  k="same gradient by finite difference, h = r₁/10⁴"
                  v={fmtExp(dphiNum, 5)}
                  tone="text-pink-300"
                />
                <Row
                  k="the two agree to"
                  v={`${sigs} s.f.`}
                  tone="text-emerald-400"
                />
                <div className="border-t border-slate-800 pt-2">
                  <Row k="g at r₁ = GM/r₁²" v={`${fmtExp(g1, 4)} N kg⁻¹`} tone="text-pink-300" />
                  <Row
                    k="g as a radial component = −dφ/dr"
                    v={`${fmtExp(-dphi, 4)} N kg⁻¹`}
                    tone="text-slate-200"
                  />
                </div>
              </dl>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                Negative = the field points back toward the planet.
              </p>
            </Card>

            {showWork && (
              <Card title="Work done moving m from r₁ to r₂">
                <dl className="space-y-2">
                  <Row k="Δφ = φ₂ − φ₁" v={`${fmtExp(phi2 - phi1, 4)} J kg⁻¹`} />
                  <Row k="U₁ = mφ₁ = −GMm/r₁" v={`${fmtExp(U1, 4)} J`} />
                  <Row k="U₂ = mφ₂ = −GMm/r₂" v={`${fmtExp(U2, 4)} J`} />
                  <div className="border-t border-slate-800 pt-2">
                    <Row
                      k="W = mΔφ"
                      v={`${fmtExp(W, 4)} J`}
                      tone={W >= 0 ? "text-amber-300" : "text-red-300"}
                    />
                    <Row
                      k="GMm(1/r₁ − 1/r₂)"
                      v={`${fmtExp(Walt, 4)} J`}
                      tone="text-emerald-400"
                    />
                  </div>
                  <div className="border-t border-slate-800 pt-2">
                    <Row k="Δr = r₂ − r₁" v={`${fmtExp(r2 - r1, 3)} m`} />
                    <Row
                      k="naive W ≈ mgΔr, g frozen at the surface value"
                      v={`${fmtExp(Wmgh, 4)} J`}
                      tone="text-slate-300"
                    />
                    <Row k="mgh error against the exact W" v={pct(errPct)} tone={errTone} />
                  </div>
                </dl>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setSlider1(1);
                      setSlider2(1 + 100 / R);
                    }}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    Δr = 100 m
                  </button>
                  <button
                    onClick={() => {
                      setSlider1(1);
                      setSlider2(2);
                    }}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    r₂ = 2R
                  </button>
                </div>
                <p className="mt-2 text-[10px] leading-snug text-slate-400">
                  Sign: W is what <em>you</em> must supply — positive moving outward, negative
                  moving inward, where gravity pays instead.
                </p>
                {u2 > u1 && (
                  <p className="mt-1 text-[10px] leading-snug text-emerald-400/90">
                    r₂ &gt; r₁ → W positive: climbing out of the well costs energy.
                  </p>
                )}
                <details className="mt-1">
                  <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">
                    ⓘ when mgΔr is allowed
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                    mgΔr assumes the full surface g all the way up, so it always overstates the
                    work; starting from the surface the error is exactly Δr/R. Drag r₂ outward and
                    watch it blow up: on Earth 100 m gives +0.0016 %, 1000 km gives +15.7 %, and r₂
                    = 2R gives +100 %, since g has fallen to a quarter of its surface value by then.
                  </p>
                </details>
              </Card>
            )}

            <Card title="Escape velocity">
              <div className="space-y-4">
                <Slider
                  label="launch speed"
                  value={kEsc}
                  min={0}
                  max={1.4}
                  step={0.005}
                  display={`${fmtFixed(v0 / 1000, 2)} km s⁻¹`}
                  hint={`${kEsc.toFixed(3)} × v_esc  ·  v_circ/v_esc = 0.707 always`}
                  onChange={setKEsc}
                />
                <Slider
                  label="launch angle above the horizontal"
                  value={angle}
                  min={0}
                  max={90}
                  step={1}
                  display={`${angle}°`}
                  hint="90° = straight up. Change it: the escape threshold does not move."
                  onChange={setAngle}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={doLaunch}
                    className="rounded-md border border-sky-400/50 bg-sky-400/10 px-2 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-400/20"
                  >
                    Launch
                  </button>
                  <button
                    onClick={doReset}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => {
                      setKEsc(1);
                      setAngle(90);
                    }}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    exactly v_esc
                  </button>
                  <button
                    onClick={() => {
                      setKEsc(0.813);
                      setAngle(0);
                    }}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    low orbit
                  </button>
                </div>

                <div className={`rounded-md border px-3 py-2 ${verdict.cls}`}>
                  <p className="font-mono text-sm font-bold">{verdict.text}</p>
                  <p className="mt-0.5 text-[10px] leading-snug opacity-80">{verdict.note}</p>
                  {grazing && (
                    <p className="mt-1 text-[10px] leading-snug opacity-80">
                      Fired flat and below v_circ, it touches down at once — raise the angle or the
                      speed to see an arc.
                    </p>
                  )}
                  {stale && (
                    <p className="mt-1 text-[10px] font-semibold leading-snug opacity-90">
                      Settings changed — press Launch to fly this one.
                    </p>
                  )}
                </div>

                <dl className="space-y-2">
                  <Row
                    k="v_esc = √(2GM/R)"
                    v={`${fmtFixed(escSpeed / 1000, 3)} km s⁻¹`}
                    tone="text-sky-300"
                  />
                  <Row k="v_circ = √(GM/R)" v={`${fmtFixed(circSpeed / 1000, 3)} km s⁻¹`} />
                  <Row
                    k="½v² − GM/R at launch"
                    v={`${fmtExp(outcome.energy, 3)} J kg⁻¹`}
                    tone={outcome.energy >= 0 ? "text-amber-300" : "text-red-300"}
                  />
                  {outcome.apo !== null && (
                    <Row
                      k="apogee"
                      v={`${(outcome.apo / R).toFixed(2)} R  (h = ${fmtExp(outcome.apo - R, 3)} m)`}
                    />
                  )}
                  {outcome.vInf !== null && (
                    <Row
                      k="speed left at infinity"
                      v={`${fmtFixed(outcome.vInf / 1000, 2)} km s⁻¹`}
                      tone="text-amber-300"
                    />
                  )}
                  <div className="border-t border-slate-800 pt-2">
                    <Row
                      k="live r"
                      v={live.r > 0 ? `${(live.r / R).toFixed(2)} R` : "—"}
                    />
                    <Row k="live v" v={live.r > 0 ? `${fmtFixed(live.v / 1000, 2)} km s⁻¹` : "—"} />
                    <Row
                      k="live ½v² − GM/r"
                      v={live.r > 0 ? `${fmtExp(live.energy, 3)} J kg⁻¹` : "—"}
                      tone="text-emerald-400"
                    />
                  </div>
                </dl>
                <p className="text-[10px] leading-snug text-emerald-400/90">
                  The live energy never moves off its launch value — that constancy is the whole
                  escape argument.
                </p>
                <details>
                  <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">
                    ⓘ where √(2GM/R) comes from
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                    To just reach infinity, a mass m must arrive with zero speed and zero potential
                    energy. Total energy is conserved, so at the surface ½mv² + (−GMm/R) = 0, giving
                    ½mv² = GMm/R and v = √(2GM/R). The m cancels — a marble and a rocket need the
                    same speed. For m = {fmtExp(m, 2)} kg on {body.name} the kinetic energy required
                    is ½mv_esc² = {fmtExp(keNeeded, 3)} J, exactly the |U| = GMm/R you would have to
                    fill in.
                  </p>
                </details>
              </div>
            </Card>
          </div>
        </div>

        <Card className="mt-4">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-300">
              What this confirms
            </summary>
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-xs leading-relaxed text-slate-300 md:grid-cols-2">
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (g) — φ is work done per unit mass from infinity
                  </span>{" "}
                  — the zero plane in the well is infinity. Drag a ball from the rim to the surface
                  and the depth bar is the work per kilogram gravity has already done on it; the
                  work card turns that into joules for a real mass.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Why φ is always negative
                  </span>{" "}
                  — gravity only attracts, so bringing a mass in from infinity releases energy. The
                  well never rises above the zero plane and the φ curve never crosses its dashed
                  line: φ &lt; 0 everywhere, → 0 only as r → ∞.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (h) — φ = −GM/r</span> — every
                  planet button feeds real M and R into the same expression, and the φ readout is
                  −GM/r evaluated at the marker. Earth&apos;s surface value comes out −6.25 × 10⁷ J
                  kg⁻¹.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LOs (d)(e) — g = −dφ/dr</span> —
                  the tangent gradient from calculus and the same gradient from a finite difference
                  agree to seven or more significant figures at every r you drag to, and both equal
                  GM/r², the bar height on the lower graph.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">U = mφ = −GMm/r</span> — the mass
                  slider scales U and W in exact proportion while φ and g sit still, which is the
                  whole distinction between the field quantity and the energy of a particular body.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    W = mΔφ = GMm(1/r₁ − 1/r₂)
                  </span>{" "}
                  — the two routes print the same joules for any r₁, r₂, and W turns positive the
                  moment r₂ &gt; r₁: moving away from the planet always costs you energy.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    The φ maximum IS the neutral point
                  </span>{" "}
                  — in two-body mode the hump in φ and the zero of the net field sit on the same
                  green rail, found by two unrelated algorithms: a golden-section maximum of φ that
                  never touches a derivative, and a bisection on dφ/dx = −g. For Earth + Moon both
                  give 0.900188 d, matching d/(1 + √(M₂/M₁)), and φ there is −1.28 × 10⁶ J kg⁻¹ —
                  negative, so a maximum is not an escape point.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">mgh is a small-Δr shortcut</span> —
                  the work card prints mgΔr beside the exact GMm(1/r₁ − 1/r₂). From Earth&apos;s
                  surface, Δr = 100 m errs by +0.0016 %, Δr = 1000 km by +15.7 %, and r₂ = 2R by
                  exactly +100 %. Always an overestimate, because mgh keeps the surface g at every
                  height.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Escape velocity from energy conservation
                  </span>{" "}
                  — the integrator switches from bound to unbound exactly at 1.000 × √(2GM/R), and
                  the live ½v² − GM/r stays pinned at its launch value the whole flight. Earth gives
                  11.18 km s⁻¹, the Moon 2.37, Mars 5.03, Jupiter 60.2.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-sky-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Direction does not change the threshold
                  </span>{" "}
                  — the angle slider reshapes the path from radial to orbital but never moves the
                  escape point, because energy depends on speed alone. Below v_esc the outcome
                  splits into falls-back or orbits according to whether the perigee clears R.
                </span>
              </li>
            </ul>
            <p className="mt-3 text-[11px] leading-snug text-slate-500">
              Modelling notes: G = 6.67 × 10⁻¹¹ N m² kg⁻² and mean radii; the planet is a uniform
              sphere, so outside it behaves as a point mass at its centre. Inside the sphere the
              rendered well uses the exact uniform-sphere result φ = −GM(3R² − r²)/2R³ purely so it
              has a floor instead of an infinity — the graphs and every readout stay in the
              syllabus region r ≥ R.
            </p>
          </details>
        </Card>
      </div>
    </div>
  );
}
