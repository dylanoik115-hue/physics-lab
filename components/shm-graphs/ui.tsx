"use client";

import type { ReactNode } from "react";

export const ACCENT = "#2dd4bf"; // teal-400
export const COL_X = "#2dd4bf"; // teal-400  — displacement
export const COL_V = "#38bdf8"; // sky-400   — velocity
export const COL_A = "#fbbf24"; // amber-400 — acceleration
export const COL_FIT = "#f472b6"; // pink-400  — best-fit line through the traced points
export const COL_REF = "#64748b"; // slate-500 — ideal a = −ω²x reference
export const COL_PROBE = "#fb7185"; // rose-400 — movable probe
export const GRID = "rgba(148,163,184,0.10)";
export const AXIS = "rgba(148,163,184,0.38)";
export const BG = "#0a101c";
export const MONO = "ui-monospace, Menlo, monospace";

/** Fixed-dp format that never prints "-0.00". */
export function fmt(v: number, dp = 2): string {
  const eps = 0.5 * Math.pow(10, -dp);
  const x = Math.abs(v) < eps ? 0 : v;
  return x.toFixed(dp);
}

/** Angle as a multiple of π, to 3 dp. */
export function inPi(rad: number): string {
  return `${fmt(rad / Math.PI, 3)}π`;
}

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
          <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: ACCENT }}>
            {title}
          </h2>
          {badge ? (
            <span className="rounded-full border border-teal-700/60 bg-teal-900/30 px-2 py-0.5 font-mono text-[11px] text-teal-300">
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
  disabled = false,
  onChange,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className={`block ${disabled ? "opacity-40" : ""}`}>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-teal-300">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
        style={{ accentColor: ACCENT }}
      />
    </label>
  );
}

export function Btn({
  children,
  onClick,
  active = false,
  tone = "teal",
  title,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  tone?: "teal" | "slate";
  title?: string;
}) {
  const on =
    tone === "teal"
      ? "border-teal-500 bg-teal-500/20 text-teal-200"
      : "border-slate-500 bg-slate-500/20 text-slate-100";
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={
        "rounded-md border px-3 py-1.5 text-xs transition-colors sm:text-sm " +
        (active
          ? on
          : "border-slate-700 bg-slate-800/70 text-slate-200 hover:border-teal-600 hover:text-teal-200")
      }
    >
      {children}
    </button>
  );
}

const TONES: Record<string, string> = {
  teal: "#2dd4bf",
  sky: "#38bdf8",
  amber: "#fbbf24",
  emerald: "#34d399",
  rose: "#fb7185",
  pink: "#f472b6",
  slate: "#cbd5e1",
};

export function Stat({
  label,
  value,
  sub,
  tone = "teal",
}: {
  label: ReactNode;
  value: string;
  sub?: ReactNode;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="font-mono text-base" style={{ color: TONES[tone] ?? TONES.teal }}>
        {value}
      </div>
      {sub ? <div className="text-[11px] leading-snug text-slate-500">{sub}</div> : null}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-[11px] font-semibold text-slate-500 hover:text-teal-300">
        &#9432; more
      </summary>
      <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{children}</div>
    </details>
  );
}

/** Shared canvas set-up: DPR-correct sizing + dark clear. Returns null if unlaid-out. */
export function prepCanvas(
  canvas: HTMLCanvasElement,
  bg = BG,
): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return null;
  const wDev = Math.round(w * dpr);
  const hDev = Math.round(h * dpr);
  if (canvas.width !== wDev || canvas.height !== hDev) {
    canvas.width = wDev;
    canvas.height = hDev;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  return { ctx, w, h };
}

export function arrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ang: number,
  size: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(ang - 0.42), y - size * Math.sin(ang - 0.42));
  ctx.lineTo(x - size * Math.cos(ang + 0.42), y - size * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
}
