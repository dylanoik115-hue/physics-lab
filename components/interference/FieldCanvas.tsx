"use client";

import { useEffect, useRef } from "react";
import {
  TWO_PI,
  combine,
  fmtUnit,
  hyperbolaY,
  iMax,
  niceLength,
  pathDifference,
  shade,
  sincBox,
  wavelengthToRGB,
} from "./physics";

export interface FieldView {
  /** SI */
  lam: number;
  a: number;
  D: number;
  A1: number;
  A2: number;
  /** 0 when frequency or phase coherence is broken */
  gamma: number;
  breakFreq: boolean;
  breakPhase: boolean;
  showLines: boolean;
  showRings: boolean;
  spectral: boolean;
  lamNm: number;
  paused: boolean;
  /** view box, SI */
  xMin: number;
  xMax: number;
  yHalf: number;
  /** distance-axis display unit */
  xUnit: string;
  xUnitSI: number;
}

const PAD = 8;
const TOP_LABEL = 14;
const BOTTOM = 20;
const GAP = 10;
const MAX_RINGS = 300;
/** visual sweep rate used when the two sources run at different frequencies */
const BEAT_HZ = 2.2;
const FREQ_RATIO = 1.02;

export function fieldLayout(w: number, h: number) {
  const stripW = w < 520 ? 40 : 62;
  const plotL = PAD;
  const plotR = Math.max(plotL + 60, w - PAD - stripW - GAP);
  const plotT = PAD + TOP_LABEL;
  const plotB = Math.max(plotT + 60, h - BOTTOM);
  return { plotL, plotR, plotT, plotB, stripL: plotR + GAP, stripR: w - PAD };
}

