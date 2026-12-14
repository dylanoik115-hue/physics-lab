"use client";

import { useEffect, useRef } from "react";
import {
  TANK_BARRIER_Y,
  TANK_H,
  TANK_SPEED,
  TANK_W,
  computeRippleField,
  type RippleField,
} from "./physics";

export type TankView = { b: number; lambda: number; paused: boolean };

/** 256-entry colour ramp: trough → dark → crest (violet). */
function buildLut(): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3);
  const trough: [number, number, number] = [34, 44, 104];
  const mid: [number, number, number] = [7, 10, 20];
  const crest: [number, number, number] = [196, 181, 253];
  for (let i = 0; i < 256; i++) {
    const t = i / 255; // 0 → trough, 0.5 → mid, 1 → crest
    let c: [number, number, number];
    if (t < 0.5) {
      const u = Math.pow(1 - t * 2, 0.75);
      c = [
        mid[0] + (trough[0] - mid[0]) * u,
        mid[1] + (trough[1] - mid[1]) * u,
        mid[2] + (trough[2] - mid[2]) * u,
      ];
    } else {
      const u = Math.pow((t - 0.5) * 2, 0.75);
      c = [
        mid[0] + (crest[0] - mid[0]) * u,
        mid[1] + (crest[1] - mid[1]) * u,
        mid[2] + (crest[2] - mid[2]) * u,
      ];
    }
    lut[i * 3] = c[0];
    lut[i * 3 + 1] = c[1];
    lut[i * 3 + 2] = c[2];
  }
  return lut;
}

/**
 * Top-down ripple tank. Plane waves hit a barrier with a gap of width b;
 * everything above the barrier is a live Huygens–Fresnel sum (see physics.ts),
 * recomputed only when b or λ changes and then animated by rotating its phase.
 */
export default function RippleTank({ view }: { view: { current: TankView } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const lut = buildLut();
    const off = document.createElement("canvas");
    off.width = TANK_W;
    off.height = TANK_H;
    const offCtx = off.getContext("2d");
    if (!offCtx) return;
    const img = offCtx.createImageData(TANK_W, TANK_H);
    const data = img.data;
    for (let i = 3; i < data.length; i += 4) data[i] = 255;

    let field: RippleField | null = null;
    let t = 0;
    let last = performance.now();
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { b, lambda, paused } = view.current;
      if (!paused) t += dt;

      if (!field || field.b !== b || field.lambda !== lambda) {
        field = computeRippleField(b, lambda);
      }

      const omega = (2 * Math.PI * TANK_SPEED) / lambda;
      const wt = omega * t;
      const { amp, phase, gain } = field;
      const yb = TANK_BARRIER_Y;
      const halfGap = b / 2;
      const cx = (TANK_W - 1) / 2;

      // ── field → pixels ─────────────────────────────────────────────
      for (let j = 0; j < TANK_H; j++) {
        const g = j > yb ? gain : 1;
        const row = (TANK_H - 1 - j) * TANK_W;
        const inBarrier = j >= yb - 1 && j <= yb + 1;
        for (let i = 0; i < TANK_W; i++) {
          const p = (row + i) * 4;
          if (inBarrier && Math.abs(i - cx) > halfGap) {
            data[p] = 51;
            data[p + 1] = 65;
            data[p + 2] = 85;
            continue;
          }
          const idx = j * TANK_W + i;
          let v = amp[idx] * Math.cos(phase[idx] - wt) * g;
          if (v > 1) v = 1;
          else if (v < -1) v = -1;
          const li = ((v + 1) * 127.5) | 0;
          const l3 = li * 3;
          data[p] = lut[l3];
          data[p + 1] = lut[l3 + 1];
          data[p + 2] = lut[l3 + 2];
        }
      }
      offCtx.putImageData(img, 0, 0);

      // ── blit, letterboxed so circles stay circular ─────────────────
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
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, w, h);

      const sc = Math.min(w / TANK_W, h / TANK_H);
      const ox = (w - TANK_W * sc) / 2;
      const oy = (h - TANK_H * sc) / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, TANK_W, TANK_H, ox, oy, TANK_W * sc, TANK_H * sc);

      const X = (xmm: number) => ox + (xmm + cx) * sc;
      const Y = (ymm: number) => oy + (TANK_H - 1 - ymm) * sc;

      // ── overlays ───────────────────────────────────────────────────
      ctx.font = "10px ui-monospace, Menlo, monospace";
      ctx.textBaseline = "middle";

      // barrier edges
      ctx.fillStyle = "#475569";
      ctx.fillRect(X(-cx), Y(yb) - 2, X(-halfGap) - X(-cx), 5);
      ctx.fillRect(X(halfGap), Y(yb) - 2, X(cx) - X(halfGap), 5);

      // gap width marker
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(-halfGap), Y(yb) + 12);
      ctx.lineTo(X(halfGap), Y(yb) + 12);
      ctx.stroke();
      ctx.fillStyle = "#c4b5fd";
      ctx.textAlign = "center";
      ctx.fillText(`b = ${b.toFixed(0)} mm`, X(0), Y(yb) + 24);

      // one-wavelength scale bar in the incident region
      const barY = Y(6);
      ctx.strokeStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(X(-cx + 8), barY);
      ctx.lineTo(X(-cx + 8 + lambda), barY);
      ctx.moveTo(X(-cx + 8), barY - 4);
      ctx.lineTo(X(-cx + 8), barY + 4);
      ctx.moveTo(X(-cx + 8 + lambda), barY - 4);
      ctx.lineTo(X(-cx + 8 + lambda), barY + 4);
      ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.textAlign = "left";
      ctx.fillText(`λ = ${lambda.toFixed(0)} mm`, X(-cx + 8 + lambda) + 6, barY);

      // first-minimum directions sinθ = λ/b — the edge of the spreading
      const s = lambda / b;
      if (s <= 1) {
        const th = Math.asin(s);
        const L = (TANK_H - yb) * 1.6;
        ctx.strokeStyle = "rgba(251,191,36,0.55)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(X(0), Y(yb));
          ctx.lineTo(X(sign * L * Math.sin(th)), Y(yb + L * Math.cos(th)));
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(251,191,36,0.85)";
        ctx.textAlign = "left";
        const lx = X(Math.sin(th) * (TANK_H - yb) * 0.92);
        ctx.fillText(
          `sinθ = λ/b → ${((th * 180) / Math.PI).toFixed(1)}°`,
          Math.min(lx + 6, w - 130),
          Y(TANK_H - 12),
        );
      } else {
        ctx.fillStyle = "rgba(251,191,36,0.85)";
        ctx.textAlign = "left";
        ctx.fillText("λ > b — no minimum exists: spreads through 180°", ox + 8, Y(TANK_H - 12));
      }

      ctx.fillStyle = "#64748b";
      ctx.textAlign = "left";
      ctx.fillText("plane wavefronts →", ox + 8, Y(yb / 2));
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={canvasRef} className="h-[200px] w-full sm:h-[300px] lg:h-[360px]" />;
}
