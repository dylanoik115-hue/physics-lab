"use client"

import { useEffect, useMemo, useRef, type ReactNode } from "react"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { Html, OrbitControls } from "@react-three/drei"
import { OrbitSim, R_DECAY_START, R_EARTH, R_GEO, TRACK_N, orbitalSpeed } from "./physics"
import { fmtAuto, fmtSci } from "./ui"

/** world units per metre — Earth radius = 1 world unit */
const S = 1 / R_EARTH
const TRACK_R = 1.02
const RING_N = 192

const YP = new THREE.Vector3(0, 1, 0)
const TMP = new THREE.Vector3()

function Stepper({ sim }: { sim: OrbitSim }) {
  useFrame((_, dt) => sim.step(dt))
  return null
}

/** Earth-fixed group: everything inside it spins with the planet. */
function Earth({ sim, children }: { sim: OrbitSim; children?: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    if (g.current) g.current.rotation.y = sim.theta
  })

  const meridians = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 6)
  const lats = [-60, -30, 30, 60]

  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial color="#12314f" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* equator — the plane a geostationary orbit must lie in */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.004, 0.008, 8, 160]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>

      {meridians.map((a, i) => (
        <mesh key={`m${i}`} rotation={[0, a, 0]}>
          <torusGeometry args={[1.002, 0.0022, 6, 120]} />
          <meshBasicMaterial color="#2c4a6b" />
        </mesh>
      ))}
      {lats.map((d) => {
        const p = (d * Math.PI) / 180
        return (
          <mesh key={`l${d}`} rotation={[Math.PI / 2, 0, 0]} position={[0, Math.sin(p) * 1.003, 0]}>
            <torusGeometry args={[Math.cos(p) * 1.003, 0.0022, 6, 120]} />
            <meshBasicMaterial color="#2c4a6b" />
          </mesh>
        )
      })}

      {/* spin axis */}
      <mesh>
        <cylinderGeometry args={[0.006, 0.006, 2.5, 8]} />
        <meshBasicMaterial color="#475569" />
      </mesh>

      {/* the spot on the ground a geostationary satellite must stay above */}
      <mesh position={[1.06, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.035, 0.13, 12]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.4} />
      </mesh>

      {children}
    </group>
  )
}

/** The ground track, drawn in the Earth-fixed frame so it stays put on the map. */
function GroundTrack({ sim }: { sim: OrbitSim }) {
  const line = useMemo(() => {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRACK_N * 3), 3))
    geom.setDrawRange(0, 0)
    const l = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: "#22d3ee" }))
    l.frustumCulled = false
    return l
  }, [])

  const dot = useRef<THREE.Mesh>(null)

  useEffect(
    () => () => {
      line.geometry.dispose()
      ;(line.material as THREE.Material).dispose()
    },
    [line],
  )

  useFrame(() => {
    const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    const n = sim.trackCount
    for (let i = 0; i < n * 3; i++) arr[i] = sim.track[i] * TRACK_R
    line.geometry.setDrawRange(0, n)
    attr.needsUpdate = true

    if (dot.current) {
      const u = sim.subPointVector()
      dot.current.position.set(u[0] * TRACK_R, u[1] * TRACK_R, u[2] * TRACK_R)
    }
  })

  return (
    <group>
      <primitive object={line} />
      <mesh ref={dot}>
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshBasicMaterial color="#67e8f9" />
      </mesh>
    </group>
  )
}

/** Circle of the current orbit — radius and tilt read straight off the sim. */
function OrbitRing({ sim }: { sim: OrbitSim }) {
  const line = useMemo(() => {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array((RING_N + 1) * 3), 3))
    const l = new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.75 }),
    )
    l.frustumCulled = false
    return l
  }, [])
  const last = useRef({ r: -1, inc: -1 })

  useEffect(
    () => () => {
      line.geometry.dispose()
      ;(line.material as THREE.Material).dispose()
    },
    [line],
  )

  useFrame(() => {
    if (last.current.r === sim.r && last.current.inc === sim.inc) return
    last.current = { r: sim.r, inc: sim.inc }
    const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute
    const si = Math.sin(sim.inc)
    const ci = Math.cos(sim.inc)
    const rw = sim.r * S
    for (let i = 0; i <= RING_N; i++) {
      const a = (i / RING_N) * Math.PI * 2
      attr.setXYZ(i, rw * Math.cos(a), rw * Math.sin(a) * si, -rw * Math.sin(a) * ci)
    }
    attr.needsUpdate = true
  })

  return <primitive object={line} />
}

