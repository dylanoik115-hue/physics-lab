"use client"

import type { ReactNode } from "react"

export function fmtSig(v: number): string {
  if (!Number.isFinite(v)) return "—"
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

export function fmtFine(v: number): string {
  if (!Number.isFinite(v)) return "—"
  return v.toFixed(4)
}

export function Card({
  title,
  right,
  children,
  className = "",
}: {
  title?: string
  right?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}>
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {title}
          </h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Slider({
  label,
  symbol,
  value,
  min,
  max,
  step,
  unit,
  display,
  onChange,
}: {
  label: string
  symbol?: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  display: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          {label} {symbol && <span className="font-mono text-slate-500">{symbol}</span>}
        </span>
        <span className="font-mono text-xs text-lime-300">
          {display} <span className="text-slate-500">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-lime-400"
      />
    </label>
  )
}

export function Btn({
  children,
  onClick,
  active = false,
  disabled = false,
  title,
  className = "",
}: {
  children: ReactNode
  onClick?: () => void
  active?: boolean
  disabled?: boolean
  title?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={active}
      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
        disabled
          ? "cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600"
          : active
            ? "border-lime-500/50 bg-lime-500/15 text-lime-200"
            : "border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800"
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Stat({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string
  value: string
  unit?: string
  accent?: boolean
}) {
  return (
    <div
      className={`rounded-lg px-3 py-2 ${
        accent ? "border border-lime-500/25 bg-lime-500/5" : "bg-slate-800/50"
      }`}
    >
      <p className="text-[10px] leading-tight text-slate-500">{label}</p>
      <p className={`font-mono text-sm ${accent ? "text-lime-300" : "text-slate-200"}`}>
        {value} {unit && <span className="text-[10px] text-slate-500">{unit}</span>}
      </p>
    </div>
  )
}

export function More({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
      <div className="mt-1 text-[10px] leading-relaxed text-slate-500">{children}</div>
    </details>
  )
}
