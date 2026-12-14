"use client";

import { useEffect, useRef } from "react";
import {
  R_MAX_R,
  SHELLS_RU,
  clamp,
  fmtSci,
  gAt,
  gSurface,
  netAxialField,
  neutralPoint,
} from "./physics";

/** Live physics the canvases read every frame — never React state. */
export type LabView = {
  M: number;
  R: number;
  M1: number;
  R1: number;
  M2: number;
  R2: number;
  d: number;
};

const PAD_L = 46;
const PAD_R = 14;
const PAD_T = 12;
const PAD_B = 22;

const ACCENT = "#818cf8";
const GRID = "#1e293b";
const AXIS_TEXT = "#64748b";
const MONO = "9px ui-monospace, monospace";

/** DPR-correct canvas setup; returns null if it is not laid out yet. */
function prep(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return null;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function dashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/* ───────────────── g vs r, centre outward ───────────────── */

/**
 * g against r for the whole planet: linear rise inside (g = GMr/R³),
 * inverse-square fall outside (g = GM/r²), peak exactly at the surface.
 * Drag anywhere to move the r-marker; it writes straight into `marker`.
 */
export function GvsRGraph({
  view,
  marker,
  height,
  shells,
}: {
  view: { current: LabView };
  marker: { current: number };
  height: string;
  /** when on, the equal-Δφ shell radii are ruled onto the same axis */
  shells?: { current: boolean };
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    let dragging = false;

    const setFrom = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const plotW = rect.width - PAD_L - PAD_R;
      if (plotW <= 0) return;
      const t = (clientX - rect.left - PAD_L) / plotW;
      marker.current = clamp(t * R_MAX_R, 0.04, R_MAX_R);
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      setFrom(e.clientX);
    };
    const move = (e: PointerEvent) => {
      if (dragging) setFrom(e.clientX);
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = canvas;
      const p = prep(c);
      if (!p) return;
      const { ctx, w, h } = p;
      const { M, R } = view.current;
      const gs = gSurface(M, R);
      if (!(gs > 0)) return;

      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;
      const yTop = 1.15; // in units of g_surface
      const X = (rU: number) => PAD_L + (rU / R_MAX_R) * plotW;
      const Y = (f: number) => PAD_T + (1 - f / yTop) * plotH;

      // grid + axes
      ctx.lineWidth = 1;
      ctx.strokeStyle = GRID;
      ctx.fillStyle = AXIS_TEXT;
      ctx.font = MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let k = 0; k <= R_MAX_R; k++) {
        const x = X(k);
        ctx.beginPath();
        ctx.moveTo(x, PAD_T);
        ctx.lineTo(x, PAD_T + plotH);
        ctx.stroke();
        ctx.fillText(k === 0 ? "0" : `${k}R`, x, PAD_T + plotH + 4);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const [f, lab] of [
        [1, "gₛ"],
        [0.5, "gₛ/2"],
        [0.25, "gₛ/4"],
        [0, "0"],
      ] as [number, string][]) {
        const y = Y(f);
        ctx.strokeStyle = GRID;
        ctx.beginPath();
        ctx.moveTo(PAD_L, y);
        ctx.lineTo(w - PAD_R, y);
        ctx.stroke();
        ctx.fillStyle = f === 0.25 ? "#94a3b8" : AXIS_TEXT;
        ctx.fillText(lab, PAD_L - 5, y);
      }

      // equal-Δφ shells: the same φ step every time, so Δr grows with 1/g
      if (shells?.current) {
        ctx.save();
        ctx.strokeStyle = "rgba(34,211,238,0.45)";
        ctx.lineWidth = 1;
        for (const s of SHELLS_RU) {
          ctx.beginPath();
          ctx.moveTo(X(s), PAD_T);
          ctx.lineTo(X(s), PAD_T + plotH);
          ctx.stroke();
        }
        ctx.fillStyle = "#67e8f9";
        ctx.font = MONO;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("equal Δφ", PAD_L + 3, PAD_T + 2);
        ctx.restore();
      }

      // r = R (surface) and r = 2R guides
      dashedLine(ctx, X(1), PAD_T, X(1), PAD_T + plotH, "#475569");
      dashedLine(ctx, X(2), Y(0.25), X(2), PAD_T + plotH, "#334155");
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("surface", X(1) + 3, PAD_T + 1);

      // the curve itself
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      const N = 320;
      for (let i = 0; i <= N; i++) {
        const rU = (R_MAX_R * i) / N;
        const y = Y(Math.min(gAt(M, R, rU * R) / gs, yTop));
        const x = X(rU);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.textAlign = "left";
      ctx.fillText("g ∝ r", X(0.28), Y(0.36));
      ctx.fillText("g ∝ 1/r²", X(2.35), Y(0.28));

      // draggable marker
      const rU = clamp(marker.current, 0.04, R_MAX_R);
      const g = gAt(M, R, rU * R);
      const ratio = g / gs;
      const mx = X(rU);
      const my = Y(Math.min(ratio, yTop));
      dashedLine(ctx, mx, PAD_T + plotH, mx, my, "#94a3b8");
      dashedLine(ctx, PAD_L, my, mx, my, "#94a3b8");
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0b0f17";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = "10px ui-monospace, monospace";
      const txt = `r = ${rU.toFixed(2)}R · g = ${fmtSci(g)} N/kg · g/gₛ = ${ratio.toFixed(3)}`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = "#f9a8d4";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(txt, clamp(mx + 6, PAD_L, w - PAD_R - tw), clamp(my - 14, PAD_T, PAD_T + plotH));
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [view, marker, shells]);

  return <canvas ref={ref} className={`${height} w-full cursor-ew-resize touch-none`} />;
}

/* ───────────────── zoomed inset: R → R + 100 km ───────────────── */

/** Same vertical scale as the big graph, so "approximately constant" is literal. */
export function NearSurfaceInset({
  view,
  height,
  span = 1e5,
}: {
  view: { current: LabView };
  height: string;
  span?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const p = prep(canvas);
      if (!p) return;
      const { ctx, w, h } = p;
      const { M, R } = view.current;
      const gs = gSurface(M, R);
      if (!(gs > 0)) return;

      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;
      const yTop = 1.15;
      const X = (hh: number) => PAD_L + (hh / span) * plotW;
      const Y = (f: number) => PAD_T + (1 - f / yTop) * plotH;

      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.fillStyle = AXIS_TEXT;
      ctx.font = MONO;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const [f, lab] of [
        [1, "gₛ"],
        [0.5, "gₛ/2"],
        [0, "0"],
      ] as [number, string][]) {
        const y = Y(f);
        ctx.beginPath();
        ctx.moveTo(PAD_L, y);
        ctx.lineTo(w - PAD_R, y);
        ctx.stroke();
        ctx.fillText(lab, PAD_L - 5, y);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("R", X(0), PAD_T + plotH + 4);
      ctx.fillText(`R + ${Math.round(span / 1000)} km`, X(span), PAD_T + plotH + 4);

      dashedLine(ctx, PAD_L, Y(1), w - PAD_R, Y(1), "#475569");

      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      const N = 120;
      for (let i = 0; i <= N; i++) {
        const hh = (span * i) / N;
        const x = X(hh);
        const y = Y(gAt(M, R, R + hh) / gs);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const drop = (gAt(M, R, R + span) / gs - 1) * 100;
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = "#34d399";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        `${drop.toFixed(2)} % over ${Math.round(span / 1000)} km${
          Math.abs(drop) < 5 ? " — flat to the eye" : ""
        }`,
        PAD_L + 6,
        Y(1) + 8,
      );
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view, span]);

  return <canvas ref={ref} className={`${height} w-full`} />;
}