/** Faint marker of the geostationary radius, for scale. */
function GeoRing() {
  const line = useMemo(() => {
    const pts = new Float32Array((RING_N + 1) * 3)
    const rw = R_GEO * S
    for (let i = 0; i <= RING_N; i++) {
      const a = (i / RING_N) * Math.PI * 2
      pts[i * 3] = rw * Math.cos(a)
      pts[i * 3 + 1] = 0
      pts[i * 3 + 2] = -rw * Math.sin(a)
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(pts, 3))
    return new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: "#a78bfa", transparent: true, opacity: 0.35 }),
    )
  }, [])

  useEffect(
    () => () => {
      line.geometry.dispose()
      ;(line.material as THREE.Material).dispose()
    },
    [line],
  )

  return <primitive object={line} />
}

function Satellite({
  sim,
  r,
  showAstronaut,
}: {
  sim: OrbitSim
  r: number
  showAstronaut: boolean
}) {
  const g = useRef<THREE.Group>(null)
  const arrow = useRef<THREE.Group>(null)
  const dirBuf = useRef<[number, number, number]>([0, 0, 0])

  useFrame(() => {
    const p = sim.satPosition()
    if (g.current) g.current.position.set(p[0] * S, p[1] * S, p[2] * S)
    if (arrow.current) {
      const v = sim.satVelocityDir(dirBuf.current)
      TMP.set(v[0], v[1], v[2]).normalize()
      arrow.current.quaternion.setFromUnitVectors(YP, TMP)
    }
  })

  return (
    <group ref={g}>
      <mesh>
        <boxGeometry args={[0.13, 0.13, 0.13]} />
        <meshStandardMaterial color="#cbd5e1" emissive="#22d3ee" emissiveIntensity={0.45} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.19]}>
        <boxGeometry args={[0.1, 0.012, 0.22]} />
        <meshStandardMaterial color="#0e7490" emissive="#0891b2" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0, -0.19]}>
        <boxGeometry args={[0.1, 0.012, 0.22]} />
        <meshStandardMaterial color="#0e7490" emissive="#0891b2" emissiveIntensity={0.5} />
      </mesh>

      {showAstronaut && (
        <group>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.7} />
          </mesh>
          <Html position={[0, 0.2, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded border border-amber-500/50 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
              N = 0 · free fall
            </div>
          </Html>
        </group>
      )}

      {/* velocity direction — flips when the orbit is reversed */}
      <group ref={arrow}>
        <mesh position={[0, 0.24, 0]}>
          <coneGeometry args={[0.045, 0.13, 12]} />
          <meshBasicMaterial color="#f0abfc" />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.14, 8]} />
          <meshBasicMaterial color="#f0abfc" />
        </mesh>
      </group>

      <Html position={[0, -0.24, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
          r = {fmtSci(r)} m · v = {fmtAuto(orbitalSpeed(r), 4)} m/s
        </div>
      </Html>
    </group>
  )
}

/** Second satellite in low orbit — visibly laps the outer one (T ∝ r³ᐟ²). */
function RaceSatellite({ sim }: { sim: OrbitSim }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    if (!g.current) return
    const rw = sim.raceR * S
    g.current.position.set(rw * Math.cos(sim.phiRace), 0, -rw * Math.sin(sim.phiRace))
  })

  const rw = sim.raceR * S
  const pts = useMemo(() => {
    const arr = new Float32Array((RING_N + 1) * 3)
    for (let i = 0; i <= RING_N; i++) {
      const a = (i / RING_N) * Math.PI * 2
      arr[i * 3] = rw * Math.cos(a)
      arr[i * 3 + 2] = -rw * Math.sin(a)
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(arr, 3))
    return new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0.5 }),
    )
  }, [rw])

  useEffect(
    () => () => {
      pts.geometry.dispose()
      ;(pts.material as THREE.Material).dispose()
    },
    [pts],
  )

  return (
    <group>
      <primitive object={pts} />
      <group ref={g}>
        <mesh>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.1} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * The satellite being dragged down. Ghost ring = where it started, solid ring =
 * where it is now, and the radial tick between them is the altitude it has lost.
 */
