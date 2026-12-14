"use client"

import { useEffect, useMemo, useRef } from "react"
import type { ComponentRef, RefObject } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { Grid, Html, Line, OrbitControls } from "@react-three/drei"
import { drawMeter } from "./cro-draw"
import { MIC_MAX, MIC_MIN, VIS_HZ, V_SOUND } from "./physics"

// Reflector inner face at world x = XWALL; distances d are measured FROM the wall
// (wall = displacement node = pressure antinode). Speaker sits at x ≈ −0.66.
export const XWALL = 0.605

export interface FlagMark {
  d: number // metres from reflector
  label: string
}

export interface WaveSceneProps {
  micRef: RefObject<number> // mic distance from reflector, metres (mutable)
  paramsRef: RefObject<{ f: number }>
  f: number // declarative copy for envelopes / instance colours
  flags: FlagMark[]
  showEnvelopes: boolean
  meterRef: RefObject<HTMLCanvasElement | null>
}

const ENV_Y0 = 0.5
const ENV_AMP = 0.16

function SceneInner({ micRef, paramsRef, f, flags, showEnvelopes, meterRef }: WaveSceneProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null)
  const draggingRef = useRef(false)
  const micGroup = useRef<THREE.Group | null>(null)
  const inst = useRef<THREE.InstancedMesh | null>(null)
  const phaseRef = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  // air-particle rest positions (jitter is client-only: R3F children never SSR)
  const rest = useMemo(() => {
    const arr: { x: number; y: number; z: number }[] = []
    const NX = 110
    for (let i = 0; i < NX; i++) {
      const x = -0.52 + (i / (NX - 1)) * 1.1
      for (const y of [0.06, 0.13, 0.2, 0.27, 0.34]) {
        for (const z of [-0.06, 0.06]) {
          arr.push({
            x: x + (Math.random() - 0.5) * 0.004,
            y: y + (Math.random() - 0.5) * 0.02,
            z: z + (Math.random() - 0.5) * 0.05,
          })
        }
      }
    }
    return arr
  }, [])

  const partGeo = useMemo(() => new THREE.SphereGeometry(0.0085, 6, 6), [])
  const partMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55 }),
    [],
  )

  // tint each particle by its displacement envelope |sin(kd)|
  useEffect(() => {
    const m = inst.current
    if (!m) return
    const k = (2 * Math.PI * f) / V_SOUND
    const cold = new THREE.Color("#475569")
    const hot = new THREE.Color("#fdba74")
    const c = new THREE.Color()
    rest.forEach((p, i) => {
      const env = Math.abs(Math.sin(k * (XWALL - p.x)))
      c.copy(cold).lerp(hot, env)
      m.setColorAt(i, c)
    })
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    ;(m.material as THREE.Material).needsUpdate = true
  }, [f, rest])

  // end a mic drag anywhere on the page
  useEffect(() => {
    const up = () => {
      draggingRef.current = false
      if (controlsRef.current) controlsRef.current.enabled = true
    }
    window.addEventListener("pointerup", up)
    return () => window.removeEventListener("pointerup", up)
  }, [])

  useFrame((_, delta) => {
    const fNow = paramsRef.current.f
    const k = (2 * Math.PI * fNow) / V_SOUND
    const lambda = V_SOUND / fNow
    // slow motion: spatial structure exact, time scaled to VIS_HZ for the eye
    phaseRef.current += delta * 2 * Math.PI * VIS_HZ
    const cosP = Math.cos(phaseRef.current)
    const aVis = Math.min(0.028, 0.07 * lambda)

    const m = inst.current
    if (m) {
      for (let i = 0; i < rest.length; i++) {
        const p = rest[i]
        const xd = XWALL - p.x
        // longitudinal standing wave, displacement node at the wall:
        // ξ(d,t) = A sin(kd) cos(ωt)
        dummy.position.set(p.x + aVis * Math.sin(k * xd) * cosP, p.y, p.z)
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }

    const d = micRef.current
    if (micGroup.current) micGroup.current.position.x = XWALL - d
    const mc = meterRef.current
    // mic senses PRESSURE: amplitude ∝ |cos(kd)|, antinode at the wall
    if (mc) drawMeter(mc, Math.abs(Math.cos(k * d)))
  })

  const lambda = V_SOUND / f
  const envPts = useMemo(() => {
    const k = (2 * Math.PI * f) / V_SOUND
    const disp: [number, number, number][] = []
    const pres: [number, number, number][] = []
    const N = 400
    for (let i = 0; i <= N; i++) {
      const xd = (i / N) * (XWALL + 0.52)
      const x = XWALL - xd
      disp.push([x, ENV_Y0 + ENV_AMP * Math.abs(Math.sin(k * xd)), 0])
      pres.push([x, ENV_Y0 + ENV_AMP * Math.abs(Math.cos(k * xd)), 0])
    }
    return { disp, pres }
  }, [f])

  return (
    <>
      <Grid
        position={[0, 0, 0]}
        args={[8, 8]}
        cellSize={0.1}
        cellThickness={0.6}
        cellColor="#1e293b"
        sectionSize={0.5}
        sectionThickness={1}
        sectionColor="#334155"
        fadeDistance={6}
        infiniteGrid
      />

      {/* mic travel line */}
      <Line
        points={[
          [-0.52, 0.2, 0],
          [XWALL, 0.2, 0],
        ]}
        color="#1e293b"
        lineWidth={1}
      />

      {/* signal generator + loudspeaker */}
      <group position={[-0.66, 0, 0]}>
        <mesh position={[-0.14, 0.2, 0]}>
          <boxGeometry args={[0.2, 0.18, 0.16]} />
          <meshStandardMaterial color="#1f2937" roughness={0.7} />
        </mesh>
        <Html center position={[-0.14, 0.36, 0]} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-orange-300">
            {(f / 1000).toFixed(2)} kHz
          </div>
        </Html>
        <mesh position={[0.02, 0.2, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.05, 0.1, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <Html center position={[-0.1, 0.02, 0.14]} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap font-mono text-[9px] text-slate-500">
            signal gen + speaker
          </div>
        </Html>
      </group>

      {/* reflector wall — displacement node, pressure antinode */}
      <mesh position={[XWALL + 0.035, 0.35, 0]}>
        <boxGeometry args={[0.07, 0.7, 0.7]} />
        <meshStandardMaterial color="#293548" roughness={0.9} />
      </mesh>
      <Html center position={[XWALL + 0.04, 0.76, 0]} style={{ pointerEvents: "none" }}>
        <div className="whitespace-nowrap font-mono text-[9px] text-slate-500">reflector</div>
      </Html>

      {/* air particles */}
      <instancedMesh ref={inst} args={[partGeo, partMat, rest.length]} frustumCulled={false} />

      {/* flags dropped at maxima */}
      {flags.map((fl) => (
        <group key={fl.label + fl.d.toFixed(4)} position={[XWALL - fl.d, 0, 0]}>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.09, 8]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[0.02, 0.078, 0]}>
            <boxGeometry args={[0.04, 0.025, 0.004]} />
            <meshStandardMaterial color="#fb923c" emissive="#7c2d12" />
          </mesh>
          <Html center position={[0, 0.125, 0]} style={{ pointerEvents: "none" }}>
            <div className="font-mono text-[9px] text-orange-300">{fl.label}</div>
          </Html>
        </group>
      ))}

      {/* microphone — drag along the line */}
      <group ref={micGroup} position={[XWALL - 0.4, 0, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.2, 8]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.01, 16]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0.01, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.014, 0.014, 0.07, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[0.05, 0.2, 0]}>
          <sphereGeometry args={[0.017, 12, 12]} />
          <meshStandardMaterial color="#fb923c" emissive="#9a3412" emissiveIntensity={0.6} />
        </mesh>
        {/* oversized invisible grab target */}
        <mesh
          position={[0, 0.18, 0]}
          onPointerDown={(e) => {
            e.stopPropagation()
            draggingRef.current = true
            if (controlsRef.current) controlsRef.current.enabled = false
          }}
          onPointerOver={() => {
            document.body.style.cursor = "grab"
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto"
          }}
        >
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* invisible drag plane: pointer x → mic distance from wall */}
      <mesh
        position={[0, 0.25, 0]}
        onPointerMove={(e) => {
          if (!draggingRef.current) return
          micRef.current = Math.min(MIC_MAX, Math.max(MIC_MIN, XWALL - e.point.x))
        }}
      >
        <planeGeometry args={[4, 2.2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* physics-honesty overlay: both envelopes, λ/4 apart */}
      {showEnvelopes && (
        <group>
          <Line
            points={[
              [-0.52, ENV_Y0, 0],
              [XWALL, ENV_Y0, 0],
            ]}
            color="#334155"
            lineWidth={1}
          />
          <Line points={envPts.disp} color="#22d3ee" lineWidth={1.5} />
          <Line points={envPts.pres} color="#fb923c" lineWidth={1.5} />
          <Line
            points={[
              [XWALL, ENV_Y0 + ENV_AMP + 0.05, 0],
              [XWALL - lambda / 4, ENV_Y0 + ENV_AMP + 0.05, 0],
            ]}
            color="#e2e8f0"
            lineWidth={1.5}
          />
          <Html
            center
            position={[XWALL - lambda / 8, ENV_Y0 + ENV_AMP + 0.09, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div className="font-mono text-[10px] text-slate-200">λ/4</div>
          </Html>
          <Html center position={[-0.35, ENV_Y0 + ENV_AMP + 0.17, 0]} style={{ pointerEvents: "none" }}>
            <div className="whitespace-nowrap font-mono text-[9px] text-cyan-300">
              displacement envelope — NODE at wall
            </div>
          </Html>
          <Html center position={[-0.35, ENV_Y0 + ENV_AMP + 0.1, 0]} style={{ pointerEvents: "none" }}>
            <div className="whitespace-nowrap font-mono text-[9px] text-orange-300">
              pressure envelope (what the mic senses) — ANTINODE at wall
            </div>
          </Html>
        </group>
      )}

      <OrbitControls
        ref={controlsRef}
        target={[0, 0.25, 0]}
        enablePan={false}
        minDistance={0.6}
        maxDistance={4}
        maxPolarAngle={Math.PI * 0.52}
      />
    </>
  )
}

export default function WaveScene(props: WaveSceneProps) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0.15, 0.55, 1.8], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 3, 2]} intensity={1.1} />
      <pointLight position={[-2, 1.5, -1.5]} intensity={0.5} />
      <SceneInner {...props} />
    </Canvas>
  )
}
