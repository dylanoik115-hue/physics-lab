"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Grid, Html, Line, OrbitControls } from "@react-three/drei";
import { type Mode, type Runtime } from "./physics";

// 1 world unit = 1 m. The rig is built along +X and rotated −90° about Z for
// vertical mode, so +s is "away from the wall" horizontally and "downward"
// vertically without duplicating any geometry.
const WALL_FACE = -0.62;
const HALF = 0.06; // half the block edge
const RAIL_Y = -0.071;
const FLOOR_Y = -0.66;

const COL_X = 0.74;
const COL_BASE = -0.06;
const COL_H = 0.55;
const COL_W = 0.09;

function buildSpring(len: number): THREE.TubeGeometry {
  const lead = Math.min(0.045, len * 0.12);
  const coilLen = Math.max(len - 2 * lead, 0.02);
  const R = 0.036;
  const COILS = 13;
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)];
  const N = 150;
  for (let i = 0; i <= N; i++) {
    const fr = i / N;
    const a = fr * COILS * Math.PI * 2;
    pts.push(new THREE.Vector3(lead + fr * coilLen, Math.cos(a) * R, Math.sin(a) * R));
  }
  pts.push(new THREE.Vector3(len, 0, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 190, 0.0075, 6, false);
}

function SceneLoop({
  runtime,
  blockRef,
  springRef,
  keRef,
  peRef,
}: {
  runtime: { current: Runtime };
  blockRef: { current: THREE.Group | null };
  springRef: { current: THREE.Mesh | null };
  keRef: { current: THREE.Mesh | null };
  peRef: { current: THREE.Mesh | null };
}) {
  const lastLen = useRef(-1);
  useFrame(() => {
    const rt = runtime.current;
    const p = rt.params;
    const s = p.x0 * Math.cos(rt.theta);

    const block = blockRef.current;
    if (block) block.position.x = s;

    const spring = springRef.current;
    if (spring) {
      const len = s - HALF - WALL_FACE;
      if (Math.abs(len - lastLen.current) > 2e-4) {
        const old = spring.geometry;
        spring.geometry = buildSpring(Math.max(len, 0.03));
        old.dispose();
        lastLen.current = len;
      }
    }

    // energy column: PE stacked at the bottom, KE on top, total height fixed.
    // PE/E = (x/x₀)² exactly, so the split needs no absolute energies.
    const peF = Math.min(1, (s * s) / (p.x0 * p.x0));
    const keF = Math.max(0, 1 - peF);
    const pe = peRef.current;
    const ke = keRef.current;
    if (pe) {
      const hh = Math.max(1e-4, peF * COL_H);
      pe.scale.y = hh;
      pe.position.y = COL_BASE + hh / 2;
    }
    if (ke) {
      const hh = Math.max(1e-4, keF * COL_H);
      ke.scale.y = hh;
      ke.position.y = COL_BASE + peF * COL_H + hh / 2;
    }
  });
  return null;
}

