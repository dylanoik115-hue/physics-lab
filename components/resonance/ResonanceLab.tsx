"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  FORCED_ZETA,
  FREE_ZETA,
  ForcedOscillator,
  FreeOscillator,
  H,
  criticalDamping,
  dampingLabel,
  naturalFreqHz,
  phaseLag,
  sweepRatios,
  type DampingPreset,
  type FreePreset,
} from "./physics";
import {
  FREE_DURATION,
  FREE_SAMPLE_DT,
  drawFreePlot,
  drawPhaseDots,
  drawResponsePlot,
  type FreeTrace,
  type ResponseSeries,
} from "./plotting";
import SpringMassScene, { type SceneState } from "./SpringMassScene";
import { Card, Chip, SegButton, SliderRow, Stat } from "./ui";

const SERIES_PALETTE = [
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#e879f9",
  "#a3e635",
  "#22d3ee",
  "#fb923c",
];

const FREE_COLORS: Record<FreePreset, string> = {
  light: "#38bdf8",
  critical: "#f43f5e",
  heavy: "#fbbf24",
};

const FREE_LABELS: Record<FreePreset, string> = {
  light: "Light",
  critical: "Critical",
  heavy: "Heavy",
};

/** release displacement for free-damping runs, m */
const X0 = 0.12;
const B_MIN = 0.15;
const B_MAX = 10;

type Mode = "forced" | "free";

interface SweepState {
  idx: number;
  ratios: number[];
  restoreRatio: number;
  pointTime: number;
}

interface Readouts {
  ampCm: number;
  steady: boolean;
  sweepIdx: number;
  sweepTotal: number;
  freeT: number;
  freeXCm: number;
  freeRunning: boolean;
}

