"use client";

import type { ReactNode } from "react";

export const ACCENT = "#34d399";

export function Card({
  title,
  badge,
  children,
}: {
  title?: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      {title ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2
            className="text-sm font-semibold uppercase tracking-wider"
            style={{ color: ACCENT }}
          >
            {title}
          </h2>
          {badge ? (
            <span className="rounded-full border border-emerald-700/60 bg-emerald-900/30 px-2 py-0.5 text-[11px] text-emerald-300">
              {badge}
            </span>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-emerald-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: ACCENT }}
      />
    </label>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "emerald",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "emerald" | "amber" | "sky" | "rose";
}) {
  const colors: Record<string, string> = {
    emerald: "#34d399",
    amber: "#fbbf24",
    sky: "#38bdf8",
    rose: "#fb7185",
  };
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="font-mono text-lg" style={{ color: colors[tone] }}>
        {value}
      </div>
      {sub ? <div className="text-[11px] text-slate-500">{sub}</div> : null}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  active = false,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-md border px-3 py-1.5 text-sm transition-colors " +
        (active
          ? "border-emerald-500 bg-emerald-500/20 text-emerald-200"
          : "border-slate-700 bg-slate-800/70 text-slate-200 hover:border-emerald-600 hover:text-emerald-200")
      }
    >
      {children}
    </button>
  );
}
