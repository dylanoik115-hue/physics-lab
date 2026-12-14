"use client";

import { useEffect, useRef } from "react";
import { maxOrder, nSlitIntensity } from "./physics";

export type CompareView = {
  dM: number;
  lambdaNm: number;
  /** number of illuminated grating lines used for the sharp curve */
  nSlits: number;
  /** include the single-slit envelope (slit width = d/2) */
  envelope: boolean;
  /** order to mark */
  order: number;
};

const PAD_L = 34;
const PAD_R = 10;
const PAD_T = 12;
const PAD_B = 22;

const DOUBLE = "#38bdf8";
const GRATING = "#fbbf24";

/**
 * I vs sinθ for 2 slits and for N slits, from the same N-slit interference
 * function. Each pixel column is super-sampled and the maximum taken, so the
 * narrow principal maxima of the grating cannot fall between samples.
 */
export default function ComparisonGraph({
  view,
  height,
}: {
  view: { current: CompareView };
  height: string;
}) {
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

      const { dM, lambdaNm, nSlits, envelope, order } = view.current;
      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;
      if (plotW < 8 || plotH < 8) return;
      const b = envelope ? dM / 2 : 0;

      const x = (s: number) => PAD_L + ((s + 1) / 2) * plotW;
      const y = (v: number) => PAD_T + (1 - v) * plotH;

      // grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#1e293b";
      ctx.font = "9px ui-monospace, monospace";
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const s of [-1, -0.5, 0, 0.5, 1]) {
        const xx = x(s);
        ctx.beginPath();
        ctx.moveTo(xx, PAD_T);
        ctx.lineTo(xx, PAD_T + plotH);
        ctx.stroke();
        ctx.fillText(s.toString(), xx, PAD_T + plotH + 4);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const v of [0, 0.5, 1]) {
        const yy = y(v);
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(w - PAD_R, yy);
        ctx.stroke();
        ctx.fillText(v.toString(), PAD_L - 4, yy);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.fillText("sin θ", PAD_L + plotW - 26, PAD_T + plotH + 12);

      // principal-maxima markers: sinθ = nλ/d
      const nMax = maxOrder(dM, lambdaNm);
      ctx.setLineDash([2, 3]);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let n = -nMax; n <= nMax; n++) {
        const s = (n * lambdaNm * 1e-9) / dM;
        if (Math.abs(s) > 1) continue;
        const xx = x(s);
        const isSel = Math.abs(n) === order;
        ctx.strokeStyle = isSel ? "rgba(251,191,36,0.55)" : "#243044";
        ctx.beginPath();
        ctx.moveTo(xx, PAD_T);
        ctx.lineTo(xx, PAD_T + plotH);
        ctx.stroke();
        ctx.fillStyle = isSel ? GRATING : "#475569";
        ctx.fillText(`${n}`, xx, PAD_T - 1);
      }
      ctx.setLineDash([]);

      // curves — per-pixel max of 10 sub-samples
      const SUB = 10;
      const curve = (slits: number, color: string, fillAlpha: number, lineWidth: number) => {
        const pts: [number, number][] = [];
        for (let px = 0; px <= plotW; px++) {
          const s0 = -1 + (2 * px) / plotW;
          const s1 = -1 + (2 * (px + 1)) / plotW;
          let peak = 0;
          for (let k = 0; k < SUB; k++) {
            const s = s0 + ((s1 - s0) * k) / SUB;
            const v = nSlitIntensity(slits, dM, lambdaNm, s, b);
            if (v > peak) peak = v;
          }
          pts.push([PAD_L + px, y(Math.min(1, peak))]);
        }
        ctx.beginPath();
        ctx.moveTo(pts[0][0], PAD_T + plotH);
        for (const [px, py] of pts) ctx.lineTo(px, py);
        ctx.lineTo(pts[pts.length - 1][0], PAD_T + plotH);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.globalAlpha = fillAlpha;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      curve(2, DOUBLE, 0.16, 1.1);
      curve(Math.max(2, Math.round(nSlits)), GRATING, 0.3, 1.4);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={canvasRef} className={`${height} w-full`} />;
}
