"use client"

import { memo, useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { ContactShadows, Environment, Grid, Html, Lightformer, OrbitControls } from "@react-three/drei"
import { antinodesOf, nodesOf, shape, visualFreq } from "./physics"
import type { SysRuntime, SystemKind } from "./physics"

export interface SysHud {
  update: (rt: SysRuntime) => void
}

const S = 2.0 // world units per metre
const AMP = 0.32 // transverse display amplitude, world units
const PIPE_R = 0.17
const CURVE_LIFT = PIPE_R + 0.36 // where the textbook-style curve sits above a pipe
const CURVE_PTS = 220
const N_BEADS = 81
const NCOL = 76
const PER_COL = 6
const N_PARTICLES = NCOL * PER_COL
const FLOOR_Y = -0.95

const dummy = new THREE.Object3D()

interface LoopProps {
  runtime: { current: SysRuntime }
  hud: { current: SysHud }
  beadsRef: React.RefObject<THREE.InstancedMesh | null>
  particlesRef: React.RefObject<THREE.InstancedMesh | null>
  curveRef: React.RefObject<THREE.Line | null>
  envARef: React.RefObject<THREE.Line | null>
  envBRef: React.RefObject<THREE.Line | null>
  stringGroupRef: React.RefObject<THREE.Group | null>
  pipeGroupRef: React.RefObject<THREE.Group | null>
  capRef: React.RefObject<THREE.Mesh | null>
  shellRef: React.RefObject<THREE.Mesh | null>
  wallARef: React.RefObject<THREE.Mesh | null>
  wallBRef: React.RefObject<THREE.Mesh | null>
  axisRef: React.RefObject<THREE.Line | null>
  offsets: Array<[number, number]>
}

// One driver for the whole station: advance the phase, write every transform,
// then hand the same runtime to the 2D instrument. No React state at 60 fps.
function SysLoop(props: LoopProps) {
  const {
    runtime,
    hud,
    beadsRef,
    particlesRef,
    curveRef,
    envARef,
    envBRef,
    stringGroupRef,
    pipeGroupRef,
    capRef,
    shellRef,
    wallARef,
    wallBRef,
    axisRef,
    offsets,
  } = props

  useFrame((_, delta) => {
    const rt = runtime.current
    if (!rt.paused) {
      const dt = Math.min(delta, 0.05)
      rt.phase += 2 * Math.PI * visualFreq(rt.h) * dt
      rt.t += dt
    }
    const c = Math.cos(rt.phase)
    const L = rt.L
    const worldLen = L * S
    const wx = (x: number) => (x - L / 2) * S
    const isString = rt.kind === "string"
    const lift = isString ? 0 : CURVE_LIFT
    const curveAmp = isString ? AMP : AMP * 0.72

    if (stringGroupRef.current) stringGroupRef.current.visible = isString
    if (pipeGroupRef.current) pipeGroupRef.current.visible = !isString
    if (capRef.current) capRef.current.visible = rt.kind === "closed"

    // pipe shell: unit cylinder along +y, rotated onto x, stretched to L
    if (shellRef.current) {
      shellRef.current.scale.set(1, worldLen, 1)
    }
    if (capRef.current) capRef.current.position.set(wx(0), 0, 0)

    // string end supports
    if (wallARef.current) wallARef.current.position.set(wx(0), 0, 0)
    if (wallBRef.current) wallBRef.current.position.set(wx(L), 0, 0)

    // equilibrium axis
    const axis = axisRef.current
    if (axis) {
      const pos = axis.geometry.getAttribute("position") as THREE.BufferAttribute
      pos.setXYZ(0, wx(0), lift, 0)
      pos.setXYZ(1, wx(L), lift, 0)
      pos.needsUpdate = true
    }

    // beads on the string
    const beads = beadsRef.current
    if (beads && isString) {
      for (let i = 0; i < N_BEADS; i++) {
        const x = (i / (N_BEADS - 1)) * L
        dummy.position.set(wx(x), c * shape(rt.kind, rt.h, L, x) * AMP, 0)
        dummy.updateMatrix()
        beads.setMatrixAt(i, dummy.matrix)
      }
      beads.instanceMatrix.needsUpdate = true
    }

    // air-column particles: displacement is ALONG the pipe
    const parts = particlesRef.current
    if (parts) {
      parts.visible = !isString && rt.longitudinal
      if (parts.visible) {
        const sAmp = 1.3 * (worldLen / (NCOL - 1))
        for (let col = 0; col < NCOL; col++) {
          const xEq = (col / (NCOL - 1)) * L
          const dx = sAmp * shape(rt.kind, rt.h, L, xEq) * c
          for (let r = 0; r < PER_COL; r++) {
            const idx = col * PER_COL + r
            const off = offsets[idx]
            dummy.position.set(wx(xEq) + dx, off[0], off[1])
            dummy.updateMatrix()
            parts.setMatrixAt(idx, dummy.matrix)
          }
        }
        parts.instanceMatrix.needsUpdate = true
      }
    }

    // instantaneous profile + its ± envelope
    const writeCurve = (line: THREE.Line | null, factor: number) => {
      if (!line) return
      const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute
      for (let i = 0; i <= CURVE_PTS; i++) {
        const x = (i / CURVE_PTS) * L
        pos.setXYZ(i, wx(x), lift + factor * shape(rt.kind, rt.h, L, x) * curveAmp, 0)
      }
      pos.needsUpdate = true
    }
    writeCurve(curveRef.current, c)
    writeCurve(envARef.current, 1)
    writeCurve(envBRef.current, -1)

    hud.current.update(rt)
  })
  return null
}

function makeLineGeo(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((CURVE_PTS + 1) * 3), 3))
  return g
}

