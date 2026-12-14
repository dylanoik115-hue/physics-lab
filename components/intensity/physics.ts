export type Geometry = "sphere" | "hemisphere" | "ripple" | "beam";

/** Fixed beam cross-section for the 1-D laser case (m²). */
export const BEAM_AREA = 0.05;

export const R_MIN = 1;
export const R_MAX = 20;

export const GEOMETRIES: Record<
  Geometry,
  {
    name: string;
    short: string;
    law: string;
    lawNote: string;
    ampLaw: string;
    slopeI: string;
    slopeA: string;
    unitI: string;
    color: string;
  }
> = {
  sphere: {
    name: "3-D sphere",
    short: "sphere",
    law: "I = P / 4πr²",
    lawNote: "energy spread over a sphere of area 4πr²",
    ampLaw: "A ∝ 1/r",
    slopeI: "−2",
    slopeA: "−1",
    unitI: "W/m²",
    color: "#fb7185",
  },
  hemisphere: {
    name: "Hemisphere (wall)",
    short: "hemisphere",
    law: "I = P / 2πr²",
    lawNote: "same P over HALF the area → double the sphere's I at every r",
    ampLaw: "A ∝ 1/r",
    slopeI: "−2",
    slopeA: "−1",
    unitI: "W/m²",
    color: "#fbbf24",
  },
  ripple: {
    name: "2-D ripple",
    short: "ripple",
    law: "I = P / 2πr",
    lawNote: "energy spread along a ring of circumference 2πr",
    ampLaw: "A ∝ 1/√r",
    slopeI: "−1",
    slopeA: "−½",
    unitI: "W/m (per metre of ring)",
    color: "#38bdf8",
  },
  beam: {
    name: "1-D beam",
    short: "beam",
    law: "I = P / A_beam",
    lawNote: `no spreading — cross-section fixed at ${BEAM_AREA} m²`,
    ampLaw: "A constant",
    slopeI: "0",
    slopeA: "0",
    unitI: "W/m²",
    color: "#34d399",
  },
};

export const GEOMETRY_ORDER: Geometry[] = ["sphere", "hemisphere", "ripple", "beam"];

/** Intensity at distance r (W/m² — except ripple: W per metre of wavefront). */
export function intensityAt(geom: Geometry, P: number, r: number): number {
  switch (geom) {
    case "sphere":
      return P / (4 * Math.PI * r * r);
    case "hemisphere":
      return P / (2 * Math.PI * r * r);
    case "ripple":
      return P / (2 * Math.PI * r);
    case "beam":
      return P / BEAM_AREA;
  }
}

/** Size of the wavefront the energy is spread over at radius r (m², or m for ripple). */
export function wavefrontMeasure(geom: Geometry, r: number): number {
  switch (geom) {
    case "sphere":
      return 4 * Math.PI * r * r;
    case "hemisphere":
      return 2 * Math.PI * r * r;
    case "ripple":
      return 2 * Math.PI * r;
    case "beam":
      return BEAM_AREA;
  }
}

/** Amplitude relative to its value at r = 1 m. A ∝ √I, so this equals √(I(r)/I(1)). */
export function amplitudeRel(geom: Geometry, r: number): number {
  switch (geom) {
    case "sphere":
    case "hemisphere":
      return 1 / r;
    case "ripple":
      return 1 / Math.sqrt(r);
    case "beam":
      return 1;
  }
}

/**
 * Power collected by the detector. `det` is detector area in m²
 * (for the ripple it is detector WIDTH along the ring, in m).
 * Beam: detector can never collect more than the whole beam carries.
 */
export function collectedPower(geom: Geometry, P: number, r: number, det: number): number {
  if (geom === "beam") return intensityAt(geom, P, r) * Math.min(det, BEAM_AREA);
  return intensityAt(geom, P, r) * det;
}

export function beamClamped(geom: Geometry, det: number): boolean {
  return geom === "beam" && det >= BEAM_AREA;
}

/**
 * Expanding-wavefront clock. Shells are evenly spaced and recycle past maxR,
 * so radius(i) is a pure function of t — the render loop advances t once per frame.
 */
export class WaveField {
  t = 0;
  paused = false;
  /** visual wave speed, m/s */
  speed = 3.2;
  /** shells recycle past this radius (m) */
  maxR = 21;
  readonly n = 10;

  step(dt: number): void {
    if (!this.paused) this.t += Math.min(dt, 0.05);
  }

  radius(i: number): number {
    const spacing = this.maxR / this.n;
    return (this.t * this.speed + i * spacing) % this.maxR;
  }

  /** Radius of the outermost live shell — the "current wavefront" for the power check. */
  frontRadius(): number {
    let m = 0;
    for (let i = 0; i < this.n; i++) m = Math.max(m, this.radius(i));
    return m;
  }
}
