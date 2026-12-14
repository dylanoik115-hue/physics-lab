"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import GravityScene, { type Display, type Mode, type SceneParams } from "./GravityScene";
import { AxisFieldGraph, GvsRGraph, NearSurfaceInset, type LabView } from "./FieldGraphs";
import {
  BODIES,
  BODY_ORDER,
  G,
  MOON_DISTANCE,
  R_MAX_R,
  SHELLS_RU,
  type BodyKey,
  equipStep,
  fmtDist,
  fmtSci,
  forceBetween,
  gAt,
  gSurface,
  nearSurfaceDrop,
  nearestShellRU,
  netAxialField,
  neutralPoint,
  neutralPointClosedForm,
  phiAt,
  twoMassLevels,
} from "./physics";

/* ────────── shared bits, matched to the other labs ────────── */

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className="font-mono text-xs text-indigo-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-indigo-400"
      />
      {hint && <p className="mt-1 text-[10px] leading-snug text-slate-500">{hint}</p>}
    </label>
  );
}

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

function Row({
  k,
  v,
  tone = "slate",
}: {
  k: string;
  v: string;
  tone?: "slate" | "indigo" | "emerald" | "pink";
}) {
  const color =
    tone === "indigo"
      ? "text-indigo-300"
      : tone === "emerald"
        ? "text-emerald-400"
        : tone === "pink"
          ? "text-pink-300"
          : "text-slate-200";
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-400">{k}</dt>
      <dd className={`font-mono text-sm ${color}`}>{v}</dd>
    </div>
  );
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
        on
          ? "border-indigo-400/60 bg-indigo-400/10 text-indigo-300"
          : "border-slate-700 text-slate-300 hover:bg-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

/** Arrow scale that makes the innermost field shell ≈ 0.5 world units long. */
function fitK(M: number, R: number): number {
  const g = gAt(M, R, 1.35 * R);
  return g > 0 ? 0.5 / g : 1;
}
/**
 * Same idea for the two-mass field. Normalised halfway between M₁ and the neutral
 * point — a probe that stays well away from zero even when the masses are equal.
 */
function fitK2(M1: number, R1: number, M2: number, R2: number, d: number): number {
  const n = neutralPoint(M1, M2, d, 90);
  const g = Math.abs(netAxialField(M1, R1, M2, R2, d, 0.5 * n.x));
  return g > 0 ? 0.42 / g : 1;
}

type Flash = { key: number; text: string };

const EARTH = BODIES.earth;
const MOON = BODIES.moon;

