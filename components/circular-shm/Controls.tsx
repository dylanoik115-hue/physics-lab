"use client";

import { memo } from "react";
import { TWO_PI, type SimParams, type StartMode } from "./sim";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  sub?: string;
  onChange: (v: number) => void;
}

function Slider({ label, value, min, max, step, display, sub, onChange }: SliderProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span className="font-mono text-xs text-slate-200">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full accent-violet-500"
      />
      {sub && <p className="mt-0.5 font-mono text-[10px] text-slate-500">{sub}</p>}
    </div>
  );
}

interface ControlsProps {
  params: SimParams;
  playing: boolean;
  onParams: (patch: Partial<SimParams>) => void;
  onMode: (mode: StartMode) => void;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
}

function Controls({ params, playing, onParams, onMode, onPlayPause, onStep, onReset }: ControlsProps) {
  const { omega, x0, phi, mode } = params;
  const T = TWO_PI / omega;
  const phiDeg = Math.round((phi * 180) / Math.PI);
  const segBase = "px-3 py-1.5 text-xs transition-colors";
  const segOn = `${segBase} bg-violet-600 text-white`;
  const segOff = `${segBase} bg-transparent text-slate-400 hover:text-slate-200`;
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
        <b>Try first:</b> Pause, then press Step +π/4 four times.
      </div>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        <Slider
          label="Angular frequency ω"
          value={omega}
          min={0.5}
          max={6}
          step={0.1}
          display={`${omega.toFixed(1)} rad/s`}
          sub={`T = 2π/ω = ${T.toFixed(2)} s · f = ${(1 / T).toFixed(2)} Hz`}
          onChange={(v) => onParams({ omega: v })}
        />
        <Slider
          label="Amplitude x₀ (= radius)"
          value={x0}
          min={0.3}
          max={1}
          step={0.05}
          display={`${x0.toFixed(2)} m`}
          sub="turntable radius = shadow amplitude"
          onChange={(v) => onParams({ x0: v })}
        />
        <Slider
          label="Phase offset φ"
          value={phi}
          min={-Math.PI}
          max={Math.PI}
          step={Math.PI / 36}
          display={`${phi >= 0 ? "+" : "−"}${Math.abs(phi).toFixed(2)} rad (${phiDeg}°)`}
          sub="shifts where the motion starts in its cycle"
          onChange={(v) => onParams({ phi: v })}
        />
        <div>
          <span className="text-xs font-medium text-slate-400">Start convention</span>
          <div className="mt-1.5 grid grid-cols-2 overflow-hidden rounded-lg border border-slate-700">
            <button type="button" className={mode === "sin" ? segOn : segOff} onClick={() => onMode("sin")}>
              sin · start at x = 0
            </button>
            <button type="button" className={mode === "cos" ? segOn : segOff} onClick={() => onMode("cos")}>
              cos · start at +x₀
            </button>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-slate-500">switching restarts at t = 0</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3.5">
        <button
          type="button"
          onClick={onPlayPause}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={onStep}
          title="Advance phase by exactly π/4 (45° = T/8), paused — for freeze-frame study"
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-violet-500 hover:text-white"
        >
          Step +π/4
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-violet-500 hover:text-white"
        >
          Reset
        </button>
        <p className="ml-auto text-[11px] text-slate-500">each Step = π/4 = T/8</p>
      </div>
    </section>
  );
}

export default memo(Controls);
