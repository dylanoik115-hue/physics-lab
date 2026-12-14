"use client";

import { useEffect, useRef } from "react";
import type { Launcher } from "./physics";

const VERDICT_COLOUR: Record<string, string> = {
  fall: "#f87171",
  orbit: "#34d399",
  escape: "#fbbf24",
};

const VERDICT_TEXT: Record<string, string> = {
  fall: "FALLS BACK",
  orbit: "ORBITS",
  escape: "ESCAPES",
};

/**
 * Newton's cannonball view. The rAF loop advances the RK4 integrator and draws
 * the ring-buffered trail — no React state per frame.
 */
export default function LaunchCanvas({
  launcher,
  crust,
  height = "h-64 sm:h-72",
}: {
  launcher: Launcher;
  crust: string;
  height?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      launcher.step(dt);

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;
      const wd = Math.round(w * dpr);
      const hd = Math.round(h * dpr);
      if (canvas.width !== wd || canvas.height !== hd) {
        canvas.width = wd;
        canvas.height = hd;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const R = launcher.R;
      const cx = w * 0.5;
      const cy = h * 0.54;

      // view radius eases out to follow an escaping or high-apogee trajectory
      const want = Math.max(2.3 * R, 1.16 * launcher.rMaxSeen);
      if (viewRef.current === 0 || !launcher.live) viewRef.current = want;
      viewRef.current += (want - viewRef.current) * 0.05;
      const view = viewRef.current;
      const px = (Math.min(w, h) * 0.44) / view;

      const X = (x: number) => cx + x * px;
      const Y = (y: number) => cy - y * px;

      // range rings at whole planet radii
      ctx.strokeStyle = "#16202f";
      ctx.lineWidth = 1;
      for (let k = 2; k * R <= view * 1.4; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, k * R * px, 0, Math.PI * 2);
        ctx.stroke();
      }

      // apoapsis ring — the height the analytic solution says it just reaches
      const out = launcher.outcome;
      if (out && out.apo !== null && out.apo * px < Math.max(w, h)) {
        ctx.strokeStyle = "#475569";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, out.apo * px, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "9px ui-monospace, Menlo, monospace";
        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.fillText("apogee", cx, cy - out.apo * px - 5);
      }

      // planet
      const rp = R * px;
      ctx.fillStyle = crust;
      ctx.beginPath();
      ctx.arc(cx, cy, rp, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // trail (ring buffer, oldest first)
      const n = launcher.count;
      if (n > 1) {
        const colour = VERDICT_COLOUR[launcher.verdict] ?? "#38bdf8";
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        const start = (launcher.head - n + launcher.cap) % launcher.cap;
        for (let i = 0; i < n; i++) {
          const k = (start + i) % launcher.cap;
          const xx = X(launcher.trail[k * 2]);
          const yy = Y(launcher.trail[k * 2 + 1]);
          if (i === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;

        // the projectile
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(X(launcher.x), Y(launcher.y), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // labels
      ctx.font = "10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.fillText(`view radius ${(view / R).toFixed(1)} R`, 8, 14);

      if (launcher.live) {
        const colour = VERDICT_COLOUR[launcher.verdict] ?? "#38bdf8";
        ctx.textAlign = "right";
        ctx.fillStyle = colour;
        ctx.font = "bold 11px ui-monospace, Menlo, monospace";
        ctx.fillText(VERDICT_TEXT[launcher.verdict] ?? "", w - 8, 14);
      } else {
        ctx.textAlign = "right";
        ctx.fillStyle = "#475569";
        ctx.fillText("press Launch", w - 8, 14);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [launcher, crust]);

  return <canvas ref={canvasRef} className={`${height} w-full`} />;
}
