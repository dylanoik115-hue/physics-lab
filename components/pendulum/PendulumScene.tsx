"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { deg2rad, type SimEngine } from "./physics";

const PIVOT_Y = 2.4;

function Stand() {
  return (
    <group>
      <mesh position={[-0.95, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.12, 0.5]} />
        <meshStandardMaterial color="#1e293b" metalness={0.35} roughness={0.6} />
      </mesh>
      <mesh position={[-0.95, 1.29, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 2.46, 20]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[-0.375, PIVOT_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 1.15, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* pivot axle */}
      <mesh position={[0, PIVOT_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.16, 20]} />
        <meshStandardMaterial color="#f5b545" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

/**
 * Reads the engine imperatively every frame — no setState in the loop.
 * Also the single place the simulation clock advances.
 */
function Rig({ engine }: { engine: SimEngine }) {
  const main = useRef<THREE.Group>(null);
  const rod = useRef<THREE.Mesh>(null);
  const bob = useRef<THREE.Mesh>(null);
  const ghost = useRef<THREE.Group>(null);
  const ghostRod = useRef<THREE.Mesh>(null);
  const ghostBob = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    engine.step(delta);
    const L = engine.L;
    if (main.current) main.current.rotation.z = engine.theta;
    if (rod.current) {
      rod.current.scale.y = L;
      rod.current.position.y = -L / 2;
    }
    if (bob.current) {
      bob.current.position.y = -L;
      // volume ∝ m at constant density, so radius ∝ ∛m
      bob.current.scale.setScalar(0.08 * Math.cbrt(engine.mass));
    }
    if (ghost.current) {
      ghost.current.visible = engine.compare;
      ghost.current.rotation.z = engine.ghostTheta;
    }
    if (ghostRod.current) {
      ghostRod.current.scale.y = L;
      ghostRod.current.position.y = -L / 2;
    }
    if (ghostBob.current) ghostBob.current.position.y = -L;
  });

  return (
    <>
      <group ref={main} position={[0, PIVOT_Y, 0]}>
        <mesh ref={rod} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 1, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh ref={bob} castShadow>
          <sphereGeometry args={[1, 48, 48]} />
          <meshStandardMaterial color="#f5b545" metalness={0.55} roughness={0.28} />
        </mesh>
      </group>

      {/* translucent 5° twin for comparison mode */}
      <group ref={ghost} position={[0, PIVOT_Y, 0]} visible={false}>
        <mesh ref={ghostRod}>
          <cylinderGeometry args={[0.007, 0.007, 1, 8]} />
          <meshStandardMaterial
            color="#7dd3fc"
            transparent
            opacity={0.3}
            depthWrite={false}
            roughness={0.4}
          />
        </mesh>
        <mesh ref={ghostBob}>
          <sphereGeometry args={[0.06, 32, 32]} />
          <meshStandardMaterial
            color="#7dd3fc"
            transparent
            opacity={0.35}
            depthWrite={false}
            roughness={0.4}
          />
        </mesh>
      </group>
    </>
  );
}

function ArcMarker({
  L,
  theta0Deg,
  compare,
}: {
  L: number;
  theta0Deg: number;
  compare: boolean;
}) {
  const theta0 = deg2rad(theta0Deg);
  const r = L * 0.8;

  const arcPts = useMemo(() => {
    const pts: [number, number, number][] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = -theta0 + (2 * theta0 * i) / n;
      pts.push([r * Math.sin(a), -r * Math.cos(a), 0]);
    }
    return pts;
  }, [r, theta0]);

  const tick = (a: number, r0: number, r1: number): [number, number, number][] => [
    [r0 * Math.sin(a), -r0 * Math.cos(a), 0],
    [r1 * Math.sin(a), -r1 * Math.cos(a), 0],
  ];

  const labelR = r + 0.16;
  const ghostA = deg2rad(5);

  return (
    <group position={[0, PIVOT_Y, 0]}>
      {/* vertical reference */}
      <Line
        points={[
          [0, -0.1, 0],
          [0, -r, 0],
        ]}
        color="#334155"
        lineWidth={1}
        dashed
        dashSize={0.05}
        gapSize={0.04}
      />
      <Line
        points={arcPts}
        color="#fbbf24"
        transparent
        opacity={0.45}
        lineWidth={1}
        dashed
        dashSize={0.04}
        gapSize={0.03}
      />
      <Line points={tick(theta0, r - 0.06, r + 0.06)} color="#fbbf24" lineWidth={2} />
      <Line
        points={tick(-theta0, r - 0.06, r + 0.06)}
        color="#fbbf24"
        transparent
        opacity={0.4}
        lineWidth={1.5}
      />
      {compare && (
        <Line points={tick(ghostA, r - 0.05, r + 0.05)} color="#7dd3fc" lineWidth={1.5} />
      )}
      <Html
        position={[labelR * Math.sin(theta0), -labelR * Math.cos(theta0), 0]}
        center
        distanceFactor={6}
        zIndexRange={[10, 0]}
      >
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
          θ₀ = {theta0Deg}°
        </div>
      </Html>
      {compare && (
        <Html
          position={[labelR * Math.sin(ghostA), -labelR * Math.cos(ghostA) + 0.14, 0]}
          center
          distanceFactor={6}
          zIndexRange={[10, 0]}
        >
          <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
            5° twin
          </div>
        </Html>
      )}
    </group>
  );
}

export default function PendulumScene({
  engine,
  L,
  theta0Deg,
  compare,
}: {
  engine: SimEngine;
  L: number;
  theta0Deg: number;
  compare: boolean;
}) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [2.8, 2.1, 3.6], fov: 40 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 11, 24]} />

      <hemisphereLight args={["#334155", "#0b0f17", 0.7]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[4, 6, 3]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={5}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.35} color="#93c5fd" />

      <Stand />
      <Rig engine={engine} />
      <ArcMarker L={L} theta0Deg={theta0Deg} compare={compare} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
        <circleGeometry args={[10, 64]} />
        <meshStandardMaterial color="#0d1220" roughness={0.95} />
      </mesh>
      <Grid
        args={[16, 16]}
        cellSize={0.25}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={1}
        sectionThickness={1}
        sectionColor="#2b3a52"
        fadeDistance={15}
        fadeStrength={2.5}
        followCamera={false}
      />

      <OrbitControls
        makeDefault
        target={[0, 1.5, 0]}
        enablePan={false}
        minDistance={1.6}
        maxDistance={9}
        maxPolarAngle={Math.PI / 2 - 0.04}
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  );
}