export default function FieldCanvas({
  view,
  probe,
  onProbe,
  className,
}: {
  view: { current: FieldView };
  probe: { current: number };
  onProbe: (y: number, final: boolean) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef(false);

  useEffect(() => {
    const off = document.createElement("canvas");
    const octx = off.getContext("2d");
    let raf = 0;
    let key = "";
    let gw = 0;
    let gh = 0;
    let psi = new Float32Array(0);
    let damp = new Float32Array(0);
    let inside = new Uint8Array(0);
    let img: ImageData | null = null;
    let randPhi = 0;
    let lastRand = -1e9;
    let clock = 0;
    let prevMs = -1;

    const draw = (ms: number) => {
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

      const v = view.current;
      if (prevMs < 0) prevMs = ms;
      const dt = Math.min(0.05, (ms - prevMs) / 1000);
      prevMs = ms;
      if (!v.paused) clock += dt;

      const { plotL, plotR, plotT, plotB, stripL, stripR } = fieldLayout(w, h);
      const pw = plotR - plotL;
      const ph = plotB - plotT;
      const sx = pw / (v.xMax - v.xMin);
      const sy = ph / (2 * v.yHalf);
      const midY = (plotT + plotB) / 2;
      const PX = (x: number) => plotL + (x - v.xMin) * sx;
      const PY = (y: number) => midY - y * sy;

      const tint = v.spectral ? wavelengthToRGB(v.lamNm) : null;
      const Imax = iMax(v.A1, v.A2);

      // ── relative phase of source 2 ────────────────────────────────────
      let phi = 0;
      if (v.breakFreq) {
        phi = TWO_PI * BEAT_HZ * clock;
      } else if (v.breakPhase) {
        if (clock - lastRand > 0.055) {
          lastRand = clock;
          randPhi = Math.random() * TWO_PI;
        }
        phi = randPhi;
      }

      // ── per-cell geometry cache ───────────────────────────────────────
      const cell = w < 520 ? 4 : 3;
      const ngw = Math.max(2, Math.ceil(pw / cell));
      const ngh = Math.max(2, Math.ceil(ph / cell));
      // buffers only churn when the canvas is resized, never on a slider drag
      if (ngw !== gw || ngh !== gh) {
        gw = ngw;
        gh = ngh;
        psi = new Float32Array(gw * gh);
        damp = new Float32Array(gw * gh);
        inside = new Uint8Array(gw * gh);
        off.width = gw;
        off.height = gh;
        img = octx ? octx.createImageData(gw, gh) : null;
        key = "";
      }
      const nextKey = `${v.lam}|${v.a}|${v.D}|${v.xMin}|${v.xMax}|${v.yHalf}`;
      if (nextKey !== key) {
        key = nextKey;

        const dx = (v.xMax - v.xMin) / gw;
        const dy = (2 * v.yHalf) / gh;
        const k = TWO_PI / v.lam;
        for (let j = 0; j < gh; j++) {
          const y = v.yHalf - (j + 0.5) * dy;
          for (let i = 0; i < gw; i++) {
            const x = v.xMin + (i + 0.5) * dx;
            const idx = j * gw + i;
            if (x > v.D) {
              inside[idx] = 0;
              continue;
            }
            inside[idx] = 1;
            psi[idx] = k * pathDifference(v.a, x, y);
            const wx =
              k * (pathDifference(v.a, x + dx / 2, y) - pathDifference(v.a, x - dx / 2, y));
            const wy =
              k * (pathDifference(v.a, x, y + dy / 2) - pathDifference(v.a, x, y - dy / 2));
            damp[idx] = sincBox(wx) * sincBox(wy);
          }
        }
      }

      // ── colour the field from the cached phase ────────────────────────
      if (img) {
        const d = img.data;
        const cross = 2 * v.A1 * v.A2;
        const base = v.A1 * v.A1 + v.A2 * v.A2;
        for (let idx = 0; idx < gw * gh; idx++) {
          const o = idx * 4;
          if (!inside[idx]) {
            d[o] = 6;
            d[o + 1] = 9;
            d[o + 2] = 15;
            d[o + 3] = 255;
            continue;
          }
          const I = base + cross * damp[idx] * Math.cos(psi[idx] + phi);
          const [r, g, b] = shade(I / Imax, tint);
          d[o] = r;
          d[o + 1] = g;
          d[o + 2] = b;
          d[o + 3] = 255;
        }
        if (octx) octx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(off, plotL, plotT, pw, ph);
      }

      // background outside the plot
      ctx.fillStyle = "#0b0f17";
      ctx.fillRect(0, 0, w, plotT);
      ctx.fillRect(0, plotB, w, h - plotB);
      ctx.fillRect(0, plotT, plotL, ph);
      ctx.fillRect(plotR, plotT, w - plotR, ph);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotL, plotT, pw, ph);
      ctx.clip();

      // ── crest rings (the circular wavefronts themselves) ──────────────
      const ringSpan = Math.hypot(v.xMax - v.xMin, v.yHalf + v.a / 2);
      if (v.showRings && ringSpan / v.lam <= MAX_RINGS) {
        const frac1 = (((clock * 0.45) % 1) + 1) % 1;
        const lam2 = v.breakFreq ? v.lam / FREQ_RATIO : v.lam;
        const drift = v.breakFreq ? clock * 0.45 * FREQ_RATIO : clock * 0.45 + phi / TWO_PI;
        const frac2 = ((drift % 1) + 1) % 1;
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(226,232,240,0.10)";
        const srcs: [number, number, number][] = [
          [v.a / 2, v.lam, frac1],
          [-v.a / 2, lam2, frac2],
        ];
        for (const [ysrc, lam, frac] of srcs) {
          const cx = PX(0);
          const cy = PY(ysrc);
          const n = Math.ceil(ringSpan / lam);
          for (let i = 0; i < n; i++) {
            const r = (i + frac) * lam;
            if (r <= 0) continue;
            ctx.beginPath();
            ctx.ellipse(cx, cy, r * sx, r * sy, 0, 0, TWO_PI);
            ctx.stroke();
          }
        }
      }

      // ── antinodal / nodal loci ────────────────────────────────────────
      if (v.showLines) {
        // when the relative phase drifts the loci drift with it — the lines must
        // track the field they describe, not sit still while it sweeps
        const mShift = -phi / TWO_PI;
        const reach = Math.min(24, Math.ceil((v.yHalf * v.a) / (v.lam * v.D)) + 2);
        const nMax = Math.min(reach, Math.floor(v.a / v.lam - 1e-9));
        const drawLocus = (m: number, dash: boolean) => {
          const pts: [number, number][] = [];
          const steps = 60;
          for (let i = 0; i <= steps; i++) {
            const x = (v.D * i) / steps;
            const yy = hyperbolaY(x, v.a, v.lam, m);
            if (yy === null) return;
            pts.push([PX(x), PY(yy)]);
          }
          ctx.beginPath();
          ctx.setLineDash(dash ? [4, 4] : []);
          ctx.strokeStyle = dash ? "rgba(148,163,184,0.45)" : "rgba(253,164,175,0.85)";
          ctx.lineWidth = dash ? 1 : 1.4;
          pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.stroke();
          ctx.setLineDash([]);
        };
        for (let n = -nMax; n <= nMax; n++) {
          const m = n + mShift;
          if (Math.abs(m) * v.lam >= v.a) continue;
          drawLocus(m, false);
        }
        for (let n = -nMax - 1; n <= nMax; n++) {
          const m = n + 0.5 + mShift;
          if (Math.abs(m) * v.lam >= v.a) continue;
          drawLocus(m, true);
        }
        // order labels near the screen
        ctx.font = "9px ui-monospace, Menlo, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(253,164,175,0.95)";
        for (let n = -Math.min(nMax, 3); n <= Math.min(nMax, 3); n++) {
          const yy = hyperbolaY(v.D, v.a, v.lam, n + mShift);
          if (yy === null) continue;
          const py = PY(yy);
          if (py < plotT + 6 || py > plotB - 6) continue;
          ctx.fillText(`n=${n}`, PX(v.D) - 5, py);
        }
      }

      // ── screen ────────────────────────────────────────────────────────
      const xs = PX(v.D);
      ctx.fillStyle = "rgba(226,232,240,0.55)";
      ctx.fillRect(xs - 1.5, plotT, 3, ph);

      // ── sources ───────────────────────────────────────────────────────
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const drawSrc = (ysrc: number, label: string) => {
        const cx = PX(0);
        const cy = PY(ysrc);
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, TWO_PI);
        ctx.fillStyle = v.A2 < v.A1 && label === "S₂" ? "#94a3b8" : "#fb7185";
        ctx.fill();
        ctx.strokeStyle = "#0b0f17";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(label, cx + 7, cy);
      };
      drawSrc(v.a / 2, "S₁");
      drawSrc(-v.a / 2, "S₂");
      // separation marker
      ctx.strokeStyle = "rgba(226,232,240,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PX(0), PY(v.a / 2));
      ctx.lineTo(PX(0), PY(-v.a / 2));
      ctx.stroke();

      // ── probe P and the two paths ─────────────────────────────────────
      const yP = Math.max(-v.yHalf, Math.min(v.yHalf, probe.current));
      const pxP = PX(v.D);
      const pyP = PY(yP);
      const s1 = [PX(0), PY(v.a / 2)] as const;
      const s2 = [PX(0), PY(-v.a / 2)] as const;
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "rgba(56,189,248,0.85)";
      ctx.beginPath();
      ctx.moveTo(s1[0], s1[1]);
      ctx.lineTo(pxP, pyP);
      ctx.stroke();
      ctx.strokeStyle = "rgba(245,158,11,0.85)";
      ctx.beginPath();
      ctx.moveTo(s2[0], s2[1]);
      ctx.lineTo(pxP, pyP);
      ctx.stroke();

      // highlight the extra length Δ on the longer path
      const delta = pathDifference(v.a, v.D, yP);
      const len2 = Math.sqrt(v.D * v.D + (yP + v.a / 2) * (yP + v.a / 2));
      const len1 = Math.sqrt(v.D * v.D + (yP - v.a / 2) * (yP - v.a / 2));
      const longer = delta >= 0 ? 2 : 1;
      const src = longer === 2 ? [0, -v.a / 2] : [0, v.a / 2];
      const L = longer === 2 ? len2 : len1;
      const f = L > 0 ? Math.abs(delta) / L : 0;
      const qx = src[0] + (v.D - src[0]) * f;
      const qy = src[1] + (yP - src[1]) * f;
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(PX(src[0]), PY(src[1]));
      ctx.lineTo(PX(qx), PY(qy));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pxP, pyP, 5.5, 0, TWO_PI);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "#0b0f17";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.fillText("P", pxP - 8, pyP - 9);

      ctx.restore();

      // ── recorded strip (what the screen actually holds) ────────────────
      const sw = stripR - stripL;
      const k2 = TWO_PI / v.lam;
      for (let py = plotT; py < plotB; py++) {
        const y = (midY - (py + 0.5)) / sy;
        const I = combine(v.A1, v.A2, v.gamma, k2 * pathDifference(v.a, v.D, y));
        const [r, g, b] = shade(I / Imax, tint);
        ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        ctx.fillRect(stripL, py, sw, 1);
      }
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.strokeRect(stripL + 0.5, plotT + 0.5, sw - 1, ph - 1);
      // probe tie-line across the strip
      ctx.strokeStyle = "rgba(248,250,252,0.9)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(stripL, pyP);
      ctx.lineTo(stripR, pyP);
      ctx.stroke();
      ctx.setLineDash([]);

      // ── labels ────────────────────────────────────────────────────────
      ctx.font = "9px ui-monospace, Menlo, monospace";
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.fillText("field, this instant", plotL, plotT - 4);
      ctx.fillText("recorded", stripL, plotT - 4);

      // scale bar
      const target = niceLength(((plotR - plotL) * 0.22) / sx);
      const barPx = target * sx;
      const bx = plotL + 6;
      const by = plotB + 11;
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + barPx, by);
      ctx.moveTo(bx, by - 3);
      ctx.lineTo(bx, by + 3);
      ctx.moveTo(bx + barPx, by - 3);
      ctx.lineTo(bx + barPx, by + 3);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      const lbl = `${fmtUnit(target, v.xUnitSI, target)} ${v.xUnit}`;
      ctx.fillText(lbl, bx + barPx + 6, by + 3);

      // aspect honesty note
      const n = sy / sx;
      if (n < 0.7 || n > 1.4) {
        ctx.textAlign = "right";
        const note =
          n > 1
            ? `y exaggerated ×${n < 10 ? n.toFixed(1) : n.toFixed(0)}`
            : `y compressed ×${(1 / n).toFixed(1)}`;
        ctx.fillText(note, stripR, by + 3);
        ctx.textAlign = "left";
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view, probe]);

  const yFromEvent = (clientY: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const { plotT, plotB } = fieldLayout(rect.width, rect.height);
    const yHalf = view.current.yHalf;
    const sy = (plotB - plotT) / (2 * yHalf);
    const y = ((plotT + plotB) / 2 - (clientY - rect.top)) / sy;
    return Math.max(-yHalf, Math.min(yHalf, y));
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      className={`w-full touch-none cursor-crosshair rounded-lg outline-none focus:ring-1 focus:ring-rose-400/60 ${className ?? ""}`}
      onPointerDown={(e) => {
        dragRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        probe.current = yFromEvent(e.clientY);
        onProbe(probe.current, true);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        probe.current = yFromEvent(e.clientY);
        onProbe(probe.current, false);
      }}
      onPointerUp={() => {
        dragRef.current = false;
        onProbe(probe.current, true);
      }}
      onPointerCancel={() => {
        dragRef.current = false;
        onProbe(probe.current, true);
      }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const step = (view.current.yHalf / 120) * (e.shiftKey ? 8 : 1);
        const yHalf = view.current.yHalf;
        probe.current = Math.max(
          -yHalf,
          Math.min(yHalf, probe.current + (e.key === "ArrowUp" ? step : -step)),
        );
        onProbe(probe.current, true);
      }}
    />
  );
}
