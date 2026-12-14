"use client"

import { useEffect, useMemo, useRef } from "react"
import type { RefObject } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import {
  Environment,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from "@react-three/drei"
import {
  N_COLS,
  TUBE_L,
  WORLD_PER_M,
  findCrossings,
  measurePattern,
  updateColumns,
  visualGain,
  xCol,
} from "./physics"
import type { WaveRuntime } from "./physics"

export interface HudApi {
  update: (rt: WaveRuntime) => void
}

const OFFS = [-0.17, 0, 0.17] as const
const PER_COL = OFFS.length * OFFS.length
const TUBE_R = 0.48
const HALO_MAX = 16
const HALF_W = (TUBE_L / 2) * WORLD_PER_M
export const TRACKED_COL = 11

const xWorld = (x: number) => (x - TUBE_L / 2) * WORLD_PER_M

function placeHalos(
  mesh: THREE.InstancedMesh | null,
  rt: WaveRuntime,
  want: 1 | -1,
  dummy: THREE.Object3D,
): void {
  if (!mesh) return
  let n = 0
  for (let i = 0; i < rt.crossCount && n < HALO_MAX; i++) {
    if (rt.crossType[i] !== want) continue
    dummy.position.set(xWorld(rt.crossX[i]), 0, 0)
    dummy.rotation.set(0, Math.PI / 2, 0)
    dummy.scale.setScalar(1)
    dummy.updateMatrix()
    mesh.setMatrixAt(n++, dummy.matrix)
  }
  mesh.count = n
  mesh.instanceMatrix.needsUpdate = true
}

interface SimLoopProps {
  runtime: RefObject<WaveRuntime>
  hud: RefObject<HudApi>
  partRef: RefObject<THREE.InstancedMesh | null>
  cHaloRef: RefObject<THREE.InstancedMesh | null>
  rHaloRef: RefObject<THREE.InstancedMesh | null>
}

// Single driver: closed-form wave state at rt.t, then lattice / halos / HUD.
// All visuals derive from rt.t, so Pause + Step work with zero extra paths.
function SimLoop({ runtime, hud, partRef, cHaloRef, rHaloRef }: SimLoopProps) {
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, delta) => {
    const rt = runtime.current
    const dt = Math.min(delta, 0.05)
    if (!rt.paused) rt.t += dt

    updateColumns(rt)
    findCrossings(rt)

    const gain = visualGain(rt.params)
    const mesh = partRef.current
    if (mesh) {
      let idx = 0
      for (let i = 0; i < N_COLS; i++) {
        // columns shift ALONG x only — longitudinal by construction
        const xw = xWorld(xCol(i)) + rt.sCols[i] * gain * WORLD_PER_M
        for (let a = 0; a < OFFS.length; a++)
          for (let b = 0; b < OFFS.length; b++) {
            dummy.position.set(xw, OFFS[a], OFFS[b])
            dummy.rotation.set(0, 0, 0)
            dummy.scale.setScalar(1)
            dummy.updateMatrix()
            mesh.setMatrixAt(idx++, dummy.matrix)
          }
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    placeHalos(cHaloRef.current, rt, 1, dummy)
    placeHalos(rHaloRef.current, rt, -1, dummy)

    if (!rt.paused && dt > 0) measurePattern(rt, dt)

    hud.current.update(rt)
  })
  return null
}

interface TubeSceneProps {
  runtime: RefObject<WaveRuntime>
  hud: RefObject<HudApi>
}

export default function TubeScene({ runtime, hud }: TubeSceneProps) {
  const partRef = useRef<THREE.InstancedMesh | null>(null)
  const cHaloRef = useRef<THREE.InstancedMesh | null>(null)
  const rHaloRef = useRef<THREE.InstancedMesh | null>(null)
  const tickRef = useRef<THREE.InstancedMesh | null>(null)

  // static per-instance colours (tracked column amber) + equilibrium tick matrices
  useEffect(() => {
    const parts = partRef.current
    if (parts) {
      const base = new THREE.Color("#7fa7c9")
      const alt = new THREE.Color("#5c85aa")
      const amber = new THREE.Color("#fbbf24")
      let idx = 0
      for (let i = 0; i < N_COLS; i++) {
        const c = i === TRACKED_COL ? amber : i % 2 === 0 ? base : alt
        for (let j = 0; j < PER_COL; j++) parts.setColorAt(idx++, c)
      }
      if (parts.instanceColor) parts.instanceColor.needsUpdate = true
    }
    const ticks = tickRef.current
    if (ticks) {
      const d = new THREE.Object3D()
      const grey = new THREE.Color("#64748b")
      const amber = new THREE.Color("#fbbf24")
      for (let i = 0; i < N_COLS; i++) {
        d.position.set(xWorld(xCol(i)), -(TUBE_R + 0.22), 0)
        d.scale.setScalar(i === TRACKED_COL ? 1.9 : 1)
        d.updateMatrix()
        ticks.setMatrixAt(i, d.matrix)
        ticks.setColorAt(i, i === TRACKED_COL ? amber : grey)
      }
      ticks.instanceMatrix.needsUpdate = true
      if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true
    }
  }, [])

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.8, 8.5], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 12, 24]} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} />
      <directionalLight position={[-5, 2, -4]} intensity={0.35} color="#fcd34d" />
      <Environment resolution={64}>
        <Lightformer intensity={1.2} position={[0, 4, -5]} scale={[8, 3, 1]} />
        <Lightformer intensity={0.7} position={[-5, 1, 3]} scale={[3, 3, 1]} color="#fbbf24" />
        <Lightformer intensity={0.5} position={[5, 0, 4]} scale={[3, 2, 1]} />
      </Environment>

      {/* transparent tube along x */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry
          args={[TUBE_R, TUBE_R, TUBE_L * WORLD_PER_M + 0.4, 48, 1, true]}
        />
        <meshPhysicalMaterial
          color="#3b5a78"
          transparent
          opacity={0.1}
          roughness={0.25}
          metalness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (HALF_W + 0.2), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[TUBE_R, 0.03, 10, 48]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.5} />
        </mesh>
      ))}

      {/* air-particle lattice: 48 columns × 3×3 spheres */}
      <instancedMesh
        ref={partRef}
        args={[undefined, undefined, N_COLS * PER_COL]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.048, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0.1} />
      </instancedMesh>

      {/* compression (red) and rarefaction (green) halo rings */}
      <instancedMesh ref={cHaloRef} args={[undefined, undefined, HALO_MAX]} frustumCulled={false}>
        <torusGeometry args={[TUBE_R + 0.1, 0.022, 10, 48]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={rHaloRef} args={[undefined, undefined, HALO_MAX]} frustumCulled={false}>
        <torusGeometry args={[TUBE_R + 0.1, 0.022, 10, 48]} />
        <meshBasicMaterial color="#22c55e" transparent opacity={0.8} toneMapped={false} />
      </instancedMesh>

      {/* static equilibrium ticks, one per column */}
      <instancedMesh ref={tickRef} args={[undefined, undefined, N_COLS]} frustumCulled={false}>
        <boxGeometry args={[0.014, 0.08, 0.014]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} />
      </instancedMesh>

      {/* propagation direction arrow */}
      <group position={[HALF_W + 0.75, 0, 0]}>
        <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.28, 0, 0]}>
          <coneGeometry args={[0.11, 0.3, 16]} />
          <meshStandardMaterial color="#fbbf24" emissive="#b45309" emissiveIntensity={0.5} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.45, 10]} />
          <meshStandardMaterial color="#fbbf24" emissive="#b45309" emissiveIntensity={0.5} />
        </mesh>
        <Html position={[0.1, 0.42, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none whitespace-nowrap font-mono text-[10px] text-amber-300/90">
            wave → +x at v
          </span>
        </Html>
      </group>

      {/* x-axis end labels tying the tube to the graphs below */}
      <Html
        position={[-HALF_W, -(TUBE_R + 0.5), 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-slate-500">
          x = 0
        </span>
      </Html>
      <Html
        position={[HALF_W, -(TUBE_R + 0.5), 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-slate-500">
          x = {TUBE_L} m
        </span>
      </Html>

      <Grid
        position={[0, -1.6, 0]}
        args={[20, 20]}
        cellSize={0.4}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={14}
        fadeStrength={1.2}
        infiniteGrid
      />

      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={3}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.58}
      />

      <SimLoop
        runtime={runtime}
        hud={hud}
        partRef={partRef}
        cHaloRef={cHaloRef}
        rHaloRef={rHaloRef}
      />
    </Canvas>
  )
}
