"use client"

import { useRef } from "react"
import type { RefObject } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import {
  ContactShadows,
  Environment,
  Grid,
  Html,
  Lightformer,
  Line,
  OrbitControls,
} from "@react-three/drei"
import {
  STAGE_DONE,
  STAGE_EMIT,
  STAGE_HIT,
  STAGE_OUT,
  STAGE_RET,
  advanceStage,
  stageFrac,
} from "./physics"
import type { RadarParams, RadarRuntime } from "./physics"

export interface RadarHud {
  update: (rt: RadarRuntime) => void
}

const TX_X = -2.1
const PULSE_Y = 0.55

// Scene distance is log-compressed (1–50 km → 2.0–4.6 units) so the whole
// range stays on screen. The NUMBERS use the real d, never this mapping.
export function sceneDist(d: number): number {
  return 2.0 + (2.6 * Math.log10(d / 1000)) / Math.log10(50)
}

interface SimLoopProps {
  runtime: RefObject<RadarRuntime>
  hud: RefObject<RadarHud>
  outRef: RefObject<THREE.Mesh | null>
  retRef: RefObject<THREE.Mesh | null>
  targetMatRef: RefObject<THREE.MeshStandardMaterial | null>
  dishMatRef: RefObject<THREE.MeshStandardMaterial | null>
}

// Single driver: stage machine → sphere transforms → HUD (step rows + plot).
// No React state touched in here — refs and canvas only.
function SimLoop({ runtime, hud, outRef, retRef, targetMatRef, dishMatRef }: SimLoopProps) {
  useFrame((_, delta) => {
    const rt = runtime.current
    advanceStage(rt, Math.min(delta, 0.05))
    const sd = sceneDist(rt.params.d)
    const f = stageFrac(rt)

    const out = outRef.current
    if (out) {
      const m = out.material as THREE.MeshBasicMaterial
      if (rt.stage === STAGE_OUT) {
        const r = Math.max(0.03, f * sd)
        out.visible = true
        out.scale.setScalar(r)
        // opacity thins as the sphere grows — the inverse-square dilution made visible
        m.opacity = Math.min(0.38, 0.06 + 0.55 / (1 + 2.2 * r * r))
      } else if (rt.stage === STAGE_HIT) {
        out.visible = true
        out.scale.setScalar(sd)
        m.opacity = 0.09 * (1 - f)
      } else {
        out.visible = false
      }
    }

    const ret = retRef.current
    if (ret) {
      const m = ret.material as THREE.MeshBasicMaterial
      if (rt.stage === STAGE_EMIT) {
        ret.visible = true
        ret.scale.setScalar(0.05 + 0.12 * f)
        m.opacity = 0.55
      } else if (rt.stage === STAGE_RET) {
        const r = Math.max(0.05, f * sd)
        ret.visible = true
        ret.scale.setScalar(r)
        m.opacity = Math.min(0.38, 0.05 + 0.5 / (1 + 2.2 * r * r))
      } else if (rt.stage === STAGE_DONE) {
        ret.visible = true
        ret.scale.setScalar(sd)
        m.opacity = 0.07 * (1 - f)
      } else {
        ret.visible = false
      }
    }

    const tm = targetMatRef.current
    if (tm) {
      const hot = rt.stage === STAGE_HIT || rt.stage === STAGE_EMIT
      tm.emissiveIntensity = hot ? 1.6 : 0.3
    }
    const dm = dishMatRef.current
    if (dm) dm.emissiveIntensity = rt.stage === STAGE_DONE ? 1.3 : 0.25

    hud.current.update(rt)
  })
  return null
}

interface RadarSceneProps {
  runtime: RefObject<RadarRuntime>
  hud: RefObject<RadarHud>
  params: RadarParams
}

