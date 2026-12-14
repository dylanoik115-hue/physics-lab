"use client";

import { useEffect, useRef } from "react";
import {
  U_MAX,
  U_MIN,
  clamp,
  fmtExp,
  gLine,
  phiLine,
  sup,
  zeroGradientPoint,
  type LiveView,
} from "./physics";

const PAD_L = 50;
const PAD_R = 14;
const PAD_T = 12;
const PAD_B = 20;

const SKY = "#38bdf8";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const EMERALD = "#34d399";

type Which = 1 | 2;

interface Prep {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  plotW: number;
  plotH: number;
}

function prep(canvas: HTMLCanvasElement): Prep | null {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return null;
  const wd = Math.round(w * dpr);
  const hd = Math.round(h * dpr);
  if (canvas.width !== wd || canvas.height !== hd) {
    canvas.width = wd;
    canvas.height = hd;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h, plotW: w - PAD_L - PAD_R, plotH: h - PAD_T - PAD_B };
}

const xOf = (u: number, plotW: number): number =>
  PAD_L + ((u - U_MIN) / (U_MAX - U_MIN)) * plotW;

const uOfX = (px: number, plotW: number): number =>
  clamp(U_MIN + ((px - PAD_L) / plotW) * (U_MAX - U_MIN), U_MIN, U_MAX);

function gridAndAxis(p: Prep, markU: number[], colours: string[]): void {
  const { ctx, w, plotW, plotH } = p;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#1e293b";
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let u = 1; u <= U_MAX; u++) {
    const xx = xOf(u, plotW);
    ctx.beginPath();
    ctx.moveTo(xx, PAD_T);
    ctx.lineTo(xx, PAD_T + plotH);
    ctx.stroke();
    ctx.fillText(`${u}R`, xx, PAD_T + plotH + 4);
  }
  ctx.textAlign = "right";
  ctx.fillText("r", w - PAD_R, PAD_T + plotH + 4);
  // marker rails, shared by both graphs
  markU.forEach((u, i) => {
    const xx = xOf(u, plotW);
    ctx.strokeStyle = colours[i];
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xx, PAD_T);
    ctx.lineTo(xx, PAD_T + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  });
}