/* ───────────────── net field along the two-mass axis ───────────────── */

/** Signed net g from body 1 to body 2. It crosses zero exactly at the neutral point. */
export function AxisFieldGraph({ view, height }: { view: { current: LabView }; height: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const p = prep(canvas);
      if (!p) return;
      const { ctx, w, h } = p;
      const { M1, R1, M2, R2, d } = view.current;
      if (!(d > 0)) return;

      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;
      // neutral point — bisection, recomputed every frame
      const n = neutralPoint(M1, M2, d, 90);
      // scale off a point halfway to the neutral point: never degenerate, even for equal masses
      const probe = Math.abs(netAxialField(M1, R1, M2, R2, d, 0.5 * n.x));
      const yMax = Math.max(probe * 2.5, 1e-14);
      const X = (x: number) => PAD_L + (x / d) * plotW;
      const Y = (v: number) => PAD_T + (1 - (v + yMax) / (2 * yMax)) * plotH;

      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.fillStyle = AXIS_TEXT;
      ctx.font = MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const x = X(f * d);
        ctx.beginPath();
        ctx.moveTo(x, PAD_T);
        ctx.lineTo(x, PAD_T + plotH);
        ctx.stroke();
        ctx.fillText(f === 0 ? "M₁" : f === 1 ? "M₂" : `${f}d`, x, PAD_T + plotH + 4);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const v of [yMax, 0, -yMax]) {
        const y = Y(v);
        ctx.strokeStyle = v === 0 ? "#475569" : GRID;
        ctx.beginPath();
        ctx.moveTo(PAD_L, y);
        ctx.lineTo(w - PAD_R, y);
        ctx.stroke();
        ctx.fillStyle = AXIS_TEXT;
        ctx.fillText(v === 0 ? "0" : fmtSci(v, 2), PAD_L - 5, y);
      }

      // curve, clipped to the plot box (it runs to ±∞ at each centre)
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD_L, PAD_T, plotW, plotH);
      ctx.clip();
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      const N = 500;
      let started = false;
      for (let i = 1; i < N; i++) {
        const x = (d * i) / N;
        const v = netAxialField(M1, R1, M2, R2, d, x);
        const px = X(x);
        const py = Y(clamp(v, -yMax * 1.4, yMax * 1.4));
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      const nx = X(n.x);
      dashedLine(ctx, nx, PAD_T, nx, PAD_T + plotH, "#34d399");
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.arc(nx, Y(0), 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "10px ui-monospace, monospace";
      const txt = `net g = 0 at x = ${fmtSci(n.x)} m  (${(n.x / d).toFixed(4)} d)`;
      const tw = ctx.measureText(txt).width;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(txt, clamp(nx - tw - 6, PAD_L + 2, w - PAD_R - tw), PAD_T + 2);

      ctx.fillStyle = AXIS_TEXT;
      ctx.fillText("+ = pulled toward M₂", PAD_L + 4, PAD_T + plotH - 12);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={ref} className={`${height} w-full`} />;
}
