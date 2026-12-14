"use client";

import { memo, useEffect, useRef, useState } from "react";
import { alphaOf, COLORS, traceWindow, TWO_PI, type Sim, type StartMode } from "./sim";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const BG = "#0c1220";

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function arrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  size: number,
  color: string,
): void {
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  const px = -uy;
  const py = ux;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * size + px * size * 0.45, y - uy * size + py * size * 0.45);
  ctx.lineTo(x - ux * size - px * size * 0.45, y - uy * size - py * size * 0.45);
  ctx.closePath();
  ctx.fill();
}

function drawPhasor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  ang: number,
  color: string,
  label: string,
): void {
  const tx = cx + r * Math.cos(ang);
  const ty = cy - r * Math.sin(ang);
  // perpendicular from tip onto the vertical (projection) axis
  ctx.setLineDash([3, 3]);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  line(ctx, tx, ty, cx, ty);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  // hollow dot: the projected value on the axis
  ctx.beginPath();
  ctx.arc(cx, ty, 3.6, 0, TWO_PI);
  ctx.fillStyle = BG;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // the vector itself
  const ux = Math.cos(ang);
  const uy = -Math.sin(ang);
  const hs = 9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  line(ctx, cx, cy, tx - ux * hs * 0.7, ty - uy * hs * 0.7);
  arrowHead(ctx, tx, ty, ux, uy, hs, color);
  ctx.fillStyle = color;
  ctx.font = `700 13px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(label, cx + (r + 15) * Math.cos(ang), cy - (r + 15) * Math.sin(ang) + 4);
}

function render(ctx: CanvasRenderingContext2D, w: number, h: number, sim: Sim): void {
  const { omega, x0 } = sim.params;
  const al = alphaOf(sim);
  const t = sim.t;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);

  const M = 14;
  const R = Math.max(60, Math.min(118, w * 0.155, h * 0.17));
  const nowX = Math.min(w * 0.72, w - M - R - 12);
  const cx = nowX;
  const cy = M + 26 + R;
  const leftPad = 56;

  const topT = cy + R + 44;
  const gap = 10;
  const rowH = (h - M - topT - gap * 2) / 3;
  const ampPx = rowH / 2 - 11;

  const W = traceWindow(omega);
  const pps = (nowX - leftPad) / W; // px per second
  const T = TWO_PI / omega;

  // quarter-period gridlines — the ruler that makes the π/2 offsets measurable
  for (let k = 1; ; k++) {
    const px = nowX - k * (T / 4) * pps;
    if (px < leftPad) break;
    const isPeriod = k % 4 === 0;
    ctx.strokeStyle = isPeriod ? "rgba(148,163,184,0.28)" : "rgba(148,163,184,0.10)";
    ctx.lineWidth = 1;
    line(ctx, px, topT - 6, px, h - M);
    if (isPeriod) {
      ctx.fillStyle = "#64748b";
      ctx.font = `10px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillText(`t−${k / 4}T`, px + 3, h - M - 3);
    }
  }

  // now-line, shared by circle centre and all three traces
  ctx.strokeStyle = "rgba(139,92,246,0.45)";
  ctx.lineWidth = 1.5;
  line(ctx, nowX, topT - 10, nowX, h - M);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `10px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText("now", nowX, topT - 14);

  // reference circle
  ctx.strokeStyle = "#33415c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TWO_PI);
  ctx.stroke();
  ctx.strokeStyle = "rgba(148,163,184,0.16)";
  ctx.lineWidth = 1;
  line(ctx, cx - R, cy, cx + R, cy);
  line(ctx, cx, cy - R - 6, cx, cy + R + 6);
  ctx.strokeStyle = "#475569";
  line(ctx, cx + R - 5, cy, cx + R + 5, cy); // θ = 0 reference tick

  // anticlockwise ω arrow
  const a1 = 0.16 * Math.PI;
  const a2 = 0.42 * Math.PI;
  const rr = R + 11;
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, rr, -a1, -a2, true);
  ctx.stroke();
  arrowHead(
    ctx,
    cx + rr * Math.cos(a2),
    cy - rr * Math.sin(a2),
    -Math.sin(a2),
    -Math.cos(a2),
    8,
    "#64748b",
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = `italic 600 13px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText("ω", cx + (R + 30) * Math.cos(0.29 * Math.PI), cy - (R + 30) * Math.sin(0.29 * Math.PI) + 4);

  // phase-angle arc from θ = 0
  const alMod = ((al % TWO_PI) + TWO_PI) % TWO_PI;
  if (alMod > 0.03) {
    ctx.strokeStyle = "rgba(167,139,250,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, -alMod, true);
    ctx.stroke();
  }

  interface SeriesDef {
    label: "x" | "v" | "a";
    unit: string;
    color: string;
    r: number;
    ang: number;
    on: boolean;
    amp: number;
    norm: (alpha: number) => number;
  }
  const defs: SeriesDef[] = [
    { label: "x", unit: "m", color: COLORS.x, r: R, ang: al, on: true, amp: x0, norm: Math.sin },
    {
      label: "v",
      unit: "m/s",
      color: COLORS.v,
      r: R * 0.78,
      ang: al + Math.PI / 2,
      on: sim.show.v,
      amp: omega * x0,
      norm: Math.cos,
    },
    {
      label: "a",
      unit: "m/s²",
      color: COLORS.a,
      r: R * 0.58,
      ang: al + Math.PI,
      on: sim.show.a,
      amp: omega * omega * x0,
      norm: (u) => -Math.sin(u),
    },
  ];

  for (const d of defs) if (d.on) drawPhasor(ctx, cx, cy, d.r, d.ang, d.color, d.label);

  // three aligned time traces
  defs.forEach((d, i) => {
    const y0 = topT + i * (rowH + gap);
    const cyR = y0 + rowH / 2;

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(148,163,184,0.22)";
    ctx.lineWidth = 1;
    line(ctx, leftPad, cyR, w - M, cyR);
    ctx.setLineDash([]);

    ctx.textAlign = "left";
    ctx.fillStyle = d.color;
    ctx.font = `600 12px ${SANS}`;
    ctx.fillText(`${d.label} (${d.unit})`, 8, y0 + 13);
    ctx.fillStyle = "#64748b";
    ctx.font = `10px ${MONO}`;
    ctx.fillText(`±${d.amp.toFixed(2)}`, 8, y0 + 27);

    ctx.save();
    ctx.beginPath();
    ctx.rect(leftPad - 1, y0 - 2, w - M - leftPad + 2, rowH + 4);
    ctx.clip();

    // history
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    let started = false;
    sim.buffer.forEach((ti, alphaI) => {
      if (ti < t - W) return;
      const px = nowX - (t - ti) * pps;
      const py = cyR - d.norm(alphaI) * ampPx;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    });
    ctx.stroke();

    // deterministic future, faint dashed
    ctx.setLineDash([5, 5]);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    const futureW = (w - M - nowX) / pps;
    const step = Math.max(2 / pps, 0.004);
    let first = true;
    for (let tau = 0; tau <= futureW; tau += step) {
      const px = nowX + tau * pps;
      const py = cyR - d.norm(al + omega * tau) * ampPx;
      if (first) {
        ctx.moveTo(px, py);
        first = false;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.restore();

    // current-value dot on the now-line
    const py = cyR - d.norm(al) * ampPx;
    ctx.shadowColor = d.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(nowX, py, 4.8, 0, TWO_PI);
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

function PhasorPanel({ sim, mode }: { sim: Sim; mode: StartMode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [show, setShow] = useState({ v: true, a: true });

  useEffect(() => {
    sim.show.v = show.v;
    sim.show.a = show.a;
  }, [show, sim]);

  useEffect(() => {
    const draw = () => {
      const wrap = wrapRef.current;
      const cvs = canvasRef.current;
      if (!wrap || !cvs) return;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w < 60 || h < 60) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (cvs.width !== pw || cvs.height !== ph) {
        cvs.width = pw;
        cvs.height = ph;
      }
      const ctx = cvs.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(ctx, w, h, sim);
    };
    sim.subscribers.add(draw);
    draw();
    return () => {
      sim.subscribers.delete(draw);
    };
  }, [sim]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-200">Phasor view</h2>
          <p className="text-[11px] text-slate-500">
            rotating vectors · vertical projections give x, v, a · lengths normalised
            {mode === "cos" && " · cos start: phasor begins at +90°"}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5 text-emerald-400">
            <input
              type="checkbox"
              checked={show.v}
              onChange={(e) => setShow((s) => ({ ...s, v: e.target.checked }))}
              className="accent-emerald-500"
            />
            v-phasor
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-amber-400">
            <input
              type="checkbox"
              checked={show.a}
              onChange={(e) => setShow((s) => ({ ...s, a: e.target.checked }))}
              className="accent-amber-500"
            />
            a-phasor
          </label>
        </div>
      </div>
      <div ref={wrapRef} className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
}

export default memo(PhasorPanel);
