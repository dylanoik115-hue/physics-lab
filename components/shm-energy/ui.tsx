"use client";

import type { ReactNode } from "react";

export function Card({
  title,
  right,
  children,
  className = "",
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}>
      {title && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            {title}
          </h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Slider({
  label,
  symbol,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  symbol: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          {label} <span className="font-mono text-slate-500">{symbol}</span>
        </span>
        <span className="font-mono text-xs text-emerald-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-emerald-400"
      />
    </label>
  );
}

/** Bar that grows right for positive values and left for negative ones. */
export function SignedBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const frac = max > 0 ? Math.min(1, Math.abs(value) / max) : 0;
  const style =
    value >= 0
      ? { left: "50%", width: `${frac * 50}%` }
      : { right: "50%", width: `${frac * 50}%` };
  return (
    <div className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-800">
      <div className="absolute inset-y-0 left-1/2 w-px bg-slate-600" />
      <div className={`absolute inset-y-0 rounded-full ${color}`} style={style} />
    </div>
  );
}

export function Row({
  label,
  value,
  valueClass = "text-slate-200",
}: {
  label: ReactNode;
  value: ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`font-mono text-sm ${valueClass}`}>{value}</span>
    </div>
  );
}
