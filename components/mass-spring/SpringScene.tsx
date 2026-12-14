"use client"

import { useEffect, useRef } from "react"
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
import { accel, rk4Step, SUBSTEP } from "./physics"
import type { SimParams, SimRuntime } from "./physics"

export interface HudApi {
  update: (rt: SimRuntime) => void
}

// Scene layout (1 world unit = 1 m). Mass centre sits at y = 0 in equilibrium;
// physics x is positive downward, so massY = Y_EQ − x.
const Y_SUPPORT = 1.5
const Y_EQ = 0
const FLOOR_Y = -1.05
const COILS = 9
const COIL_R = 0.16
const WIRE_R = 0.028
const LINE_HALF = 0.85

function buildSpringGeometry(length: number): THREE.TubeGeometry {
  const lead = Math.min(0.07, length * 0.08) // straight end segments
  const coilLen = length - 2 * lead
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)]
  const N = 180
  for (let i = 0; i <= N; i++) {
    const f = i / N
    const angle = f * COILS * Math.PI * 2
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * COIL_R,
        -lead - f * coilLen,
        Math.sin(angle) * COIL_R,
      ),
    )
  }
  pts.push(new THREE.Vector3(0, -length, 0))
  const curve = new THREE.CatmullRomCurve3(pts)
  return new THREE.TubeGeometry(curve, 240, WIRE_R, 8, false)
}

interface SimLoopProps {
  runtime: RefObject<SimRuntime>
  hud: RefObject<HudApi>
  massRef: RefObject<THREE.Group | null>
  springRef: RefObject<THREE.Mesh | null>
  side: number
}

// Single driver: fixed-timestep RK4 physics, then 3D + HUD (graphs/energy/badges) updates.
function SimLoop({ runtime, hud, massRef, springRef, side }: SimLoopProps) {
  const lastLen = useRef(-1)
  useFrame((_, delta) => {
    const rt = runtime.current
    if (!rt.paused) {
      rt.accumulator += Math.min(delta, 0.05)
      while (rt.accumulator >= SUBSTEP) {
        rk4Step(rt.state, rt.params, SUBSTEP)
        rt.accumulator -= SUBSTEP
      }
      rt.samples.push({
        t: rt.state.t,
        x: rt.state.x,
        v: rt.state.v,
        a: accel(rt.state.x, rt.state.v, rt.params),
      })
      const cutoff = rt.state.t - rt.span - 1
      while (rt.samples.length > 0 && rt.samples[0].t < cutoff) rt.samples.shift()
    }

    const massY = Y_EQ - rt.state.x
    const mass = massRef.current
    if (mass) mass.position.y = massY

    const spring = springRef.current
    if (spring) {
      const len = Y_SUPPORT - (massY + side / 2)
      if (Math.abs(len - lastLen.current) > 1e-5) {
        const old = spring.geometry
        spring.geometry = buildSpringGeometry(len)
        old.dispose()
        lastLen.current = len
      }
    }

    hud.current.update(rt)
  })
  return null
}

function RefLine({
  y,
  color,
  dashed,
  opacity,
  label,
  labelClass,
}: {
  y: number
  color: string
  dashed?: boolean
  opacity: number
  label: string
  labelClass: string
}) {
  const pts: [number, number, number][] = [
    [-LINE_HALF, y, 0],
    [LINE_HALF, y, 0],
  ]
  return (
    <group>
      <Line
        points={pts}
        color={color}
        lineWidth={1.2}
        transparent
        opacity={opacity}
        dashed={dashed}
        dashSize={0.05}
        gapSize={0.04}
      />
      <Html
        position={[LINE_HALF + 0.12, y, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className={`select-none whitespace-nowrap text-[10px] font-medium tracking-wide ${labelClass}`}>
          {label}
        </span>
      </Html>
    </group>
  )
}

interface SpringSceneProps {
  runtime: RefObject<SimRuntime>
  hud: RefObject<HudApi>
  params: SimParams
}

export default function SpringScene({ runtime, hud, params }: SpringSceneProps) {
  const massRef = useRef<THREE.Group | null>(null)
  const springRef = useRef<THREE.Mesh | null>(null)
  // block size grows gently with m for visual feedback
  const side = 0.22 + 0.09 * Math.cbrt(params.m)

  useEffect(() => {
    const spring = springRef.current
    return () => {
      spring?.geometry.dispose()
    }
  }, [])

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [2.3, 0.75, 3.1], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 7, 15]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 2]} intensity={1.15} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#7dd3fc" />
      <Environment resolution={64}>
        <Lightformer intensity={1.4} position={[0, 3, -4]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.8} position={[-4, 1, 2]} scale={[3, 3, 1]} color="#38bdf8" />
        <Lightformer intensity={0.6} position={[4, 0, 3]} scale={[3, 2, 1]} />
      </Environment>

      {/* fixed support */}
      <mesh position={[0, Y_SUPPORT + 0.1, 0]}>
        <boxGeometry args={[1.5, 0.14, 0.9]} />
        <meshStandardMaterial color="#1c2735" roughness={0.75} metalness={0.15} />
      </mesh>
      <mesh position={[0, Y_SUPPORT + 0.015, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.06, 16]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.7} />
      </mesh>

      {/* spring — geometry rebuilt each frame by SimLoop */}
      <mesh ref={springRef} position={[0, Y_SUPPORT, 0]}>
        <meshStandardMaterial color="#a8bccd" roughness={0.3} metalness={0.75} />
      </mesh>

      {/* mass block */}
      <group ref={massRef} position={[0, Y_EQ - params.x0, 0]}>
        <mesh>
          <boxGeometry args={[side, side, side]} />
          <meshStandardMaterial
            color="#0e7490"
            emissive="#155e75"
            emissiveIntensity={0.35}
            roughness={0.35}
            metalness={0.35}
          />
        </mesh>
      </group>

      {/* reference lines: equilibrium (solid) + the two extremes (dashed) */}
      <RefLine y={Y_EQ} color="#94a3b8" opacity={0.75} label="equilibrium" labelClass="text-slate-300" />
      <RefLine y={Y_EQ - params.x0} color="#22d3ee" dashed opacity={0.45} label="+x₀" labelClass="text-cyan-300/90" />
      <RefLine y={Y_EQ + params.x0} color="#22d3ee" dashed opacity={0.45} label="−x₀" labelClass="text-cyan-300/90" />

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[16, 16]}
        cellSize={0.4}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={11}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.4}
        scale={7}
        blur={2.4}
        far={2.2}
        resolution={512}
      />

      <OrbitControls
        makeDefault
        target={[0, 0.3, 0]}
        enableDamping
        enablePan={false}
        minDistance={1.6}
        maxDistance={9}
        maxPolarAngle={Math.PI * 0.55}
      />

      <SimLoop runtime={runtime} hud={hud} massRef={massRef} springRef={springRef} side={side} />
    </Canvas>
  )
}