export default function GravityFieldLab() {
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<Mode>("single");
  const [display, setDisplay] = useState<Display>("vectors");
  const [bodyKey, setBodyKey] = useState<BodyKey>("earth");

  const [logM, setLogM] = useState(Math.log10(EARTH.M));
  const [logR, setLogR] = useState(Math.log10(EARTH.R));
  const [m, setM] = useState(1);
  const [arrowK, setArrowK] = useState(() => fitK(EARTH.M, EARTH.R));

  const [logM1, setLogM1] = useState(Math.log10(EARTH.M));
  const [logM2, setLogM2] = useState(Math.log10(MOON.M));
  const [d, setD] = useState(MOON_DISTANCE);
  const [arrowK2, setArrowK2] = useState(() =>
    fitK2(EARTH.M, EARTH.R, MOON.M, MOON.R, MOON_DISTANCE),
  );

  const [rU, setRU] = useState(2); // r / R, polled from the ref at 5 Hz
  const [theta, setTheta] = useState(0.35); // angle round the shell, same 5 Hz poll
  const [flash, setFlash] = useState<Flash | null>(null);

  const [equip, setEquip] = useState(false);
  const [slide, setSlide] = useState(false); // hold r while dragging → move along one shell
  const [shellU, setShellU] = useState(SHELLS_RU[3]); // the shell φ is measured against

  const M = useMemo(() => 10 ** logM, [logM]);
  const R = useMemo(() => 10 ** logR, [logR]);
  const M1 = useMemo(() => 10 ** logM1, [logM1]);
  const M2 = useMemo(() => 10 ** logM2, [logM2]);
  const R1 = EARTH.R;
  const R2 = MOON.R;

  // render-loop state: refs only, so dragging never re-renders the 3D scene
  const markerRef = useRef(2);
  const angleRef = useRef(0.35);
  const paramsRef = useRef<SceneParams>({
    M: EARTH.M,
    R: EARTH.R,
    m: 1,
    arrowK: fitK(EARTH.M, EARTH.R),
    M1: EARTH.M,
    R1: EARTH.R,
    M2: MOON.M,
    R2: MOON.R,
    d: MOON_DISTANCE,
    arrowK2: fitK2(EARTH.M, EARTH.R, MOON.M, MOON.R, MOON_DISTANCE),
  });
  const lockRef = useRef(false); // read by the drag handler, never re-renders it
  const equipRef = useRef(false); // read by the g–r canvas in its own loop
  const viewRef = useRef<LabView>({
    M: EARTH.M,
    R: EARTH.R,
    M1: EARTH.M,
    R1: EARTH.R,
    M2: MOON.M,
    R2: MOON.R,
    d: MOON_DISTANCE,
  });

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    paramsRef.current = { M, R, m, arrowK, M1, R1, M2, R2, d, arrowK2 };
    viewRef.current = { M, R, M1, R1, M2, R2, d };
  }, [M, R, m, arrowK, M1, R1, M2, R2, d, arrowK2]);

  useEffect(() => {
    lockRef.current = slide;
  }, [slide]);

  useEffect(() => {
    equipRef.current = equip;
  }, [equip]);

  // the one render-loop → React bridge, ~5 Hz
  useEffect(() => {
    const id = window.setInterval(() => {
      setRU(markerRef.current);
      setTheta(angleRef.current);
    }, 200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(id);
  }, [flash]);

  /* ── exact values, straight from the two laws ── */
  const r = rU * R;
  const g = gAt(M, R, r);
  const gs = gSurface(M, R);
  const F = m * g; // = GMm/r² outside the surface
  const FoverM = m > 0 ? F / m : 0; // must equal g — that IS the definition
  const drop100 = nearSurfaceDrop(M, R, 1e5) * 100;

  /* ── the equipotential check: φ depends on r and nothing else ── */
  const phiNow = phiAt(M, R, r);
  const phiShell = phiAt(M, R, shellU * R);
  const dPhi = phiNow - phiShell; // exactly 0 while r is held, whatever the angle
  const onShell = rU === shellU;
  const dPhiStep = equipStep(M, R);
  const thetaDeg = (((theta * 180) / Math.PI) % 360 + 360) % 360;

  const np = neutralPoint(M1, M2, d);
  const npClosed = neutralPointClosedForm(M1, M2, d);
  const gN1 = gAt(M1, R1, np.x);
  const gN2 = gAt(M2, R2, d - np.x);
  const netAtNP = Math.abs(netAxialField(M1, R1, M2, R2, d, np.x));
  const pairF = forceBetween(M1, M2, d);

  // contour levels are anchored on φ at the neutral point — the saddle of φ
  const twoLv = twoMassLevels(M1, R1, M2, R2, d);
  const twoPhi1 = phiAt(M1, R1, np.x);
  const twoPhi2 = phiAt(M2, R2, d - np.x);

  const applyPreset = (k: BodyKey) => {
    const b = BODIES[k];
    setBodyKey(k);
    setLogM(Math.log10(b.M));
    setLogR(Math.log10(b.R));
    setArrowK(fitK(b.M, b.R));
    setFlash({
      key: Date.now(),
      text: `${b.name}: gₛ = GM/R² = ${fmtSci(gSurface(b.M, b.R))} N kg⁻¹ — computed, not looked up.`,
    });
  };

  const doubleR = () => {
    const before = markerRef.current;
    const after = Math.min(R_MAX_R, before * 2);
    const g1 = gAt(M, R, before * R);
    const g2 = gAt(M, R, after * R);
    markerRef.current = after;
    setRU(after);
    setFlash({
      key: Date.now(),
      text:
        after / before < 1.99
          ? `Hit the edge of the plot at ${R_MAX_R}R — drag r back in first.`
          : `r ×2 → g ÷${(g1 / g2).toFixed(2)} · ${fmtSci(g1)} → ${fmtSci(g2)} N kg⁻¹. F ÷${(g1 / g2).toFixed(2)} too, because F = mg.`,
    });
  };

  const doubleM = () => {
    const next = Math.min(30.5, logM + Math.log10(2));
    const before = gAt(M, R, r);
    const after = gAt(10 ** next, R, r);
    setLogM(next);
    setFlash({
      key: Date.now(),
      text: `M ×2 → g ×${(after / before).toFixed(2)} at the same r — every arrow doubles. g ∝ M, 1/r².`,
    });
  };

  const refit = () => {
    setArrowK(fitK(M, R));
    setArrowK2(fitK2(M1, R1, M2, R2, d));
  };

  const enterTwo = () => {
    setMode("two");
    setArrowK2(fitK2(M1, R1, M2, R2, d));
  };

  const snapToShell = () => {
    const s = nearestShellRU(markerRef.current);
    markerRef.current = s;
    setRU(s);
    setShellU(s);
    setSlide(true);
    setFlash({
      key: Date.now(),
      text: `On the φ = ${fmtSci(phiAt(M, R, s * R))} J kg⁻¹ shell, r held. Drag the pink mass round it — φ cannot move, so W = mΔφ = 0.`,
    });
  };

  const toggleEquip = () => {
    const next = !equip;
    setEquip(next);
    // land on a shell straight away, so the Δφ = 0 check reads properly from the start
    if (next) snapToShell();
    else setSlide(false);
  };

  const body = BODIES[bodyKey];

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Gravitational Field &amp; Force Lab
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            H2 Physics · Gravitation — g = F/m, F = Gm₁m₂/r², and the inverse square you can watch
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ───────── left: scene + graphs ───────── */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="h-[380px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 sm:h-[440px] lg:h-[480px]">
              {mounted && (
                <GravityScene
                  mode={mode}
                  display={display}
                  equip={equip}
                  planetColor={body.color}
                  planetEmissive={body.emissive}
                  planetName={body.name}
                  params={paramsRef}
                  marker={markerRef}
                  angle={angleRef}
                  lockR={lockRef}
                />
              )}
            </div>

            {mode === "single" ? (
              <Card title={`g against r · gₛ = ${fmtSci(gs)} N kg⁻¹ at r = R`}>
                <GvsRGraph view={viewRef} marker={markerRef} height="h-52" shells={equipRef} />
                <p className="mt-1 text-[10px] text-slate-500">
                  Drag anywhere on the graph — or drag the pink mass in the scene.
                </p>
                <div className="mt-3 border-t border-slate-800 pt-3">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                    Zoom: the first 100 km above the surface
                  </p>
                  <NearSurfaceInset view={viewRef} height="h-28" />
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                    <p className="mt-1 text-[10px] leading-snug text-slate-500">
                      Same vertical scale as the graph above, so nothing is exaggerated. Over the
                      whole 100 km g changes by {drop100.toFixed(2)} % — that is why{" "}
                      <span className="text-slate-300">g ≈ constant near the surface</span>, and why
                      the same number doubles as the acceleration of free fall. Zoom far enough out
                      and the same curve is the 1/r² fall.
                    </p>
                  </details>
                </div>
              </Card>
            ) : (
              <Card title="Net field along the line joining the two masses">
                <AxisFieldGraph view={viewRef} height="h-56" />
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    Fields are vectors, so they add: the curve is −GM₁/x² + GM₂/(d−x)². It runs off
                    the top and bottom of the box near each centre (clipped), and crosses zero once.
                    That crossing is the neutral point, found here by bisection on the same
                    expression — no formula substituted in.
                  </p>
                </details>
              </Card>
            )}
          </div>

          {/* ───────── right: controls ───────── */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> press r ×2 — watch g fall to a quarter.
            </div>

            <Card title="Mode">
              <div className="grid grid-cols-2 gap-1.5">
                <Toggle on={mode === "single"} onClick={() => setMode("single")}>
                  One planet
                </Toggle>
                <Toggle on={mode === "two"} onClick={enterTwo}>
                  Two masses
                </Toggle>
              </div>
              {mode === "single" && (
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <Toggle on={display === "vectors"} onClick={() => setDisplay("vectors")}>
                    Field vectors
                  </Toggle>
                  <Toggle on={display === "lines"} onClick={() => setDisplay("lines")}>
                    Field lines
                  </Toggle>
                </div>
              )}
              <div className="mt-3 grid grid-cols-1">
                <Toggle on={equip} onClick={toggleEquip}>
                  Equipotential shells
                </Toggle>
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                {equip
                  ? "Equal Δφ per shell, so spacing goes as 1/g — crowded where the field is strong."
                  : mode === "single"
                    ? display === "vectors"
                      ? "Arrow length ∝ g at that point. Thickness is cosmetic."
                      : "Lines spread apart with distance — same weakening, drawn as spacing."
                    : "Arrows are capped close to each body — the real field there is off the scale."}
              </p>
            </Card>

            {mode === "single" ? (
              <>
                <Card title="Preset">
                  <div className="grid grid-cols-2 gap-1.5">
                    {BODY_ORDER.map((k) => (
                      <Toggle key={k} on={bodyKey === k} onClick={() => applyPreset(k)}>
                        {BODIES[k].name}
                      </Toggle>
                    ))}
                  </div>
                </Card>

                <Card title="Controls">
                  <div className="space-y-4">
                    <Slider
                      label="Planet mass M"
                      value={logM}
                      min={21.5}
                      max={30.5}
                      step={0.005}
                      display={`${fmtSci(M)} kg`}
                      onChange={(v) => setLogM(v)}
                    />
                    <Slider
                      label="Planet radius R"
                      value={logR}
                      min={5.8}
                      max={9.2}
                      step={0.005}
                      display={fmtDist(R)}
                      hint="Same M, bigger R → weaker surface field."
                      onChange={(v) => setLogR(v)}
                    />
                    <Slider
                      label="Test mass m"
                      value={m}
                      min={1}
                      max={500}
                      step={1}
                      display={`${m} kg`}
                      hint="Changes F. Never changes g."
                      onChange={setM}
                    />
                    <Slider
                      label="Distance r"
                      value={rU}
                      min={0.05}
                      max={R_MAX_R}
                      step={0.01}
                      display={`${rU.toFixed(2)} R = ${fmtDist(r)}`}
                      onChange={(v) => {
                        markerRef.current = v;
                        setRU(v);
                      }}
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={doubleR}
                        className="rounded-md border border-indigo-400/50 bg-indigo-400/10 px-2 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-400/20"
                      >
                        r ×2
                      </button>
                      <button
                        onClick={doubleM}
                        className="rounded-md border border-indigo-400/50 bg-indigo-400/10 px-2 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-400/20"
                      >
                        M ×2
                      </button>
                      <button
                        onClick={refit}
                        className="rounded-md border border-slate-700 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                      >
                        Refit
                      </button>
                    </div>
                    {flash && (
                      <p
                        key={flash.key}
                        className="rounded-md border border-indigo-400/40 bg-indigo-400/10 p-2 text-[11px] leading-snug text-indigo-200"
                      >
                        {flash.text}
                      </p>
                    )}
                  </div>
                </Card>

                <Card title="At the test mass">
                  <dl className="space-y-2">
                    <Row k="r" v={`${rU.toFixed(2)} R = ${fmtDist(r)}`} />
                    <Row k="F = GMm/r² (N)" v={fmtSci(F)} tone="pink" />
                    <Row k="F / m (N kg⁻¹)" v={fmtSci(FoverM)} tone="emerald" />
                    <Row k="g = GM/r² (N kg⁻¹)" v={fmtSci(g)} tone="emerald" />
                    <Row k="g / gₛ" v={g > 0 ? (g / gs).toFixed(4) : "—"} tone="indigo" />
                    <Row k="(R/r)²" v={rU >= 1 ? (1 / (rU * rU)).toFixed(4) : "—"} tone="indigo" />
                  </dl>
                  <p className="mt-2 text-[10px] leading-snug text-slate-500">
                    Rows 2 and 3 never disagree — that equality is the definition of field strength.
                  </p>
                </Card>

                {equip && (
                  <Card title="Equipotential check">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={snapToShell}
                        className="rounded-md border border-cyan-400/50 bg-cyan-400/10 px-2 py-1.5 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-400/20"
                      >
                        Snap to shell
                      </button>
                      <Toggle on={slide} onClick={() => setSlide(!slide)}>
                        {slide ? "r held ✓" : "Hold r"}
                      </Toggle>
                    </div>
                    <dl className="mt-3 space-y-2">
                      <Row k="shell φ (J kg⁻¹)" v={fmtSci(phiShell, 4)} tone="indigo" />
                      <Row k="φ at the mass" v={fmtSci(phiNow, 4)} tone="indigo" />
                      <Row
                        k="Δφ (J kg⁻¹)"
                        v={onShell ? "0 — exactly" : fmtSci(dPhi, 3)}
                        tone={onShell ? "emerald" : "pink"}
                      />
                      <Row
                        k="W = mΔφ (J)"
                        v={onShell ? "0 — no work" : fmtSci(m * dPhi, 3)}
                        tone={onShell ? "emerald" : "pink"}
                      />
                      <Row k="θ round the shell" v={`${thetaDeg.toFixed(0)}°`} />
                      <Row
                        k="r"
                        v={`${rU.toFixed(3)} R`}
                        tone={onShell ? "emerald" : "slate"}
                      />
                    </dl>
                    <ul className="mt-3 space-y-1 text-[10px] leading-snug text-slate-400">
                      <li>
                        <span className="font-mono text-cyan-300">⟂</span> field lines cut every
                        shell at 90°
                      </li>
                      <li>
                        <span className="font-mono text-cyan-300">W = 0</span> along a shell — φ
                        never changes
                      </li>
                      <li>
                        <span className="font-mono text-cyan-300">Δr ∝ 1/g</span> equal Δφ ⇒ shells
                        bunch near the mass
                      </li>
                    </ul>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[10px] text-slate-500">
                        ⓘ the ladder
                      </summary>
                      <table className="mt-1 w-full font-mono text-[10px] text-slate-400">
                        <thead className="text-slate-500">
                          <tr>
                            <th className="text-left font-normal">r/R</th>
                            <th className="text-right font-normal">φ</th>
                            <th className="text-right font-normal">Δφ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {SHELLS_RU.map((s, i) => (
                            <tr key={i}>
                              <td className={rU === s ? "text-cyan-300" : ""}>{s.toFixed(3)}</td>
                              <td className="text-right">{fmtSci(phiAt(M, R, s * R))}</td>
                              <td className="text-right text-cyan-300">{fmtSci(dPhiStep)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="mt-1 text-[10px] leading-snug text-slate-500">
                        Same Δφ on every row; r jumps by 0.15R at the bottom and 2R at the top. The
                        surface itself is an equipotential too. Inside the planet φ follows
                        −GM(3R² − r²)/2R³, so the readouts stay exact if you drag the mass in.
                      </p>
                    </details>
                  </Card>
                )}

                <Card title="At the surface">
                  <dl className="space-y-2">
                    <Row k="gₛ = GM/R² (N kg⁻¹)" v={fmtSci(gs)} tone="indigo" />
                    <Row k="free-fall accel. (m s⁻²)" v={fmtSci(gs)} tone="emerald" />
                    <Row k="weight of m (N)" v={fmtSci(m * gs)} />
                    <Row k="Δg over first 100 km" v={`${drop100.toFixed(2)} %`} tone="emerald" />
                  </dl>
                </Card>
              </>
            ) : (
              <>
                <Card title="Two masses">
                  <div className="space-y-4">
                    <Slider
                      label="Mass M₁ (Earth)"
                      value={logM1}
                      min={21.5}
                      max={30.5}
                      step={0.005}
                      display={`${fmtSci(M1)} kg`}
                      onChange={setLogM1}
                    />
                    <Slider
                      label="Mass M₂ (Moon)"
                      value={logM2}
                      min={21.5}
                      max={30.5}
                      step={0.005}
                      display={`${fmtSci(M2)} kg`}
                      hint="Raise M₂ — the neutral point slides towards M₁."
                      onChange={setLogM2}
                    />
                    <Slider
                      label="Separation d"
                      value={d}
                      min={5e7}
                      max={1.2e9}
                      step={1e6}
                      display={fmtDist(d)}
                      onChange={setD}
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          setLogM1(Math.log10(EARTH.M));
                          setLogM2(Math.log10(MOON.M));
                          setD(MOON_DISTANCE);
                          setArrowK2(fitK2(EARTH.M, R1, MOON.M, R2, MOON_DISTANCE));
                        }}
                        className="rounded-md border border-indigo-400/50 bg-indigo-400/10 px-2 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-400/20"
                      >
                        Real Earth–Moon
                      </button>
                      <button
                        onClick={refit}
                        className="rounded-md border border-slate-700 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                      >
                        Refit arrows
                      </button>
                    </div>
                  </div>
                </Card>

                <Card title="Neutral point — solved by bisection">
                  <dl className="space-y-2">
                    <Row k="x from M₁ (m)" v={fmtSci(np.x, 4)} tone="emerald" />
                    <Row k="x / d" v={(np.x / d).toFixed(4)} tone="emerald" />
                    <Row k="d / (1 + √(M₂/M₁))" v={fmtSci(npClosed, 4)} tone="indigo" />
                    <Row k="g from M₁ there" v={`${fmtSci(gN1)} N kg⁻¹`} />
                    <Row k="g from M₂ there" v={`${fmtSci(gN2)} N kg⁻¹`} />
                    <Row k="| net g | there" v={`${fmtSci(netAtNP, 2)} N kg⁻¹`} tone="emerald" />
                    <Row k="bisection steps" v={`${np.iters}`} />
                  </dl>
                  <p className="mt-2 text-[10px] leading-snug text-slate-500">
                    The two g values are equal and opposite, so they cancel. The closed form is only
                    shown to check the numerical answer.
                  </p>
                </Card>

                {equip && (
                  <Card title="Equipotentials — two masses">
                    <dl className="space-y-2">
                      <Row
                        k="φ at the neutral point"
                        v={fmtSci(twoLv.phiSaddle, 4)}
                        tone="emerald"
                      />
                      <Row k="Δφ between contours" v={fmtSci(twoLv.step, 3)} tone="indigo" />
                      <Row k="contours drawn" v={`${twoLv.levels.length}`} />
                      <Row k="φ from M₁ / from M₂ there" v={`${fmtSci(twoPhi1, 2)} / ${fmtSci(twoPhi2, 2)}`} />
                    </dl>
                    <ul className="mt-3 space-y-1 text-[10px] leading-snug text-slate-400">
                      <li>
                        <span className="font-mono text-cyan-300">✕</span> two contours never cross
                        — one point has one φ
                      </li>
                      <li>
                        <span className="font-mono text-cyan-300">⌣</span> they pinch at the neutral
                        point, then close round each body
                      </li>
                      <li>
                        <span className="font-mono text-cyan-300">≠ 0</span> net g cancels there, φ
                        does not — both terms are negative
                      </li>
                    </ul>
                  </Card>
                )}

                <Card title="Pull between them">
                  <dl className="space-y-2">
                    <Row k="F = GM₁M₂/d² (N)" v={fmtSci(pairF)} tone="pink" />
                    <Row k="on M₁ / on M₂" v="equal and opposite" />
                    <Row k="a of M₁ = F/M₁ (m s⁻²)" v={fmtSci(pairF / M1)} />
                    <Row k="a of M₂ = F/M₂ (m s⁻²)" v={fmtSci(pairF / M2)} />
                  </dl>
                  <p className="mt-2 text-[10px] leading-snug text-slate-500">
                    Same force, different accelerations — the lighter body is thrown about more.
                  </p>
                </Card>
              </>
            )}

            <Card title="Constants used">
              <dl className="space-y-2">
                <Row k="G (N m² kg⁻²)" v={fmtSci(G, 4)} />
                <Row
                  k={mode === "single" ? "M (kg)" : "M₁, M₂ (kg)"}
                  v={mode === "single" ? fmtSci(M, 4) : `${fmtSci(M1, 3)} · ${fmtSci(M2, 3)}`}
                />
                <Row k={mode === "single" ? "R (m)" : "d (m)"} v={mode === "single" ? fmtSci(R, 4) : fmtSci(d, 4)} />
              </dl>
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
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (a) — field strength</span> is
                  the force per unit mass at a point: the <span className="font-mono">F/m</span> row
                  and the <span className="font-mono">g</span> row stay identical however you drag
                  the test mass slider. m is only in the force, never in the field.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (c) — Newton&rsquo;s law</span>{" "}
                  F = Gm₁m₂/r²: the F readout is that product, and two-mass mode gives the real
                  Earth–Moon pull of about 1.98×10²⁰ N straight from the data-booklet constants.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (d) &amp; (e) — g = GM/r²</span>{" "}
                  is not a separate law: divide F = GMm/r² by m and m cancels. The whole outer curve
                  is that one equation plotted.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Inverse square</span> — press r ×2
                  and the printed ratio is 4.00 every time, at any M, any R, any preset. Same reason
                  the field arrows shrink to a quarter one shell out.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (f) — g is constant near the surface
                  </span>{" "}
                  and equals the acceleration of free fall: the zoomed inset drops only{" "}
                  {Math.abs(drop100).toFixed(2)} % over 100 km on the current body, on the same
                  vertical scale as the full graph.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (b) — the electric-field analogy
                  </span>{" "}
                  — E = F/Q mirrors g = F/m and both fall as 1/r², but every arrow here points
                  inward: gravity is only ever attractive, so there is no repulsive case to draw.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Equipotentials</span> — the shells
                  are drawn at equal steps of φ, radii recovered by inverting φ = −GM/r, so their
                  spacing is 1/g: {SHELLS_RU[0].toFixed(3)}R to {SHELLS_RU[1].toFixed(3)}R at the
                  bottom of the ladder, but 3R to 5R at the top, for the same{" "}
                  {fmtSci(dPhiStep, 3)} J kg⁻¹ each time. Field lines cut them at 90°, and moving
                  along one does no work because Δφ = 0 — hold r, drag the mass round, and the Δφ
                  readout stays at exactly zero while θ sweeps. In two-mass mode the contours warp
                  towards each other and pinch at the neutral point, but never cross: one point can
                  only have one potential.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Notes: the g–r graph</span> — inside
                  a uniform body only the enclosed mass pulls, so g = GMr/R³ rises linearly; outside
                  it falls as 1/r². The maximum sits exactly at the surface, which is the shape
                  examiners ask you to sketch.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-indigo-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Tutorial: the neutral point</span> —
                  fields are vectors and add. Bisection on GM₁/x² − GM₂/(d−x)² lands on the same
                  answer as x = d/(1+√(M₂/M₁)); the two contributions there cancel to the last digit
                  double precision can hold, which the residual readout shows live.
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
