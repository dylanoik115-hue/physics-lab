/**
 * Circular-orbit physics for the Orbits & Satellites lab.
 * Everything here is closed form from GMm/r² = mv²/r. All quantities SI.
 */

export const G = 6.674e-11 // N m² kg⁻²
export const M_EARTH = 5.972e24 // kg
export const GM = G * M_EARTH // 3.986×10¹⁴ m³ s⁻²
export const R_EARTH = 6.371e6 // m

/** Sidereal day — one full spin relative to the stars. 23 h 56 min 4 s. */
export const T_SIDEREAL = 86164
export const OMEGA_EARTH = (2 * Math.PI) / T_SIDEREAL

/** Kepler III constant: T² = (4π²/GM) r³ — the gradient of a T² vs r³ plot. */
export const KEPLER_K = (4 * Math.PI * Math.PI) / GM

export const R_MIN_RE = 1.05
export const R_MAX_RE = 10
export const R_MIN = R_MIN_RE * R_EARTH
export const R_MAX = R_MAX_RE * R_EARTH

/** v = √(GM/r) — from GMm/r² = mv²/r. */
export const orbitalSpeed = (r: number) => Math.sqrt(GM / r)
/** T = 2πr/v = 2π√(r³/GM). */
export const orbitalPeriod = (r: number) => 2 * Math.PI * Math.sqrt((r * r * r) / GM)
/** Invert Kepler III for a required period. */
export const radiusForPeriod = (T: number) => Math.cbrt((GM * T * T) / (4 * Math.PI * Math.PI))
/** g = GM/r² — field strength at the orbit. */
export const gField = (r: number) => GM / (r * r)
/** a = v²/r — must equal gField(r) for a circular orbit. */
export const centripetalAccel = (r: number) => orbitalSpeed(r) ** 2 / r

export const keOrbit = (m: number, r: number) => (GM * m) / (2 * r)
export const peOrbit = (m: number, r: number) => -(GM * m) / r
export const teOrbit = (m: number, r: number) => -(GM * m) / (2 * r)

export const R_GEO = radiusForPeriod(T_SIDEREAL)
export const H_GEO = R_GEO - R_EARTH
export const V_GEO = orbitalSpeed(R_GEO)

// ── orbital decay under weak drag (quasi-circular treatment) ──────────────
/** Drag coefficient of a blunt satellite. */
export const DRAG_CD = 2.2
/** Area-to-mass ratio, m² kg⁻¹ — a typical small satellite. */
export const DRAG_AM = 0.01
/** Density at 300 km, kg m⁻³ (moderate solar activity). */
export const RHO_300 = 2.0e-11
export const H_RHO_REF = 3.0e5
/** Density scale height over 300–500 km, m. */
export const H_SCALE = 6.0e4
/** Decay starts from a 400 km circular orbit. */
export const R_DECAY_START = R_EARTH + 4.0e5
/** Below 120 km the satellite is treated as re-entered. */
export const R_REENTRY = R_EARTH + 1.2e5
/** Samples kept in the decay history (halved and re-spaced when full). */
export const DECAY_N = 512

/** Exponential atmosphere, fitted over 300–500 km. */
export const airDensity = (h: number) => RHO_300 * Math.exp(-(h - H_RHO_REF) / H_SCALE)

/** Retarding acceleration a_d = ½ρv²C_D(A/m). `boost` scales A/m, nothing else. */
export function dragAccel(r: number, boost: number): number {
  const v = orbitalSpeed(r)
  return 0.5 * airDensity(r - R_EARTH) * v * v * DRAG_CD * DRAG_AM * boost
}

/**
 * Radius shrink rate. E = −GMm/2r loses power F_d v = m a_d v, so
 * (GMm/2r²)(dr/dt) = −m a_d v, i.e. dr/dt = −2 a_d r / v. Mass cancels.
 */
export const decayRate = (r: number, boost: number) =>
  (-2 * dragAccel(r, boost) * r) / orbitalSpeed(r)

/** Fraction of r lost in one revolution — the quasi-circular assumption's own check. */
export const radiusLossPerOrbit = (r: number, boost: number) =>
  Math.abs(decayRate(r, boost) * orbitalPeriod(r)) / r

/** 12 s of screen time = one Earth day. Stated once in the UI. */
export const TIME_SCALE = T_SIDEREAL / 12

export const TRACK_N = 1400

export type Preset = {
  id: string
  label: string
  rRe: number
  incDeg: number
  prograde: boolean
}

