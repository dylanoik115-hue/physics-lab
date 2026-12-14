"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

export interface SceneState {
  /** mass displacement from equilibrium, m, up positive */
  massX: number;
  /** driver displacement, m, up positive */
  driveOffset: number;
}

const SCALE = 2.2;
const MASS_EQ_Y = 1.05;
const DRIVER_Y = 2.3;
const DRIVER_HALF = 0.09;
const MASS_HALF = 0.12;
const ARM_Y = 2.72;
/** tanh soft limit (scene units) so extreme resonance stays on screen */
const SOFT_LIMIT = 0.8;

function softClamp(v: number, limit: number): number {
  return Math.tanh(v / limit) * limit;
}

function Rig({ state }: { state: SceneState }) {
  const driver = useRef<THREE.Group>(null);
  const mass = useRef<THREE.Group>(null);
  const spring = useRef<THREE.Group>(null);
  const piston = useRef<THREE.Mesh>(null);

  const springGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const coils = 9;
    const radius = 0.085;
    const segs = 240;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const ang = coils * Math.PI * 2 * u;
      pts.push(
        new THREE.Vector3(Math.cos(ang) * radius, -u, Math.sin(ang) * radius),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 360, 0.013, 8, false);
  }, []);

  useFrame(() => {
    const driverY = DRIVER_Y + state.driveOffset * SCALE;
    const massY = MASS_EQ_Y + softClamp(state.massX * SCALE, SOFT_LIMIT);
    if (driver.current) driver.current.position.y = driverY;
    if (mass.current) mass.current.position.y = massY;
    if (spring.current) {
      const top = driverY - DRIVER_HALF;
      const bottom = massY + MASS_HALF;
      spring.current.position.y = top;
      spring.current.scale.y = Math.max(top - bottom, 0.08);
    }
    if (piston.current) {
      const top = ARM_Y - 0.045;
      const bottom = driverY + DRIVER_HALF;
      const len = Math.max(top - bottom, 0.02);
      piston.current.position.y = (top + bottom) / 2;
      piston.current.scale.y = len;
    }
  });

  return (
    <group>
      {/* bench + stand */}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[2.0, 0.06, 1.2]} />
        <meshStandardMaterial color="#141c2b" roughness={0.9} metalness={0.1} />
      </mesh>
      <mesh position={[-0.85, 1.48, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 2.9, 20]} />
        <meshStandardMaterial color="#2b3850" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[-0.2, ARM_Y, 0]}>
        <boxGeometry args={[1.5, 0.09, 0.16]} />
        <meshStandardMaterial color="#2b3850" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* piston rod: the "hand" pushing the support up and down */}
      <mesh ref={piston}>
        <cylinderGeometry args={[0.028, 0.028, 1, 12]} />
        <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* driver block (oscillating support) */}
      <group ref={driver} position={[0, DRIVER_Y, 0]}>
        <mesh>
          <boxGeometry args={[0.5, 0.18, 0.34]} />
          <meshStandardMaterial
            color="#475569"
            roughness={0.35}
            metalness={0.7}
          />
        </mesh>
        <mesh position={[0, 0, 0.174]}>
          <boxGeometry args={[0.5, 0.04, 0.012]} />
          <meshStandardMaterial
            color="#fb7185"
            emissive="#fb7185"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>

      {/* spring: unit-height helix, stretched by y-scale */}
      <group ref={spring} position={[0, DRIVER_Y - DRIVER_HALF, 0]}>
        <mesh geometry={springGeo}>
          <meshStandardMaterial
            color="#94a3b8"
            roughness={0.35}
            metalness={0.8}
          />
        </mesh>
      </group>

      {/* mass */}
      <group ref={mass} position={[0, MASS_EQ_Y, 0]}>
        <mesh>
          <cylinderGeometry args={[0.16, 0.16, 0.24, 40]} />
          <meshStandardMaterial
            color="#64748b"
            roughness={0.3}
            metalness={0.75}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.163, 0.012, 10, 48]} />
          <meshStandardMaterial
            color="#fb7185"
            emissive="#fb7185"
            emissiveIntensity={0.7}
          />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.08, 10]} />
          <meshStandardMaterial
            color="#94a3b8"
            roughness={0.3}
            metalness={0.8}
          />
        </mesh>
      </group>

      {/* equilibrium ticks */}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, MASS_EQ_Y, 0]}>
          <boxGeometry args={[0.2, 0.01, 0.01]} />
          <meshBasicMaterial color="#fb7185" transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  );
}

export default function SpringMassScene({ state }: { state: SceneState }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [2.7, 2.0, 3.7], fov: 38 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 8, 16]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 3]} intensity={1.5} />
      <pointLight position={[-3, 2.5, -2]} intensity={14} color="#fb7185" />
      <Rig state={state} />
      <Grid
        position={[0, 0.002, 0]}
        args={[18, 18]}
        cellSize={0.4}
        cellThickness={0.6}
        cellColor="#1a2334"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#243049"
        fadeDistance={12}
        fadeStrength={2.5}
      />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={2.2}
        maxDistance={8}
        target={[0, 1.4, 0]}
        maxPolarAngle={Math.PI * 0.55}
      />
    </Canvas>
  );
}
