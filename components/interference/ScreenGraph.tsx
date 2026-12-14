"use client";

import { useEffect, useRef } from "react";
import {
  TWO_PI,
  combine,
  fmtUnit,
  iMax,
  niceLength,
  pathDifference,
  shade,
  wavelengthToRGB,
} from "./physics";

export interface ScreenView {
  lam: number;
  a: number;
  D: number;
  A1: number;
  A2: number;
  gamma: number;
  yHalf: number;
  spectral: boolean;
  lamNm: number;
  showApprox: boolean;
  /** display unit for positions along the screen */
  yUnit: string;
  yUnitSI: number;
  /** measured off the computed curve by the lab (SI), null when no fringes */
  measured: number | null;
  /** maxima positions (SI) found numerically */
  peaks: number[];
}

const ML = 38;
const MR = 12;
const MT = 6;
const MB = 26;
const STRIP_H = 26;

export default function ScreenGraph({
  view,
  probe,
  className,
}: {
  view: { current: ScreenView };
  probe: { current: number };
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const v = view.current;
      const plotL = ML;
      const plotR = w - MR;
      const stripT = MT;
      const stripB = MT + STRIP_H;
      const plotT = stripB + 22;
      const plotB = h - MB;
      const pw = plotR - plotL;
      const ph = plotB - plotT;
      if (pw < 40 || ph < 30) return;

      const X = (y: number) => plotL + ((y + v.yHalf) / (2 * v.yHalf)) * pw;
      const Y = (u: number) => plotB - u * ph;

      const Imax = iMax(v.A1, v.A2);
      const tint = v.spectral ? wavelengthToRGB(v.lamNm) : null;
      const k = TWO_PI / v.lam;

      // ── fringe strip: the pattern as you would photograph it ──────────
      for (let px = plotL; px < plotR; px++) {
        const y = ((px + 0.5 - plotL) / pw) * 2 * v.yHalf - v.yHalf;
        const I = combine(v.A1, v.A2, v.gamma, k * pathDifference(v.a, v.D, y));
        const [r, g, b] = shade(I / Imax, tint);
        ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        ctx.fillRect(px, stripT, 1, STRIP_H);
      }
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.strokeRect(plotL + 0.5, stripT + 0.5, pw - 1, STRIP_H - 1);

      // ── grid ──────────────────────────────────────────────────────────
      ctx.font = "9px ui-monospace, Menlo, monospace";
      ctx.strokeStyle = "#1e293b";
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const u of [0, 0.5, 1]) {
        const yy = Y(u);
        ctx.beginPath();
        ctx.moveTo(plotL, yy);
        ctx.lineTo(plotR, yy);
        ctx.stroke();
        ctx.fillText(u === 0 ? "0" : u === 1 ? "I_max" : "½", plotL - 4, yy);
      }

      const tickStep = niceLength((v.yHalf * 2) / 6);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let t = -Math.floor(v.yHalf / tickStep) * tickStep; t <= v.yHalf + 1e-12; t += tickStep) {
        const xx = X(t);
        if (xx < plotL - 0.5 || xx > plotR + 0.5) continue;
        ctx.strokeStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(xx, plotT);
        ctx.lineTo(xx, plotB);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.fillText(fmtUnit(t, v.yUnitSI, tickStep), xx, plotB + 4);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      ctx.fillText(`position along screen / ${v.yUnit}`, plotL, plotB + 15);

      // ── small-angle formula curve: I ∝ cos²(πay/λD) ───────────────────
      if (v.showApprox) {
        ctx.strokeStyle = "rgba(148,163,184,0.9)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        for (let px = 0; px <= pw; px += 1) {
          const y = (px / pw) * 2 * v.yHalf - v.yHalf;
          const I = combine(v.A1, v.A2, v.gamma, k * ((v.a * y) / v.D));
          const yy = Y(I / Imax);
          if (px === 0) ctx.moveTo(plotL + px, yy);
          else ctx.lineTo(plotL + px, yy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // ── exact curve from true path lengths ────────────────────────────
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let px = 0; px <= pw; px += 1) {
        const y = (px / pw) * 2 * v.yHalf - v.yHalf;
        const I = combine(v.A1, v.A2, v.gamma, k * pathDifference(v.a, v.D, y));
        const yy = Y(I / Imax);
        if (px === 0) ctx.moveTo(plotL + px, yy);
        else ctx.lineTo(plotL + px, yy);
      }
      ctx.stroke();

      // ── maxima found numerically ──────────────────────────────────────
      ctx.fillStyle = "#fda4af";
      if (v.peaks.length <= 26) {
        for (const yp of v.peaks) {
          const xx = X(yp);
          if (xx < plotL || xx > plotR) continue;
          ctx.beginPath();
          ctx.moveTo(xx, plotT - 1);
          ctx.lineTo(xx - 3.5, plotT - 7);
          ctx.lineTo(xx + 3.5, plotT - 7);
          ctx.closePath();
          ctx.fill();
        }
      }

      // ── measured fringe spacing, marked on the pattern itself ─────────
      if (v.measured !== null) {
        const y0 = X(0);
        const y1 = X(v.measured);
        const ay = stripB + 11;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(y0, ay);
        ctx.lineTo(y1, ay);
        ctx.moveTo(y0, ay - 4);
        ctx.lineTo(y0, ay + 4);
        ctx.moveTo(y1, ay - 4);
        ctx.lineTo(y1, ay + 4);
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.font = "9px ui-monospace, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const txt = `x = ${(v.measured / v.yUnitSI).toPrecision(3)} ${v.yUnit} (measured)`;
        const tx = Math.min(y1 + 6, plotR - ctx.measureText(txt).width - 2);
        ctx.fillText(txt, tx, ay);
      }

      // ── probe marker ──────────────────────────────────────────────────
      const xp = X(Math.max(-v.yHalf, Math.min(v.yHalf, probe.current)));
      ctx.strokeStyle = "rgba(248,250,252,0.85)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xp, stripT);
      ctx.lineTo(xp, plotB);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(xp, stripT - 3, 3, 0, TWO_PI);
      ctx.fill();
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view, probe]);

  return <canvas ref={canvasRef} className={`w-full ${className ?? ""}`} />;
}
