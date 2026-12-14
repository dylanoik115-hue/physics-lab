"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  advance,
  COLORS,
  createSim,
  formulasFor,
  pokeSample,
  readoutOf,
  resetSim,
  stepQuarterTurn,
  TWO_PI,
  type Readout,
  type Sim,
  type SimParams,
  type StartMode,
} from "./sim";
import Scene3D from "./Scene3D";
import PhasorPanel from "./PhasorPanel";
import Controls from "./Controls";
import NoticeCard from "./NoticeCard";

const fmt = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2)}`;

function Chip({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div
      className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
      style={color ? { borderLeft: `3px solid ${color}` } : undefined}
    >
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-sm text-slate-100">{value}</p>
      {sub && <p className="font-mono text-[10px] text-slate-500">{sub}</p>}
    </div>
  );
}

function ReadoutBar({ r, params }: { r: Readout; params: SimParams }) {
  const f = formulasFor(params.mode);
  const { omega, x0 } = params;
  const rev = Math.floor(r.theta / TWO_PI);
  const rem = ((r.theta % TWO_PI) + TWO_PI) % TWO_PI;
  const deg = Math.round((rem * 180) / Math.PI);
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      <Chip label="time t" value={`${r.t.toFixed(2)} s`} />
      <Chip
        label="phase ωt + φ (mod 2π)"
        value={`${rem.toFixed(2)} rad · ${deg}°`}
        sub={rev > 0 ? `${rev} rev completed` : "first revolution"}
      />
      <Chip label={`x = ${f.x}`} value={`${fmt(r.x)} m`} color={COLORS.x} />
      <Chip label={`v = ${f.v}`} value={`${fmt(r.v)} m/s`} color={COLORS.v} />
      <Chip label={`a = ${f.a}`} value={`${fmt(r.a)} m/s²`} color={COLORS.a} />
      <Chip
        label="phasor magnitudes"
        value={`x₀ ${x0.toFixed(2)} · ωx₀ ${(omega * x0).toFixed(2)}`}
        sub={`ω²x₀ ${(omega * omega * x0).toFixed(2)}`}
      />
    </div>
  );
}

export default function CircularShmLab() {
  const simRef = useRef<Sim | null>(null);
  if (!simRef.current) simRef.current = createSim();
  const sim = simRef.current;

  const [params, setParams] = useState<SimParams>({ ...sim.params });
  const [playing, setPlaying] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [readout, setReadout] = useState<Readout>(() => readoutOf(sim));

  // single driver: advances time, fans out to canvas subscribers, throttles React readouts to ~5 Hz
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastReadout = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      advance(sim, dt);
      sim.subscribers.forEach((f) => f(sim));
      if (now - lastReadout > 200) {
        lastReadout = now;
        setReadout(readoutOf(sim));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sim]);

  const onParams = useCallback(
    (patch: Partial<SimParams>) => {
      Object.assign(sim.params, patch);
      if (!sim.playing) pokeSample(sim);
      setParams((p) => ({ ...p, ...patch }));
    },
    [sim],
  );

  const onMode = useCallback(
    (mode: StartMode) => {
      sim.params.mode = mode;
      resetSim(sim);
      setParams((p) => ({ ...p, mode }));
      setReadout(readoutOf(sim));
    },
    [sim],
  );

  const onPlayPause = useCallback(() => {
    sim.playing = !sim.playing;
    setPlaying(sim.playing);
  }, [sim]);

  const onStep = useCallback(() => {
    stepQuarterTurn(sim);
    setPlaying(false);
    setReadout(readoutOf(sim));
  }, [sim]);

  const onReset = useCallback(() => {
    resetSim(sim);
    setReadout(readoutOf(sim));
  }, [sim]);

  const onBestView = useCallback(() => setResetToken((n) => n + 1), []);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200">
      <div className="mx-auto max-w-[1500px] px-4 py-6 lg:px-8">
        <header>
          <Link href="/" className="text-xs text-slate-500 transition-colors hover:text-slate-300">
            ← physics sims
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-100">
            Circular motion ↔ SHM
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">
            SHM is the projection of uniform circular motion — <span style={{ color: COLORS.v }}>v</span>{" "}
            leads <span style={{ color: COLORS.x }}>x</span> by π/2,{" "}
            <span style={{ color: COLORS.a }}>a</span> antiphase with x.
          </p>
        </header>

        <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section className="relative h-[420px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 sm:h-[520px] xl:h-[600px]">
            <Scene3D sim={sim} resetToken={resetToken} />
            <div className="pointer-events-none absolute left-3 top-3 z-10 text-[11px] leading-tight text-slate-500">
              peg on turntable → shadow on screen → strip records x(t)
            </div>
            <button
              type="button"
              onClick={onBestView}
              className="absolute right-3 top-3 z-10 rounded-md border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 backdrop-blur transition-colors hover:border-violet-500 hover:text-white"
            >
              Best view
            </button>
            <div className="pointer-events-none absolute bottom-2 left-3 z-10 text-[11px] text-slate-600">
              drag to orbit · scroll to zoom
            </div>
          </section>

          <section className="h-[560px] overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 xl:h-[600px]">
            <PhasorPanel sim={sim} mode={params.mode} />
          </section>
        </div>

        <ReadoutBar r={readout} params={params} />

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Controls
            params={params}
            playing={playing}
            onParams={onParams}
            onMode={onMode}
            onPlayPause={onPlayPause}
            onStep={onStep}
            onReset={onReset}
          />
          <NoticeCard />
        </div>
      </div>
    </div>
  );
}
