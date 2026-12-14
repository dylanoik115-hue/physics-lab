"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  LAMBDA_MAX,
  LAMBDA_MIN,
  LINES_MAX,
  LINES_MIN,
  findOverlaps,
  fwhmDeg,
  lambdaFromAngle,
  maxOrder,
  orderRows,
  pickUnknown,
  spacingFromLinesPerMm,
  spectrumSpans,
  toNm,
  UNKNOWN_LINES,
  wavelengthToHex,
  type SpectralLine,
} from "./physics";
import GratingScene, { type SceneMode } from "./GratingScene";
import ComparisonGraph, { type CompareView } from "./ComparisonGraph";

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
        <span className="font-mono text-xs text-amber-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-amber-400"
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
  tone?: "slate" | "amber" | "emerald" | "sky";
}) {
  const c =
    tone === "amber"
      ? "text-amber-300"
      : tone === "emerald"
        ? "text-emerald-400"
        : tone === "sky"
          ? "text-sky-300"
          : "text-slate-200";
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-xs text-slate-400">{k}</dt>
      <dd className={`font-mono text-sm ${c}`}>{v}</dd>
    </div>
  );
}

const MODES: { id: SceneMode; label: string }[] = [
  { id: "mono", label: "One λ" },
  { id: "white", label: "White light" },
  { id: "measure", label: "Measure λ" },
];

