"use client";

import { useEffect, useRef, useState } from "react";
import EnergyScene from "./EnergyScene";
import { Card, Row, SignedBar, Slider } from "./ui";
import { drawEnergyT, drawEnergyX, fmtSig } from "./graphs";
import {
  DEFAULTS,
  G,
  LIMITS,
  SNAPS,
  WINDOW,
  createRuntime,
  derive,
  type Mode,
  type Params,
  type Runtime,
} from "./physics";

type Flash = { key: number; text: string };

const BTN =
  "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-transparent disabled:text-slate-600";
const BTN_ON = "border-emerald-400/60 bg-emerald-400/10 text-emerald-300";
const BTN_OFF = "border-slate-700 text-slate-300 hover:bg-slate-800";

export default function ShmEnergyLab() {
  const [runtime] = useState<{ current: Runtime }>(() => ({
    current: createRuntime(DEFAULTS),
  }));

  const [mounted, setMounted] = useState(false);
  const [params, setParams] = useState<Params>(DEFAULTS);
  const [baseline, setBaseline] = useState<Params>(DEFAULTS);
  const [mode, setMode] = useState<Mode>("horizontal");
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [theta, setTheta] = useState(0); // ~5 Hz mirror of the animated phase
  const [snapId, setSnapId] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);

  const exRef = useRef<HTMLCanvasElement | null>(null);
  const etRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => setMounted(true), []);

  // single rAF driver: advance phase, redraw both canvases, throttle React to 5 Hz
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const rt = runtime.current;
      if (!rt.paused) {
        rt.theta = (rt.theta + rt.d.omega * dt * rt.timeScale) % WINDOW;
      }
      drawEnergyX(exRef.current, rt);
      drawEnergyT(etRef.current, rt);
      rt.readoutAcc += dt;
      if (rt.readoutAcc >= 0.2) {
        rt.readoutAcc = 0;
        setTheta(rt.theta);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [runtime]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(id);
  }, [flash]);

  function apply(next: Params) {
    const rt = runtime.current;
    rt.params = next;
    rt.d = derive(next);
    setParams(next);
  }

  function setParam(key: keyof Params, v: number) {
    apply({ ...params, [key]: v });
  }

  function snapTo(id: string, th: number) {
    const rt = runtime.current;
    rt.theta = th;
    rt.paused = true;
    setPaused(true);
    setTheta(th);
    setSnapId(id);
  }

  function togglePause() {
    const rt = runtime.current;
    rt.paused = !rt.paused;
    setPaused(rt.paused);
    if (!rt.paused) setSnapId(null);
  }

  function toggleSlow() {
    const rt = runtime.current;
    rt.timeScale = rt.timeScale === 1 ? 0.25 : 1;
    setSlow(rt.timeScale !== 1);
  }

  function setModeBoth(m: Mode) {
    runtime.current.mode = m;
    setMode(m);
  }

  function reset() {
    const rt = runtime.current;
    rt.theta = 0;
    rt.paused = false;
    setPaused(false);
    setTheta(0);
    setSnapId(null);
  }

  function doubleParam(key: "x0" | "f") {
    const before = derive(params).E;
    const next = { ...params, [key]: params[key] * 2 };
    const after = derive(next).E;
    apply(next);
    setFlash({
      key: Date.now(),
      text: `${key === "x0" ? "x₀" : "f"} ×2 → E ×${(after / before).toFixed(
        2,
      )}   (${fmtSig(before)} J → ${fmtSig(after)} J)`,
    });
  }

  // ── live values (from the 5 Hz mirror — never from the render loop) ──────
  const d = derive(params);
  const s = params.x0 * Math.cos(theta);
  const v = -params.x0 * d.omega * Math.sin(theta);
  const r = s / params.x0; // x / x₀
  const ke = Math.max(0, d.E * (1 - r * r));
  const pe = d.E * r * r;
  const absR = Math.abs(r);
  // KE ∝ sin²ωt and PE ∝ cos²ωt, both of which contain cos 2ωt → angular freq 2ω
  const fEnergy = 2 * params.f;

  const dRef = derive(baseline);
  const eRatio = dRef.E > 0 ? d.E / dRef.E : 1;
  const x0Ratio = (params.x0 / baseline.x0) ** 2;
  const fRatio = (params.f / baseline.f) ** 2;
  const mRatio = params.m / baseline.m;
  const barMax = Math.max(d.E, dRef.E) * 1.03 || 1;

  const canDoubleX0 = params.x0 * 2 <= LIMITS.x0.max + 1e-9;
  const canDoubleF = params.f * 2 <= LIMITS.f.max + 1e-9;

  // vertical spring: GPE datum at the equilibrium position, EPE from natural length
  const vStates = [
    { name: "Lowest", s: params.x0, vv: 0 },
    { name: "Equilibrium", s: 0, vv: d.v0 },
    { name: "Highest", s: -params.x0, vv: 0 },
  ].map((st) => {
    const gpe = -params.m * G * st.s;
    const epe = 0.5 * d.k * (d.e + st.s) ** 2;
    const kev = 0.5 * params.m * st.vv * st.vv;
    return { ...st, gpe, epe, ke: kev, total: gpe + epe + kev };
  });
  const vMax = Math.max(...vStates.flatMap((x) => [Math.abs(x.gpe), x.epe, x.ke, x.total])) || 1;
  const slack = params.x0 > d.e;

  const badge = (on: boolean, text: string, tone: string) => (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
        on ? tone : "border-slate-800 text-slate-600"
      }`}
    >
      {text}
    </span>
  );

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-emerald-400/80">
              Oscillations · Energy in SHM
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Energy in SHM Lab
            </h1>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
            E = ½mω²x₀² = {fmtSig(d.E)} J
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ── main column ─────────────────────────────────────────────── */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="relative h-[300px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 sm:h-[360px]">
              {mounted && <EnergyScene runtime={runtime} mode={mode} x0={params.x0} />}
              <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-2">
                <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur">
                  x = {fmtSig(s)} <span className="text-slate-500">m</span>
                </span>
                <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-cyan-300 backdrop-blur">
                  KE {fmtSig(ke)} <span className="text-slate-500">J</span>
                </span>
                <span className="rounded-md border border-slate-700/60 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] text-violet-300 backdrop-blur">
                  PE {fmtSig(pe)} <span className="text-slate-500">J</span>
                </span>
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 backdrop-blur">
                  KE+PE {fmtSig(ke + pe)} <span className="text-emerald-500/70">J</span>
                </span>
              </div>
              <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-[10px] text-slate-600 sm:block">
                drag — orbit · scroll — zoom
              </span>
            </div>

            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <Card title="Energy vs displacement">
                <canvas ref={exRef} className="block h-[290px] w-full rounded-md" />
                <p className="mt-2 text-[11px] text-slate-400">
                  Cross-over sits on x₀/√2 at ½E; at x₀/2 the cyan dot sits on ¾E.
                </p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    Both parabolas come straight from v = ±ω√(x₀²−x²): squaring it gives KE =
                    ½mω²(x₀²−x²), and PE = ½kx² = ½mω²x² is what is left over. Their sum is the
                    flat emerald line, so the two dots always trade height and never change the
                    total.
                  </p>
                </details>
              </Card>

              <Card title="Energy vs time — and x vs t below it">
                <canvas ref={etRef} className="block h-[290px] w-full rounded-md" />
                <p className="mt-2 text-[11px] text-slate-400">
                  Count the numbered bands: 4 energy cycles above, 2 motion cycles below.
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-slate-800/50 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-500">f_motion</p>
                    <p className="font-mono text-xs text-amber-300">{fmtSig(params.f)} Hz</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/50 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-500">f_energy</p>
                    <p className="font-mono text-xs text-cyan-300">{fmtSig(fEnergy)} Hz</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5">
                    <p className="text-[10px] text-emerald-500/80">f_energy / f_motion</p>
                    <p className="font-mono text-xs text-emerald-300">
                      {(fEnergy / params.f).toFixed(2)}
                    </p>
                  </div>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    With x = x₀cos ωt, PE = ½mω²x₀²cos²ωt = ½E(1 + cos 2ωt) and KE = ½E(1 − cos
                    2ωt). The cos 2ωt is the whole story: angular frequency 2ω, period T/2,
                    frequency 2f. Count the numbered bands — four energy cycles sit above two
                    motion cycles, and both panels share one time axis so the count is not a
                    claim, it is visible.
                  </p>
                </details>
              </Card>
            </div>

            {mode === "vertical" && (
              <Card
                title="Vertical spring — GPE, EPE, KE, Total"
                right={
                  <span className="font-mono text-[10px] text-slate-500">
                    e = mg/k = {fmtSig(d.e)} m · datum: equilibrium
                  </span>
                }
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  {vStates.map((st) => (
                    <div
                      key={st.name}
                      className="rounded-lg border border-slate-800 bg-slate-950/40 p-3"
                    >
                      <p className="mb-2 text-[11px] font-semibold text-slate-300">{st.name}</p>
                      <div className="space-y-2">
                        {(
                          [
                            ["GPE", st.gpe, "bg-amber-400", "text-amber-300"],
                            ["EPE", st.epe, "bg-violet-400", "text-violet-300"],
                            ["KE", st.ke, "bg-cyan-400", "text-cyan-300"],
                            ["Total", st.total, "bg-emerald-400", "text-emerald-300"],
                          ] as [string, number, string, string][]
                        ).map(([lab, val, bar, txt]) => (
                          <div key={lab} className="flex items-center gap-2">
                            <span className={`w-9 shrink-0 text-[10px] font-semibold ${txt}`}>
                              {lab}
                            </span>
                            <SignedBar value={val} max={vMax} color={bar} />
                            <span className="w-14 shrink-0 text-right font-mono text-[10px] text-slate-300">
                              {fmtSig(val)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-emerald-300/90">
                  Three different GPE/EPE splits, one identical Total: {fmtSig(vStates[0].total)} J.
                </p>
                {slack && (
                  <p className="mt-1 text-[10px] leading-snug text-amber-300/90">
                    x₀ &gt; e: a real spring would go slack near the top — ideal spring assumed.
                  </p>
                )}
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-300">
                    Why gravity never appears in the SHM formulas
                  </summary>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                    Hang the mass and the spring stretches by e = mg/k, so ke = mg. Measure x from
                    that new equilibrium: total PE = ½k(e + x)² − mgx = ½ke² + kex + ½kx² − mgx,
                    and the kex and mgx terms cancel exactly. What survives is ½ke² (a fixed
                    offset that changes nothing) plus ½kx². So the vertical oscillator carries the
                    same ½kx² as the horizontal one, with the same ω = √(k/m), same E = ½kx₀², and
                    the same KE ↔ PE trade — gravity is already absorbed. That is why the
                    three-column Totals above are equal even though GPE swings from{" "}
                    {fmtSig(vStates[0].gpe)} J to {fmtSig(vStates[2].gpe)} J.
                  </p>
                </details>
              </Card>
            )}
          </div>

          {/* ── control column ──────────────────────────────────────────── */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> snap to x = x₀/2 — KE reads ¾E.
            </div>

            <Card title="Standard fractions — snap and read off">
              <div className="grid grid-cols-2 gap-1.5">
                {SNAPS.map((sn) => (
                  <button
                    key={sn.id}
                    onClick={() => snapTo(sn.id, sn.theta)}
                    className={`${BTN} ${snapId === sn.id ? BTN_ON : BTN_OFF} ${
                      sn.id === "min" ? "col-span-2" : ""
                    }`}
                  >
                    {sn.label}
                  </button>
                ))}
              </div>

              <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                <p className="font-mono text-[11px] leading-relaxed text-slate-300">
                  x/x₀ = <span className="text-emerald-300">{r.toFixed(3)}</span>
                </p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-cyan-300">
                  KE/E = 1 − (x/x₀)² = 1 − ({r.toFixed(3)})² = {(1 - r * r).toFixed(3)}
                </p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-violet-300">
                  PE/E = (x/x₀)² = {(r * r).toFixed(3)}
                </p>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {badge(absR < 0.005, "x = 0 → all KE", "border-cyan-400/60 bg-cyan-400/10 text-cyan-300")}
                {badge(
                  Math.abs(absR - 0.5) < 0.008,
                  "KE = ¾E, PE = ¼E",
                  "border-cyan-400/60 bg-cyan-400/10 text-cyan-300",
                )}
                {badge(
                  Math.abs(absR - Math.SQRT1_2) < 0.008,
                  "KE = PE = ½E",
                  "border-emerald-400/60 bg-emerald-400/10 text-emerald-300",
                )}
                {badge(
                  absR > 0.995,
                  "x = ±x₀ → all PE",
                  "border-violet-400/60 bg-violet-400/10 text-violet-300",
                )}
              </div>

              <dl className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                <Row label="x" value={`${fmtSig(s)} m`} valueClass="text-slate-200" />
                <Row
                  label="v = ±ω√(x₀²−x²)"
                  value={`${fmtSig(v)} m s⁻¹`}
                  valueClass="text-slate-200"
                />
                <Row label="KE = ½mv²" value={`${fmtSig(ke)} J`} valueClass="text-cyan-300" />
                <Row label="PE = ½kx²" value={`${fmtSig(pe)} J`} valueClass="text-violet-300" />
                <Row
                  label="KE + PE"
                  value={`${fmtSig(ke + pe)} J`}
                  valueClass="text-emerald-300"
                />
              </dl>
            </Card>

            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Amplitude"
                  symbol="x₀"
                  value={params.x0}
                  min={LIMITS.x0.min}
                  max={LIMITS.x0.max}
                  step={LIMITS.x0.step}
                  display={`${params.x0.toFixed(3)} m`}
                  onChange={(x) => setParam("x0", x)}
                />
                <Slider
                  label="Frequency"
                  symbol="f"
                  value={params.f}
                  min={LIMITS.f.min}
                  max={LIMITS.f.max}
                  step={LIMITS.f.step}
                  display={`${params.f.toFixed(2)} Hz`}
                  onChange={(x) => setParam("f", x)}
                />
                <Slider
                  label="Mass"
                  symbol="m"
                  value={params.m}
                  min={LIMITS.m.min}
                  max={LIMITS.m.max}
                  step={LIMITS.m.step}
                  display={`${params.m.toFixed(2)} kg`}
                  onChange={(x) => setParam("m", x)}
                />
              </div>
              <dl className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                <Row label="ω = 2πf" value={`${fmtSig(d.omega)} rad s⁻¹`} />
                <Row label="k = mω²" value={`${fmtSig(d.k)} N m⁻¹`} />
                <Row label="T = 1/f" value={`${fmtSig(d.T)} s`} />
                <Row label="v₀ = x₀ω" value={`${fmtSig(d.v0)} m s⁻¹`} />
              </dl>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <button onClick={togglePause} className={`${BTN} ${BTN_ON}`}>
                  {paused ? "Play" : "Pause"}
                </button>
                <button onClick={toggleSlow} className={`${BTN} ${slow ? BTN_ON : BTN_OFF}`}>
                  {slow ? "0.25×" : "1×"}
                </button>
                <button onClick={reset} className={`${BTN} ${BTN_OFF}`}>
                  Reset
                </button>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setModeBoth("horizontal")}
                  className={`${BTN} ${mode === "horizontal" ? BTN_ON : BTN_OFF}`}
                >
                  Horizontal
                </button>
                <button
                  onClick={() => setModeBoth("vertical")}
                  className={`${BTN} ${mode === "vertical" ? BTN_ON : BTN_OFF}`}
                >
                  Vertical spring
                </button>
              </div>
            </Card>

            <Card title="E ∝ x₀² and E ∝ f²">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-[10px] font-semibold text-emerald-300">
                    E now
                  </span>
                  <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                      style={{ width: `${Math.min(100, (d.E / barMax) * 100)}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right font-mono text-[10px] text-emerald-300">
                    {fmtSig(d.E)} J
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-[10px] font-semibold text-slate-400">
                    baseline
                  </span>
                  <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-slate-500 transition-all duration-200"
                      style={{ width: `${Math.min(100, (dRef.E / barMax) * 100)}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right font-mono text-[10px] text-slate-400">
                    {fmtSig(dRef.E)} J
                  </span>
                </div>
              </div>

              <dl className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                <Row label="(x₀/x₀ᵣ)²" value={x0Ratio.toFixed(3)} />
                <Row label="(f/fᵣ)²" value={fRatio.toFixed(3)} />
                <Row label="m/mᵣ" value={mRatio.toFixed(3)} />
                <Row
                  label="product"
                  value={(x0Ratio * fRatio * mRatio).toFixed(3)}
                  valueClass="text-slate-200"
                />
                <Row label="E/Eᵣ measured" value={eRatio.toFixed(3)} valueClass="text-emerald-300" />
              </dl>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => doubleParam("x0")}
                  disabled={!canDoubleX0}
                  className={`${BTN} ${BTN_ON}`}
                >
                  x₀ ×2
                </button>
                <button
                  onClick={() => doubleParam("f")}
                  disabled={!canDoubleF}
                  className={`${BTN} ${BTN_ON}`}
                >
                  f ×2
                </button>
                <button onClick={() => setBaseline(params)} className={`${BTN} ${BTN_OFF}`}>
                  Pin
                </button>
              </div>

              {flash && (
                <p
                  key={flash.key}
                  className="mt-2 rounded-md border border-emerald-400/40 bg-emerald-400/10 p-2 font-mono text-[11px] leading-snug text-emerald-200"
                >
                  {flash.text}
                </p>
              )}
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                Pin a baseline, then drag anything: the product row and the measured row stay
                equal.
              </p>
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
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    KE = ½mω²(x₀² − x²) — LO (f)
                  </span>{" "}
                  — the syllabus gives v = ±ω√(x₀²−x²); square it into ½mv² and you get the cyan
                  inverted parabola. The KE readout and ½mv² from the v readout agree at every
                  snap.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">PE = ½mω²x² = ½kx²</span> — the
                  violet upright parabola, zero at the centre and E at the extremes, with k = mω²
                  shown live in Controls.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    E = ½mω²x₀² and KE + PE is constant — LO (h)
                  </span>{" "}
                  — the emerald line is flat on both graphs, the 3D column never changes height,
                  and the KE+PE chip holds still while the two parts trade.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Energy graphs run at 2f while x runs at f — LO (g), (h)
                  </span>{" "}
                  — four numbered energy bands sit directly above two numbered motion bands on one
                  shared time axis, and f_energy/f_motion reads 2.00 for every f you choose.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    x = x₀/2 → KE = ¾E, PE = ¼E
                  </span>{" "}
                  — the arithmetic 1 − (0.500)² = 0.750 is printed, and the cyan dot lands on the
                  ¾E gridline. Standard exam fraction, watched rather than memorised.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">KE = PE at x = x₀/√2</span> — the
                  two parabolas cross exactly on the 0.707x₀ marker at ½E; the KE = PE badge lights
                  only there.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">E ∝ x₀² and E ∝ f²</span> — the
                  ×2 buttons report E ×4.00 with both energies shown, and the pinned-baseline ratio
                  panel keeps (x₀/x₀ᵣ)²(f/fᵣ)²(m/mᵣ) equal to the measured E/Eᵣ for any drag.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Vertical spring: ½kx² about equilibrium absorbs gravity
                  </span>{" "}
                  — GPE and EPE split differently at the lowest, equilibrium and highest points,
                  yet the Total column is identical, because the kex and mgx terms cancel when x is
                  measured from equilibrium.
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