export default function RadarScene({ runtime, hud, params }: RadarSceneProps) {
  const outRef = useRef<THREE.Mesh | null>(null)
  const retRef = useRef<THREE.Mesh | null>(null)
  const targetMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const dishMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  const sd = sceneDist(params.d)
  const targetX = TX_X + sd
  const side = 0.26 * Math.sqrt(params.S) // plate edge grows with √S

  const groundLine: [number, number, number][] = [
    [TX_X, 0.02, 0],
    [targetX, 0.02, 0],
  ]

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [1.1, 1.9, 5.6], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 9, 18]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 2]} intensity={1.1} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#a5b4fc" />
      <Environment resolution={64}>
        <Lightformer intensity={1.3} position={[0, 3, -4]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.7} position={[-4, 1, 2]} scale={[3, 3, 1]} color="#818cf8" />
        <Lightformer intensity={0.5} position={[4, 0, 3]} scale={[3, 2, 1]} />
      </Environment>

      {/* transmitter / receiver dish */}
      <group position={[TX_X, 0, 0]}>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.05, 0.08, 0.52, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[0.12, PULSE_Y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.36, 0.3, 24, 1, true]} />
          <meshStandardMaterial
            ref={dishMatRef}
            color="#94a3b8"
            emissive="#818cf8"
            emissiveIntensity={0.25}
            roughness={0.35}
            metalness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0.16, PULSE_Y, 0]}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshStandardMaterial color="#c7d2fe" emissive="#818cf8" emissiveIntensity={0.8} />
        </mesh>
        <Html position={[0, 1.2, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none whitespace-nowrap text-[10px] font-medium tracking-wide text-indigo-300/90">
            transmitter / receiver
          </span>
        </Html>
      </group>

      {/* outbound pulse — expanding spherical wavefront from the dish */}
      <mesh ref={outRef} position={[TX_X + 0.16, PULSE_Y, 0]} visible={false}>
        <sphereGeometry args={[1, 32, 20]} />
        <meshBasicMaterial color="#818cf8" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* return pulse — the target re-emits as a NEW point source */}
      <mesh ref={retRef} position={[targetX, PULSE_Y, 0]} visible={false}>
        <sphereGeometry args={[1, 32, 20]} />
        <meshBasicMaterial color="#c7d2fe" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* target plate of area S */}
      <group position={[targetX, PULSE_Y, 0]}>
        <mesh>
          <boxGeometry args={[0.04, side, side]} />
          <meshStandardMaterial
            ref={targetMatRef}
            color="#94a3b8"
            emissive="#818cf8"
            emissiveIntensity={0.3}
            roughness={0.35}
            metalness={0.55}
          />
        </mesh>
        <mesh position={[0, -(PULSE_Y - 0.13) / 2 - side / 2 + 0.05, 0]}>
          <cylinderGeometry args={[0.025, 0.04, PULSE_Y - side / 2, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
        </mesh>
        <Html position={[0, side / 2 + 0.32, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none whitespace-nowrap text-[10px] font-medium tracking-wide text-slate-300">
            target · S = {params.S.toFixed(1)} m²
          </span>
        </Html>
      </group>

      {/* baseline with real distance label (scene spacing is log-compressed) */}
      <Line points={groundLine} color="#64748b" lineWidth={1.1} transparent opacity={0.5} dashed dashSize={0.07} gapSize={0.05} />
      <Html
        position={[(TX_X + targetX) / 2, 0.14, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-slate-400">
          d = {(params.d / 1000).toFixed(1)} km
        </span>
      </Html>

      <Grid
        position={[0, 0, 0]}
        args={[18, 18]}
        cellSize={0.4}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={13}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows position={[0, 0.01, 0]} opacity={0.35} scale={9} blur={2.4} far={2} resolution={512} />

      <OrbitControls
        makeDefault
        target={[0.4, 0.5, 0]}
        enableDamping
        enablePan={false}
        minDistance={2}
        maxDistance={12}
        maxPolarAngle={Math.PI * 0.55}
      />

      <SimLoop
        runtime={runtime}
        hud={hud}
        outRef={outRef}
        retRef={retRef}
        targetMatRef={targetMatRef}
        dishMatRef={dishMatRef}
      />
    </Canvas>
  )
}
