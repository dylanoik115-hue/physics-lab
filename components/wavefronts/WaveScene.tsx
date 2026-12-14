"use client"

import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { Grid, Html, Line, OrbitControls } from "@react-three/drei"
import type { Line2, LineSegments2 } from "three-stdlib"
import {
  crestPhase,
  EXT,
  rad,
  RMAX,
  S_MAX,
  S_MIN,
  TWO_PI,
  WALL_X,
  WAVE_SPEED,
} from "./sim"
import type { WaveParams, WaveRuntime } from "./sim"

const SKY = "#38bdf8"
const SKY_DIM = "#0ea5e9"
const RAY = "#e2e8f0"
const AMBER = "#f59e0b"
const N_RINGS = 12
const N_FRONTS = 22

const LABEL_CLS =
  "pointer-events-none select-none whitespace-nowrap rounded bg-slate-950/75 px-1.5 py-0.5 font-mono text-[10px]"

type LineRef = Line2 | LineSegments2

// ---------------------------------------------------------------- helpers

function circlePoints(n = 96): [number, number, number][] {
  const pts: [number, number, number][] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TWO_PI
    pts.push([Math.cos(a), 0, Math.sin(a)])
  }
  return pts
}

const CIRCLE_PTS = circlePoints()

// surface displacement phase (2π/λ)(path − vt); crests (drawn fronts) sit exactly at cos(...) = 1
function surfPhase(pathLen: number, t: number, lambda: number): number {
  return (TWO_PI / lambda) * (pathLen - WAVE_SPEED * t)
}

// advances shared time once per frame; mounted first so every reader sees it
function TimeDriver({ rt }: { rt: WaveRuntime }) {
  useFrame((_, delta) => {
    if (!rt.paused) rt.t += Math.min(delta, 0.05)
  })
  return null
}