/** φ = −GM/r, drawn in units of GM/R so the shape is exact for every planet. */
function drawPhi(canvas: HTMLCanvasElement, v: LiveView): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, plotW, plotH } = p;
  const phi0 = v.gm / v.R; // |φ(R)|
  const eP = Math.floor(Math.log10(phi0));

  // n = φ/|φ(R)| ∈ [−1, 0); a sliver of headroom above zero
  const yOf = (n: number) => PAD_T + ((0.06 - n) / 1.12) * plotH;
  const nOf = (u: number) => -1 / u;

  const marks = v.showWork ? [v.u1, v.u2] : [v.u1];
  const cols = v.showWork ? [SKY, AMBER] : [SKY];
  gridAndAxis(p, marks, cols);

  // y ticks
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#1e293b";
  for (const n of [0, -0.25, -0.5, -0.75, -1]) {
    const yy = yOf(n);
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(w - PAD_R, yy);
    ctx.stroke();
    const val = (n * phi0) / 10 ** eP;
    ctx.fillText(n === 0 ? "0" : val.toFixed(1).replace("-", "−"), PAD_L - 5, yy);
  }

  // the φ = 0 line — the thing the whole card is about
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(PAD_L, yOf(0));
  ctx.lineTo(w - PAD_R, yOf(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#34d399";
  ctx.textAlign = "right";
  ctx.fillText("φ = 0 at r = ∞", w - PAD_R - 2, yOf(0) - 8);

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(`φ / 10${sup(eP)} J kg⁻¹`, PAD_L + 3, PAD_T + 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(PAD_L, PAD_T, plotW, plotH);
  ctx.clip();

  // shade the whole negative region so "below zero, always" is visual
  const N = 220;
  ctx.beginPath();
  ctx.moveTo(xOf(U_MIN, plotW), yOf(0));
  for (let i = 0; i <= N; i++) {
    const u = U_MIN + ((U_MAX - U_MIN) * i) / N;
    ctx.lineTo(xOf(u, plotW), yOf(nOf(u)));
  }
  ctx.lineTo(xOf(U_MAX, plotW), yOf(0));
  ctx.closePath();
  ctx.fillStyle = "rgba(56,189,248,0.08)";
  ctx.fill();

  // work band between the two markers
  if (v.showWork) {
    const xa = xOf(Math.min(v.u1, v.u2), plotW);
    const xb = xOf(Math.max(v.u1, v.u2), plotW);
    ctx.fillStyle = "rgba(251,191,36,0.10)";
    ctx.fillRect(xa, PAD_T, xb - xa, plotH);
  }

  // curve
  ctx.strokeStyle = SKY;
  ctx.lineWidth = 2.25;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = U_MIN + ((U_MAX - U_MIN) * i) / N;
    const xx = xOf(u, plotW);
    const yy = yOf(nOf(u));
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  // tangent at r₁: gradient dn/du = 1/u², i.e. dφ/dr = GM/r² = g
  const u1 = v.u1;
  const slope = 1 / (u1 * u1);
  const du = 1.15;
  ctx.strokeStyle = "#f472b6";
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(xOf(u1 - du, plotW), yOf(nOf(u1) - slope * du));
  ctx.lineTo(xOf(u1 + du, plotW), yOf(nOf(u1) + slope * du));
  ctx.stroke();

  ctx.restore();

  // markers
  const dot = (u: number, colour: string) => {
    const xx = xOf(u, plotW);
    const yy = yOf(nOf(u));
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(xx, yy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0b0f17";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  if (v.showWork) dot(v.u2, AMBER);
  dot(v.u1, SKY);

  ctx.fillStyle = "#f472b6";
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.fillText("tangent", Math.min(xOf(u1, plotW) + 8, w - PAD_R - 44), yOf(nOf(u1)) + 12);
}

/** g = GM/r², drawn in units of GM/R² directly under the φ graph. */
function drawG(canvas: HTMLCanvasElement, v: LiveView): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, plotW, plotH } = p;
  const g0 = v.gm / (v.R * v.R);
  const eG = Math.floor(Math.log10(g0));

  const yOf = (n: number) => PAD_T + (1 - n / 1.08) * plotH;
  const nOf = (u: number) => 1 / (u * u);

  const marks = v.showWork ? [v.u1, v.u2] : [v.u1];
  const cols = v.showWork ? [SKY, AMBER] : [SKY];
  gridAndAxis(p, marks, cols);

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#1e293b";
  for (const n of [0, 0.5, 1]) {
    const yy = yOf(n);
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(w - PAD_R, yy);
    ctx.stroke();
    const val = (n * g0) / 10 ** eG;
    ctx.fillText(n === 0 ? "0" : val.toFixed(1), PAD_L - 5, yy);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(eG === 0 ? "g / N kg⁻¹" : `g / 10${sup(eG)} N kg⁻¹`, w - PAD_R - 2, PAD_T + 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(PAD_L, PAD_T, plotW, plotH);
  ctx.clip();

  const N = 220;
  ctx.strokeStyle = "#f472b6";
  ctx.lineWidth = 2.25;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = U_MIN + ((U_MAX - U_MIN) * i) / N;
    const xx = xOf(u, plotW);
    const yy = yOf(nOf(u));
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  // the bar whose height is the tangent gradient from the graph above
  const xx = xOf(v.u1, plotW);
  const yy = yOf(nOf(v.u1));
  ctx.strokeStyle = "#f472b6";
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(xx, yOf(0));
  ctx.lineTo(xx, yy);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.arc(xx, yy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0f17";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/* ── two-body view: φ and g along the line joining M₁ and M₂ ─────────────── */

/** x/d = 0 sits at M₁, x/d = 1 at M₂. */
const xFrac = (f: number, plotW: number): number => PAD_L + f * plotW;

/** Shared axis for both two-body graphs, including the rail at the turning point. */
function lineAxis(p: Prep, peakFrac: number): void {
  const { ctx, plotW, plotH } = p;
  ctx.lineWidth = 1;
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const xx = xFrac(f, plotW);
    ctx.strokeStyle = "#1e293b";
    ctx.beginPath();
    ctx.moveTo(xx, PAD_T);
    ctx.lineTo(xx, PAD_T + plotH);
    ctx.stroke();
    ctx.fillStyle = f === 0 || f === 1 ? "#94a3b8" : "#64748b";
    ctx.fillText(f === 0 ? "M₁" : f === 1 ? "M₂" : `${f}d`, xx, PAD_T + plotH + 4);
  }
  // the same rail is drawn at the same x on both graphs — that is the whole claim
  const px = xFrac(peakFrac, plotW);
  ctx.strokeStyle = EMERALD;
  ctx.globalAlpha = 0.9;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(px, PAD_T);
  ctx.lineTo(px, PAD_T + plotH);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/** Text that keeps itself inside the plot box whichever side of the rail it lands on. */
function railText(p: Prep, px: number, y: number, text: string, colour: string): void {
  const { ctx, w } = p;
  ctx.fillStyle = colour;
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  const tw = ctx.measureText(text).width;
  const left = px - tw - 6 > PAD_L ? px - tw - 6 : px + 6;
  ctx.fillText(text, clamp(left, PAD_L + 2, w - PAD_R - tw - 2), y);
}

/** φ = −GM₁/x − GM₂/(d − x): two wells joined by a hump that never reaches zero. */
function drawPhiTwo(canvas: HTMLCanvasElement, v: LiveView): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, plotW, plotH } = p;
  const { gm, gm2, d } = v;
  if (!(d > 0) || !(gm2 > 0) || !(gm > 0)) return;

  const peak = zeroGradientPoint(gm, gm2, d);
  const phiPeak = phiLine(gm, gm2, d, peak.x);
  // show a little over three times the peak depth, so the hump sits about a
  // third of the way down and the φ = 0 line stays on screen
  const span = Math.abs(3.2 * phiPeak);
  const eP = Math.floor(Math.log10(span));
  const yOf = (n: number) => PAD_T + ((0.06 - n) / 1.12) * plotH;
  const nAt = (x: number) => phiLine(gm, gm2, d, x) / span;

  lineAxis(p, peak.x / d);

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#1e293b";
  for (const n of [0, -0.25, -0.5, -0.75, -1]) {
    const yy = yOf(n);
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(w - PAD_R, yy);
    ctx.stroke();
    const val = (n * span) / 10 ** eP;
    ctx.fillText(n === 0 ? "0" : val.toFixed(1).replace("-", "−"), PAD_L - 5, yy);
  }

  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(PAD_L, yOf(0));
  ctx.lineTo(w - PAD_R, yOf(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = EMERALD;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("φ = 0 at r = ∞", PAD_L + 4, yOf(0) + 9);

  ctx.textBaseline = "top";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(`φ / 10${sup(eP)} J kg⁻¹ along the line`, PAD_L + 3, PAD_T + 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(PAD_L, PAD_T, plotW, plotH);
  ctx.clip();

  const N = 700;
  const ptX = (i: number) => (d * (i + 0.5)) / N;
  const ptY = (i: number) => yOf(clamp(nAt(ptX(i)), -1.4, 0.1));

  ctx.beginPath();
  ctx.moveTo(xFrac(0, plotW), yOf(0));
  for (let i = 0; i < N; i++) ctx.lineTo(xFrac(ptX(i) / d, plotW), ptY(i));
  ctx.lineTo(xFrac(1, plotW), yOf(0));
  ctx.closePath();
  ctx.fillStyle = "rgba(56,189,248,0.08)";
  ctx.fill();

  ctx.strokeStyle = SKY;
  ctx.lineWidth = 2.25;
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    const px = xFrac(ptX(i) / d, plotW);
    const py = ptY(i);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // the tangent at the hump: dφ/dx = 0, so it is exactly horizontal
  const peakX = xFrac(peak.x / d, plotW);
  const peakY = yOf(nAt(peak.x));
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(peakX - 0.16 * plotW, peakY);
  ctx.lineTo(peakX + 0.16 * plotW, peakY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = EMERALD;
  ctx.beginPath();
  ctx.arc(peakX, peakY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0f17";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  railText(p, peakX, peakY - 15, `φ max = ${fmtExp(phiPeak, 3)} J kg⁻¹`, EMERALD);
  railText(p, peakX, peakY + 7, `dφ/dx = 0 at x = ${(peak.x / d).toFixed(4)} d`, PINK);
}

/** Net g along the same line. Its zero crossing is the same x as the φ maximum. */
function drawGTwo(canvas: HTMLCanvasElement, v: LiveView): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, plotW, plotH } = p;
  const { gm, gm2, d } = v;
  if (!(d > 0) || !(gm2 > 0) || !(gm > 0)) return;

  const peak = zeroGradientPoint(gm, gm2, d);
  // scale off a point halfway in to the crossing: never degenerate, any mass ratio
  const probe = Math.abs(gLine(gm, gm2, d, 0.5 * peak.x));
  const yMax = Math.max(probe * 2.5, 1e-14);
  const eG = Math.floor(Math.log10(yMax));
  const yOf = (val: number) => PAD_T + (1 - (val + yMax) / (2 * yMax)) * plotH;

  lineAxis(p, peak.x / d);

  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const val of [yMax, 0, -yMax]) {
    const yy = yOf(val);
    ctx.strokeStyle = val === 0 ? "#475569" : "#1e293b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(w - PAD_R, yy);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.fillText(val === 0 ? "0" : (val / 10 ** eG).toFixed(1).replace("-", "−"), PAD_L - 5, yy);
  }

  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(`net g / 10${sup(eG)} N kg⁻¹ · + = pulled towards M₂`, w - PAD_R - 2, PAD_T + 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(PAD_L, PAD_T, plotW, plotH);
  ctx.clip();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 2.25;
  ctx.beginPath();
  const N = 700;
  for (let i = 0; i < N; i++) {
    const x = (d * (i + 0.5)) / N;
    const px = xFrac(x / d, plotW);
    const py = yOf(clamp(gLine(gm, gm2, d, x), -yMax * 1.4, yMax * 1.4));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const peakX = xFrac(peak.x / d, plotW);
  ctx.fillStyle = EMERALD;
  ctx.beginPath();
  ctx.arc(peakX, yOf(0), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0f17";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  railText(p, peakX, PAD_T + plotH - 13, `g = 0 at x = ${(peak.x / d).toFixed(4)} d`, EMERALD);
}

/**
 * Two canvases on one shared r-axis, driven by a single rAF loop that reads a
 * mutable live view — dragging never touches React state at frame rate.
 */
export default function FieldGraphs({
  live,
  twoBody = false,
  onDrag,
  onDragEnd,
}: {
  live: { current: LiveView };
  /** only for the cursor — the draw loop and the handlers read live.current */
  twoBody?: boolean;
  onDrag: (which: Which, u: number) => void;
  onDragEnd: () => void;
}) {
  const phiRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<Which | null>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const v = live.current;
      if (phiRef.current) (v.twoBody ? drawPhiTwo : drawPhi)(phiRef.current, v);
      if (gRef.current) (v.twoBody ? drawGTwo : drawG)(gRef.current, v);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  const pick = (canvas: HTMLCanvasElement, clientX: number): { which: Which; u: number } => {
    const rect = canvas.getBoundingClientRect();
    const plotW = rect.width - PAD_L - PAD_R;
    const u = uOfX(clientX - rect.left, plotW);
    const v = live.current;
    const which: Which =
      v.showWork && Math.abs(u - v.u2) < Math.abs(u - v.u1) ? 2 : 1;
    return { which, u };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // in the two-body view the axis is x along the line, not r — nothing to drag
    if (live.current.twoBody) return;
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);
    const { which, u } = pick(canvas, e.clientX);
    dragRef.current = which;
    onDrag(which, u);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const which = dragRef.current;
    if (which === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const plotW = rect.width - PAD_L - PAD_R;
    onDrag(which, uOfX(e.clientX - rect.left, plotW));
  };

  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onDragEnd();
  };

  const handlers = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
  };
  const base = `w-full touch-none ${twoBody ? "cursor-default" : "cursor-ew-resize"}`;

  return (
    <div className="space-y-1">
      <canvas ref={phiRef} {...handlers} className={`${base} h-44 sm:h-52`} />
      <canvas ref={gRef} {...handlers} className={`${base} h-28 sm:h-32`} />
    </div>
  );
}
