"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { Html, Line, OrbitControls } from "@react-three/drei"

// Travelling EM wave: E vertical (y), B horizontal (z), both sin(kx − ωt),
// in phase, propagating along +x. Purely schematic speed — structure is exact.
const N = 160
const X_MAX = 6
const LAM = 2 // wavelength / scene units
const KW = (2 * Math.PI) / LAM
const OMEGA = Math.PI // period 2 s → phase speed ω/k = 1 unit s⁻¹
const AE = 0.78
const AB = 0.48
const ARROW_XS = [0.9, 2.1, 3.3, 4.5]

const UP = new THREE.Vector3(0, 1, 0)
const DOWN = new THREE.Vector3(0, -1, 0)
const ZP = new THREE.Vector3(0, 0, 1)
const ZM = new THREE.Vector3(0, 0, -1)

function makeLine(color: string): THREE.Line {
  const geom = new THREE.BufferGeometry()
  geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  return new THREE.Line(geom, new THREE.LineBasicMaterial({ color }))
}

function Waves() {
  const eLine = useMemo(() => makeLine("#818cf8"), [])
  const bLine = useMemo(() => makeLine("#34d399"), [])
  const eArrows = useMemo(
    () => ARROW_XS.map(() => new THREE.ArrowHelper(UP, new THREE.Vector3(), 0.5, 0x818cf8, 0.12, 0.07)),
    [],
  )
  const bArrows = useMemo(
    () => ARROW_XS.map(() => new THREE.ArrowHelper(ZP, new THREE.Vector3(), 0.5, 0x34d399, 0.12, 0.07)),
    [],
  )

  useEffect(() => {
    return () => {
      for (const l of [eLine, bLine]) {
        l.geometry.dispose()
        ;(l.material as THREE.Material).dispose()
      }
      for (const a of [...eArrows, ...bArrows]) a.dispose()
    }
  }, [eLine, bLine, eArrows, bArrows])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const ePos = eLine.geometry.getAttribute("position") as THREE.BufferAttribute
    const bPos = bLine.geometry.getAttribute("position") as THREE.BufferAttribute
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * X_MAX
      const s = Math.sin(KW * x - OMEGA * t)
      ePos.setXYZ(i, x, AE * s, 0)
      bPos.setXYZ(i, x, 0, AB * s)
    }
    ePos.needsUpdate = true
    bPos.needsUpdate = true

    for (let i = 0; i < ARROW_XS.length; i++) {
      const x = ARROW_XS[i]
      const s = Math.sin(KW * x - OMEGA * t)
      const e = eArrows[i]
      e.position.set(x, 0, 0)
      e.setDirection(s >= 0 ? UP : DOWN)
      e.visible = Math.abs(AE * s) > 0.07
      e.setLength(Math.max(Math.abs(AE * s), 0.02), 0.12, 0.07)
      const b = bArrows[i]
      b.position.set(x, 0, 0)
      b.setDirection(s >= 0 ? ZP : ZM)
      b.visible = Math.abs(AB * s) > 0.05
      b.setLength(Math.max(Math.abs(AB * s), 0.02), 0.1, 0.06)
    }
  })

  return (
    <group>
      <primitive object={eLine} />
      <primitive object={bLine} />
      {eArrows.map((a, i) => (
        <primitive key={`e${i}`} object={a} />
      ))}
      {bArrows.map((a, i) => (
        <primitive key={`b${i}`} object={a} />
      ))}
    </group>
  )
}

export default function EmWaveScene() {
  const axis: [number, number, number][] = [
    [-0.3, 0, 0],
    [6.55, 0, 0],
  ]
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [2.4, 1.7, 4.8], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />

      {/* the two field planes — mutually perpendicular */}
      <mesh position={[X_MAX / 2, 0, 0]}>
        <planeGeometry args={[X_MAX + 0.6, 1.9]} />
        <meshBasicMaterial color="#818cf8" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[X_MAX / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[X_MAX + 0.6, 1.3]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* propagation axis with arrowhead */}
      <Line points={axis} color="#64748b" lineWidth={1.2} transparent opacity={0.7} />
      <mesh position={[6.7, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.06, 0.2, 12]} />
        <meshBasicMaterial color="#94a3b8" />
      </mesh>

      <Waves />

      <Html position={[0.7, 1.15, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="select-none whitespace-nowrap text-[10px] font-medium text-indigo-300">
          E — electric field (vertical)
        </span>
      </Html>
      <Html position={[4.6, -0.35, 0.95]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="select-none whitespace-nowrap text-[10px] font-medium text-emerald-300">
          B — magnetic field (horizontal)
        </span>
      </Html>
      <Html position={[6.4, 0.4, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-slate-300">
          c = 3.00×10⁸ m s⁻¹ →
        </span>
      </Html>

      <OrbitControls
        makeDefault
        target={[3, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={2.5}
        maxDistance={12}
      />
    </Canvas>
  )
}
