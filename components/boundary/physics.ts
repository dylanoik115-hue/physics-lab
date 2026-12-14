/**
 * Exact SI physics for the Boundary & Energy Lab.
 * All quantities SI unless suffixed (Mm = millimetres for slider ergonomics).
 */

/* ---------------- Station 1: medium boundary ---------------- */

/** Source frequency, Hz. Locked — frequency is set by the source, never the medium. */
export const F_SOURCE = 2.0;
/** Wave speed in medium 1, m/s */
export const V1 = 4.0;
/** Wavelength in medium 1, m: λ1 = v1/f */
export const LAMBDA1 = V1 / F_SOURCE;
/** Amplitude in medium 1, m (visually exaggerated; physics scales are exact ratios) */
export const A1 = 0.3;

/** Transverse displacement of the chain at position x (m), time t (s). Travelling +x. */
export function chainY(
  x: number,
  t: number,
  vRatio: number,
  a2Ratio: number,
): number {
  const w = 2 * Math.PI * F_SOURCE;
  if (x < 0) {
    const k1 = w / V1;
    return A1 * Math.sin(w * t - k1 * x);
  }
  const k2 = w / (V1 * vRatio);
  return A1 * a2Ratio * Math.sin(w * t - k2 * x);
}

/* ---------------- Station 2: intensity chain ---------------- */

/** Medium density, kg/m^3 (fixed property of the transmitting medium) */
export const RHO = 1000;
/** Wave speed in the station-2 medium, m/s (fixed property of the medium) */
export const V_MEDIUM = 1.5;
/** Mass of one oscillating particle, kg (1.0 g) */
export const PARTICLE_M = 1e-3;

/** Plane-wave intensity I = ½ρvω²A², W/m². A given in mm. */
export function intensityWm2(fHz: number, aMm: number): number {
  const w = 2 * Math.PI * fHz;
  const a = aMm * 1e-3;
  return 0.5 * RHO * V_MEDIUM * w * w * a * a;
}

/** SHM energy of one particle E = ½mω²y₀², J. y₀ in mm. */
export function particleEnergyJ(fHz: number, aMm: number): number {
  const w = 2 * Math.PI * fHz;
  const a = aMm * 1e-3;
  return 0.5 * PARTICLE_M * w * w * a * a;
}

/* ---------------- Station 3: spreading vs damping ---------------- */

/** Reference radius for the spreading wave, m */
export const R0 = 1;
/** Intensity at r = R0, W/m² */
export const I_AT_R0 = 0.08;
/** Amplitude at r = R0, mm */
export const A_AT_R0 = 40;

/** Spherical spreading: A(r) = A(r0)·r0/r, mm */
export function spreadAmpMm(r: number): number {
  return (A_AT_R0 * R0) / r;
}
/** Spherical spreading: I(r) = I(r0)·(r0/r)², W/m² */
export function spreadIntensity(r: number): number {
  return I_AT_R0 * (R0 / r) * (R0 / r);
}
/** Total power through the sphere at radius r: P = I(r)·4πr². Constant by construction of nothing — it falls out of I ∝ 1/r². W. */
export function spreadPowerW(r: number): number {
  return spreadIntensity(r) * 4 * Math.PI * r * r;
}

/** Damped particle: natural frequency, Hz (light damping ⇒ period ≈ 1/f) */
export const DAMP_F = 1.0;
export const DAMP_T = 1 / DAMP_F;
/** Initial peak amplitude, mm */
export const DAMP_A0 = 20;
/** Particle mass for the ΔE readout, kg (50 g) */
export const DAMP_M = 0.05;
/** Time window drawn on the y–t trace, s */
export const DAMP_WINDOW = 12;

/** y(t) = A0·e^(−γt)·cos(ωt), mm. Light-damping closed form. */
export function dampedY(t: number, gamma: number): number {
  return DAMP_A0 * Math.exp(-gamma * t) * Math.cos(2 * Math.PI * DAMP_F * t);
}
/** Peak n sits at t = n·T (light damping); its amplitude in mm. */
export function peakAmpMm(gamma: number, n: number): number {
  return DAMP_A0 * Math.exp(-gamma * n * DAMP_T);
}
/** Energy lost between peaks n1 < n2: ΔE = ½mω²(y₀₁² − y₀₂²), J. */
export function deltaEJ(gamma: number, n1: number, n2: number): number {
  const w = 2 * Math.PI * DAMP_F;
  const y1 = peakAmpMm(gamma, n1) * 1e-3;
  const y2 = peakAmpMm(gamma, n2) * 1e-3;
  return 0.5 * DAMP_M * w * w * (y1 * y1 - y2 * y2);
}

/* ---------------- shared formatting ---------------- */

export function fmt(x: number, digits = 2): string {
  return x.toFixed(digits);
}

/** Format an intensity in W/m² with sensible units. */
export function fmtI(iWm2: number): string {
  if (iWm2 >= 1) return `${iWm2.toFixed(2)} W/m²`;
  return `${(iWm2 * 1e3).toFixed(1)} mW/m²`;
}

/** Format an energy in J with sensible units. */
export function fmtE(eJ: number): string {
  const abs = Math.abs(eJ);
  if (abs >= 1e-3) return `${(eJ * 1e3).toFixed(2)} mJ`;
  return `${(eJ * 1e6).toFixed(1)} µJ`;
}
