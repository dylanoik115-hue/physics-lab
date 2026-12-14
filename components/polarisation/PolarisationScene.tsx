"use client"

import { useMemo, useRef } from "react"
import type { RefObject } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import {
  ContactShadows,
  Environment,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from "@react-three/drei"
import {
  A0,
  X_DET,
  X_P1,
  X_P2,
  X_P3,
  X_SOURCE,
  compressionNorm,
  deg,
  detectorSignal,
  longitudinalDisp,
  malus,
  planeSegments,
  waveNumber,
} from "./physics"
import type { SimParams, SimRuntime } from "./physics"

export interface HudApi {
  update: (rt: SimRuntime) => void
}

const N_BEADS = 190
const BEAD_R = 0.05
const FLOOR_Y = -1.7
const FLICKER_DT = 0.07 // s between random plane jumps of the unpolarised source

interface SimLoopProps {
  runtime: RefObject<SimRuntime>
  hud: RefObject<HudApi>
  beadsRef: RefObject<THREE.InstancedMesh | null>
  detMatRef: RefObject<THREE.MeshStandardMaterial | null>
}

// Single driver: advance sim time, place every bead from the closed-form wave,
// colour segments, push the detector sample, then hand off to the 2D HUD.
function SimLoop({ runtime, hud, beadsRef, detMatRef }: SimLoopProps) {
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const cols = useMemo(
    () => ({
      base: new THREE.Color("#a78bfa"),
      bright: new THREE.Color("#e9d5ff"),
      dim: new THREE.Color("#3b4657"),
      unpol: new THREE.Color("#f5f0ff"),
      longLo: new THREE.Color("#3b3470"),
      longHi: new THREE.Color("#e9d5ff"),
      tmp: new THREE.Color(),
    }),
    [],
  )

  useFrame((_, delta) => {
    const rt = runtime.current
    if (!rt.paused) rt.t += Math.min(delta, 0.05)
    const p = rt.params
    const t = rt.t

    // unpolarised source: oscillation plane randomises rapidly
    if (p.mode === "light" && t - rt.lastFlicker > FLICKER_DT) {
      rt.flickerPlane = Math.random() * Math.PI
      rt.lastFlicker = t
    }

    const mesh = beadsRef.current
    if (mesh) {
      const k = waveNumber(p)
      const w = 2 * Math.PI * p.freq
      if (p.mode === "longitudinal") {
        for (let i = 0; i < N_BEADS; i++) {
          const x = X_SOURCE + (i / (N_BEADS - 1)) * (X_DET - X_SOURCE)
          dummy.position.set(x + longitudinalDisp(x, t, p), 0, 0)
          dummy.updateMatrix()
          mesh.setMatrixAt(i, dummy.matrix)
          // compressions glow: colour tracks local density −∂u/∂x
          const c = (compressionNorm(x, t, p) + 1) / 2
          mesh.setColorAt(i, cols.tmp.lerpColors(cols.longLo, cols.longHi, c))
        }
      } else {
        const segs = planeSegments(p, rt.flickerPlane)
        let si = 0
        for (let i = 0; i < N_BEADS; i++) {
          const x = X_SOURCE + (i / (N_BEADS - 1)) * (X_DET - X_SOURCE)
          while (si < segs.length - 1 && x >= segs[si + 1].from) si++
          const seg = segs[si]
          const s = seg.amp * Math.sin(k * x - w * t)
          dummy.position.set(x, s * Math.cos(seg.plane), s * Math.sin(seg.plane))
          dummy.updateMatrix()
          mesh.setMatrixAt(i, dummy.matrix)
          const frac = Math.abs(seg.amp) / A0
          if (p.mode === "light" && si === 0) mesh.setColorAt(i, cols.unpol)
          else if (frac < 0.02) mesh.setColorAt(i, cols.dim)
          else mesh.setColorAt(i, cols.tmp.lerpColors(cols.dim, cols.bright, 0.25 + 0.75 * frac))
        }
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    // detector glow ∝ what actually arrives
    const dm = detMatRef.current
    if (dm) {
      let glow = 1
      if (p.mode === "light") glow = malus(p).out / 0.5
      else if (p.mode === "transverse") {
        const segs = planeSegments(p, rt.flickerPlane)
        const f = Math.abs(segs[segs.length - 1].amp) / A0
        glow = f * f
      }
      dm.emissiveIntensity = 0.12 + 2.1 * glow
    }

    if (!rt.paused) {
      rt.samples.push({ t, val: detectorSignal(p, t, rt.flickerPlane) })
      const cutoff = t - rt.span - 1
      while (rt.samples.length > 0 && rt.samples[0].t < cutoff) rt.samples.shift()
    }

    hud.current.update(rt)
  })
  return null
}

function StationLabel({ x, text }: { x: number; text: string }) {
  return (
    <Html
      position={[x, -1.28, 0]}
      center
      zIndexRange={[10, 0]}
      style={{ pointerEvents: "none" }}
    >
      <span className="select-none whitespace-nowrap text-[10px] font-medium tracking-wide text-slate-300">
        {text}
      </span>
    </Html>
  )
}

// A rotatable slot / polariser: ring + two plates leaving a slit, plus a
// double-headed arrow along the transmission axis. Group rotation about +x by
// θ carries the local +y (slot direction) to (0, cosθ, sinθ) — the θ plane.
function Polariser({
  x,
  thetaDeg,
  tint,
  label,
}: {
  x: number
  thetaDeg: number
  tint: string
  label: string
}) {
  return (
    <group position={[x, 0, 0]}>
      <group rotation={[deg(thetaDeg), 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.88, 0.05, 12, 48]} />
          <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* plates either side of the slit (slot runs along local y) */}
        <mesh position={[0, 0, 0.47]}>
          <boxGeometry args={[0.05, 1.58, 0.6]} />
          <meshStandardMaterial color="#1e293b" transparent opacity={0.55} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, -0.47]}>
          <boxGeometry args={[0.05, 1.58, 0.6]} />
          <meshStandardMaterial color="#1e293b" transparent opacity={0.55} roughness={0.8} />
        </mesh>
        {/* transmission axis */}
        <mesh>
          <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
          <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <coneGeometry args={[0.055, 0.14, 12]} />
          <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, -0.8, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.055, 0.14, 12]} />
          <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.9} />
        </mesh>
      </group>
      <StationLabel x={0} text={label} />
    </group>
  )
}

