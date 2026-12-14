"use client";

import { useEffect, useRef } from "react";
import { slitFromSin } from "./physics";

export type SlitView = { b: number; lambda: number; sinAxis: boolean };

const PAD_L = 40;
const PAD_R = 14;
const PAD_T = 16;
const AXIS_H = 24;
const STRIP_H = 30;
const GAP = 8;
const MAG = 20; // magnification factor for the faint "secondary maxima" trace

/**
 * I/I₀ against angle for a single slit — the real sinc² function, sampled per pixel.
 * The strip underneath is the same numbers rendered as screen brightness, so the
 * central maximum's double width is visible as well as plotted.
 */
export default function SinglePattern({ view }: { view: { current: SlitView } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { b, lambda, sinAxis } = view.current;
      const plotW = Math.max(10, w - PAD_L - PAD_R);
      const plotH = Math.max(20, h - PAD_T - AXIS_H - GAP - STRIP_H);
      const y0 = PAD_T + plotH; // I = 0 line
      const yTop = PAD_T;

      // x ↔ angle. Two axis choices, same physics.
      const sinOfPx = (px: number) => {
        const u = px / plotW; // 0..1
        if (sinAxis) return -1 + 2 * u;
        const th = (-90 + 180 * u) * (Math.PI / 180);
        return Math.sin(th);
      };
      const pxOfSin = (s: number) => {
        if (sinAxis) return PAD_L + ((s + 1) / 2) * plotW;
        const th = Math.asin(Math.max(-1, Math.min(1, s)));
        return PAD_L + ((th * (180 / Math.PI) + 90) / 180) * plotW;
      };
      const yOfI = (I: number) => y0 - Math.max(0, Math.min(1.02, I)) * plotH;

      ctx.font = "9px ui-monospace, Menlo, monospace";

      // grid
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const I of [0, 0.5, 1]) {
        const yy = yOfI(I);
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(w - PAD_R, yy);
        ctx.stroke();
        ctx.fillText(I.toFixed(1), PAD_L - 5, yy);
      }
      ctx.save();
      ctx.translate(11, PAD_T + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillText("I / I₀", 0, 0);
      ctx.restore();

      // shade the central maximum
      const sMin = lambda / b;
      const hasMin = sMin <= 1;
      if (hasMin) {
        ctx.fillStyle = "rgba(167,139,250,0.10)";
        ctx.fillRect(pxOfSin(-sMin), yTop, pxOfSin(sMin) - pxOfSin(-sMin), plotH);
      }

      // magnified trace first, so the true curve sits on top
      ctx.strokeStyle = "rgba(167,139,250,0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let px = 0; px <= plotW; px++) {
        const I = Math.min(1, slitFromSin(sinOfPx(px), b, lambda) * MAG);
        const X = PAD_L + px;
        const Y = yOfI(I);
        if (px === 0) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(167,139,250,0.65)";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`faint trace = I ×${MAG} (secondary maxima)`, PAD_L + 6, PAD_T + 2);

      // the real curve
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = 0; px <= plotW; px++) {
        const I = slitFromSin(sinOfPx(px), b, lambda);
        const X = PAD_L + px;
        const Y = yOfI(I);
        if (px === 0) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
      }
      ctx.stroke();

      // minima markers: sinθ = nλ/b
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      for (let n = 1; n <= 6; n++) {
        const s = (n * lambda) / b;
        if (s > 1) break;
        for (const sign of [-1, 1]) {
          const X = pxOfSin(sign * s);
          ctx.strokeStyle = n === 1 ? "rgba(251,191,36,0.85)" : "rgba(148,163,184,0.30)";
          ctx.setLineDash(n === 1 ? [4, 4] : [2, 4]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(X, yTop);
          ctx.lineTo(X, y0);
          ctx.stroke();
          ctx.setLineDash([]);
          if (n <= 3) {
            ctx.fillStyle = n === 1 ? "#fbbf24" : "#64748b";
            ctx.fillText(`${n === 1 ? "" : n}λ/b`, X, y0 + 3);
          }
        }
      }

      // central-max width arrow — the "double width" fact, drawn to scale
      if (hasMin) {
        const xa = pxOfSin(-sMin);
        const xb = pxOfSin(sMin);
        const ay = y0 - 13; // sits on the base of the central max, between the two zeros
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(xa, ay);
        ctx.lineTo(xb, ay);
        for (const [x, dir] of [
          [xa, 1],
          [xb, -1],
        ] as [number, number][]) {
          ctx.moveTo(x, ay);
          ctx.lineTo(x + 5 * dir, ay - 4);
          ctx.moveTo(x, ay);
          ctx.lineTo(x + 5 * dir, ay + 4);
        }
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.textBaseline = "bottom";
        ctx.textAlign = "center";
        const lo = PAD_L + 52;
        const hi = Math.max(lo, w - PAD_R - 52);
        ctx.fillText("central max = 2λ/b", Math.min(hi, Math.max(lo, (xa + xb) / 2)), ay - 4);
      } else {
        ctx.fillStyle = "#fbbf24";
        ctx.textBaseline = "top";
        ctx.textAlign = "left";
        ctx.fillText("λ > b — no minimum: central max fills every angle", PAD_L + 6, yTop + 16);
      }

      // x-axis ticks
      ctx.fillStyle = "#64748b";
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      const ticks = sinAxis ? [-1, -0.5, 0, 0.5, 1] : [-90, -60, -30, 0, 30, 60, 90];
      for (const tv of ticks) {
        const X = sinAxis
          ? pxOfSin(tv)
          : PAD_L + ((tv + 90) / 180) * plotW;
        ctx.fillText(sinAxis ? tv.toFixed(1) : `${tv}°`, X, y0 + 12);
      }
      ctx.textAlign = "right";
      ctx.fillText(sinAxis ? "sin θ" : "θ", w - PAD_R, y0 + 12);

      // ── brightness strip: the same I, as the eye would see it on a screen ──
      const stripY = y0 + AXIS_H + GAP;
      for (let px = 0; px < plotW; px++) {
        const I = slitFromSin(sinOfPx(px), b, lambda);
        const v = Math.pow(Math.min(1, I), 0.45);
        ctx.fillStyle = `rgb(${Math.round(30 + 166 * v)},${Math.round(20 + 161 * v)},${Math.round(50 + 203 * v)})`;
        ctx.fillRect(PAD_L + px, stripY, 1.5, STRIP_H);
      }
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.strokeRect(PAD_L, stripY, plotW, STRIP_H);
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("screen", PAD_L - 5, stripY + STRIP_H / 2);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={canvasRef} className="h-[290px] w-full sm:h-[330px]" />;
}
