export interface ResponseSeries {
  b: number;
  color: string;
  label: string;
  points: { fd: number; amp: number }[];
}

export interface ResponsePlotData {
  series: ResponseSeries[];
  f0: number;
  fdHz: number;
  liveAmp: number;
  steady: boolean;
  driveAmp: number;
}

export interface FreeTrace {
  preset: string;
  label: string;
  color: string;
  m: number;
  b: number;
  x0: number;
  envelope: boolean;
  n: number;
  data: Float32Array;
}

export const FREE_SAMPLE_DT = 0.01;
export const FREE_DURATION = 12;

const AXIS = "#334155";
const GRID = "#1b2436";
const TEXT = "#64748b";
const ROSE = "#fb7185";
const MONO = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
const SANS = "11px ui-sans-serif, system-ui, sans-serif";

function prep(
  canvas: HTMLCanvasElement,
): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w < 20 || h < 20) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function niceStep(range: number, targetTicks: number): number {
  const raw = range / Math.max(targetTicks, 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const f = n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10;
  return f * mag;
}

function decimals(step: number): number {
  if (step >= 1) return 0;
  if (step >= 0.1) return 1;
  return 2;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** steady-state amplitude vs driving frequency, one colour per damping level */
export function drawResponsePlot(
  canvas: HTMLCanvasElement,
  d: ResponsePlotData,
): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, h } = p;
  const L = 46;
  const R = 14;
  const T = 16;
  const B = 30;
  const pw = w - L - R;
  const ph = h - T - B;

  const fMax = d.f0 * 3.15;
  let aMax = d.driveAmp * 4;
  for (const s of d.series)
    for (const pt of s.points) aMax = Math.max(aMax, pt.amp);
  aMax = Math.max(aMax, d.liveAmp) * 1.12;

  const X = (f: number) => L + (f / fMax) * pw;
  const Y = (a: number) => T + ph - (a / aMax) * ph;

  ctx.font = MONO;

  const fs = niceStep(fMax, 6);
  const fdp = decimals(fs);
  ctx.textAlign = "center";
  for (let f = 0; f <= fMax + 1e-9; f += fs) {
    const x = X(f);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, T);
    ctx.lineTo(x, T + ph);
    ctx.stroke();
    ctx.fillStyle = TEXT;
    ctx.fillText(f.toFixed(fdp), x, h - 16);
  }

  const aMaxCm = aMax * 100;
  const as = niceStep(aMaxCm, 5);
  const adp = decimals(as);
  ctx.textAlign = "right";
  for (let a = 0; a <= aMaxCm + 1e-9; a += as) {
    const y = Y(a / 100);
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(L, y);
    ctx.lineTo(L + pw, y);
    ctx.stroke();
    ctx.fillStyle = TEXT;
    ctx.fillText(a.toFixed(adp), L - 6, y + 3);
  }

  ctx.strokeStyle = AXIS;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L, T);
  ctx.lineTo(L, T + ph);
  ctx.lineTo(L + pw, T + ph);
  ctx.stroke();

  // natural frequency marker
  const xf0 = X(d.f0);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "rgba(251, 113, 133, 0.6)";
  ctx.beginPath();
  ctx.moveTo(xf0, T);
  ctx.lineTo(xf0, T + ph);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ROSE;
  ctx.textAlign = "left";
  ctx.fillText("f₀", xf0 + 5, T + 9);

  ctx.fillStyle = TEXT;
  ctx.textAlign = "right";
  ctx.fillText("f_d / Hz", L + pw, h - 4);
  ctx.textAlign = "left";
  ctx.fillText("A / cm", 4, T - 5);

  for (const s of d.series) {
    if (s.points.length > 1) {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      s.points.forEach((pt, i) => {
        const x = X(pt.fd);
        const y = Y(pt.amp);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = s.color;
    for (const pt of s.points) {
      ctx.beginPath();
      ctx.arc(X(pt.fd), Y(pt.amp), 2.6, 0, TWO_PI_C);
      ctx.fill();
    }
  }

  // live pen: current (f_d, amplitude), amber while settling, green when steady
  const lx = X(clamp(d.fdHz, 0, fMax));
  const ly = Y(clamp(d.liveAmp, 0, aMax));
  ctx.strokeStyle = d.steady ? "#34d399" : "#fbbf24";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lx, ly, 4.2, 0, TWO_PI_C);
  ctx.stroke();
  ctx.strokeStyle = ROSE;
  ctx.beginPath();
  ctx.moveTo(lx, T + ph);
  ctx.lineTo(lx, T + ph + 5);
  ctx.stroke();

  if (d.series.length === 0) {
    ctx.fillStyle = "rgba(100, 116, 139, 0.85)";
    ctx.font = SANS;
    ctx.textAlign = "center";
    ctx.fillText(
      "set f_d and wait for steady state — or run an auto sweep",
      L + pw / 2,
      T + ph / 2,
    );
  }
}

/** x(t) for free damped runs, overlaid until cleared */
export function drawFreePlot(
  canvas: HTMLCanvasElement,
  d: { traces: FreeTrace[]; live: FreeTrace | null; x0: number },
): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, h } = p;
  const L = 46;
  const R = 14;
  const T = 14;
  const B = 30;
  const pw = w - L - R;
  const ph = h - T - B;

  const yMaxCm = d.x0 * 100 * 1.15;
  const X = (t: number) => L + (t / FREE_DURATION) * pw;
  const Y = (cm: number) => T + ph / 2 - (cm / yMaxCm) * (ph / 2);

  ctx.font = MONO;
  ctx.textAlign = "center";
  for (let t = 0; t <= FREE_DURATION + 1e-9; t += 2) {
    const x = X(t);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, T);
    ctx.lineTo(x, T + ph);
    ctx.stroke();
    ctx.fillStyle = TEXT;
    ctx.fillText(t.toFixed(0), x, h - 16);
  }

  const ys = niceStep(yMaxCm, 3);
  const ydp = decimals(ys);
  ctx.textAlign = "right";
  for (let a = -yMaxCm; a <= yMaxCm + 1e-9; a += ys) {
    const y = Y(a);
    if (y < T - 1 || y > T + ph + 1) continue;
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(L, y);
    ctx.lineTo(L + pw, y);
    ctx.stroke();
    ctx.fillStyle = TEXT;
    ctx.fillText(a.toFixed(ydp), L - 6, y + 3);
  }

  // equilibrium line
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(L, Y(0));
  ctx.lineTo(L + pw, Y(0));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(L, T);
  ctx.lineTo(L, T + ph);
  ctx.stroke();

  ctx.fillStyle = TEXT;
  ctx.textAlign = "right";
  ctx.fillText("t / s", L + pw, h - 4);
  ctx.textAlign = "left";
  ctx.fillText("x / cm", 4, T - 3);

  const all = d.live ? [...d.traces, d.live] : d.traces;

  for (const tr of all) {
    if (tr.envelope) {
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = 0.35;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      for (const sign of [1, -1]) {
        ctx.beginPath();
        for (let px = 0; px <= pw; px += 3) {
          const t = (px / pw) * FREE_DURATION;
          const env = sign * tr.x0 * 100 * Math.exp((-tr.b * t) / (2 * tr.m));
          if (px === 0) ctx.moveTo(L + px, Y(env));
          else ctx.lineTo(L + px, Y(env));
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    if (tr.n < 2) continue;
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const step = Math.max(1, Math.floor(tr.n / (pw * 2)));
    for (let i = 0; i < tr.n; i += step) {
      const x = X(i * FREE_SAMPLE_DT);
      const y = Y(tr.data[i] * 100);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  if (all.length === 0) {
    ctx.fillStyle = "rgba(100, 116, 139, 0.85)";
    ctx.font = SANS;
    ctx.textAlign = "center";
    ctx.fillText(
      "choose a damping level to release the mass from x₀",
      L + pw / 2,
      T + ph / 2,
    );
  }
}

/** two synced dots: driver vs mass displacement (normalised) */
export function drawPhaseDots(
  canvas: HTMLCanvasElement,
  d: { driver: number; mass: number },
): void {
  const p = prep(canvas);
  if (!p) return;
  const { ctx, w, h } = p;
  const mid = h / 2;
  const amp = h / 2 - 12;
  const x1 = w * 0.3;
  const x2 = w * 0.7;

  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const x of [x1, x2]) {
    ctx.beginPath();
    ctx.moveTo(x, mid - amp);
    ctx.lineTo(x, mid + amp);
    ctx.stroke();
  }

  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = "#293548";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1 - 16, mid);
  ctx.lineTo(x2 + 16, mid);
  ctx.stroke();
  ctx.setLineDash([]);

  const yD = mid - clamp(d.driver, -1, 1) * amp;
  const yM = mid - clamp(d.mass, -1, 1) * amp;

  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.beginPath();
  ctx.moveTo(x1, yD);
  ctx.lineTo(x2, yM);
  ctx.stroke();

  ctx.shadowBlur = 10;
  ctx.shadowColor = ROSE;
  ctx.fillStyle = ROSE;
  ctx.beginPath();
  ctx.arc(x1, yD, 6, 0, TWO_PI_C);
  ctx.fill();
  ctx.shadowColor = "#38bdf8";
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(x2, yM, 6, 0, TWO_PI_C);
  ctx.fill();
  ctx.shadowBlur = 0;
}

const TWO_PI_C = Math.PI * 2;
