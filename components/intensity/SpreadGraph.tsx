"use client";

import { useEffect, useRef } from "react";
import { GEOMETRIES, R_MAX, R_MIN, type Geometry } from "./physics";

export type GraphView = { rDet: number; geometry: Geometry; logMode: boolean };

const PAD_L = 42;
const PAD_R = 12;
const PAD_T = 10;
const PAD_B = 20;

/** normalised curves: value relative to r = 1 m */
const REL_I: Record<Geometry, (r: number) => number> = {
  sphere: (r) => 1 / (r * r),
  hemisphere: (r) => 1 / (r * r),
  ripple: (r) => 1 / r,
  beam: () => 1,
};
const REL_A: Record<Geometry, (r: number) => number> = {
  sphere: (r) => 1 / r,
  hemisphere: (r) => 1 / r,
  ripple: (r) => 1 / Math.sqrt(r),
  beam: () => 1,
};

const SLOPE_I: Record<Geometry, string> = { sphere: "−2", hemisphere: "−2", ripple: "−1", beam: "0" };
const SLOPE_A: Record<Geometry, string> = { sphere: "−1", hemisphere: "−1", ripple: "−½", beam: "0" };

// draw order: active curve re-drawn last on top
const ORDER: Geometry[] = ["beam", "ripple", "hemisphere", "sphere"];

/**
 * Raw 2D canvas, own rAF loop reading a mutable view object via ref —
 * zero React state per frame while the detector slider is dragged.
 */
export default function SpreadGraph({
  view,
  kind,
  height,
}: {
  view: { current: GraphView };
  kind: "I" | "A";
  height: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    const rel = kind === "I" ? REL_I : REL_A;
    const slopes = kind === "I" ? SLOPE_I : SLOPE_A;
    // log-axis floor: steepest curve's value at R_MAX, with headroom
    const yMinLog = kind === "I" ? -2.75 : -1.45;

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

      const { rDet, geometry, logMode } = view.current;
      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;

      const x = (r: number) =>
        logMode
          ? PAD_L + (Math.log10(r) / Math.log10(R_MAX)) * plotW
          : PAD_L + ((r - R_MIN) / (R_MAX - R_MIN)) * plotW;
      const y = (v: number) => {
        if (logMode) {
          const lv = Math.log10(Math.max(v, 10 ** yMinLog));
          return PAD_T + (-lv / -yMinLog) * plotH;
        }
        return PAD_T + (1 - v / 1.05) * plotH;
      };

      // grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#1e293b";
      ctx.font = "9px ui-monospace, monospace";
      ctx.fillStyle = "#64748b";

      const xTicks = logMode ? [1, 2, 5, 10, 20] : [1, 5, 10, 15, 20];
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const r of xTicks) {
        const xx = x(r);
        ctx.beginPath();
        ctx.moveTo(xx, PAD_T);
        ctx.lineTo(xx, PAD_T + plotH);
        ctx.stroke();
        ctx.fillText(`${r}`, xx, PAD_T + plotH + 4);
      }
      ctx.fillText("r / m", PAD_L + plotW - 16, PAD_T + 2);

      const yTicks = logMode
        ? kind === "I"
          ? [1, 0.1, 0.01]
          : [1, 0.5, 0.1]
        : [0, 0.5, 1];
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const v of yTicks) {
        const yy = y(v);
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(w - PAD_R, yy);
        ctx.stroke();
        ctx.fillText(v === 0.01 ? "0.01" : `${v}`, PAD_L - 4, yy);
      }

      // curves — normalised to the value at 1 m so all four overlay
      const N = 140;
      const curve = (g: Geometry, active: boolean) => {
        const geo = GEOMETRIES[g];
        ctx.globalAlpha = active ? 1 : 0.4;
        ctx.strokeStyle = geo.color;
        ctx.lineWidth = active ? 2.25 : 1.25;
        ctx.setLineDash(g === "hemisphere" ? [5, 4] : []);
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const r = logMode
            ? 10 ** ((Math.log10(R_MAX) * i) / N)
            : R_MIN + ((R_MAX - R_MIN) * i) / N;
          const xx = x(r);
          const yy = y(rel[g](r));
          if (i === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      };
      for (const g of ORDER) if (g !== geometry) curve(g, false);
      curve(geometry, true);

      // slope labels — only meaningful in log-log, where power laws are straight
      if (logMode) {
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "left";
        const at = 13;
        const labels: [Geometry, number][] = [
          ["sphere", -10], // covers hemisphere (same slope)
          ["ripple", -10],
          ["beam", 10],
        ];
        for (const [g, dy] of labels) {
          ctx.fillStyle = GEOMETRIES[g].color;
          ctx.fillText(`slope ${slopes[g]}`, x(at) + 4, y(rel[g](at)) + dy);
        }
      }

      // detector marker on the active curve
      const vDet = rel[geometry](rDet);
      const mx = x(rDet);
      const my = y(vDet);
      ctx.strokeStyle = "#475569";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(mx, PAD_T + plotH);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = GEOMETRIES[geometry].color;
      ctx.beginPath();
      ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0b0f17";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view, kind]);

  return <canvas ref={canvasRef} className={`${height} w-full`} />;
}