interface PolarisationSceneProps {
  runtime: RefObject<SimRuntime>
  hud: RefObject<HudApi>
  params: SimParams
}

export default function PolarisationScene({ runtime, hud, params }: PolarisationSceneProps) {
  const beadsRef = useRef<THREE.InstancedMesh | null>(null)
  const detMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  const p = params
  const isLight = p.mode === "light"
  const showP2 = isLight && (!p.preset || p.middleIn)
  const theta1 = isLight && p.preset ? 0 : p.theta1Deg
  const p1Label =
    p.mode === "longitudinal"
      ? `slot · θ₁ = ${p.theta1Deg}° — rotate me`
      : isLight && p.preset
        ? "polariser 1 · θ₁ = 0° (fixed)"
        : `${p.mode === "transverse" ? "slit" : "polariser 1"} · θ₁ = ${p.theta1Deg}°`

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [3.4, 2.4, 7.6], fov: 44 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 10, 22]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} />
      <directionalLight position={[-5, 3, -4]} intensity={0.4} color="#c4b5fd" />
      <Environment resolution={64}>
        <Lightformer intensity={1.3} position={[0, 4, -5]} scale={[8, 3, 1]} />
        <Lightformer intensity={0.7} position={[-5, 1, 3]} scale={[3, 3, 1]} color="#a78bfa" />
        <Lightformer intensity={0.5} position={[5, 0, 4]} scale={[3, 2, 1]} />
      </Environment>

      {/* source */}
      <mesh position={[X_SOURCE - 0.32, 0, 0]}>
        <boxGeometry args={[0.35, 0.75, 0.75]} />
        <meshStandardMaterial
          color="#312e81"
          emissive="#6d28d9"
          emissiveIntensity={0.45}
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>
      <StationLabel x={X_SOURCE - 0.32} text={isLight ? "unpolarised source" : "source"} />

      <Polariser x={X_P1} thetaDeg={theta1} tint="#a78bfa" label={p1Label} />
      {showP2 && (
        <Polariser
          x={X_P2}
          thetaDeg={p.theta2Deg}
          tint="#c084fc"
          label={`${p.preset ? "middle filter" : "analyser 2"} · θ₂ = ${p.theta2Deg}°`}
        />
      )}
      {isLight && p.preset && (
        <Polariser x={X_P3} thetaDeg={90} tint="#f0abfc" label="polariser 3 · θ₃ = 90° (fixed)" />
      )}

      {/* bead chain — positions written every frame from the closed-form wave */}
      <instancedMesh ref={beadsRef} args={[undefined, undefined, N_BEADS]} frustumCulled={false}>
        <sphereGeometry args={[BEAD_R, 12, 12]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#7c6bd1"
          emissiveIntensity={0.35}
          roughness={0.35}
          metalness={0.2}
        />
      </instancedMesh>

      {/* detector */}
      <mesh position={[X_DET + 0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.72, 0.72, 0.14, 32]} />
        <meshStandardMaterial
          ref={detMatRef}
          color="#1e1b4b"
          emissive="#a78bfa"
          emissiveIntensity={0.5}
          roughness={0.45}
          metalness={0.25}
        />
      </mesh>
      <StationLabel x={X_DET + 0.28} text="detector" />

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[24, 24]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={2.5}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={16}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.35}
        scale={14}
        blur={2.6}
        far={2.6}
        resolution={512}
      />

      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={2.5}
        maxDistance={16}
        maxPolarAngle={Math.PI * 0.55}
      />

      <SimLoop runtime={runtime} hud={hud} beadsRef={beadsRef} detMatRef={detMatRef} />
    </Canvas>
  )
}