function DecaySatellite({ sim }: { sim: OrbitSim }) {
  const g = useRef<THREE.Group>(null)
  const lastR = useRef(-1)

  const ghost = useMemo(() => {
    const arr = new Float32Array((RING_N + 1) * 3)
    const rw = R_DECAY_START * S
    for (let i = 0; i <= RING_N; i++) {
      const a = (i / RING_N) * Math.PI * 2
      arr[i * 3] = rw * Math.cos(a)
      arr[i * 3 + 2] = -rw * Math.sin(a)
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(arr, 3))
    return new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.28 }),
    )
  }, [])

  const ring = useMemo(() => {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array((RING_N + 1) * 3), 3))
    const l = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: "#fb923c" }))
    l.frustumCulled = false
    return l
  }, [])

  const gap = useMemo(() => {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3))
    const l = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: "#fed7aa" }))
    l.frustumCulled = false
    return l
  }, [])

  useEffect(
    () => () => {
      for (const o of [ghost, ring, gap]) {
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
      }
    },
    [ghost, ring, gap],
  )

  useFrame(() => {
    const rw = sim.rDecay * S
    const c = Math.cos(sim.phiDecay)
    const s = Math.sin(sim.phiDecay)

    if (g.current) g.current.position.set(rw * c, 0, -rw * s)

    if (Math.abs(sim.rDecay - lastR.current) > 200) {
      lastR.current = sim.rDecay
      const attr = ring.geometry.getAttribute("position") as THREE.BufferAttribute
      for (let i = 0; i <= RING_N; i++) {
        const a = (i / RING_N) * Math.PI * 2
        attr.setXYZ(i, rw * Math.cos(a), 0, -rw * Math.sin(a))
      }
      attr.needsUpdate = true
    }

    const ga = gap.geometry.getAttribute("position") as THREE.BufferAttribute
    const gw = R_DECAY_START * S
    ga.setXYZ(0, gw * c, 0, -gw * s)
    ga.setXYZ(1, rw * c, 0, -rw * s)
    ga.needsUpdate = true
  })

  return (
    <group>
      <primitive object={ghost} />
      <primitive object={ring} />
      <primitive object={gap} />
      <group ref={g}>
        <mesh>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#ffedd5" emissive="#fb923c" emissiveIntensity={1.3} />
        </mesh>
        <Html position={[0, 0.16, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded border border-orange-500/50 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-orange-300">
            drag ↘ · v ↗
          </div>
        </Html>
      </group>
    </group>
  )
}

function Stars() {
  const pts = useMemo(() => {
    const n = 420
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1
      const a = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const R = 70
      arr[i * 3] = R * s * Math.cos(a)
      arr[i * 3 + 1] = R * u
      arr[i * 3 + 2] = R * s * Math.sin(a)
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute("position", new THREE.BufferAttribute(arr, 3))
    return new THREE.Points(
      geom,
      new THREE.PointsMaterial({ color: "#cbd5e1", size: 1.4, sizeAttenuation: false }),
    )
  }, [])

  useEffect(
    () => () => {
      pts.geometry.dispose()
      ;(pts.material as THREE.Material).dispose()
    },
    [pts],
  )

  return <primitive object={pts} />
}

export default function OrbitsScene({
  sim,
  r,
  showRace,
  showAstronaut,
  showGeoRing,
  showDecay,
}: {
  sim: OrbitSim
  r: number
  showRace: boolean
  showAstronaut: boolean
  showGeoRing: boolean
  showDecay: boolean
}) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [13, 8.5, 16], fov: 42, far: 400 }}>
      <color attach="background" args={["#070a12"]} />

      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#1e293b", "#000000", 0.5]} />
      <directionalLight position={[14, 6, 8]} intensity={1.8} />
      <directionalLight position={[-10, -4, -8]} intensity={0.22} color="#60a5fa" />

      <Stepper sim={sim} />
      <Stars />

      <Earth sim={sim}>
        <GroundTrack sim={sim} />
      </Earth>

      {showGeoRing && <GeoRing />}
      <OrbitRing sim={sim} />
      <Satellite sim={sim} r={r} showAstronaut={showAstronaut} />
      {showRace && <RaceSatellite sim={sim} />}
      {showDecay && <DecaySatellite sim={sim} />}

      <Html position={[-1.5, 0.06, 0]} center distanceFactor={16} zIndexRange={[5, 0]}>
        <div className="whitespace-nowrap rounded border border-amber-500/40 bg-slate-900/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
          equator
        </div>
      </Html>

      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enablePan={false}
        minDistance={2.6}
        maxDistance={48}
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  )
}