// arrow lying on the plane, along local +x from x0 to x1
function Arrow({
  x0,
  x1,
  y = 0.02,
  color = RAY,
  label,
}: {
  x0: number
  x1: number
  y?: number
  color?: string
  label?: string
}) {
  return (
    <group>
      <Line
        points={[
          [x0, y, 0],
          [x1, y, 0],
        ]}
        color={color}
        lineWidth={1.4}
        transparent
        opacity={0.85}
      />
      <mesh position={[x1, y, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.045, 0.13, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {label && (
        <Html center position={[x1 + 0.22, y + 0.06, 0]}>
          <div className={`${LABEL_CLS} text-slate-300`}>{label}</div>
        </Html>
      )}
    </group>
  )
}

// λ caliper: tick — span — tick, slid along the propagation direction each frame
function LambdaBracket({
  rt,
  posX,
  label,
}: {
  rt: WaveRuntime
  posX: (lambda: number, ph: number) => number
  label: string
}) {
  const grp = useRef<THREE.Group | null>(null)
  const lam = rt.params.lambda
  const segs = useMemo<[number, number, number][]>(
    () => [
      [0, 0.04, -0.08],
      [0, 0.04, 0.08],
      [0, 0.04, 0],
      [lam, 0.04, 0],
      [lam, 0.04, -0.08],
      [lam, 0.04, 0.08],
    ],
    [lam],
  )
  useFrame(() => {
    const g = grp.current
    if (!g) return
    g.position.x = posX(rt.params.lambda, crestPhase(rt.t, rt.params.lambda))
  })
  return (
    <group ref={grp}>
      <Line segments points={segs} color={AMBER} lineWidth={2} />
      <Html center position={[lam / 2, 0.1, 0]}>
        <div className={`${LABEL_CLS} text-amber-300`}>{label}</div>
      </Html>
    </group>
  )
}

// bead on a post, bobbing with the local surface phase (pathLen from source)
function Bead({
  rt,
  pos,
  pathLen,
  color,
  label,
  labelCls = "text-slate-300",
}: {
  rt: WaveRuntime
  pos: [number, number]
  pathLen: (p: WaveParams) => number
  color: string
  label?: string
  labelCls?: string
}) {
  const bead = useRef<THREE.Mesh | null>(null)
  useFrame(() => {
    const b = bead.current
    if (!b) return
    const p = rt.params
    b.position.y = 0.42 + 0.13 * Math.cos(surfPhase(pathLen(p), rt.t, p.lambda))
  })
  return (
    <group position={[pos[0], 0, pos[1]]}>
      <mesh position={[0, 0.21, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.42, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh ref={bead} position={[0, 0.42, 0]}>
        <sphereGeometry args={[0.06, 20, 20]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
      </mesh>
      {label && (
        <Html center position={[0, 0.78, 0]}>
          <div className={`${LABEL_CLS} ${labelCls}`}>{label}</div>
        </Html>
      )}
    </group>
  )
}

// ---------------------------------------------------------------- point source

function PointSourceMode({ rt }: { rt: WaveRuntime }) {
  const rings = useRef<(THREE.Group | null)[]>([])
  const lines = useRef<(LineRef | null)[]>([])
  const emitter = useRef<THREE.Mesh | null>(null)
  const halfRing = useRef<THREE.Group | null>(null)
  const lam = rt.params.lambda

  useEffect(() => {
    for (const l of lines.current) {
      if (l) l.material.transparent = true
    }
  }, [])

  useFrame(() => {
    const p = rt.params
    const ph = crestPhase(rt.t, p.lambda)
    for (let i = 0; i < N_RINGS; i++) {
      const g = rings.current[i]
      if (!g) continue
      const r = ph + i * p.lambda
      const on = r > 0.03 && r < RMAX
      g.visible = on
      if (on) {
        g.scale.set(r, 1, r)
        const l = lines.current[i]
        if (l) l.material.opacity = Math.min(1, (RMAX - r) / 0.35) * 0.95
      }
    }
    const e = emitter.current
    if (e) {
      const s = 1 + 0.25 * Math.cos(surfPhase(0, rt.t, p.lambda))
      e.scale.setScalar(s)
    }
    // trough (half-λ) marker ring — antiphase circle between crest 1 and 2
    const h = halfRing.current
    if (h) {
      const r = ph + 1.5 * p.lambda
      h.visible = r < RMAX
      h.scale.set(r, 1, r)
    }
  })

  const beadR = 1.35
  const azA = 2.1
  const azB = 3.3

  return (
    <group>
      {/* expanding crest rings, spaced exactly λ */}
      {Array.from({ length: N_RINGS }, (_, i) => (
        <group key={i} ref={(el) => void (rings.current[i] = el)} visible={false}>
          <Line
            ref={(el) => void (lines.current[i] = el)}
            points={CIRCLE_PTS}
            color={SKY}
            lineWidth={2}
            transparent
            opacity={0.95}
          />
        </group>
      ))}

      {/* one trough ring, dashed — the "other type" of front, λ/2 off the crests */}
      <group ref={halfRing} visible={false}>
        <Line points={CIRCLE_PTS} color={SKY_DIM} lineWidth={1} dashed dashSize={0.05} gapSize={0.05} transparent opacity={0.3} />
      </group>

      {/* source */}
      <mesh ref={emitter} position={[0, 0.05, 0]}>
        <sphereGeometry args={[0.07, 20, 20]} />
        <meshStandardMaterial color={SKY} emissive={SKY} emissiveIntensity={0.8} />
      </mesh>

      {/* radial rays — always ⊥ the circular fronts, from any camera angle */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TWO_PI + 0.12
        return (
          <group key={i} rotation={[0, -a, 0]}>
            <Arrow x0={0.25} x1={RMAX - 0.15} label={i === 0 ? "ray ⊥ front" : undefined} />
          </group>
        )
      })}

      {/* sliding λ caliper between crest 0 and crest 1 */}
      <group rotation={[0, 0.9, 0]}>
        <LambdaBracket rt={rt} posX={(_l, ph) => ph} label={`λ = ${lam.toFixed(2)} m`} />
      </group>

      {/* two beads at the SAME radius → same front → in phase */}
      <Bead
        rt={rt}
        pos={[beadR * Math.cos(azA), beadR * Math.sin(azA)]}
        pathLen={() => beadR}
        color={AMBER}
        label="same front"
        labelCls="text-amber-300"
      />
      <Bead
        rt={rt}
        pos={[beadR * Math.cos(azB), beadR * Math.sin(azB)]}
        pathLen={() => beadR}
        color={AMBER}
        label="in phase ✓"
        labelCls="text-amber-300"
      />
      {/* control bead λ/2 further out → antiphase */}
      <Bead
        rt={rt}
        pos={[(beadR + lam / 2) * Math.cos(azB), (beadR + lam / 2) * Math.sin(azB)]}
        pathLen={(p) => beadR + p.lambda / 2}
        color="#64748b"
        label="λ/2 behind → antiphase"
        labelCls="text-slate-400"
      />
      {/* faint circle through the two in-phase beads */}
      <group scale={[beadR, 1, beadR]}>
        <Line points={CIRCLE_PTS} color={AMBER} lineWidth={0.8} transparent opacity={0.18} />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- plane / oblique fronts

function FrontsPool({
  rt,
  sMin,
  sMax,
  halfLen,
}: {
  rt: WaveRuntime
  sMin: number
  sMax: number
  halfLen: number
}) {
  const groups = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    const p = rt.params
    const ph = crestPhase(rt.t, p.lambda)
    for (let i = 0; i < N_FRONTS; i++) {
      const g = groups.current[i]
      if (!g) continue
      const s = sMin + ph + i * p.lambda
      const on = s <= sMax
      g.visible = on
      if (on) g.position.x = s
    }
  })
  return (
    <group>
      {Array.from({ length: N_FRONTS }, (_, i) => (
        <group key={i} ref={(el) => void (groups.current[i] = el)} visible={false}>
          <Line
            points={[
              [0, 0.02, -halfLen],
              [0, 0.02, halfLen],
            ]}
            color={SKY}
            lineWidth={2}
            transparent
            opacity={0.9}
          />
        </group>
      ))}
    </group>
  )
}

function PlaneMode({ rt }: { rt: WaveRuntime }) {
  const lam = rt.params.lambda
  const xd = 0.4
  return (
    <group>
      <FrontsPool rt={rt} sMin={-EXT} sMax={EXT - 0.1} halfLen={EXT * 0.85} />
      {[-1.7, 0, 1.7].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <Arrow x0={-EXT + 0.2} x1={EXT - 0.35} label={z === 0 ? "parallel rays ⊥ fronts" : undefined} />
        </group>
      ))}
      <group position={[0, 0, 2.1]}>
        <LambdaBracket rt={rt} posX={(_l, ph) => -EXT + ph} label={`λ = ${lam.toFixed(2)} m`} />
      </group>
      {/* two beads on the same straight front (same x) → in phase */}
      <Bead rt={rt} pos={[xd, -1.1]} pathLen={() => xd + EXT} color={AMBER} label="same front" labelCls="text-amber-300" />
      <Bead rt={rt} pos={[xd, 1.1]} pathLen={() => xd + EXT} color={AMBER} label="in phase ✓" labelCls="text-amber-300" />
      <Bead
        rt={rt}
        pos={[xd + lam / 2, 0]}
        pathLen={(p) => xd + p.lambda / 2 + EXT}
        color="#64748b"
        label="λ/2 behind → antiphase"
        labelCls="text-slate-400"
      />
      <Line
        points={[
          [xd, 0.015, -1.35],
          [xd, 0.015, 1.35],
        ]}
        color={AMBER}
        lineWidth={0.8}
        transparent
        opacity={0.25}
      />
    </group>
  )
}

// ---------------------------------------------------------------- oblique incidence

function ObliqueMode({ rt, params }: { rt: WaveRuntime; params: WaveParams }) {
  const th = rad(params.thetaDeg)
  const d = params.d
  const lam = params.lambda
  const sin = Math.sin(th)
  const cos = Math.cos(th)

  // propagation k̂ = (cosθ, 0, sinθ); front direction f̂ = (−sinθ, 0, cosθ)
  const kx = cos
  const kz = sin
  const fx = -sin
  const fz = cos

  const y = 0.03
  const p1: [number, number, number] = [WALL_X, y, -d / 2] // wave reaches P₁ first (θ > 0)
  const p2: [number, number, number] = [WALL_X, y, d / 2]
  const dx = d * sin
  // F = foot of ⊥ from P₂ onto the front through P₁ → extra path F→P₂ has length d·sinθ
  const F: [number, number, number] = [p2[0] - dx * kx, y, p2[2] - dx * kz]

  const kdot = (p: [number, number, number]) => p[0] * kx + p[2] * kz

  // θ arc at P₁, from wall direction (+z) to front direction f̂
  const arcPts = useMemo(() => {
    const pts: [number, number, number][] = []
    const rArc = 0.3
    const n = 24
    for (let i = 0; i <= n; i++) {
      const b = Math.PI / 2 + (i / n) * th
      pts.push([p1[0] + rArc * Math.cos(b), y, p1[2] + rArc * Math.sin(b)])
    }
    return pts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [th, d])

  const eps = 0.07
  const sq: [number, number, number][] = [
    [F[0] + eps * fx, y, F[2] + eps * fz],
    [F[0] + eps * (fx + kx), y, F[2] + eps * (fz + kz)],
    [F[0] + eps * (fx + kx), y, F[2] + eps * (fz + kz)],
    [F[0] + eps * kx, y, F[2] + eps * kz],
  ]

  return (
    <group>
      {/* fronts march along k̂ inside a container rotated by −θ about y */}
      <group rotation={[0, -th, 0]}>
        <FrontsPool rt={rt} sMin={S_MIN} sMax={S_MAX} halfLen={2.6} />
        {[-1.4, 1.0].map((z) => (
          <group key={z} position={[0, 0, z]}>
            <Arrow x0={-2.6} x1={0.9} label={z === 1.0 ? "ray" : undefined} />
          </group>
        ))}
        <group position={[0, 0, -2.05]}>
          <LambdaBracket rt={rt} posX={(l, ph) => S_MIN + ph + l} label={`λ = ${lam.toFixed(2)} m`} />
        </group>
      </group>

      {/* wall */}
      <mesh position={[WALL_X, 0.13, 0]}>
        <boxGeometry args={[0.1, 0.26, 3.4]} />
        <meshStandardMaterial color="#475569" transparent opacity={0.5} />
      </mesh>
      <Html center position={[WALL_X + 0.05, 0.42, -1.85]}>
        <div className={`${LABEL_CLS} text-slate-400`}>wall</div>
      </Html>

      {/* marker posts, beads bob with the true local phase k(k̂·p) − ωt */}
      <Bead rt={rt} pos={[p1[0], p1[2]]} pathLen={() => kdot(p1) - S_MIN} color={AMBER} label="P₁ (hit first)" labelCls="text-amber-300" />
      <Bead rt={rt} pos={[p2[0], p2[2]]} pathLen={() => kdot(p2) - S_MIN} color={SKY} label="P₂" labelCls="text-sky-300" />

      {/* dashed wavefront through P₁ */}
      <Line
        points={[
          [p1[0] - 1.7 * fx, y, p1[2] - 1.7 * fz],
          [p1[0] + 1.1 * fx, y, p1[2] + 1.1 * fz],
        ]}
        color={AMBER}
        lineWidth={1.2}
        dashed
        dashSize={0.07}
        gapSize={0.05}
        transparent
        opacity={0.7}
      />

      {/* the right triangle: hypotenuse d, legs d·cosθ and Δx = d·sinθ */}
      <Line points={[p1, p2]} color="#94a3b8" lineWidth={1.6} />
      <Line points={[p1, F]} color="#94a3b8" lineWidth={1.2} transparent opacity={0.75} />
      <Line points={[F, p2]} color={AMBER} lineWidth={3.4} />
      <Line segments points={sq} color="#94a3b8" lineWidth={1} transparent opacity={0.8} />
      {params.thetaDeg > 6 && <Line points={arcPts} color="#94a3b8" lineWidth={1.2} />}

      <Html center position={[WALL_X + 0.16, y, 0]}>
        <div className={`${LABEL_CLS} text-slate-300`}>d = {d.toFixed(2)} m</div>
      </Html>
      <Html center position={[(F[0] + p2[0]) / 2 - 0.12, y + 0.12, (F[2] + p2[2]) / 2]}>
        <div className={`${LABEL_CLS} text-amber-300`}>Δx = d·sinθ = {dx.toFixed(3)} m</div>
      </Html>
      {params.thetaDeg > 6 && (
        <Html center position={[p1[0] + 0.46 * Math.cos(Math.PI / 2 + th / 2), y, p1[2] + 0.46 * Math.sin(Math.PI / 2 + th / 2)]}>
          <div className={`${LABEL_CLS} text-slate-300`}>θ = {params.thetaDeg.toFixed(0)}°</div>
        </Html>
      )}
      {params.thetaDeg <= 3 && (
        <Html center position={[WALL_X - 0.4, 0.55, 0]}>
          <div className={`${LABEL_CLS} border border-sky-500/40 text-sky-300`}>
            θ → 0: fronts ∥ wall → P₁, P₂ on the SAME front → in phase
          </div>
        </Html>
      )}
    </group>
  )
}

// ---------------------------------------------------------------- scene root

export default function WaveScene({ rt, params }: { rt: WaveRuntime; params: WaveParams }) {
  return (
    <Canvas camera={{ position: [3.4, 3.8, 4.8], fov: 42 }} dpr={[1, 2]}>
      <color attach="background" args={["#0b0f17"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 3]} intensity={0.9} />

      <TimeDriver rt={rt} />

      {/* water plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}>
        <planeGeometry args={[EXT * 2.2, EXT * 2.2]} />
        <meshStandardMaterial color="#0c1524" />
      </mesh>
      <Grid
        args={[EXT * 2.2, EXT * 2.2]}
        cellSize={0.4}
        cellThickness={0.5}
        cellColor="#1a2536"
        sectionSize={2}
        sectionThickness={0.9}
        sectionColor="#2b3a52"
        fadeDistance={16}
        position={[0, -0.005, 0]}
      />

      {params.mode === "point" && <PointSourceMode rt={rt} />}
      {params.mode === "plane" && <PlaneMode rt={rt} />}
      {params.mode === "oblique" && <ObliqueMode rt={rt} params={params} />}

      <OrbitControls
        makeDefault
        target={[0.2, 0, 0]}
        minDistance={2}
        maxDistance={13}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </Canvas>
  )
}