function useLazyRef<T>(init: () => T): T {
  const r = useRef<T | null>(null);
  if (r.current === null) r.current = init();
  return r.current;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export default function ResonanceLab() {
  const forced = useLazyRef(() => new ForcedOscillator());
  const free = useLazyRef(() => new FreeOscillator());
  const world = useLazyRef<SceneState>(() => ({ massX: 0, driveOffset: 0 }));

  const [mode, setMode] = useState<Mode>("forced");
  const [m, setM] = useState(1);
  const [k, setK] = useState(25);
  const [b, setB] = useState(() => FORCED_ZETA.medium * criticalDamping(1, 25));
  const [fdRatio, setFdRatio] = useState(0.6);
  const [paused, setPaused] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [, bumpVersion] = useState(0);
  const [readout, setReadout] = useState<Readouts>({
    ampCm: 0,
    steady: false,
    sweepIdx: 0,
    sweepTotal: 0,
    freeT: 0,
    freeXCm: 0,
    freeRunning: false,
  });

  const modeRef = useRef<Mode>("forced");
  const pausedRef = useRef(false);
  const fdRatioRef = useRef(0.6);
  const droppedRef = useRef(false);
  const sweepRef = useRef<SweepState | null>(null);
  const seriesRef = useRef<ResponseSeries[]>([]);
  const tracesRef = useRef<FreeTrace[]>([]);
  const liveTraceRef = useRef<FreeTrace | null>(null);

  const responseCanvas = useRef<HTMLCanvasElement | null>(null);
  const freeCanvas = useRef<HTMLCanvasElement | null>(null);
  const phaseCanvas = useRef<HTMLCanvasElement | null>(null);

  const bump = () => bumpVersion((v) => v + 1);

  // ---- plot data mutations (loop-safe: touch refs + stable setters only) ----

  const recordPoint = (fdHz: number, amp: number) => {
    const list = seriesRef.current;
    let series = list.find((s) => Math.abs(s.b - forced.b) < 1e-6);
    if (!series) {
      series = {
        b: forced.b,
        color: SERIES_PALETTE[list.length % SERIES_PALETTE.length],
        label: `b = ${forced.b.toFixed(2)} N s/m (${dampingLabel(forced.b, forced.m, forced.k)})`,
        points: [],
      };
      list.push(series);
    }
    const dup = series.points.findIndex((p) => Math.abs(p.fd - fdHz) < 1e-3);
    if (dup >= 0) series.points.splice(dup, 1);
    series.points.push({ fd: fdHz, amp });
    series.points.sort((a, z) => a.fd - z.fd);
    bump();
  };

  const cancelSweep = (restore: boolean) => {
    const s = sweepRef.current;
    if (!s) return;
    sweepRef.current = null;
    setSweeping(false);
    if (restore) {
      setFdRatio(s.restoreRatio);
      fdRatioRef.current = s.restoreRatio;
      forced.setParams({
        fd: s.restoreRatio * naturalFreqHz(forced.m, forced.k),
      });
    }
    droppedRef.current = false;
  };

  const runSweepChunk = () => {
    const s = sweepRef.current;
    if (!s) return;
    const cpuDeadline = performance.now() + 5;
    let simLeft = 6; // accelerated time: up to 6 sim-seconds per frame
    while (performance.now() < cpuDeadline && simLeft > 0) {
      for (let i = 0; i < 200; i++) forced.substep();
      const block = 200 * H;
      simLeft -= block;
      s.pointTime += block;
      const timeout = Math.min(120, forced.settleTime() * 1.4 + 8 / forced.fd);
      if (forced.steady || s.pointTime > timeout) {
        recordPoint(forced.fd, forced.amp);
        s.idx += 1;
        if (s.idx >= s.ratios.length) {
          cancelSweep(true);
          return;
        }
        forced.setParams({
          fd: s.ratios[s.idx] * naturalFreqHz(forced.m, forced.k),
        });
        s.pointTime = 0;
      }
    }
  };

  // ---- main loop: physics + 2D drawing, no per-frame setState ----

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!pausedRef.current) {
        if (modeRef.current === "forced") {
          if (sweepRef.current) {
            runSweepChunk();
          } else {
            forced.advance(dt);
            if (forced.steady && !droppedRef.current) {
              recordPoint(forced.fd, forced.amp);
              droppedRef.current = true;
            }
          }
          world.driveOffset = forced.drive(forced.t);
          world.massX = forced.x;
        } else {
          const lt = liveTraceRef.current;
          if (lt && free.t < FREE_DURATION) {
            let steps = Math.round(dt / H);
            while (steps-- > 0 && free.t < FREE_DURATION) {
              free.substep();
              if (
                free.t >= lt.n * FREE_SAMPLE_DT &&
                lt.n < lt.data.length
              ) {
                lt.data[lt.n] = free.x;
                lt.n += 1;
              }
            }
            if (free.t >= FREE_DURATION) {
              tracesRef.current.push(lt);
              liveTraceRef.current = null;
              bump();
            }
          }
          world.driveOffset = 0;
          world.massX = free.x;
        }
      }

      if (modeRef.current === "forced") {
        const rc = responseCanvas.current;
        if (rc)
          drawResponsePlot(rc, {
            series: seriesRef.current,
            f0: naturalFreqHz(forced.m, forced.k),
            fdHz: forced.fd,
            liveAmp: forced.amp,
            steady: forced.steady,
            driveAmp: forced.driveAmp,
          });
        const pc = phaseCanvas.current;
        if (pc)
          drawPhaseDots(pc, {
            driver: forced.drive(forced.t) / forced.driveAmp,
            mass: clamp(
              forced.x / Math.max(forced.amp, forced.driveAmp * 0.5),
              -1,
              1,
            ),
          });
      } else {
        const fc = freeCanvas.current;
        if (fc)
          drawFreePlot(fc, {
            traces: tracesRef.current,
            live: liveTraceRef.current,
            x0: X0,
          });
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // loop-path helpers only touch refs, sim instances and stable setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- readouts, throttled to 5 Hz ----

  useEffect(() => {
    const id = window.setInterval(() => {
      setReadout({
        ampCm: forced.amp * 100,
        steady: forced.steady,
        sweepIdx: sweepRef.current?.idx ?? 0,
        sweepTotal: sweepRef.current?.ratios.length ?? 0,
        freeT: free.t,
        freeXCm: free.x * 100,
        freeRunning: liveTraceRef.current !== null,
      });
    }, 200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- handlers ----

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };

  const resume = () => {
    if (pausedRef.current) togglePause();
  };

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    cancelSweep(true);
    modeRef.current = next;
    setMode(next);
  };

  const applyFd = (ratio: number) => {
    setFdRatio(ratio);
    fdRatioRef.current = ratio;
    forced.setParams({ fd: ratio * naturalFreqHz(forced.m, forced.k) });
    droppedRef.current = false;
  };

  const applyDamping = (nb: number) => {
    setB(nb);
    forced.setParams({ b: nb });
    droppedRef.current = false;
  };

  const applySystem = (nm: number, nk: number) => {
    setM(nm);
    setK(nk);
    cancelSweep(false);
    // different system → old curves no longer comparable
    seriesRef.current = [];
    tracesRef.current = [];
    liveTraceRef.current = null;
    free.reset();
    forced.reset();
    forced.setParams({
      m: nm,
      k: nk,
      fd: fdRatioRef.current * naturalFreqHz(nm, nk),
    });
    droppedRef.current = false;
    bump();
  };

  const startSweep = () => {
    if (sweepRef.current) {
      cancelSweep(true);
      return;
    }
    const ratios = sweepRatios();
    sweepRef.current = {
      idx: 0,
      ratios,
      restoreRatio: fdRatioRef.current,
      pointTime: 0,
    };
    setSweeping(true);
    forced.reset();
    forced.setParams({ fd: ratios[0] * naturalFreqHz(forced.m, forced.k) });
    resume();
  };

  const startFreeRun = (preset: FreePreset) => {
    const bVal = FREE_ZETA[preset] * criticalDamping(forced.m, forced.k);
    free.release(X0, forced.m, forced.k, bVal);
    tracesRef.current = tracesRef.current.filter((t) => t.preset !== preset);
    const data = new Float32Array(
      Math.round(FREE_DURATION / FREE_SAMPLE_DT) + 2,
    );
    data[0] = X0;
    liveTraceRef.current = {
      preset,
      label: `${FREE_LABELS[preset]} · b = ${bVal.toFixed(2)}`,
      color: FREE_COLORS[preset],
      m: forced.m,
      b: bVal,
      x0: X0,
      envelope: preset === "light",
      n: 1,
      data,
    };
    resume();
    bump();
  };

  const handleReset = () => {
    if (modeRef.current === "forced") {
      forced.reset();
      droppedRef.current = false;
    } else {
      free.reset();
      liveTraceRef.current = null;
      bump();
    }
  };

  const handleClear = () => {
    if (modeRef.current === "forced") {
      seriesRef.current = [];
    } else {
      tracesRef.current = [];
      liveTraceRef.current = null;
      free.reset();
    }
    bump();
  };

  // ---- derived display values ----

  const f0 = naturalFreqHz(m, k);
  const fdHz = fdRatio * f0;
  const bc = criticalDamping(m, k);
  const phi = phaseLag(m, k, b, fdHz);
  const activePreset = (
    Object.keys(FORCED_ZETA) as DampingPreset[]
  ).find((p) => Math.abs(b - FORCED_ZETA[p] * bc) < 1e-6);

  const forcedMode = mode === "forced";

  return (
    <main className="min-h-screen w-full bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs text-slate-500 transition-colors hover:text-slate-300"
            >
              ← All simulations
            </Link>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-100">
              Resonance &amp; Damping Lab
            </h1>
            <p className="text-sm text-slate-400">
              Forced oscillations, resonance curves and damping · H2 Physics
              9749 · Oscillations
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-slate-800 bg-slate-900/70 p-1">
              <button
                type="button"
                onClick={() => switchMode("forced")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  forcedMode
                    ? "bg-rose-500/20 text-rose-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Forced · resonance
              </button>
              <button
                type="button"
                onClick={() => switchMode("free")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  !forcedMode
                    ? "bg-rose-500/20 text-rose-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Free · damping
              </button>
            </div>
            <SegButton onClick={togglePause}>
              {paused ? "Resume" : "Pause"}
            </SegButton>
            <SegButton onClick={handleReset}>Reset</SegButton>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card padded={false} className="overflow-hidden">
            <div className="h-[440px]">
              <SpringMassScene state={world} />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/60 px-4 py-2.5">
              <Chip color="#fb7185">driver / support</Chip>
              <Chip color="#94a3b8">spring–mass</Chip>
              <Chip color="#fb7185">equilibrium ticks</Chip>
              <span className="ml-auto text-[10px] text-slate-500">
                drag to orbit · scroll to zoom · graphs show true values
              </span>
            </div>
          </Card>

          <Card title="Controls">
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <b>Try first:</b> slide f<sub>d</sub> to 1.00 × f₀ — watch
                amplitude explode.
              </div>
              <SliderRow
                label="mass m"
                value={m}
                min={0.2}
                max={2}
                step={0.05}
                disabled={sweeping}
                onChange={(v) => applySystem(v, k)}
                display={`${m.toFixed(2)} kg`}
              />
              <SliderRow
                label="spring constant k"
                value={k}
                min={5}
                max={80}
                step={1}
                disabled={sweeping}
                onChange={(v) => applySystem(m, v)}
                display={`${k.toFixed(0)} N/m`}
              />
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 px-3 py-2 text-xs">
                <span className="text-slate-400">natural frequency </span>
                <span className="font-mono tabular-nums text-rose-300">
                  f₀ = √(k/m)/2π = {f0.toFixed(3)} Hz
                </span>
              </div>

              {forcedMode ? (
                <>
                  <SliderRow
                    label={
                      <>
                        driving frequency f<sub>d</sub>
                      </>
                    }
                    value={fdRatio}
                    min={0.1}
                    max={3}
                    step={0.01}
                    disabled={sweeping}
                    onChange={applyFd}
                    display={`${fdRatio.toFixed(2)} × f₀ = ${fdHz.toFixed(3)} Hz`}
                  />
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between text-xs">
                      <span className="text-slate-400">damping b</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {b.toFixed(2)} N s/m
                      </span>
                    </div>
                    <div className="mb-2 grid grid-cols-3 gap-1.5">
                      {(Object.keys(FORCED_ZETA) as DampingPreset[]).map(
                        (p) => (
                          <SegButton
                            key={p}
                            active={activePreset === p}
                            disabled={sweeping}
                            onClick={() =>
                              applyDamping(FORCED_ZETA[p] * bc)
                            }
                          >
                            {p[0].toUpperCase() + p.slice(1)}
                          </SegButton>
                        ),
                      )}
                    </div>
                    <input
                      type="range"
                      min={B_MIN}
                      max={B_MAX}
                      step={0.05}
                      value={clamp(b, B_MIN, B_MAX)}
                      disabled={sweeping}
                      onChange={(e) => applyDamping(Number(e.target.value))}
                      className="w-full accent-rose-500 disabled:opacity-40"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={startSweep}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        sweeping
                          ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                          : "bg-rose-500/90 text-white hover:bg-rose-500"
                      }`}
                    >
                      {sweeping
                        ? `Cancel sweep (${readout.sweepIdx}/${readout.sweepTotal})`
                        : "Auto sweep → build curve"}
                    </button>
                    <SegButton onClick={handleClear}>Clear plot</SegButton>
                  </div>
                  {sweeping && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{
                          width: `${
                            readout.sweepTotal
                              ? (100 * readout.sweepIdx) / readout.sweepTotal
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  )}
                  <details className="text-[11px] leading-relaxed text-slate-500">
                    <summary className="cursor-pointer select-none">
                      ⓘ more
                    </summary>
                    <p className="mt-1">
                      Manual: set f<sub>d</sub>, wait for the steady-state badge
                      — the point plots itself. Changing m or k clears the plot
                      (different system). Damping changes start a new colour.
                    </p>
                  </details>
                </>
              ) : (
                <>
                  <div>
                    <div className="mb-1.5 text-xs text-slate-400">
                      release from x₀ = {(X0 * 100).toFixed(0)} cm, no driver
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(FREE_ZETA) as FreePreset[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => startFreeRun(p)}
                          className="rounded-lg border px-2 py-2 text-xs font-semibold transition-colors"
                          style={{
                            borderColor: `${FREE_COLORS[p]}55`,
                            backgroundColor: `${FREE_COLORS[p]}18`,
                            color: FREE_COLORS[p],
                          }}
                        >
                          {FREE_LABELS[p]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1 rounded-xl border border-slate-800/70 bg-slate-950/40 px-3 py-2 font-mono text-[11px] tabular-nums text-slate-400">
                    <div>
                      b<sub>c</sub> = 2√(mk) = {bc.toFixed(2)} N s/m
                    </div>
                    <div>light b = {(FREE_ZETA.light * bc).toFixed(2)}</div>
                    <div>critical b = {bc.toFixed(2)}</div>
                    <div>heavy b = {(FREE_ZETA.heavy * bc).toFixed(2)}</div>
                  </div>
                  <div className="flex gap-2">
                    <SegButton onClick={handleClear}>Clear graph</SegButton>
                  </div>
                  <details className="text-[11px] leading-relaxed text-slate-500">
                    <summary className="cursor-pointer select-none">
                      ⓘ more
                    </summary>
                    <p className="mt-1">
                      Runs overlay in different colours until cleared.
                      Re-running a preset replaces its old trace. Changing m or
                      k clears the graph.
                    </p>
                  </details>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          {forcedMode ? (
            <>
              <Card
                title="Response curve — steady-state amplitude vs driving frequency"
                right={
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {seriesRef.current.map((s) => (
                      <Chip key={s.b} color={s.color}>
                        {s.label} · {s.points.length} pt
                      </Chip>
                    ))}
                  </div>
                }
              >
                <canvas ref={responseCanvas} className="h-64 w-full" />
                <p className="mt-2 text-[11px] text-slate-500">
                  Dashed line = f₀ · ring = current point (amber settling,
                  green steady).
                </p>
              </Card>

              <Card title="Readouts">
                <div className="grid grid-cols-2 gap-2">
                  <Stat label="f₀ natural" value={`${f0.toFixed(3)} Hz`} />
                  <Stat
                    label="f_d driving"
                    value={`${fdHz.toFixed(3)} Hz`}
                    sub={`${fdRatio.toFixed(2)} × f₀`}
                  />
                  <Stat
                    label="amplitude"
                    value={`${readout.ampCm.toFixed(1)} cm`}
                    sub={
                      <span
                        className={
                          readout.steady ? "text-emerald-400" : "text-amber-400"
                        }
                      >
                        {readout.steady ? "steady state ✓" : "settling…"}
                      </span>
                    }
                  />
                  <Stat
                    label="phase lag φ"
                    value={
                      readout.steady
                        ? `${((phi * 180) / Math.PI).toFixed(0)}°`
                        : "—"
                    }
                    sub={
                      readout.steady
                        ? `${(phi / Math.PI).toFixed(2)} π rad`
                        : "settling…"
                    }
                  />
                </div>
                <div className="mt-3">
                  <canvas ref={phaseCanvas} className="h-24 w-full" />
                  <div className="flex justify-around text-[10px] text-slate-500">
                    <span className="text-rose-400">driver</span>
                    <span className="text-sky-400">mass</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                    φ ≈ 0 below f₀ · π/2 at resonance · → π above.
                  </p>
                </div>
              </Card>
            </>
          ) : (
            <>
              <Card
                title="Free damped oscillation — x(t)"
                right={
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {[
                      ...tracesRef.current,
                      ...(liveTraceRef.current ? [liveTraceRef.current] : []),
                    ].map((t) => (
                      <Chip key={t.preset} color={t.color}>
                        {t.label}
                      </Chip>
                    ))}
                  </div>
                }
              >
                <canvas ref={freeCanvas} className="h-64 w-full" />
                <p className="mt-2 text-[11px] text-slate-500">
                  Light = decaying in envelope · critical = fastest return ·
                  heavy = slow crawl.
                </p>
              </Card>

              <Card title="Readouts">
                <div className="grid grid-cols-2 gap-2">
                  <Stat
                    label="time t"
                    value={`${readout.freeT.toFixed(2)} s`}
                    sub={
                      readout.freeRunning
                        ? "running"
                        : readout.freeT > 0
                          ? "run complete"
                          : "idle"
                    }
                  />
                  <Stat
                    label="displacement x"
                    value={`${readout.freeXCm.toFixed(1)} cm`}
                    sub={`released from ${(X0 * 100).toFixed(0)} cm`}
                  />
                </div>
                <details className="mt-3 text-[11px] leading-relaxed text-slate-500">
                  <summary className="cursor-pointer select-none">
                    ⓘ more
                  </summary>
                  <p className="mt-1">
                    With light damping the period stays ≈ 1/f₀ while the
                    amplitude dies exponentially — a constant fraction of
                    energy is lost each cycle. Critical damping returns to
                    equilibrium in the shortest time without overshooting (car
                    suspension, moving-coil meters).
                  </p>
                </details>
              </Card>
            </>
          )}
        </div>

        <Card>
          <details>
            <summary className="cursor-pointer select-none text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
              What to notice
            </summary>
            <div className="mt-3 grid gap-x-8 gap-y-4 text-[13px] leading-relaxed text-slate-300 md:grid-cols-2">
            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
                Forced oscillations &amp; resonance
              </h3>
              <ul className="list-disc space-y-1.5 pl-4 marker:text-rose-400/60">
                <li>
                  Once transients die away, the forced system oscillates at the{" "}
                  <em>driving</em> frequency f<sub>d</sub> — <strong>not</strong>{" "}
                  its natural frequency f₀. Watch the mass lock onto the driver.
                </li>
                <li>
                  Resonance: when f<sub>d</sub> = f₀, the driver transfers
                  energy to the system at the maximum rate → maximum amplitude.
                </li>
                <li>
                  More damping → resonance peak <em>lower</em> and{" "}
                  <em>broader</em>, with the peak shifted slightly{" "}
                  <em>below</em> f₀ — build the curve family and see it.
                </li>
                <li>
                  Resonance amplitude is large but <em>finite</em>: it grows
                  until energy dissipated per cycle equals energy supplied per
                  cycle.
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                Where you meet it
              </h3>
              <ul className="list-disc space-y-1.5 pl-4 marker:text-sky-400/60">
                <li>
                  <strong>Microwave oven:</strong> ~2.45 GHz microwaves drive
                  water molecules near their natural frequency → maximum energy
                  transfer heats the food.
                </li>
                <li>
                  <strong>Radio tuning:</strong> the tuning circuit&apos;s
                  natural frequency is adjusted to match one station&apos;s
                  frequency — only that signal resonates and is picked out.
                </li>
                <li>
                  <strong>Bridges:</strong> soldiers break step so their
                  marching frequency never matches the bridge&apos;s natural
                  frequency; engineers add damping (e.g. the Millennium Bridge
                  fix).
                </li>
                <li>
                  <strong>Car suspension:</strong> dampers close to critical
                  damping stop the car bouncing after a bump.
                </li>
              </ul>
            </div>
            </div>
          </details>
        </Card>
      </div>
    </main>
  );
}
