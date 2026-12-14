"use client"

import type { ReactNode } from "react"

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
      {(title || right) && (
        <div className="mb-3 flex items-baseline justify-between gap-2">
          {title && (
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{title}</h2>
          )}
          {right}
        </div>
      )}
      {children}
    </section>
  )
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
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  hint?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className="font-mono text-xs text-cyan-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-cyan-400"
      />
      {hint && <p className="mt-1 text-[10px] leading-snug text-slate-500">{hint}</p>}
    </label>
  )
}

export function Chip({
  active,
  onClick,
  children,
  className = "",
}: {
  active?: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "border-cyan-400/60 bg-cyan-400/10 text-cyan-300"
          : "border-slate-700 text-slate-300 hover:bg-slate-800"
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Row({
  k,
  v,
  tone = "text-slate-200",
}: {
  k: ReactNode
  v: ReactNode
  tone?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-400">{k}</dt>
      <dd className={`font-mono text-sm ${tone}`}>{v}</dd>
    </div>
  )
}

const SUP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
}

function sup(e: number): string {
  return String(e)
    .split("")
    .map((c) => SUP[c] ?? c)
    .join("")
}

/** 4.2166e7 → "4.22×10⁷" */
export function fmtSci(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return "—"
  if (v === 0) return "0"
  let e = Math.floor(Math.log10(Math.abs(v)))
  let mant = v / 10 ** e
  if (Math.abs(Number(mant.toFixed(sig - 1))) >= 10) {
    e += 1
    mant = v / 10 ** e
  }
  return `${mant.toFixed(sig - 1)}×10${sup(e)}`
}

/** Plain decimal when the magnitude is human-sized, scientific otherwise. */
export function fmtAuto(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return "—"
  const a = Math.abs(v)
  if (a === 0) return "0"
  if (a >= 0.01 && a < 1e5) {
    const e = Math.floor(Math.log10(a))
    return v.toFixed(Math.max(0, sig - 1 - e))
  }
  return fmtSci(v, sig)
}

/** 86164 → "23 h 56 min" */
export function fmtTime(s: number): string {
  if (!Number.isFinite(s)) return "—"
  if (s < 120) return `${s.toFixed(0)} s`
  let h = Math.floor(s / 3600)
  let m = Math.round((s - h * 3600) / 60)
  if (m === 60) {
    h += 1
    m = 0
  }
  if (h === 0) return `${m} min`
  return `${h} h ${m} min`
}
