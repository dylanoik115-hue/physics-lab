"use client";

import { useEffect, useRef } from "react";
import { airyIntensity, slitIntensity } from "./physics";
import type { ResolveView } from "./ResolveGraph";

const GW = 240;
const GH = 84;

/**
 * What the two stars actually look like through the aperture.
 * Slit → each point becomes a streak spread across the slit direction.
 * Circular → real Airy discs, computed from J₁, that merge into one blob.
 */
export default function StarImages({ view }: { view: { current: ResolveView } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const off = document.createElement("canvas");
    off.width = GW;
    off.height = GH;
    const offCtx = off.getContext("2d");
    if (!offCtx) return;
    const img = offCtx.createImageData(GW, GH);
    const data = img.data;
    for (let i = 3; i < data.length; i += 4) data[i] = 255;

    let sig = "";
    let raf = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const { b, lambda, sep, theta1, ap } = view.current;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      const nextSig = `${b}|${lambda}|${sep}|${theta1}|${ap}|${w}|${h}|${dpr}`;
      if (nextSig === sig) return;
      sig = nextSig;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const span = 3 * theta1;
      const spanY = (span * GH) / GW;
      const tA = -sep / 2;
      const tB = sep / 2;
      const fn: (t: number) => number =
        ap === "circle"
          ? (t) => airyIntensity(t, b, lambda)
          : (t) => slitIntensity(t, b, lambda);

      const buf = new Float64Array(GW * GH);
      let max = 1e-12;
      for (let j = 0; j < GH; j++) {
        const ty = -spanY + (2 * spanY * j) / (GH - 1);
        for (let i = 0; i < GW; i++) {
          const tx = -span + (2 * span * i) / (GW - 1);
          let v: number;
          if (ap === "circle") {
            const rA = Math.hypot(tx - tA, ty);
            const rB = Math.hypot(tx - tB, ty);
            v = fn(rA) + fn(rB);
          } else {
            v = fn(tx - tA) + fn(tx - tB);
          }
          buf[j * GW + i] = v;
          if (v > max) max = v;
        }
      }

      for (let p = 0; p < GW * GH; p++) {
        const v = Math.pow(Math.min(1, buf[p] / max), 0.42);
        const q = p * 4;
        data[q] = 24 + 208 * v;
        data[q + 1] = 16 + 200 * v;
        data[q + 2] = 44 + 211 * v;
      }
      offCtx.putImageData(img, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, GW, GH, 0, 0, w, h);

      ctx.font = "10px ui-monospace, Menlo, monospace";
      ctx.fillStyle = "rgba(148,163,184,0.85)";
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText(ap === "circle" ? "Airy discs" : "slit images", 6, 5);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  return <canvas ref={canvasRef} className="h-[92px] w-full rounded-md border border-slate-800" />;
}