export const PRESETS: Preset[] = [
  { id: "leo", label: "LEO 400 km", rRe: (R_EARTH + 4.0e5) / R_EARTH, incDeg: 0, prograde: true },
  { id: "gps", label: "GPS · T = 11 h 58 min", rRe: radiusForPeriod(T_SIDEREAL / 2) / R_EARTH, incDeg: 0, prograde: true },
  { id: "geo", label: "Geostationary", rRe: R_GEO / R_EARTH, incDeg: 0, prograde: true },
]

// ── Kepler III analysis on the dropped points ─────────────────────────────
export type KeplerPoint = { r: number; T: number }

/**
 * Least-squares gradient of T² vs r³ forced through the origin.
 * Worked in scaled units (10²¹ m³, 10⁹ s²) then converted back to SI.
 */
export function fitGradient(pts: KeplerPoint[]): number | null {
  if (pts.length < 2) return null
  let sxy = 0
  let sxx = 0
  for (const p of pts) {
    const x = (p.r * p.r * p.r) / 1e21
    const y = (p.T * p.T) / 1e9
    sxy += x * y
    sxx += x * x
  }
  if (sxx === 0) return null
  return (sxy / sxx) * 1e-12
}

/** Ordinary least-squares slope of log₁₀T against log₁₀r — theory says 3/2. */
export function fitLogSlope(pts: KeplerPoint[]): number | null {
  if (pts.length < 2) return null
  let sx = 0
  let sy = 0
  for (const p of pts) {
    sx += Math.log10(p.r)
    sy += Math.log10(p.T)
  }
  const mx = sx / pts.length
  const my = sy / pts.length
  let num = 0
  let den = 0
  for (const p of pts) {
    const dx = Math.log10(p.r) - mx
    num += dx * (Math.log10(p.T) - my)
    den += dx * dx
  }
  if (den < 1e-12) return null
  return num / den
}

/**
 * Orbit clock. Phases are INTEGRATED (not recomputed from t), so moving the
 * radius slider changes the rate without teleporting the satellite.
 * Ground-track points are stored as unit vectors in the EARTH-FIXED frame.
 */
export class OrbitSim {
  /** simulated seconds since the track was last cleared */
  t = 0
  /** satellite phase in its own orbital plane, rad */
  phi = 0
  /** Earth spin angle, rad */
  theta = 0
  /** race satellite phase, rad */
  phiRace = 0

  paused = false
  speed = 1

  r = R_GEO
  /** inclination, rad */
  inc = 0
  /** +1 = prograde (west → east, with the spin); −1 = retrograde */
  dir: 1 | -1 = 1
  raceR = 1.05 * R_EARTH

  readonly track = new Float32Array(TRACK_N * 3)
  trackCount = 0
  private nextSample = 0
  private readonly p: [number, number, number] = [0, 0, 0]
  private readonly e: [number, number, number] = [0, 0, 0]

  // ── decaying satellite (only stepped while dragOn) ──────────────────────
  dragOn = false
  /** multiplies A/m — the film speed, not the physics */
  dragBoost = 100
  rDecay = R_DECAY_START
  phiDecay = 0
  /** simulated seconds since the decay run started */
  tDecay = 0
  decayed = false
  readonly decayT = new Float32Array(DECAY_N)
  readonly decayV = new Float32Array(DECAY_N)
  readonly decayR = new Float32Array(DECAY_N)
  decayCount = 0
  private decaySampleDt = 300
  private nextDecaySample = 0

  clearTrack(): void {
    this.trackCount = 0
    this.t = 0
    this.nextSample = 0
  }

  resetDecay(): void {
    this.rDecay = R_DECAY_START
    this.phiDecay = 0
    this.tDecay = 0
    this.decayed = false
    this.decayCount = 0
    this.decaySampleDt = 300
    this.nextDecaySample = 0
    this.pushDecaySample()
  }

  step(dtReal: number): void {
    if (this.paused) return
    const dtSim = Math.min(dtReal, 0.05) * TIME_SCALE * this.speed
    const T = orbitalPeriod(this.r)
    const w = (2 * Math.PI) / T
    const wRace = (2 * Math.PI) / orbitalPeriod(this.raceR)
    // sub-step so a fast LEO never jumps more than ~2° per integration step
    const nSub = Math.min(160, Math.max(1, Math.ceil((w * dtSim) / 0.035)))
    const h = dtSim / nSub
    const sampleDt = T / 200
    for (let k = 0; k < nSub; k++) {
      this.phi += this.dir * w * h
      this.phiRace += wRace * h
      this.theta += OMEGA_EARTH * h
      this.t += h
      if (this.t >= this.nextSample) {
        this.pushTrack()
        this.nextSample = this.t + sampleDt
      }
    }
    const TAU = 2 * Math.PI
    this.phi = ((this.phi % TAU) + TAU) % TAU
    this.phiRace %= TAU
    this.theta %= TAU
    if (this.dragOn) this.stepDecay(dtSim)
  }