function HarmonicScene({
  kind,
  h,
  L,
  runtime,
  hud,
}: {
  kind: SystemKind
  h: number
  L: number
  runtime: { current: SysRuntime }
  hud: { current: SysHud }
}) {
  const beadsRef = useRef<THREE.InstancedMesh | null>(null)
  const particlesRef = useRef<THREE.InstancedMesh | null>(null)
  const curveRef = useRef<THREE.Line | null>(null)
  const envARef = useRef<THREE.Line | null>(null)
  const envBRef = useRef<THREE.Line | null>(null)
  const stringGroupRef = useRef<THREE.Group | null>(null)
  const pipeGroupRef = useRef<THREE.Group | null>(null)
  const capRef = useRef<THREE.Mesh | null>(null)
  const shellRef = useRef<THREE.Mesh | null>(null)
  const wallARef = useRef<THREE.Mesh | null>(null)
  const wallBRef = useRef<THREE.Mesh | null>(null)
  const axisRef = useRef<THREE.Line | null>(null)

  const offsets = useMemo(() => {
    const arr: Array<[number, number]> = []
    let seed = 20260812
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < N_PARTICLES; i++) {
      const rad = PIPE_R * 0.76 * Math.sqrt(rnd())
      const th = rnd() * Math.PI * 2
      arr.push([rad * Math.cos(th), rad * Math.sin(th)])
    }
    return arr
  }, [])

  const assets = useMemo(() => {
    const beadGeo = new THREE.SphereGeometry(0.035, 12, 12)
    const beadMat = new THREE.MeshStandardMaterial({
      color: "#bef264",
      emissive: "#3f6212",
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.25,
    })
    const partGeo = new THREE.SphereGeometry(0.019, 8, 8)
    const partMat = new THREE.MeshStandardMaterial({
      color: "#7dd3fc",
      emissive: "#0c4a6e",
      emissiveIntensity: 0.5,
      roughness: 0.4,
    })

    const curveGeo = makeLineGeo()
    const envAGeo = makeLineGeo()
    const envBGeo = makeLineGeo()
    const axisGeo = new THREE.BufferGeometry()
    axisGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3))

    const curveMat = new THREE.LineBasicMaterial({ color: "#bef264" })
    const envMat = new THREE.LineBasicMaterial({
      color: "#a3e635",
      transparent: true,
      opacity: 0.3,
    })
    const axisMat = new THREE.LineBasicMaterial({
      color: "#475569",
      transparent: true,
      opacity: 0.6,
    })

    const curveLine = new THREE.Line(curveGeo, curveMat)
    const envALine = new THREE.Line(envAGeo, envMat)
    const envBLine = new THREE.Line(envBGeo, envMat)
    const axisLine = new THREE.Line(axisGeo, axisMat)
    for (const o of [curveLine, envALine, envBLine, axisLine]) o.frustumCulled = false

    return {
      beadGeo,
      beadMat,
      partGeo,
      partMat,
      curveLine,
      envALine,
      envBLine,
      axisLine,
      all: [
        beadGeo,
        beadMat,
        partGeo,
        partMat,
        curveGeo,
        envAGeo,
        envBGeo,
        axisGeo,
        curveMat,
        envMat,
        axisMat,
      ],
    }
  }, [])

  useEffect(() => () => {
    for (const r of assets.all) r.dispose()
  }, [assets])

  const wx = (x: number) => (x - L / 2) * S
  const isString = kind === "string"
  const markerY = isString ? 0 : -(PIPE_R + 0.2)
  const nodes = nodesOf(kind, h, L)
  const antis = antinodesOf(kind, h, L)

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0.85, 3.9], fov: 45 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 8, 16]} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 2]} intensity={1.05} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#bef264" />
      <Environment resolution={64}>
        <Lightformer intensity={1.3} position={[0, 3, -4]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.8} position={[-4, 1, 2]} scale={[3, 3, 1]} color="#a3e635" />
        <Lightformer intensity={0.6} position={[4, 0, 3]} scale={[3, 2, 1]} />
      </Environment>

      <primitive object={assets.axisLine} ref={axisRef} />
      <primitive object={assets.curveLine} ref={curveRef} />
      <primitive object={assets.envALine} ref={envARef} />
      <primitive object={assets.envBLine} ref={envBRef} />

      {/* string, fixed both ends */}
      <group ref={stringGroupRef}>
        <instancedMesh
          ref={beadsRef}
          args={[assets.beadGeo, assets.beadMat, N_BEADS]}
          frustumCulled={false}
        />
        <mesh ref={wallARef}>
          <boxGeometry args={[0.07, 0.72, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        <mesh ref={wallBRef}>
          <boxGeometry args={[0.07, 0.72, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
      </group>

      {/* air column in a pipe */}
      <group ref={pipeGroupRef}>
        <mesh ref={shellRef} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[PIPE_R, PIPE_R, 1, 40, 1, true]} />
          <meshStandardMaterial
            color="#94a3b8"
            transparent
            opacity={0.13}
            side={THREE.DoubleSide}
            roughness={0.5}
          />
        </mesh>
        <mesh ref={capRef} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[PIPE_R, 32]} />
          <meshStandardMaterial color="#64748b" side={THREE.DoubleSide} roughness={0.6} />
        </mesh>
      </group>

      <instancedMesh
        ref={particlesRef}
        args={[assets.partGeo, assets.partMat, N_PARTICLES]}
        frustumCulled={false}
      />

      {/* nodes — zero displacement, fixed in space */}
      {nodes.map((n, i) => (
        <group key={`n${i}`} position={[wx(n), markerY, 0]}>
          <mesh>
            <sphereGeometry args={[0.048, 16, 16]} />
            <meshStandardMaterial color="#fb7185" emissive="#9f1239" emissiveIntensity={0.7} />
          </mesh>
          <Html position={[0, -0.13, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
            <span className="select-none text-[10px] font-bold text-rose-300">N</span>
          </Html>
        </group>
      ))}

      {/* antinodes — maximum amplitude */}
      {antis.map((a, i) => (
        <group key={`a${i}`} position={[wx(a), markerY, 0]}>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.055, 0.055, 0.055]} />
            <meshStandardMaterial color="#fbbf24" emissive="#b45309" emissiveIntensity={0.6} />
          </mesh>
          <Html position={[0, 0.14, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
            <span className="select-none text-[10px] font-bold text-amber-300">A</span>
          </Html>
        </group>
      ))}

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[16, 16]}
        cellSize={S * 0.25}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={S}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={12}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.3}
        scale={9}
        blur={2.4}
        far={2.4}
        resolution={512}
      />

      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={1.2}
        maxDistance={9}
        maxPolarAngle={Math.PI * 0.58}
      />

      <SysLoop
        runtime={runtime}
        hud={hud}
        beadsRef={beadsRef}
        particlesRef={particlesRef}
        curveRef={curveRef}
        envARef={envARef}
        envBRef={envBRef}
        stringGroupRef={stringGroupRef}
        pipeGroupRef={pipeGroupRef}
        capRef={capRef}
        shellRef={shellRef}
        wallARef={wallARef}
        wallBRef={wallBRef}
        axisRef={axisRef}
        offsets={offsets}
      />
    </Canvas>
  )
}

// Props are primitives plus two stable ref boxes, so the 5 Hz readout re-render
// in the parent never reaches the r3f scene graph.
export default memo(HarmonicScene)
