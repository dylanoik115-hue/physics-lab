"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { A1, F_SOURCE, LAMBDA1, V1, chainY } from "./physics";

export interface SceneParams {
  vRatio: number;
  a2Ratio: number;
  paused: boolean;
  slow: boolean;
}

export interface SceneOut {
  /** completed source cycles — identical for both probes, by physics */
  count: number;
  t: number;
}

const X_MIN = -6;
const X_MAX = 6;
const SPACING = 0.1;
const N = Math.round((X_MAX - X_MIN) / SPACING) + 1;

function Beads({
  params,
  out,
}: {
  params: RefObject<SceneParams>;
  out: RefObject<SceneOut>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const probeL = useRef<THREE.Mesh>(null);
  const probeR = useRef<THREE.Mesh>(null);
  const probeMatL = useRef<THREE.MeshStandardMaterial>(null);
  const probeMatR = useRef<THREE.MeshStandardMaterial>(null);
  const rulerR = useRef<THREE.Mesh>(null);
  const tRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const beadGeo = useMemo(() => new THREE.SphereGeometry(0.055, 12, 12), []);
  const beadMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#ffffff" }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const x = X_MIN + i * SPACING;
      c.set(x < 0 ? "#38bdf8" : "#34d399");
      mesh.setColorAt(i, c);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const p = params.current;
    if (!p.paused) tRef.current += Math.min(delta, 0.05) * (p.slow ? 0.25 : 1);
    const t = tRef.current;

    const mesh = meshRef.current;
    if (mesh) {
      for (let i = 0; i < N; i++) {
        const x = X_MIN + i * SPACING;
        dummy.position.set(x, chainY(x, t, p.vRatio, p.a2Ratio), 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Probes sit exactly one wavelength either side of the boundary, so both
    // oscillate in phase with the boundary point — ticks always simultaneous.
    const lam2 = LAMBDA1 * p.vRatio;
    const w = 2 * Math.PI * F_SOURCE;
    probeL.current?.position.set(-LAMBDA1, A1 * Math.sin(w * t), 0);
    probeR.current?.position.set(lam2, A1 * p.a2Ratio * Math.sin(w * t), 0);

    // λ2 ruler under the chain
    if (rulerR.current) {
      rulerR.current.position.set(lam2 / 2, -0.75, 0);
      rulerR.current.scale.set(lam2, 1, 1);
    }

    const cycles = F_SOURCE * t;
    const frac = cycles - Math.floor(cycles);
    const flash = frac < 0.12 ? 2.2 : 0.4;
    if (probeMatL.current) probeMatL.current.emissiveIntensity = flash;
    if (probeMatR.current) probeMatR.current.emissiveIntensity = flash;

    out.current.count = Math.floor(cycles);
    out.current.t = t;
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[beadGeo, beadMat, N]} />

      {/* left oscillation-counter probe (pink) */}
      <mesh ref={probeL}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial
          ref={probeMatL}
          color="#f472b6"
          emissive="#f472b6"
          emissiveIntensity={0.4}
        />
      </mesh>
      {/* right oscillation-counter probe (amber) */}
      <mesh ref={probeR}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial
          ref={probeMatR}
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* boundary plane at x = 0 */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.4, 1.6]} />
        <meshBasicMaterial
          color="#34d399"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* equilibrium axis */}
      <mesh>
        <boxGeometry args={[X_MAX - X_MIN, 0.012, 0.012]} />
        <meshBasicMaterial color="#334155" />
      </mesh>

      {/* λ1 ruler (fixed) */}
      <mesh position={[-LAMBDA1 / 2, -0.75, 0]}>
        <boxGeometry args={[LAMBDA1, 0.035, 0.035]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      {/* λ2 ruler (rescaled every frame) */}
      <mesh ref={rulerR}>
        <boxGeometry args={[1, 0.035, 0.035]} />
        <meshBasicMaterial color="#34d399" />
      </mesh>
    </group>
  );
}

export default function BoundaryScene({
  params,
  out,
}: {
  params: RefObject<SceneParams>;
  out: RefObject<SceneOut>;
}) {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0b0f17]">
      <Canvas camera={{ position: [0.5, 2.0, 7.5], fov: 45 }}>
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 5]} intensity={1.2} />
        <Beads params={params} out={out} />
        <OrbitControls enableDamping makeDefault />
      </Canvas>
      <div className="pointer-events-none relative -mt-8 flex justify-between px-3 text-[11px] text-slate-500">
        <span className="text-sky-400">
          medium 1 · v₁ = {V1.toFixed(1)} m/s · λ₁ = {LAMBDA1.toFixed(2)} m
        </span>
        <span className="text-emerald-400">medium 2 · v₂ = slider</span>
      </div>
    </div>
  );
}
