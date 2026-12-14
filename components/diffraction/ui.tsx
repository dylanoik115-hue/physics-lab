"use client";

import type { ReactNode } from "react";
import type { Verdict } from "./physics";

export function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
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

export function Slider({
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
        <span className="font-mono text-xs text-violet-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-violet-400"
      />
      {hint && <p className="mt-1 text-[10px] leading-snug text-slate-500">{hint}</p>}
    </label>
  );
}

const TONE: Record<Verdict["tone"], string> = {
  good: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
  edge: "border-amber-400/50 bg-amber-400/10 text-amber-300",
  bad: "border-violet-400/50 bg-violet-400/10 text-violet-300",
};

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  return (
    <div className={`rounded-md border px-3 py-2 ${TONE[verdict.tone]}`}>
      <p className="text-xs font-semibold tracking-wide">{verdict.label}</p>
      <p className="mt-0.5 text-[10px] leading-snug opacity-80">{verdict.detail}</p>
    </div>
  );
}

export function Row({
  k,
  v,
  tone = "slate",
}: {
  k: string;
  v: string;
  tone?: "slate" | "violet" | "emerald" | "sky" | "amber";
}) {
  const c =
    tone === "violet"
      ? "text-violet-300"
      : tone === "emerald"
        ? "text-emerald-400"
        : tone === "sky"
          ? "text-sky-300"
          : tone === "amber"
            ? "text-amber-300"
            : "text-slate-200";
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-400">{k}</dt>
      <dd className={`font-mono text-sm ${c}`}>{v}</dd>
    </div>
  );
}

export function StationHead({
  n,
  title,
  sub,
}: {
  n: number;
  title: string;
  sub: string;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="rounded-md border border-violet-400/50 bg-violet-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-violet-300">
        {n}
      </span>
      <h2 className="text-base font-semibold text-slate-100">{title}</h2>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  );
}

export function More({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-[10px] font-semibold text-slate-500">ⓘ more</summary>
      <div className="mt-1 text-[10px] leading-snug text-slate-500">{children}</div>
    </details>
  );
}