function Tick({ x, color, label }: { x: number; color: string; label?: string }) {
  const pts: [number, number, number][] = [
    [x, -0.085, 0],
    [x, -0.155, 0],
  ];
  return (
    <group>
      <Line points={pts} color={color} lineWidth={1.4} transparent opacity={0.8} />
      {label && (
        <Html position={[x, -0.21, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="select-none whitespace-nowrap text-[10px] font-medium text-slate-400">
            {label}
          </span>
        </Html>
      )}
    </group>
  );
}

export default function EnergyScene({
  runtime,
  mode,
  x0,
}: {
  runtime: { current: Runtime };
  mode: Mode;
  x0: number;
}) {
  const blockRef = useRef<THREE.Group | null>(null);
  const springRef = useRef<THREE.Mesh | null>(null);
  const keRef = useRef<THREE.Mesh | null>(null);
  const peRef = useRef<THREE.Mesh | null>(null);
  const vertical = mode === "vertical";

  useEffect(() => {
    const spring = springRef.current;
    return () => {
      spring?.geometry.dispose();
    };
  }, []);

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0.55, 0.55, 1.5], fov: 45 }}>
      <color attach="background" args={["#0b0f17"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 4, 3]} intensity={1.1} />
      <directionalLight position={[-3, 1.5, -2]} intensity={0.35} color="#6ee7b7" />

      {/* oscillator rig — rotate the whole thing for the vertical spring */}
      <group rotation={[0, 0, vertical ? -Math.PI / 2 : 0]}>
        <mesh position={[WALL_FACE - 0.06, 0, 0]}>
          <boxGeometry args={[0.12, 0.52, 0.52]} />
          <meshStandardMaterial color="#1c2735" roughness={0.8} metalness={0.15} />
        </mesh>

        <mesh ref={springRef} position={[WALL_FACE, 0, 0]}>
          <meshStandardMaterial color="#9fb3c8" roughness={0.3} metalness={0.7} />
        </mesh>

        <group ref={blockRef}>
          <mesh>
            <boxGeometry args={[HALF * 2, HALF * 2, HALF * 2]} />
            <meshStandardMaterial
              color="#0f766e"
              emissive="#065f46"
              emissiveIntensity={0.35}
              roughness={0.35}
              metalness={0.3}
            />
          </mesh>
        </group>

        {!vertical && (
          <mesh position={[0.09, RAIL_Y, 0]}>
            <boxGeometry args={[1.44, 0.018, 0.24]} />
            <meshStandardMaterial color="#182231" roughness={0.85} metalness={0.2} />
          </mesh>
        )}

        <Tick x={0} color="#34d399" label="equilibrium" />
        <Tick x={x0} color="#64748b" />
        <Tick x={-x0} color="#64748b" />
      </group>

      {/* energy column — never rotates */}
      <group position={[COL_X, 0, 0]}>
        <mesh ref={peRef} position={[0, COL_BASE, 0]}>
          <boxGeometry args={[COL_W, 1, COL_W]} />
          <meshStandardMaterial color="#a78bfa" emissive="#6d28d9" emissiveIntensity={0.3} />
        </mesh>
        <mesh ref={keRef} position={[0, COL_BASE, 0]}>
          <boxGeometry args={[COL_W, 1, COL_W]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0e7490" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, COL_BASE + COL_H / 2, 0]}>
          <boxGeometry args={[COL_W * 1.14, COL_H, COL_W * 1.14]} />
          <meshBasicMaterial color="#34d399" wireframe transparent opacity={0.32} />
        </mesh>
        <Html
          position={[0, COL_BASE + COL_H + 0.07, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span className="select-none whitespace-nowrap text-[10px] font-medium text-emerald-300">
            E constant
          </span>
        </Html>
        <Html
          position={[0.13, COL_BASE + COL_H * 0.8, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span className="select-none whitespace-nowrap text-[10px] font-medium text-cyan-300">
            KE
          </span>
        </Html>
        <Html
          position={[0.13, COL_BASE + COL_H * 0.14, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span className="select-none whitespace-nowrap text-[10px] font-medium text-violet-300">
            PE
          </span>
        </Html>
      </group>

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[14, 14]}
        cellSize={0.2}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={1}
        sectionThickness={1}
        sectionColor="#243247"
        fadeDistance={9}
        fadeStrength={1.3}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.005, 0]}
        opacity={0.35}
        scale={5}
        blur={2.4}
        far={1.6}
        resolution={512}
      />

      <OrbitControls
        makeDefault
        target={[0.15, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={0.9}
        maxDistance={4.5}
        maxPolarAngle={Math.PI * 0.56}
      />

      <SceneLoop
        runtime={runtime}
        blockRef={blockRef}
        springRef={springRef}
        keRef={keRef}
        peRef={peRef}
      />
    </Canvas>
  );
}
