"use client";

import { useEffect, useRef, useState } from "react";
import {
  AIRY_FACTOR,
  APERTURES,
  GAP_MAX,
  GAP_MIN,
  LAMBDA_W_MAX,
  LAMBDA_W_MIN,
  RAD_TO_ARCSEC,
  RAD_TO_DEG,
  firstMinAngle,
  measureDip,
  measureFirstMinSin,
  resolveVerdict,
  secondaryMaxRatio,
  spreadVerdict,
  type Aperture,
} from "./physics";
import RippleTank, { type TankView } from "./RippleTank";
import SinglePattern, { type SlitView } from "./SinglePattern";
import ResolveGraph, { type ResolveView } from "./ResolveGraph";
import StarImages from "./StarImages";
import { Card, More, Row, Slider, StationHead, VerdictChip } from "./ui";

const B_MIN = 0.5; // µm
const B_MAX = 12; // µm
const SWEEP_MS = 3200;

export default function DiffractionLab() {
  // ── Station 1: ripple tank (water waves, millimetres) ──────────────
  const [lamW, setLamW] = useState(14);
  const [gap, setGap] = useState(70);
  const [tankPaused, setTankPaused] = useState(false);

  // ── Stations 2 + 3: light. λ in nm, b in µm — the same slit both times ──
  const [lamNm, setLamNm] = useState(550);
  const [bUm, setBUm] = useState(5);
  const [sinAxis, setSinAxis] = useState(false);
  const [sepRatio, setSepRatio] = useState(1);
  const [ap, setAp] = useState<Aperture>("slit");

  const tankRef = useRef<TankView>({ b: 70, lambda: 14, paused: false });
  const slitRef = useRef<SlitView>({ b: 5, lambda: 0.55, sinAxis: false });
  const resolveRef = useRef<ResolveView>({
    b: 5,
    lambda: 0.55,
    sep: 0.11,
    theta1: 0.11,
    ap: "slit",
  });

  const sweepingRef = useRef(false);
  const sweepRaf = useRef(0);

  // µm everywhere for the light stations, so b and λ share one unit
  const lamUm = lamNm / 1000;
  const sMinFormula = lamUm / bUm; // sinθ₁ = λ/b
  const hasMin = sMinFormula <= 1;
  const theta1Slit = hasMin ? Math.asin(sMinFormula) : null;
  const sMeasured = measureFirstMinSin(bUm, lamUm);

  const apInfo = APERTURES[ap];
  const thetaRes = firstMinAngle(ap, bUm, lamUm); // exact, for drawing
  const thetaMinFormula = (apInfo.factor * lamUm) / bUm; // syllabus small-angle value, rad
  // beyond θ_min ≈ 0.5 rad the axis (±3 θ_min) would run past the horizon — refuse to draw it
  const resolveOk = thetaRes !== null && thetaRes <= 0.5;
  const bNeeded = (apInfo.factor * lamUm) / Math.sin(0.5);
  const sep = resolveOk && thetaRes !== null ? sepRatio * thetaRes : 0;
  const verdict = resolveVerdict(sepRatio);
  const dip =
    resolveOk && thetaRes !== null
      ? measureDip(ap, bUm, lamUm, sep, thetaRes)
      : { peak: 0, dip: 0, contrast: 0 };

  const tankRatio = gap / lamW;
  const tankVerdict = spreadVerdict(tankRatio);
  const tankSin = lamW / gap;
  const tankTheta = tankSin <= 1 ? Math.asin(tankSin) : null;

  // eye at full aperture — the same criterion, in numbers a person can check
  const eyeTheta = (AIRY_FACTOR * 550e-9) / 2e-3;

  useEffect(() => {
    tankRef.current = { b: gap, lambda: lamW, paused: tankPaused };
  }, [gap, lamW, tankPaused]);

  useEffect(() => {
    if (sweepingRef.current) return;
    slitRef.current = { b: bUm, lambda: lamUm, sinAxis };
  }, [bUm, lamUm, sinAxis]);

  useEffect(() => {
    if (sweepingRef.current) return;
    resolveRef.current = {
      b: bUm,
      lambda: lamUm,
      sep,
      theta1: thetaRes ?? Math.PI / 2,
      ap,
    };
  }, [bUm, lamUm, sep, thetaRes, ap]);

  useEffect(() => () => cancelAnimationFrame(sweepRaf.current), []);

  /** Sweep b downwards: the pattern visibly spreads while λ never moves. */
  const sweepB = () => {
    cancelAnimationFrame(sweepRaf.current);
    sweepingRef.current = true;
    const from = B_MAX;
    const to = 1;
    const t0 = performance.now();
    let lastPush = 0;
    setBUm(from);
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / SWEEP_MS);
      const val = from + (to - from) * u;
      const th = firstMinAngle(ap, val, lamUm) ?? Math.PI / 2;
      slitRef.current = { b: val, lambda: lamUm, sinAxis };
      resolveRef.current = { b: val, lambda: lamUm, sep: sepRatio * th, theta1: th, ap };
      if (now - lastPush > 180) {
        lastPush = now;
        setBUm(val); // ~5 Hz React readout — the canvases run at 60
      }
      if (u < 1) sweepRaf.current = requestAnimationFrame(step);
      else {
        sweepingRef.current = false;
        setBUm(val);
      }
    };
    sweepRaf.current = requestAnimationFrame(step);
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Diffraction &amp; Resolving Power Lab
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            H2 Physics · Superposition — one gap, one slit, one resolution limit: all of them λ/b
          </p>
        </header>

        {/* ══════════════ STATION 1 ══════════════ */}
        <section className="mb-8">
          <StationHead
            n={1}
            title="Ripple tank — wide gap vs narrow gap"
            sub="Huygens sum over the gap, computed live"
          />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40">
              <RippleTank view={tankRef} />
            </div>

            <div className="flex flex-col gap-4">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <b>Try first:</b> drag gap b down until b ≈ λ.
              </div>

              <Card title="Tank controls">
                <div className="space-y-4">
                  <Slider
                    label="Gap width b"
                    value={gap}
                    min={GAP_MIN}
                    max={GAP_MAX}
                    step={1}
                    display={`${gap.toFixed(0)} mm`}
                    onChange={setGap}
                  />
                  <Slider
                    label="Wavelength λ"
                    value={lamW}
                    min={LAMBDA_W_MIN}
                    max={LAMBDA_W_MAX}
                    step={1}
                    display={`${lamW.toFixed(0)} mm`}
                    hint="Wave speed is fixed, so changing λ changes f — as in a real tank."
                    onChange={setLamW}
                  />
                  <button
                    onClick={() => setTankPaused((p) => !p)}
                    className="w-full rounded-md border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                  >
                    {tankPaused ? "Resume waves" : "Freeze wavefronts"}
                  </button>
                </div>
              </Card>

              <Card title="Readout">
                <dl className="space-y-2">
                  <Row k="b / λ" v={tankRatio.toFixed(2)} tone="violet" />
                  <Row k="sin θ₁ = λ / b" v={tankSin <= 1 ? tankSin.toFixed(3) : "> 1"} />
                  <Row
                    k="θ₁ (edge of central beam)"
                    v={tankTheta === null ? "none" : `${(tankTheta * RAD_TO_DEG).toFixed(1)}°`}
                    tone="amber"
                  />
                </dl>
                <div className="mt-3">
                  <VerdictChip verdict={tankVerdict} />
                </div>
                <More>
                  Brightness is auto-scaled so the shape, not the transmitted power, is what you
                  compare. A narrow gap really does pass less energy — it just spreads what it passes
                  through every direction.
                </More>
              </Card>
            </div>
          </div>
        </section>

        {/* ══════════════ STATION 2 ══════════════ */}
        <section className="mb-8">
          <StationHead
            n={2}
            title="Single slit — where the first minimum lands"
            sub="I = I₀ sinc²(π b sinθ / λ), sampled per pixel"
          />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 px-1 py-2">
              <SinglePattern view={slitRef} />
            </div>

            <div className="flex flex-col gap-4">
              <Card title="Slit controls">
                <div className="space-y-4">
                  <Slider
                    label="Slit width b"
                    value={bUm}
                    min={B_MIN}
                    max={B_MAX}
                    step={0.1}
                    display={`${bUm.toFixed(1)} µm`}
                    hint="Narrower slit → wider pattern. Shared with Station 3."
                    onChange={(v) => {
                      sweepingRef.current = false;
                      cancelAnimationFrame(sweepRaf.current);
                      setBUm(v);
                    }}
                  />
                  <Slider
                    label="Wavelength λ"
                    value={lamNm}
                    min={380}
                    max={750}
                    step={5}
                    display={`${lamNm} nm`}
                    onChange={setLamNm}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={sweepB}
                      className="rounded-md border border-violet-400/50 bg-violet-400/10 px-2 py-1.5 text-xs font-medium text-violet-300 transition-colors hover:bg-violet-400/20"
                    >
                      Sweep b ↓
                    </button>
                    <button
                      onClick={() => setSinAxis((s) => !s)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                        sinAxis
                          ? "border-violet-400/60 bg-violet-400/10 text-violet-300"
                          : "border-slate-700 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      x-axis: {sinAxis ? "sin θ" : "θ"}
                    </button>
                  </div>
                </div>
              </Card>

              <Card title="First minimum: formula vs curve">
                <dl className="space-y-2">
                  <Row k="λ / b" v={sMinFormula.toFixed(4)} tone="violet" />
                  <Row
                    k="sin θ₁ measured off curve"
                    v={sMeasured === null ? "no minimum" : sMeasured.toFixed(4)}
                    tone="emerald"
                  />
                  <Row
                    k="θ₁"
                    v={theta1Slit === null ? "none" : `${(theta1Slit * RAD_TO_DEG).toFixed(2)}°`}
                    tone="amber"
                  />
                  <Row
                    k="central max width 2θ₁"
                    v={theta1Slit === null ? "all angles" : `${(2 * theta1Slit * RAD_TO_DEG).toFixed(2)}°`}
                    tone="amber"
                  />
                  <Row k="1st secondary max" v={`${(secondaryMaxRatio(1) * 100).toFixed(2)} % of I₀`} />
                </dl>
                <p className="mt-2 text-[10px] leading-snug text-emerald-400/90">
                  Top two rows agree to 4 dp — sinθ = λ/b is not an approximation here, it is where
                  sinc² first hits zero.
                </p>
                <More>
                  Minima sit at sinθ = nλ/b, so on the sinθ axis they are exactly evenly spaced:
                  every maximum after the first is λ/b wide, while the central one spans −λ/b to
                  +λ/b — twice as wide. Flip the axis toggle to see the even spacing.
                </More>
              </Card>
            </div>
          </div>
        </section>

        {/* ══════════════ STATION 3 ══════════════ */}
        <section className="mb-8">
          <StationHead
            n={3}
            title="Rayleigh criterion — two stars, one aperture"
            sub="Individual patterns plus their sum, θ measured in units of θ_min"
          />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 px-1 py-2">
                {resolveOk ? (
                  <ResolveGraph view={resolveRef} />
                ) : (
                  <p className="p-6 text-sm leading-relaxed text-amber-300">
                    θ_min is past 29° at this aperture — the two sources would sit beyond the
                    horizon and the small-angle picture breaks down. Widen b past{" "}
                    <span className="font-mono">{bNeeded.toFixed(1)} µm</span>.
                  </p>
                )}
              </div>
              {resolveOk && <StarImages view={resolveRef} />}
            </div>

            <div className="flex flex-col gap-4">
              <Card title="Aperture + separation">
                <div className="mb-3 grid grid-cols-2 gap-1.5">
                  {(Object.keys(APERTURES) as Aperture[]).map((a) => (
                    <button
                      key={a}
                      onClick={() => setAp(a)}
                      className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                        ap === a
                          ? "border-violet-400/60 bg-violet-400/10 text-violet-300"
                          : "border-slate-700 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      {APERTURES[a].name}
                    </button>
                  ))}
                </div>
                <div className="space-y-4">
                  <Slider
                    label="Angular separation θ"
                    value={sepRatio}
                    min={0.2}
                    max={3}
                    step={0.01}
                    display={`${sepRatio.toFixed(2)} × θ_min`}
                    hint="Cross 1.00 slowly — that crossing is the Rayleigh criterion."
                    onChange={setSepRatio}
                  />
                  <Slider
                    label="Aperture b"
                    value={bUm}
                    min={B_MIN}
                    max={B_MAX}
                    step={0.1}
                    display={`${bUm.toFixed(1)} µm`}
                    hint="Same b as Station 2 — its first minimum is this resolution limit."
                    onChange={(v) => {
                      sweepingRef.current = false;
                      cancelAnimationFrame(sweepRaf.current);
                      setBUm(v);
                    }}
                  />
                  <button
                    onClick={() => setSepRatio(1)}
                    className="w-full rounded-md border border-amber-400/50 bg-amber-400/10 px-2 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-400/20"
                  >
                    Snap to just resolved
                  </button>
                </div>
              </Card>

              <Card title="Resolving power">
                <div className="mb-3">
                  <VerdictChip verdict={verdict} />
                </div>
                <dl className="space-y-2">
                  <Row k={apInfo.formula} v={`${(thetaMinFormula * 1e6).toFixed(1)} µrad`} tone="violet" />
                  <Row k="θ_min in degrees" v={`${(thetaMinFormula * RAD_TO_DEG).toFixed(3)}°`} />
                  <Row
                    k="θ_min in arcseconds"
                    v={`${(thetaMinFormula * RAD_TO_ARCSEC).toFixed(1)}″`}
                    tone="sky"
                  />
                  <Row
                    k="θ actual"
                    v={resolveOk ? `${(sep * RAD_TO_ARCSEC).toFixed(1)}″` : "—"}
                    tone={sepRatio >= 1 ? "emerald" : "amber"}
                  />
                  <Row
                    k="measured dip below peaks"
                    v={resolveOk ? `${(dip.contrast * 100).toFixed(1)} %` : "—"}
                    tone="emerald"
                  />
                </dl>
                <p className="mt-2 text-[10px] leading-snug text-slate-500">
                  Same rule, real numbers: a 2 mm eye pupil at 550 nm gives θ_min ={" "}
                  {(eyeTheta * RAD_TO_ARCSEC / 60).toFixed(2)}′ ({(eyeTheta * 1e6).toFixed(0)} µrad).
                </p>
                <More>{apInfo.note}</More>
              </Card>
            </div>
          </div>
        </section>

        <Card>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-300">
              What this confirms
            </summary>
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-xs leading-relaxed text-slate-300 md:grid-cols-2">
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (e) — meaning of diffraction</span>
                  : Station 1 shows waves bending into the geometric shadow after a gap. Freeze the
                  wavefronts and the curled edges stay put.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (f) — ripple tank, wide gap and narrow gap
                  </span>
                  : b/λ ≥ 4 gives an almost straight beam with slight edge-curl; b/λ → 1 gives
                  semicircular wavefronts. Same tank, same λ, only b changed.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Notes: &ldquo;diffraction is pronounced when λ ≈ b&rdquo;
                  </span>{" "}
                  — the verdict chip flips at that ratio, and the θ₁ rays on the tank swing out to
                  match.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (j) — sinθ = λ/b</span>: the
                  minimum measured off the computed sinc² curve equals λ/b to 4 decimal places at
                  every b and λ. The formula is not fitted to the graph; the graph lands on it.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">Central maximum is 2λ/b wide</span>:
                  marked on both sides at ±λ/b, with the next maxima only λ/b wide. Switch the axis
                  to sinθ and the minima become evenly spaced.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (k) — Rayleigh criterion θ ≈ λ/b
                  </span>
                  : at θ = 1.00 θ_min the dashed &ldquo;1st min of S₁&rdquo; line sits exactly on the
                  peak of S₂ — that is the criterion, drawn. The dip measures ≈ 19 % for a slit,
                  ≈ 26 % for a circular aperture.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Circular apertures carry the 1.22
                  </span>
                  : toggling to a circular aperture uses the real Airy function (first zero of J₁ at
                  3.8317), giving θ_min = 1.22 λ/b — the version used for eyes and telescopes.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-violet-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Resolving power improves with wider b or shorter λ
                  </span>
                  : Station 3 shares its b with Station 2, so widening the slit shrinks both the
                  diffraction pattern and θ_min together.
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
