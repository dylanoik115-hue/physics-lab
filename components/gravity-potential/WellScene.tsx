"use client";

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { U_MAX, U_MIN, clamp, hNorm, type LiveView } from "./physics";

/** world radius of the u = U_MAX rim */
const WELL_R = 3.3;
/** world depth of one unit of φ / |φ(R)| */
const DEPTH = 1.25;

const worldR = (u: number): number => (Math.min(u, U_MAX) / U_MAX) * WELL_R;
const worldY = (u: number): number => DEPTH * hNorm(u);
const uFromWorld = (rw: number): number => clamp((rw / WELL_R) * U_MAX, U_MIN, U_MAX);

type Which = 1 | 2;

function useWellGeometry(): THREE.BufferGeometry {
  return useMemo(() => {
    const nR = 68;
    const nT = 88;
    const pos = new Float32Array((nR + 1) * (nT + 1) * 3);
    const index: number[] = [];
    let p = 0;
    for (let i = 0; i <= nR; i++) {
      // radial samples bunched near the centre, where the well curves hardest
      const u = U_MAX * Math.pow(i / nR, 1.7);
      const rw = worldR(u);
      const y = worldY(u);
      for (let j = 0; j <= nT; j++) {
        const a = (j / nT) * Math.PI * 2;
        pos[p++] = rw * Math.cos(a);
        pos[p++] = y;
        pos[p++] = rw * Math.sin(a);
      }
    }
    for (let i = 0; i < nR; i++) {
      for (let j = 0; j < nT; j++) {
        const a = i * (nT + 1) + j;
        const b = a + 1;
        const c = a + (nT + 1);
        const d = c + 1;
        index.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }, []);
}

function Well({ geometry }: { geometry: THREE.BufferGeometry }) {
  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color="#0c4a6e"
          emissive="#082f49"
          emissiveIntensity={0.55}
          transparent
          opacity={0.82}
          side={THREE.DoubleSide}
          roughness={0.42}
          metalness={0.18}
        />
      </mesh>
      <mesh geometry={geometry}>
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {/* equipotential contours at whole planet radii */}
      {[1, 2, 3, 4, 5, 6].map((u) => (
        <mesh key={u} position={[0, worldY(u), 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[worldR(u), 0.007, 6, 84]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={u === 1 ? 0.55 : 0.28} />
        </mesh>
      ))}
    </group>
  );
}

function ZeroPlane() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, WELL_R * 1.16, 72]} />
        <meshBasicMaterial
          color="#10b981"
          transparent
          opacity={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[WELL_R * 1.16, 0.008, 6, 96]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.65} />
      </mesh>
      <Html position={[-WELL_R * 1.16, 0.16, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-emerald-600/50 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
          φ = 0 · r = ∞
        </div>
      </Html>
    </group>
  );
}

function Planet({ crust }: { crust: string }) {
  return (
    <group position={[0, worldY(0) + 0.28, 0]}>
      <mesh>
        <sphereGeometry args={[worldR(1) * 0.95, 40, 32]} />
        <meshStandardMaterial color={crust} emissive={crust} emissiveIntensity={0.28} roughness={0.7} />
      </mesh>
      <pointLight color="#7dd3fc" intensity={1.1} distance={6} decay={2} />
    </group>
  );
}

function TestMass({
  live,
  which,
  color,
  label,
  labelY,
  onGrab,
}: {
  live: { current: LiveView };
  which: Which;
  color: string;
  /** short tag only — the numbers live in the fixed panel, so nothing can collide */
  label: string;
  /** height of the tag above the ball; staggered so the two tags never coincide */
  labelY: number;
  onGrab: (w: Which) => void;
}) {
  const ball = useRef<THREE.Group>(null);
  const stem = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const u = which === 1 ? live.current.u1 : live.current.u2;
    const rw = worldR(u);
    const y = worldY(u);
    if (ball.current) ball.current.position.set(rw, y + 0.085, 0);
    if (stem.current) {
      stem.current.position.set(rw, (y + 0.085) / 2, 0);
      stem.current.scale.y = Math.max(1e-3, -(y + 0.085));
    }
  });

  return (
    <group>
      {/* depth bar: its length IS |φ| at this r */}
      <mesh ref={stem}>
        <cylinderGeometry args={[0.006, 0.006, 1, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} />
      </mesh>
      <group ref={ball}>
        <mesh
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onGrab(which);
          }}
          onPointerOver={() => {
            document.body.style.cursor = "grab";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <sphereGeometry args={[0.085, 24, 20]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={1.5}
            roughness={0.3}
          />
        </mesh>
        <Html position={[0, labelY, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
          <div
            className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/88 px-1 py-0.5 font-mono text-[10px] leading-none"
            style={{ color }}
          >
            {label}
          </div>
        </Html>
        {/* leader from the tag down to the ball, so a staggered tag still reads as its own */}
        <mesh position={[0, labelY / 2, 0]}>
          <cylinderGeometry args={[0.0035, 0.0035, labelY, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.45} />
        </mesh>
      </group>
    </group>
  );
}

function DragCatcher({
  live,
  which,
  onMove,
  onRelease,
}: {
  live: { current: LiveView };
  which: Which;
  onMove: (w: Which, u: number) => void;
  onRelease: () => void;
}) {
  const plane = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const u = which === 1 ? live.current.u1 : live.current.u2;
    if (plane.current) plane.current.position.y = worldY(u) + 0.085;
  });
  return (
    <mesh
      ref={plane}
      rotation={[-Math.PI / 2, 0, 0]}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onMove(which, uFromWorld(Math.hypot(e.point.x, e.point.z)));
      }}
      onPointerUp={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onRelease();
      }}
    >
      <planeGeometry args={[60, 60]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/**
 * One row of the fixed readout panel. The two marker readouts used to float on
 * the balls and became unreadable whenever r₁ ≈ r₂; parked in a corner they
 * cannot overlap at any marker position.
 */
function ReadoutRow({
  color,
  text,
  active,
}: {
  color: string;
  text: string;
  active: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 whitespace-nowrap rounded border bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] leading-tight backdrop-blur-sm ${
        active ? "border-slate-500" : "border-slate-800"
      }`}
      style={{ color }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      {text}
    </div>
  );
}

export default function WellScene({
  live,
  crust,
  label1,
  label2,
  showWork,
  onDrag,
  onDragEnd,
}: {
  live: { current: LiveView };
  crust: string;
  label1: string;
  label2: string;
  showWork: boolean;
  onDrag: (which: Which, u: number) => void;
  onDragEnd: () => void;
}) {
  const geometry = useWellGeometry();
  const [dragging, setDragging] = useState<Which | null>(null);

  useEffect(() => {
    if (dragging === null) return;
    const up = () => {
      setDragging(null);
      document.body.style.cursor = "auto";
      onDragEnd();
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, [dragging, onDragEnd]);

  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-none absolute left-3 top-2 z-10 space-y-1">
        <ReadoutRow color="#38bdf8" text={label1} active={dragging === 1} />
        {showWork && <ReadoutRow color="#fbbf24" text={label2} active={dragging === 2} />}
      </div>
      <Canvas dpr={[1, 2]} camera={{ position: [4.1, 2.7, 4.7], fov: 45 }}>
        <color attach="background" args={["#0b0f17"]} />
        <fog attach="fog" args={["#0b0f17", 11, 24]} />

        <hemisphereLight args={["#334155", "#0b0f17", 0.75]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[4, 7, 5]} intensity={1.0} />
        <directionalLight position={[-5, 3, -4]} intensity={0.35} color="#7dd3fc" />

        <ZeroPlane />
        <Well geometry={geometry} />
        <Planet crust={crust} />

        {/* tags are staggered in height, so they stay apart even when r₁ = r₂ */}
        <TestMass
          live={live}
          which={1}
          color="#38bdf8"
          label="r₁"
          labelY={0.2}
          onGrab={setDragging}
        />
        {showWork && (
          <TestMass
            live={live}
            which={2}
            color="#fbbf24"
            label="r₂"
            labelY={0.54}
            onGrab={setDragging}
          />
        )}

        {dragging !== null && (
          <DragCatcher
            live={live}
            which={dragging}
            onMove={onDrag}
            onRelease={() => {
              setDragging(null);
              onDragEnd();
            }}
          />
        )}

        <OrbitControls
          makeDefault
          enabled={dragging === null}
          target={[0, -0.75, 0]}
          enablePan={false}
          minDistance={2.6}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 + 0.35}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>
    </div>
  );
}
