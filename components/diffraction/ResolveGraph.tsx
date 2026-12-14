"use client";

import { useEffect, useRef } from "react";
import { APERTURES, type Aperture } from "./physics";

export type ResolveView = {
  b: number;
  lambda: number;
  /** angular separation of the two sources, in radians */
  sep: number;
  /** exact angle of the first minimum, radians */
  theta1: number;
  ap: Aperture;
};

const PAD_L = 38;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 26;
const I_MAX = 2.15;

/**
 * Two incoherent point sources seen through one aperture.
 * Both individual patterns and their sum are computed per pixel from the real
 * sinc² / Airy functions — the dip between the peaks is measured, not asserted.
 */
export default function ResolveGraph({ view }: { view: { current: ResolveView } }) {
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

      const { b, lambda, sep, theta1, ap } = view.current;
      const I = APERTURES[ap].intensity;
      const plotW = Math.max(10, w - PAD_L - PAD_R);
      const plotH = Math.max(20, h - PAD_T - PAD_B);
      const y0 = PAD_T + plotH;

      const span = 3 * theta1; // axis runs ±3 θ_min, so the ratio is what you read
      const thOfPx = (px: number) => -span + (2 * span * px) / plotW;
      const pxOfTh = (t: number) => PAD_L + ((t + span) / (2 * span)) * plotW;
      const yOfI = (v: number) => y0 - (Math.max(0, v) / I_MAX) * plotH;

      const tA = -sep / 2;
      const tB = sep / 2;

      ctx.font = "9px ui-monospace, Menlo, monospace";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const v of [0, 1, 2]) {
        const yy = yOfI(v);
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(w - PAD_R, yy);
        ctx.stroke();
        ctx.fillText(v.toFixed(0), PAD_L - 5, yy);
      }

      // sample once, reuse for curves and for the measured dip
      const n = plotW | 0;
      const sum = new Float64Array(n + 1);
      const ia = new Float64Array(n + 1);
      const ib = new Float64Array(n + 1);
      for (let px = 0; px <= n; px++) {
        const t = thOfPx(px);
        const a = I(t - tA, b, lambda);
        const bb = I(t - tB, b, lambda);
        ia[px] = a;
        ib[px] = bb;
        sum[px] = a + bb;
      }

      const line = (arr: Float64Array, colour: string, width: number, dash: number[]) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        for (let px = 0; px <= n; px++) {
          const X = PAD_L + px;
          const Y = yOfI(arr[px]);
          if (px === 0) ctx.moveTo(X, Y);
          else ctx.lineTo(X, Y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      line(ia, "rgba(56,189,248,0.75)", 1.1, [4, 3]);
      line(ib, "rgba(251,191,36,0.75)", 1.1, [4, 3]);
      line(sum, "#a78bfa", 2.2, []);

      // measured peak and central dip of the SUM
      let peak = 0;
      for (let px = 0; px <= n; px++) if (sum[px] > peak) peak = sum[px];
      const mid = Math.round(n / 2);
      let dip = sum[mid];
      for (let px = mid - 3; px <= mid + 3; px++) {
        if (px >= 0 && px <= n && sum[px] < dip) dip = sum[px];
      }
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.setLineDash([2, 3]);
      for (const v of [peak, dip]) {
        ctx.beginPath();
        ctx.moveTo(PAD_L, yOfI(v));
        ctx.lineTo(w - PAD_R, yOfI(v));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.fillText(
        `dip ${(((peak - dip) / peak) * 100).toFixed(1)}% below the peaks`,
        PAD_L + 6,
        yOfI(dip) - 8,
      );

      // source positions
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      for (const [t, colour, name] of [
        [tA, "#38bdf8", "S₁"],
        [tB, "#fbbf24", "S₂"],
      ] as [number, string, string][]) {
        const X = pxOfTh(t);
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(X, PAD_T);
        ctx.lineTo(X, y0);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = colour;
        ctx.fillText(name, X, PAD_T - 1);
      }

      // the Rayleigh construction: first minimum of S₁ slides onto the peak of S₂
      const tMin = tA + theta1;
      const Xm = pxOfTh(tMin);
      ctx.strokeStyle = "#f43f5e";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(Xm, PAD_T);
      ctx.lineTo(Xm, y0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fb7185";
      ctx.textAlign = Xm > w * 0.7 ? "right" : "left";
      ctx.textBaseline = "middle";
      ctx.fillText("1st min of S₁", Xm + (Xm > w * 0.7 ? -4 : 4), PAD_T + plotH * 0.36);

      // x-axis in units of θ_min — read the regime straight off the axis
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const u of [-3, -2, -1, 0, 1, 2, 3]) {
        const X = pxOfTh(u * theta1);
        ctx.fillText(u === 0 ? "0" : `${u}θ`, X, y0 + 6);
      }
      ctx.textAlign = "right";
      ctx.fillText("θ in units of θ_min", w - PAD_R, y0 + 6);
      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      ctx.fillText("I / I₀", PAD_L - 34, PAD_T);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={canvasRef} className="h-[260px] w-full sm:h-[300px]" />;
}