export default function GratingLab() {
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<SceneMode>("mono");
  const [linesPerMm, setLinesPerMm] = useState(600);
  const [lambdaNm, setLambdaNm] = useState(600);
  const [highlight, setHighlight] = useState(1);
  const [nSlits, setNSlits] = useState(8);
  const [envelope, setEnvelope] = useState(false);
  const [hidden, setHidden] = useState<SpectralLine>(UNKNOWN_LINES[3]);
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState<{ guessNm: number; errPct: number } | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => setMounted(true), []);

  const dM = spacingFromLinesPerMm(linesPerMm);
  const dNm = toNm(dM);
  const activeLambda = mode === "measure" ? hidden.nm : lambdaNm;
  const nMax = maxOrder(dM, mode === "white" ? LAMBDA_MIN : activeLambda);
  const nSel = Math.min(highlight, nMax);
  const rows = useMemo(
    () => orderRows(dM, mode === "white" ? LAMBDA_MIN : activeLambda, 2),
    [dM, activeLambda, mode],
  );
  const selRow = rows[nSel];
  const selSin = selRow ? selRow.sinTheta : 0;
  const selTheta = selRow && selRow.exists && selRow.thetaDeg !== null ? selRow.thetaDeg : null;
  const ratio = dNm / (mode === "white" ? LAMBDA_MIN : activeLambda);
  const firstDead = rows[nMax + 1];
  const grazing = rows[nMax]?.grazing ?? false;

  // white-light geometry
  const spans = useMemo(() => spectrumSpans(dM, 1), [dM]);
  const overlaps = useMemo(() => findOverlaps(spans), [spans]);
  const violetSin = (nSel * LAMBDA_MIN) / dNm;
  const redSin = (nSel * LAMBDA_MAX) / dNm;
  const violetDeg = violetSin <= 1 ? (Math.asin(violetSin) * 180) / Math.PI : null;
  const redDeg = redSin <= 1 ? (Math.asin(redSin) * 180) / Math.PI : null;

  // sharpness — real numerical FWHM of the same principal maximum
  const fw2 = useMemo(() => fwhmDeg(2, dM, activeLambda, nSel), [dM, activeLambda, nSel]);
  const fwN = useMemo(
    () => fwhmDeg(Math.max(2, nSlits), dM, activeLambda, nSel),
    [dM, activeLambda, nSel, nSlits],
  );

  // mutable bridge into the canvas rAF loop — no React render per frame
  const cmpRef = useRef<CompareView>({
    dM,
    lambdaNm: activeLambda,
    nSlits,
    envelope,
    order: nSel,
  });
  useEffect(() => {
    cmpRef.current = { dM, lambdaNm: activeLambda, nSlits, envelope, order: nSel };
  }, [dM, activeLambda, nSlits, envelope, nSel]);

  const enterMode = (m: SceneMode) => {
    setMode(m);
    if (m === "measure") {
      setHidden(pickUnknown(hidden.nm));
      setGuess("");
      setResult(null);
      setRevealed(false);
      setHighlight((h) => Math.max(1, h));
    }
  };

  const newUnknown = () => {
    setHidden(pickUnknown(hidden.nm));
    setGuess("");
    setResult(null);
    setRevealed(false);
  };

  const check = () => {
    const g = Number(guess);
    if (!Number.isFinite(g) || g <= 0) return;
    setResult({ guessNm: g, errPct: (Math.abs(g - hidden.nm) / hidden.nm) * 100 });
  };

  // the angle the student actually reads off the arc: 0.1° resolution
  const readTheta = selTheta === null ? null : Number(selTheta.toFixed(1));
  const fromReading = readTheta !== null && nSel > 0 ? lambdaFromAngle(dM, readTheta, nSel) : null;

  const swatch = mode === "white" ? "#f8fafc" : mode === "measure" ? "#fbbf24" : wavelengthToHex(lambdaNm);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Diffraction Grating Lab
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">
              H2 Physics · Superposition — d sin θ = nλ, drawn at the angles it actually predicts
            </p>
          </div>
          <div className="flex gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => enterMode(m.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === m.id
                    ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
                    : "border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="h-[380px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 sm:h-[440px] lg:h-[480px]">
              {mounted && (
                <GratingScene
                  linesPerMm={linesPerMm}
                  dM={dM}
                  lambdaNm={activeLambda}
                  mode={mode}
                  nSel={nSel}
                />
              )}
            </div>

            <Card title="Double slit vs grating — same d, same λ">
              <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded" style={{ backgroundColor: "#38bdf8" }} />2
                  slits
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded" style={{ backgroundColor: "#fbbf24" }} />
                  {nSlits} slits (grating)
                </span>
                <span className="font-mono text-slate-500">
                  λ = {mode === "measure" ? "unknown" : `${activeLambda} nm`}
                  {mode === "white" ? " (single λ here)" : ""}
                </span>
                <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-slate-400">
                  <input
                    type="checkbox"
                    checked={envelope}
                    onChange={(e) => setEnvelope(e.target.checked)}
                    className="accent-amber-400"
                  />
                  single-slit envelope (b = d/2)
                </label>
              </div>
              <ComparisonGraph view={cmpRef} height="h-52" />
              <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
                <Slider
                  label="Illuminated grating lines N"
                  value={nSlits}
                  min={2}
                  max={40}
                  step={1}
                  display={`${nSlits}`}
                  hint="Peak width ∝ 1/N. Drag to 2 and the amber curve becomes the double slit exactly."
                  onChange={setNSlits}
                />
                <dl className="space-y-1.5 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                  <Row
                    k={`FWHM n=${nSel}, 2 slits`}
                    v={fw2 === null ? "—" : `${fw2.toFixed(2)}°`}
                    tone="sky"
                  />
                  <Row
                    k={`FWHM n=${nSel}, ${nSlits} slits`}
                    v={fwN === null ? "—" : `${fwN.toFixed(3)}°`}
                    tone="amber"
                  />
                  <Row
                    k="sharper by"
                    v={fw2 === null || fwN === null || fwN === 0 ? "—" : `×${(fw2 / fwN).toFixed(1)}`}
                    tone="emerald"
                  />
                </dl>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-emerald-400/90">
                Narrow maxima pin θ precisely, and λ = d sin θ / n is only as good as θ.
              </p>
              <details className="mt-1">
                <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  Both curves come from the same function, I/I₀ = [sin(Nφ/2) / (N sin(φ/2))]² with φ
                  = 2πd sin θ/λ; N = 2 collapses it to the double-slit cos². Maxima sit at identical
                  angles because d is identical — only the width changes, as λ/(Nd). The N slider
                  stops at 40 so peaks stay wider than a pixel; a real 600 lines/mm grating lit over
                  2 mm uses 1200 lines, giving maxima about 600× narrower than a double slit. The
                  envelope checkbox multiplies in (sin β/β)², β = πb sin θ/λ, which is why outer
                  orders of a real grating look dimmer.
                </p>
              </details>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <b>Try first:</b> drag lines/mm up — watch high orders vanish.
            </div>

            <Card title="Controls">
              <div className="space-y-4">
                <Slider
                  label="Grating rulings N"
                  value={linesPerMm}
                  min={LINES_MIN}
                  max={LINES_MAX}
                  step={10}
                  display={`${linesPerMm} /mm`}
                  hint={`d = 1/N = ${(dNm / 1000).toFixed(3)} µm = ${dNm.toFixed(0)} nm`}
                  onChange={setLinesPerMm}
                />
                {mode === "mono" && (
                  <Slider
                    label="Wavelength λ"
                    value={lambdaNm}
                    min={LAMBDA_MIN}
                    max={LAMBDA_MAX}
                    step={1}
                    display={`${lambdaNm} nm`}
                    hint="Longer λ → larger θ for every order."
                    onChange={setLambdaNm}
                  />
                )}
                {mode !== "mono" && (
                  <div className="flex items-center gap-2 rounded-md border border-slate-800 bg-slate-950/50 px-2.5 py-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="text-[11px] text-slate-400">
                      {mode === "white"
                        ? `λ = full visible band, ${LAMBDA_MIN}–${LAMBDA_MAX} nm`
                        : "λ hidden — read θ and work it out"}
                    </span>
                  </div>
                )}
                <div>
                  <p className="mb-1.5 text-xs font-medium text-slate-300">Highlight order n</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: nMax + 1 }, (_, n) => n).map((n) => (
                      <button
                        key={n}
                        onClick={() => setHighlight(n)}
                        className={`min-w-9 rounded-md border px-2 py-1.5 font-mono text-xs transition-colors ${
                          n === nSel
                            ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
                            : "border-slate-700 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        {n === 0 ? "0" : `±${n}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {mode === "mono" && (
              <Card title="d sin θ = nλ — right now">
                <dl className="space-y-2">
                  <Row k="d" v={`${dNm.toFixed(1)} nm`} />
                  <Row k="λ" v={`${lambdaNm} nm`} tone="amber" />
                  <Row k="n" v={`${nSel}`} />
                  <Row k="sin θ = nλ/d" v={selSin.toFixed(4)} tone="amber" />
                  <Row
                    k="θ = sin⁻¹(nλ/d)"
                    v={selTheta === null ? "—" : `${selTheta.toFixed(2)}°`}
                    tone="amber"
                  />
                  <div className="mt-1 border-t border-slate-800 pt-2">
                    <Row k="d sin θ" v={`${(dNm * selSin).toFixed(1)} nm`} tone="emerald" />
                    <Row k="n λ" v={`${(nSel * lambdaNm).toFixed(1)} nm`} tone="emerald" />
                  </div>
                </dl>
                <p className="mt-2 text-[10px] leading-snug text-slate-500">
                  Bottom two rows are the equation — identical at every setting.
                </p>
              </Card>
            )}

            {mode === "white" && (
              <Card title="Order n as a spectrum">
                <dl className="space-y-2">
                  <Row k="n" v={`${nSel}`} />
                  <Row
                    k="θ violet (400 nm)"
                    v={violetDeg === null ? "off scale" : `${violetDeg.toFixed(2)}°`}
                    tone="sky"
                  />
                  <Row
                    k="θ red (700 nm)"
                    v={redDeg === null ? "off scale" : `${redDeg.toFixed(2)}°`}
                    tone="amber"
                  />
                  <Row
                    k="angular spread Δθ"
                    v={
                      violetDeg === null || redDeg === null
                        ? "—"
                        : `${(redDeg - violetDeg).toFixed(2)}°`
                    }
                    tone="emerald"
                  />
                </dl>
                <p className="mt-2 text-[11px] leading-snug text-slate-300">
                  {nSel === 0
                    ? "n = 0: sin θ = 0 for every λ, so all colours land together — the zero order stays white."
                    : "Red deviates most: θ grows with λ at fixed n and d."}
                </p>
                {overlaps.length > 0 && (
                  <div className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5">
                    <p className="text-[11px] font-semibold text-amber-300">Orders overlap</p>
                    <ul className="mt-1 space-y-1 text-[11px] leading-snug text-amber-200/90">
                      {overlaps.map((o, i) => (
                        <li
                          key={`${o.lower}-${o.upper}`}
                          className={
                            i === 0
                              ? "border-l-2 border-amber-400 pl-1.5"
                              : "border-l-2 border-transparent pl-1.5"
                          }
                        >
                          order {o.lower} from λ ≈ {o.fromLambda.toFixed(0)} nm runs into order{" "}
                          {o.upper} · θ {o.thetaLoDeg.toFixed(1)}°–{o.thetaHiDeg.toFixed(1)}°
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {spans.some((s) => s.exists && s.truncated) && (
                  <p className="mt-2 text-[10px] leading-snug text-slate-500">
                    Past λ = d/n the red end needs sin θ &gt; 1 — that part of the order is missing.
                  </p>
                )}
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    Order n overlaps order n+1 when n × 700 nm &gt; (n+1) × 400 nm, i.e. from n = 2
                    onward, and the condition has no d in it — overlapping the 2nd and 3rd orders is
                    unavoidable with white light, whatever grating you buy. Push past{" "}
                    {Math.floor(1e6 / (LAMBDA_MIN * 3))} lines/mm and order 3 stops existing at all,
                    so nothing overlaps.
                  </p>
                  {overlaps[0] && (
                    <p className="mt-1 text-[10px] leading-snug text-slate-500">
                      The amber bracket in the scene spans the first of those sectors, from{" "}
                      {overlaps[0].thetaLoDeg.toFixed(1)}° — where order {overlaps[0].upper} violet
                      lands on order {overlaps[0].lower} at{" "}
                      {overlaps[0].fromLambda.toFixed(0)} nm, i.e. {overlaps[0].lower} ×{" "}
                      {overlaps[0].fromLambda.toFixed(0)} = {overlaps[0].upper} × {LAMBDA_MIN} nm —
                      to {overlaps[0].thetaHiDeg.toFixed(1)}°, where the lower order runs out of red.
                      Inside it one direction carries two wavelengths at once.
                    </p>
                  )}
                </details>
              </Card>
            )}

            {mode === "measure" && (
              <Card title="Measure the unknown λ">
                <dl className="space-y-2">
                  <Row k="d" v={`${dNm.toFixed(1)} nm`} />
                  <Row k="order n" v={`${nSel}`} />
                  <Row
                    k="θ read off the arc"
                    v={readTheta === null ? "—" : `${readTheta.toFixed(1)}°`}
                    tone="amber"
                  />
                </dl>
                <p className="mt-2 text-[11px] leading-snug text-slate-300">
                  {nSel === 0
                    ? "n = 0 is undeviated for every λ — it carries no wavelength information. Pick n ≥ 1."
                    : "λ = d sin θ / n. Work it out, then check."}
                </p>
                <div className="mt-3 flex gap-1.5">
                  <input
                    type="number"
                    inputMode="decimal"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") check();
                    }}
                    placeholder="λ in nm"
                    className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950/70 px-2 py-1.5 font-mono text-sm text-slate-100 outline-none focus:border-amber-400/60"
                  />
                  <button
                    onClick={check}
                    disabled={nSel === 0 || guess.trim() === ""}
                    className="rounded-md border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-400/20 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-transparent disabled:text-slate-600"
                  >
                    Check
                  </button>
                </div>
                {result && (
                  <div
                    className={`mt-3 rounded-md border p-2.5 text-[11px] leading-snug ${
                      result.errPct <= 1
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : result.errPct <= 3
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    <p className="font-mono">
                      you: {result.guessNm.toFixed(1)} nm · true: {hidden.nm.toFixed(1)} nm · error{" "}
                      {result.errPct.toFixed(2)}%
                    </p>
                    <p className="mt-1">
                      {result.errPct <= 1
                        ? `Spot on — that is the ${hidden.name} line.`
                        : result.errPct <= 3
                          ? "Close. Reading θ to 0.1° should land you inside 0.5% — recheck the arithmetic."
                          : "Off. Check you used sin θ (not θ), the right n, and d in nm."}
                    </p>
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    onClick={newUnknown}
                    className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:bg-slate-800"
                  >
                    New unknown
                  </button>
                  <button
                    onClick={() => setRevealed(true)}
                    className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-400 transition-colors hover:bg-slate-800"
                  >
                    Reveal
                  </button>
                </div>
                {revealed && (
                  <p className="mt-2 font-mono text-[11px] leading-snug text-slate-400">
                    {hidden.nm.toFixed(1)} nm · {hidden.name}
                    {fromReading !== null && readTheta !== null && (
                      <>
                        <br />d sin {readTheta.toFixed(1)}° / {nSel} = {fromReading.toFixed(1)} nm
                      </>
                    )}
                  </p>
                )}
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    This is the whole experiment: a known d, a measured θ for a counted order, and λ
                    = d sin θ / n. Higher orders give a bigger θ, so the same 0.1° reading error
                    matters less — measure the highest order you can still see.
                  </p>
                </details>
              </Card>
            )}

            <Card title={`Orders — n_max = ${nMax}`}>
              <div className="mb-3 rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                {mode === "measure" ? (
                  <p className="font-mono text-sm text-amber-300">
                    {2 * nMax + 1} maxima on the screen
                  </p>
                ) : (
                  <>
                    <p className="font-mono text-sm text-amber-300">
                      n_max = ⌊d/λ⌋ = ⌊{ratio.toFixed(3)}⌋ = {nMax}
                    </p>
                    {mode === "white" && (
                      <p className="mt-1 text-[10px] leading-snug text-slate-400">
                        taken at λ = 400 nm — violet is the last colour to survive in any order
                      </p>
                    )}
                    <p className="mt-1 text-[10px] leading-snug text-slate-400">
                      {firstDead
                        ? `n = ${firstDead.n} would need sin θ = ${firstDead.sinTheta.toFixed(3)} > 1 — no such direction exists.`
                        : ""}
                    </p>
                  </>
                )}
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  total maxima = 2n_max + 1 = {2 * nMax + 1}
                  {grazing ? " (the outermost pair sits at exactly 90°, grazing the grating)" : ""}
                </p>
              </div>
              <table className="w-full font-mono text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                    <th className="pb-1 text-left font-medium">n</th>
                    {mode !== "measure" && (
                      <th className="pb-1 text-right font-medium">sin θ</th>
                    )}
                    <th className="pb-1 text-right font-medium">θ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const dead = !r.exists;
                    const sel = r.n === nSel && !dead;
                    return (
                      <tr
                        key={r.n}
                        onClick={() => !dead && setHighlight(r.n)}
                        className={`border-t border-slate-800/70 ${
                          dead
                            ? "text-slate-600"
                            : sel
                              ? "cursor-pointer bg-amber-400/10 text-amber-300"
                              : "cursor-pointer text-slate-300 hover:bg-slate-800/50"
                        }`}
                      >
                        <td className="py-1">{r.n === 0 ? "0" : `±${r.n}`}</td>
                        {mode !== "measure" && (
                          <td className="py-1 text-right">{r.sinTheta.toFixed(3)}</td>
                        )}
                        <td className="py-1 text-right">
                          {dead ? (
                            <span className="text-[10px]">does not exist</span>
                          ) : r.grazing ? (
                            "90.0°"
                          ) : (
                            `${r.thetaDeg!.toFixed(mode === "measure" ? 1 : 2)}°`
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <details className="mt-2">
                <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  Every row is sin θ = nλ/d. Orders die the moment that number passes 1, because no
                  angle has a sine above 1 — nothing physical is being cut off, the direction simply
                  does not exist. Each n appears twice, once either side of the normal, so the count
                  is 2n_max + 1. Grating rulings in the scene are schematic; their density tracks the
                  slider but the spacing is not to scale.
                </p>
              </details>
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
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">LO (l) — d sin θ = nλ</span> — every
                  ray in the scene is drawn at θ = sin⁻¹(nλ/d), and the two bottom rows of the live
                  card, d sin θ and nλ, stay identical at every setting of every slider.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (l) — counting the principal maxima
                  </span>{" "}
                  — n_max = ⌊d/λ⌋ updates live, and the greyed rows show exactly why: sin θ = nλ/d
                  would exceed 1. Total maxima = 2n_max + 1.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (l) — more rulings, fewer orders
                  </span>{" "}
                  — raising lines/mm shrinks d, so nλ/d hits 1 sooner: a finer grating spreads the
                  orders wider and kills the outer ones.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    LO (m) — using a grating to find λ
                  </span>{" "}
                  — Measure λ mode hides the wavelength, leaves you a known d and a readable θ, and
                  grades λ = d sin θ / n against the true value. n = 0 is refused, because the
                  undeviated order carries no wavelength information.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Notes: grating vs double slit
                  </span>{" "}
                  — both come from I/I₀ = [sin(Nφ/2)/(N sin(φ/2))]²; maxima sit at the same angles
                  because d is the same, but the FWHM falls as λ/(Nd). Sharper maxima mean a
                  sharper θ, and λ inherits that precision.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-400">›</span>
                <span>
                  <span className="font-semibold text-slate-100">
                    Notes: white light through a grating
                  </span>{" "}
                  — θ increases with λ, so each order fans into a spectrum with red deviating most,
                  while the zero order stays white (sin θ = 0 for every λ). From n = 2 the orders
                  overlap, since 2 × 700 nm &gt; 3 × 400 nm regardless of d.
                </span>
              </li>
            </ul>
            <p className="mt-3 text-[10px] leading-snug text-slate-500">
              Modelled as normal incidence on a transmission grating, with the grating treated as N
              identical narrow slits of spacing d. Syllabus 9749 Topic 12, learning outcomes (l) and
              (m).
            </p>
          </details>
        </Card>
      </div>
    </div>
  );
}
