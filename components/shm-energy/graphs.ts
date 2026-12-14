import { WINDOW, type Runtime } from "./physics";

export const C_KE = "#22d3ee";
export const C_PE = "#a78bfa";
export const C_E = "#34d399";
export const C_X = "#fbbf24";

export function fmtSig(v: number): string {
  const a = Math.abs(v);
  if (!Number.isFinite(v)) return "—";
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  if (a >= 1) return v.toFixed(2);
  if (a >= 0.001 || a === 0) return v.toFixed(3);
  return v.toExponential(2);
}

interface Surface {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
}

function prep(canvas: HTMLCanvasElement): Surface | null {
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
  ctx.fillStyle = "#0a101c";
  ctx.fillRect(0, 0, w, h);
  return { ctx, w, h };
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#0a101c";
  ctx.stroke();
}

/* ──────────────────────────────────────────────────────────────────────────
   GRAPH 1 — energy vs displacement
   KE inverted parabola · PE upright parabola · E flat, with a live dot on each
   ────────────────────────────────────────────────────────────────────────── */
export function drawEnergyX(canvas: HTMLCanvasElement | null, rt: Runtime): void {
  if (!canvas) return;
  const s0 = prep(canvas);
  if (!s0) return;
  const { ctx, w, h } = s0;
  const { params: p, d } = rt;

  const PAD_L = 46;
  const PAD_R = 14;
  const PAD_T = 34;
  const PAD_B = 26;
  const pw = w - PAD_L - PAD_R;
  const ph = h - PAD_T - PAD_B;
  if (pw < 60 || ph < 60) return;

  const xm = p.x0 * 1.14;
  const emax = d.E * 1.22 || 1;
  const X = (s: number) => PAD_L + ((s + xm) / (2 * xm)) * pw;
  const Y = (e: number) => PAD_T + (1 - e / emax) * ph;

  // fraction gridlines — the read-off scale for ¼E, ½E, ¾E
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const fracs: [number, string][] = [
    [0, "0"],
    [0.25, "¼E"],
    [0.5, "½E"],
    [0.75, "¾E"],
    [1, "E"],
  ];
  for (const [fr, lab] of fracs) {
    const yy = Y(fr * d.E);
    ctx.lineWidth = 1;
    ctx.strokeStyle = fr === 1 ? "rgba(52,211,153,0.30)" : "rgba(148,163,184,0.14)";
    ctx.setLineDash(fr === 0 || fr === 1 ? [] : [3, 3]);
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(PAD_L + pw, yy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = fr === 1 ? C_E : "#64748b";
    ctx.fillText(lab, PAD_L - 5, yy);
  }

  // standard-fraction verticals
  const marks: [number, string][] = [
    [0.5, "x₀/2"],
    [Math.SQRT1_2, "x₀/√2"],
  ];
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = "rgba(148,163,184,0.24)";
  ctx.lineWidth = 1;
  for (const [fr] of marks) {
    for (const sgn of [1, -1]) {
      const xx = X(sgn * fr * p.x0);
      ctx.beginPath();
      ctx.moveTo(xx, PAD_T);
      ctx.lineTo(xx, PAD_T + ph);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#94a3b8";
  for (const [fr, lab] of marks) ctx.fillText(lab, X(fr * p.x0), PAD_T + 2);

  // ±x₀ and centre
  ctx.strokeStyle = "rgba(148,163,184,0.30)";
  for (const s of [-p.x0, 0, p.x0]) {
    const xx = X(s);
    ctx.beginPath();
    ctx.moveTo(xx, PAD_T);
    ctx.lineTo(xx, PAD_T + ph);
    ctx.stroke();
  }

  // curves
  const N = 180;
  const half = 0.5 * p.m * d.omega * d.omega;

  ctx.lineWidth = 2.1;
  ctx.strokeStyle = C_PE; // PE = ½mω²x²  — upright parabola
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const s = -p.x0 + (2 * p.x0 * i) / N;
    const yy = Y(half * s * s);
    const xx = X(s);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  ctx.strokeStyle = C_KE; // KE = ½mω²(x₀² − x²) — inverted parabola
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const s = -p.x0 + (2 * p.x0 * i) / N;
    const yy = Y(half * (p.x0 * p.x0 - s * s));
    const xx = X(s);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  ctx.strokeStyle = C_E; // total — flat
  ctx.beginPath();
  ctx.moveTo(X(-p.x0), Y(d.E));
  ctx.lineTo(X(p.x0), Y(d.E));
  ctx.stroke();

  // live position
  const s = p.x0 * Math.cos(rt.theta);
  const ke = Math.max(0, half * (p.x0 * p.x0 - s * s));
  const pe = half * s * s;
  const sx = X(s);
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = "rgba(226,232,240,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, PAD_T);
  ctx.lineTo(sx, PAD_T + ph);
  ctx.stroke();
  ctx.setLineDash([]);
  dot(ctx, sx, Y(d.E), C_E);
  dot(ctx, sx, Y(pe), C_PE);
  dot(ctx, sx, Y(ke), C_KE);

  // axis labels
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#64748b";
  ctx.fillText("−x₀", X(-p.x0), PAD_T + ph + 5);
  ctx.fillText("0", X(0), PAD_T + ph + 5);
  ctx.fillText("x₀", X(p.x0), PAD_T + ph + 5);
  ctx.textAlign = "right";
  ctx.fillText("x / m", PAD_L + pw, PAD_T + ph + 5);

  // legend
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let lx = PAD_L;
  const legend: [string, string][] = [
    [C_KE, "KE ½mω²(x₀²−x²)"],
    [C_PE, "PE ½mω²x²"],
    [C_E, "E ½mω²x₀²"],
  ];
  for (const [c, t] of legend) {
    ctx.fillStyle = c;
    ctx.fillText(t, lx, 13);
    lx += ctx.measureText(t).width + 13;
  }
}

/* ──────────────────────────────────────────────────────────────────────────
   GRAPH 2 — energy vs time, with x–t on the SAME time axis underneath.
   Energy bands are T/2 wide (4 across the window); motion bands are T wide
   (2 across the window) — the doubling is countable, not asserted.
   ────────────────────────────────────────────────────────────────────────── */
export function drawEnergyT(canvas: HTMLCanvasElement | null, rt: Runtime): void {
  if (!canvas) return;
  const s0 = prep(canvas);
  if (!s0) return;
  const { ctx, w, h } = s0;
  const { params: p, d } = rt;

  const PAD_L = 46;
  const PAD_R = 14;
  const PAD_T = 26;
  const PAD_B = 26;
  const GAP = 16;
  const pw = w - PAD_L - PAD_R;
  const total = h - PAD_T - PAD_B - GAP;
  if (pw < 60 || total < 90) return;
  const hE = total * 0.62;
  const hX = total - hE;
  const yE = PAD_T;
  const yX = PAD_T + hE + GAP;

  const TH = (th: number) => PAD_L + (th / WINDOW) * pw;
  const emax = d.E * 1.18 || 1;
  const YE = (e: number) => yE + (1 - e / emax) * hE;
  const xm = p.x0 * 1.2;
  const YX = (x: number) => yX + hX / 2 - (x / xm) * (hX / 2);

  // alternating bands: 4 energy cycles vs 2 motion cycles
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = "9px ui-monospace, Menlo, monospace";
  for (let i = 0; i < 4; i++) {
    const a = TH(i * Math.PI);
    const b = TH((i + 1) * Math.PI);
    ctx.fillStyle = i % 2 === 0 ? "rgba(34,211,238,0.055)" : "rgba(34,211,238,0.11)";
    ctx.fillRect(a, yE, b - a, hE);
    ctx.fillStyle = "rgba(34,211,238,0.75)";
    ctx.fillText(String(i + 1), (a + b) / 2, yE + 2);
  }
  for (let i = 0; i < 2; i++) {
    const a = TH(i * 2 * Math.PI);
    const b = TH((i + 1) * 2 * Math.PI);
    ctx.fillStyle = i % 2 === 0 ? "rgba(251,191,36,0.055)" : "rgba(251,191,36,0.11)";
    ctx.fillRect(a, yX, b - a, hX);
    ctx.fillStyle = "rgba(251,191,36,0.75)";
    ctx.fillText(String(i + 1), (a + b) / 2, yX + 2);
  }

  // shared gridlines through both panels
  for (let i = 0; i <= 4; i++) {
    const xx = TH(i * Math.PI);
    ctx.lineWidth = 1;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(148,163,184,0.28)" : "rgba(148,163,184,0.13)";
    ctx.beginPath();
    ctx.moveTo(xx, yE);
    ctx.lineTo(xx, yE + hE);
    ctx.moveTo(xx, yX);
    ctx.lineTo(xx, yX + hX);
    ctx.stroke();
  }

  // energy panel scale
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const [fr, lab] of [
    [0, "0"],
    [0.5, "½E"],
    [1, "E"],
  ] as [number, string][]) {
    const yy = YE(fr * d.E);
    ctx.strokeStyle = fr === 1 ? "rgba(52,211,153,0.30)" : "rgba(148,163,184,0.14)";
    ctx.setLineDash(fr === 0.5 ? [3, 3] : []);
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(PAD_L + pw, yy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = fr === 1 ? C_E : "#64748b";
    ctx.fillText(lab, PAD_L - 5, yy);
  }
  // x panel zero + ±x₀
  for (const [v, lab] of [
    [p.x0, "x₀"],
    [0, "0"],
    [-p.x0, "−x₀"],
  ] as [number, string][]) {
    const yy = YX(v);
    ctx.strokeStyle = v === 0 ? "rgba(148,163,184,0.28)" : "rgba(148,163,184,0.12)";
    ctx.beginPath();
    ctx.moveTo(PAD_L, yy);
    ctx.lineTo(PAD_L + pw, yy);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.fillText(lab, PAD_L - 5, yy);
  }

  // curves — exact: KE = E sin²θ, PE = E cos²θ, x = x₀ cos θ
  const N = 320;
  ctx.lineWidth = 2;
  ctx.strokeStyle = C_KE;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = (WINDOW * i) / N;
    const sn = Math.sin(th);
    const xx = TH(th);
    const yy = YE(d.E * sn * sn);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  ctx.strokeStyle = C_PE;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = (WINDOW * i) / N;
    const cs = Math.cos(th);
    const xx = TH(th);
    const yy = YE(d.E * cs * cs);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  ctx.strokeStyle = C_E;
  ctx.beginPath();
  ctx.moveTo(TH(0), YE(d.E));
  ctx.lineTo(TH(WINDOW), YE(d.E));
  ctx.stroke();

  ctx.strokeStyle = C_X;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = (WINDOW * i) / N;
    const xx = TH(th);
    const yy = YX(p.x0 * Math.cos(th));
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();

  // live cursor through both panels
  const thn = ((rt.theta % WINDOW) + WINDOW) % WINDOW;
  const cx = TH(thn);
  ctx.setLineDash([2, 3]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(226,232,240,0.5)";
  ctx.beginPath();
  ctx.moveTo(cx, yE);
  ctx.lineTo(cx, yE + hE);
  ctx.moveTo(cx, yX);
  ctx.lineTo(cx, yX + hX);
  ctx.stroke();
  ctx.setLineDash([]);
  const sn = Math.sin(thn);
  const cs = Math.cos(thn);
  dot(ctx, cx, YE(d.E), C_E);
  dot(ctx, cx, YE(d.E * cs * cs), C_PE);
  dot(ctx, cx, YE(d.E * sn * sn), C_KE);
  dot(ctx, cx, YX(p.x0 * cs), C_X);

  // panel tags + time axis
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = C_KE;
  ctx.fillText("KE", PAD_L + 4, 13);
  ctx.fillStyle = C_PE;
  ctx.fillText("PE", PAD_L + 28, 13);
  ctx.fillStyle = C_E;
  ctx.fillText("E", PAD_L + 52, 13);
  ctx.fillStyle = "#64748b";
  ctx.fillText("· bands: 4 energy, 2 motion", PAD_L + 66, 13);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#64748b";
  const ticks = ["0", "T/2", "T", "3T/2", "2T"];
  for (let i = 0; i <= 4; i++) ctx.fillText(ticks[i], TH(i * Math.PI), yX + hX + 5);
  ctx.textAlign = "right";
  ctx.fillText("t / s", PAD_L + pw, yX + hX + 5);
}
