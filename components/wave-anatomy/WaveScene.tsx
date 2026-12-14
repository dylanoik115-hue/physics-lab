"use client"

import { useEffect, useMemo, useRef } from "react"
import type { RefObject } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import type { ThreeEvent } from "@react-three/fiber"
import {
  ContactShadows,
  Environment,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from "@react-three/drei"
import {
  crestX,
  displacement,
  DOMAIN,
  DX,
  N_PARTICLES,
  omega,
  particleVelocity,
} from "./physics"
import type { WaveRuntime } from "./physics"

export interface HudApi {
  update: (rt: WaveRuntime) => void
}

// World layout: 1 world unit = 1/S metres. String runs along x, centred on origin.
const S = 0.55 // world units per metre
const wx = (x: number) => (x - DOMAIN / 2) * S
const wy = (y: number) => y * S
const BEAD_R = 0.05
const FLOOR_Y = -0.85
const CURVE_PTS = 240
const ARROW_EVERY = 4 // one velocity arrow per 4 beads
const N_ARROWS = Math.floor(N_PARTICLES / ARROW_EVERY)
const GHOST_PHASE = Math.PI / 4 // ghost profile is T/8 ahead

interface SimLoopProps {
  runtime: RefObject<WaveRuntime>
  hud: RefObject<HudApi>
  beadsRef: RefObject<THREE.InstancedMesh | null>
  curveRef: RefObject<THREE.Line | null>
  ghostGroupRef: RefObject<THREE.Group | null>
  ghostCurveRef: RefObject<THREE.Line | null>
  shaftsRef: RefObject<THREE.LineSegments | null>
  headsRef: RefObject<THREE.InstancedMesh | null>
  pRef: RefObject<THREE.Group | null>
  qRef: RefObject<THREE.Group | null>
  crestRef: RefObject<THREE.Mesh | null>
}

const dummy = new THREE.Object3D()

// Single driver: advance phase (closed-form wave, φ = ∫ω dt), then write all
// scene transforms + HUD. No React state touched at 60 fps.
function SimLoop({
  runtime,
  hud,
  beadsRef,
  curveRef,
  ghostGroupRef,
  ghostCurveRef,
  shaftsRef,
  headsRef,
  pRef,
  qRef,
  crestRef,
}: SimLoopProps) {
  useFrame((_, delta) => {
    const rt = runtime.current
    const p = rt.params
    rt.span = 3 / p.f

    if (!rt.paused) {
      const dt = Math.min(delta, 0.05)
      rt.phase += omega(p) * dt
      rt.t += dt
      const last = rt.samples[rt.samples.length - 1]
      if (!last || rt.t > last.t + 1e-9)
        rt.samples.push({
          t: rt.t,
          yP: displacement(rt.xP, rt.phase, p),
          yQ: displacement(rt.xQ, rt.phase, p),
        })
    }
    const cutoff = rt.t - rt.span - 0.5
    while (rt.samples.length > 0 && rt.samples[0].t < cutoff) rt.samples.shift()

    // beads — each oscillates purely in y on its own equilibrium tick
    const beads = beadsRef.current
    if (beads) {
      for (let i = 0; i < N_PARTICLES; i++) {
        const x = i * DX
        dummy.position.set(wx(x), wy(displacement(x, rt.phase, p)), 0)
        dummy.updateMatrix()
        beads.setMatrixAt(i, dummy.matrix)
      }
      beads.instanceMatrix.needsUpdate = true
    }

    // continuous string profile
    const curve = curveRef.current
    if (curve) {
      const pos = curve.geometry.getAttribute("position") as THREE.BufferAttribute
      for (let i = 0; i <= CURVE_PTS; i++) {
        const x = (i / CURVE_PTS) * DOMAIN
        pos.setXYZ(i, wx(x), wy(displacement(x, rt.phase, p)), 0)
      }
      pos.needsUpdate = true
    }

    // ghost profile a moment (T/8) ahead + per-particle velocity arrows.
    // Rising limb (∂y/∂x > 0) ⇒ v_y = −v·∂y/∂x < 0 ⇒ arrow points DOWN.
    const gGroup = ghostGroupRef.current
    if (gGroup) gGroup.visible = rt.ghost
    if (rt.ghost) {
      const ghost = ghostCurveRef.current
      if (ghost) {
        const pos = ghost.geometry.getAttribute("position") as THREE.BufferAttribute
        for (let i = 0; i <= CURVE_PTS; i++) {
          const x = (i / CURVE_PTS) * DOMAIN
          pos.setXYZ(i, wx(x), wy(displacement(x, rt.phase + GHOST_PHASE, p)), 0)
        }
        pos.needsUpdate = true
      }
      const shafts = shaftsRef.current
      const heads = headsRef.current
      const vMax = p.A * omega(p)
      if (shafts && heads) {
        const pos = shafts.geometry.getAttribute("position") as THREE.BufferAttribute
        for (let j = 0; j < N_ARROWS; j++) {
          const x = (j * ARROW_EVERY + ARROW_EVERY / 2) * DX
          const y = displacement(x, rt.phase, p)
          const vy = particleVelocity(x, rt.phase, p)
          const frac = vMax > 0 ? vy / vMax : 0
          const len = Math.abs(frac) * 0.34 * S
          const dir = Math.sign(frac)
          const y0 = wy(y)
          const y1 = y0 + dir * len
          pos.setXYZ(2 * j, wx(x), y0, 0)
          pos.setXYZ(2 * j + 1, wx(x), y1, 0)
          dummy.position.set(wx(x), y1, 0)
          dummy.rotation.set(0, 0, dir >= 0 ? 0 : Math.PI)
          const s = Math.abs(frac) < 0.06 ? 0 : 1 // hide head when v_y ≈ 0 (at crest/trough)
          dummy.scale.set(s, s, s)
          dummy.updateMatrix()
          heads.setMatrixAt(j, dummy.matrix)
        }
        pos.needsUpdate = true
        heads.instanceMatrix.needsUpdate = true
      }
    }

    // picked particles P and Q ride the wave at their exact x
    const pG = pRef.current
    if (pG) pG.position.set(wx(rt.xP), wy(displacement(rt.xP, rt.phase, p)), 0)
    const qG = qRef.current
    if (qG) qG.position.set(wx(rt.xQ), wy(displacement(rt.xQ, rt.phase, p)), 0)

    // tracked crest marker — advances at exactly v, one λ per period
    const crest = crestRef.current
    if (crest) {
      const xc = crestX(rt.phase, p)
      crest.visible = xc <= DOMAIN
      crest.position.set(wx(xc), wy(p.A) + 0.16, 0)
    }

    hud.current.update(rt)
  })
  return null
}

interface WaveSceneProps {
  runtime: RefObject<WaveRuntime>
  hud: RefObject<HudApi>
  onPick: (x: number) => void
}

export default function WaveScene({ runtime, hud, onPick }: WaveSceneProps) {
  const beadsRef = useRef<THREE.InstancedMesh | null>(null)
  const curveRef = useRef<THREE.Line | null>(null)
  const ghostGroupRef = useRef<THREE.Group | null>(null)
  const ghostCurveRef = useRef<THREE.Line | null>(null)
  const shaftsRef = useRef<THREE.LineSegments | null>(null)
  const headsRef = useRef<THREE.InstancedMesh | null>(null)
  const pRef = useRef<THREE.Group | null>(null)
  const qRef = useRef<THREE.Group | null>(null)
  const crestRef = useRef<THREE.Mesh | null>(null)

  // Geometries/materials built once, disposed on unmount.
  const assets = useMemo(() => {
    const beadGeo = new THREE.SphereGeometry(BEAD_R, 16, 16)
    const beadMat = new THREE.MeshStandardMaterial({
      color: "#7dd3c8",
      emissive: "#134e4a",
      emissiveIntensity: 0.4,
      roughness: 0.35,
      metalness: 0.3,
    })
    const headGeo = new THREE.ConeGeometry(0.028, 0.07, 10)
    headGeo.translate(0, 0.035, 0) // tip-forward: base sits at instance origin
    const headMat = new THREE.MeshBasicMaterial({ color: "#fbbf24" })

    const mkCurveGeo = () => {
      const g = new THREE.BufferGeometry()
      g.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array((CURVE_PTS + 1) * 3), 3),
      )
      return g
    }
    const curveGeo = mkCurveGeo()
    const ghostGeo = mkCurveGeo()

    const shaftGeo = new THREE.BufferGeometry()
    shaftGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(N_ARROWS * 2 * 3), 3),
    )

    // static equilibrium ticks: a short vertical dash at every bead's x — beads
    // never leave their tick, only the SHAPE travels
    const tickPos = new Float32Array(N_PARTICLES * 2 * 3)
    for (let i = 0; i < N_PARTICLES; i++) {
      const x = wx(i * DX)
      tickPos[i * 6 + 0] = x
      tickPos[i * 6 + 1] = -0.055
      tickPos[i * 6 + 2] = 0
      tickPos[i * 6 + 3] = x
      tickPos[i * 6 + 4] = 0.055
      tickPos[i * 6 + 5] = 0
    }
    const tickGeo = new THREE.BufferGeometry()
    tickGeo.setAttribute("position", new THREE.BufferAttribute(tickPos, 3))

    const axisGeo = new THREE.BufferGeometry()
    axisGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([wx(0), 0, 0, wx(DOMAIN), 0, 0]),
        3,
      ),
    )

    const curveMat = new THREE.LineBasicMaterial({
      color: "#5eead4",
      transparent: true,
      opacity: 0.55,
    })
    const ghostMat = new THREE.LineBasicMaterial({
      color: "#2dd4bf",
      transparent: true,
      opacity: 0.28,
    })
    const shaftMat = new THREE.LineBasicMaterial({ color: "#fbbf24" })
    const tickMat = new THREE.LineBasicMaterial({
      color: "#64748b",
      transparent: true,
      opacity: 0.4,
    })
    const axisMat = new THREE.LineBasicMaterial({
      color: "#334155",
      transparent: true,
      opacity: 0.5,
    })

    const curveLine = new THREE.Line(curveGeo, curveMat)
    const ghostLine = new THREE.Line(ghostGeo, ghostMat)
    const shaftLines = new THREE.LineSegments(shaftGeo, shaftMat)
    const tickLines = new THREE.LineSegments(tickGeo, tickMat)
    const axisLine = new THREE.Line(axisGeo, axisMat)
    for (const obj of [curveLine, ghostLine, shaftLines]) obj.frustumCulled = false

    return {
      beadGeo,
      beadMat,
      headGeo,
      headMat,
      curveLine,
      ghostLine,
      shaftLines,
      tickLines,
      axisLine,
      all: [
        beadGeo,
        beadMat,
        headGeo,
        headMat,
        curveGeo,
        ghostGeo,
        shaftGeo,
        tickGeo,
        axisGeo,
        curveMat,
        ghostMat,
        shaftMat,
        tickMat,
        axisMat,
      ],
    }
  }, [])

  useEffect(() => {
    return () => {
      for (const r of assets.all) r.dispose()
    }
  }, [assets])

  function handlePick(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (e.instanceId === undefined) return
    onPick(e.instanceId * DX)
  }

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.15, 3.6], fov: 45 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 8, 16]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 2]} intensity={1.1} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#5eead4" />
      <Environment resolution={64}>
        <Lightformer intensity={1.3} position={[0, 3, -4]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.8} position={[-4, 1, 2]} scale={[3, 3, 1]} color="#2dd4bf" />
        <Lightformer intensity={0.6} position={[4, 0, 3]} scale={[3, 2, 1]} />
      </Environment>

      {/* equilibrium ticks + axis (static) */}
      <primitive object={assets.tickLines} />
      <primitive object={assets.axisLine} />

      {/* bead chain — click a bead to place P or Q */}
      <instancedMesh
        ref={beadsRef}
        args={[assets.beadGeo, assets.beadMat, N_PARTICLES]}
        frustumCulled={false}
        onPointerDown={handlePick}
      />

      {/* continuous profile through the beads */}
      <primitive object={assets.curveLine} ref={curveRef} />

      {/* ghost profile (T/8 ahead) + velocity arrows */}
      <group ref={ghostGroupRef}>
        <primitive object={assets.ghostLine} ref={ghostCurveRef} />
        <primitive object={assets.shaftLines} ref={shaftsRef} />
        <instancedMesh
          ref={headsRef}
          args={[assets.headGeo, assets.headMat, N_ARROWS]}
          frustumCulled={false}
        />
      </group>

      {/* picked particles */}
      <group ref={pRef}>
        <mesh>
          <sphereGeometry args={[0.085, 20, 20]} />
          <meshStandardMaterial
            color="#2dd4bf"
            emissive="#0d9488"
            emissiveIntensity={0.7}
            roughness={0.3}
          />
        </mesh>
        <Html position={[0, 0.16, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none text-[11px] font-bold text-teal-300">P</span>
        </Html>
      </group>
      <group ref={qRef}>
        <mesh>
          <sphereGeometry args={[0.085, 20, 20]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#7c3aed"
            emissiveIntensity={0.7}
            roughness={0.3}
          />
        </mesh>
        <Html position={[0, 0.16, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none text-[11px] font-bold text-violet-300">Q</span>
        </Html>
      </group>

      {/* tracked crest marker (downward cone above the crest) */}
      <mesh ref={crestRef} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.05, 0.12, 12]} />
        <meshBasicMaterial color="#2dd4bf" />
      </mesh>

      {/* wave direction annotation */}
      <Html position={[0, wy(0.85), 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="select-none whitespace-nowrap font-mono text-[10px] tracking-wide text-teal-400/70">
          wave velocity v →
        </span>
      </Html>

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[16, 16]}
        cellSize={S} // one grid cell = 1 metre
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={S * 4}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={12}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.35}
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
        minDistance={1.4}
        maxDistance={10}
        maxPolarAngle={Math.PI * 0.55}
      />

      <SimLoop
        runtime={runtime}
        hud={hud}
        beadsRef={beadsRef}
        curveRef={curveRef}
        ghostGroupRef={ghostGroupRef}
        ghostCurveRef={ghostCurveRef}
        shaftsRef={shaftsRef}
        headsRef={headsRef}
        pRef={pRef}
        qRef={qRef}
        crestRef={crestRef}
      />
    </Canvas>
  )
}
