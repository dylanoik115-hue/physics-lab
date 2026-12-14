"use client";

import { useEffect, useRef } from "react";
import { rad2deg, type SimEngine } from "./physics";

const WINDOW_S = 12;
const PAD_L = 38;
const PAD_R = 10;
const PAD_T = 8;
const PAD_B = 18;

/**
 * Raw 2D canvas strip chart driven by its own rAF loop reading the engine's
 * ring buffer — zero React state per frame.
 */
export default function ThetaGraph({ engine }: { engine: SimEngine }) {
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

      const plotW = w - PAD_L - PAD_R;
      const plotH = h - PAD_T - PAD_B;
      const midY = PAD_T + plotH / 2;
      const tMax = Math.max(engine.t, WINDOW_S);
      const tMin = tMax - WINDOW_S;
      const yMaxRad = Math.max(engine.theta0, engine.ghostTheta0) * 1.2;

      const x = (t: number) => PAD_L + ((t - tMin) / WINDOW_S) * plotW;
      const y = (theta: number) => midY - (theta / yMaxRad) * (plotH / 2);

      // horizontal grid: 0 and ±θ₀
      const theta0 = engine.theta0;
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.font = "9px ui-monospace, monospace";
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const [v, label] of [
        [0, "0°"],
        [theta0, `+${Math.round(rad2deg(theta0))}°`],
        [-theta0, `−${Math.round(rad2deg(theta0))}°`],
      ] as [number, string][]) {
        const yy = y(v);
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(w - PAD_R, yy);
        ctx.stroke();
        ctx.fillText(label, PAD_L - 4, yy);
      }

      // vertical grid every 2 s
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const firstTick = Math.ceil(tMin / 2) * 2;
      for (let t = firstTick; t <= tMax + 1e-6; t += 2) {
        const xx = x(t);
        ctx.beginPath();
        ctx.moveTo(xx, PAD_T);
        ctx.lineTo(xx, PAD_T + plotH);
        ctx.stroke();
        ctx.fillText(`${t.toFixed(0)}s`, xx, PAD_T + plotH + 4);
      }

      const trace = (
        pick: (theta: number, shm: number, ghost: number) => number,
        color: string,
        width: number,
        dash: number[],
      ) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        let started = false;
        engine.forEachSample((t, theta, shm, ghost) => {
          if (t < tMin) return;
          const xx = x(t);
          const yy = y(pick(theta, shm, ghost));
          if (started) ctx.lineTo(xx, yy);
          else {
            ctx.moveTo(xx, yy);
            started = true;
          }
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };

      // SHM approximation first so the exact trace draws on top
      trace((_t, shm) => shm, "#38bdf8", 1.25, [5, 4]);
      if (engine.compare) trace((_t, _s, ghost) => ghost, "#34d399", 1.25, []);
      trace((theta) => theta, "#fbbf24", 2, []);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  return <canvas ref={canvasRef} className="h-44 w-full" />;
}