  /**
   * Quasi-circular decay: integrate dr/dt = −2 a_d r / v with a midpoint step,
   * sub-stepped so no step crosses more than 2 km of the 60 km scale height.
   */
  private stepDecay(dtSim: number): void {
    if (this.decayed) return
    const drGuess = Math.abs(decayRate(this.rDecay, this.dragBoost) * dtSim)
    const nSub = Math.min(2048, Math.max(1, Math.ceil(drGuess / 2000)))
    const h = dtSim / nSub
    for (let k = 0; k < nSub; k++) {
      const k1 = decayRate(this.rDecay, this.dragBoost)
      const rMid = Math.max(R_REENTRY, this.rDecay + 0.5 * h * k1)
      this.rDecay += h * decayRate(rMid, this.dragBoost)
      this.tDecay += h
      if (this.rDecay <= R_REENTRY) {
        this.rDecay = R_REENTRY
        this.decayed = true
        break
      }
      this.phiDecay += ((2 * Math.PI) / orbitalPeriod(this.rDecay)) * h
      if (this.tDecay >= this.nextDecaySample) this.pushDecaySample()
    }
    this.phiDecay %= 2 * Math.PI
    if (this.decayed) this.pushDecaySample()
  }

  /** Ring-free history: when full, keep every 2nd sample and double the spacing. */
  private pushDecaySample(): void {
    if (this.decayCount >= DECAY_N) {
      const half = DECAY_N >> 1
      for (let i = 0; i < half; i++) {
        this.decayT[i] = this.decayT[i * 2]
        this.decayV[i] = this.decayV[i * 2]
        this.decayR[i] = this.decayR[i * 2]
      }
      this.decayCount = half
      this.decaySampleDt *= 2
    }
    const i = this.decayCount++
    this.decayT[i] = this.tDecay
    this.decayV[i] = orbitalSpeed(this.rDecay)
    this.decayR[i] = this.rDecay
    this.nextDecaySample = this.tDecay + this.decaySampleDt
  }

  /** Inertial-frame position, metres. Orbit plane tilted by `inc` about the x axis. */
  satPosition(phi = this.phi): [number, number, number] {
    const si = Math.sin(this.inc)
    const ci = Math.cos(this.inc)
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    this.p[0] = this.r * c
    this.p[1] = this.r * s * si
    this.p[2] = -this.r * s * ci
    return this.p
  }

  /** Unit velocity direction in the inertial frame (tangent to the orbit). */
  satVelocityDir(out: [number, number, number]): [number, number, number] {
    const si = Math.sin(this.inc)
    const ci = Math.cos(this.inc)
    const c = Math.cos(this.phi)
    const s = Math.sin(this.phi)
    out[0] = this.dir * -s
    out[1] = this.dir * c * si
    out[2] = this.dir * -c * ci
    return out
  }

  /** Earth-fixed unit vector below the satellite (the sub-satellite point). */
  subPointVector(): [number, number, number] {
    const p = this.satPosition()
    const c = Math.cos(this.theta)
    const s = Math.sin(this.theta)
    const x = p[0] * c - p[2] * s
    const y = p[1]
    const z = p[0] * s + p[2] * c
    const L = Math.hypot(x, y, z) || 1
    this.e[0] = x / L
    this.e[1] = y / L
    this.e[2] = z / L
    return this.e
  }

  /** Latitude / longitude of the sub-satellite point, degrees. */
  subPointLatLon(): { lat: number; lon: number } {
    const u = this.subPointVector()
    const lat = (Math.asin(Math.max(-1, Math.min(1, u[1]))) * 180) / Math.PI
    let lon = (Math.atan2(-u[2], u[0]) * 180) / Math.PI
    if (lon > 180) lon -= 360
    if (lon < -180) lon += 360
    return { lat, lon }
  }

  private pushTrack(): void {
    const u = this.subPointVector()
    if (this.trackCount < TRACK_N) {
      const i = this.trackCount * 3
      this.track[i] = u[0]
      this.track[i + 1] = u[1]
      this.track[i + 2] = u[2]
      this.trackCount++
    } else {
      this.track.copyWithin(0, 3)
      const i = (TRACK_N - 1) * 3
      this.track[i] = u[0]
      this.track[i + 1] = u[1]
      this.track[i + 2] = u[2]
    }
  }
}

/** How fast the sub-satellite point walks in longitude, ° per day. Zero ⇒ parked. */
export function longitudeDriftPerDay(r: number, prograde: boolean): number {
  const w = ((prograde ? 1 : -1) * 2 * Math.PI) / orbitalPeriod(r)
  return ((w - OMEGA_EARTH) * 180 * 86400) / Math.PI
}
