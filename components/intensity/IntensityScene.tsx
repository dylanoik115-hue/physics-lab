"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, Html } from "@react-three/drei";
import * as THREE from "three";
import { useRef } from "react";
import { BEAM_AREA, WaveField, intensityAt, type Geometry } from "./physics";

/** world units per metre — 20 m of range fits in ~6.6 world units */
const SCALE = 0.33;
const SRC_Y = 1.15;
/** exaggerated beam radius for visibility (physics uses BEAM_AREA, not this) */
const BEAM_VIS_R = 0.09;

function Stepper({ field }: { field: WaveField }) {
  // the single place the wave clock advances
  useFrame((_, dt) => field.step(dt));
  return null;
}

/** Expanding spherical (or hemispherical) shells. Opacity ∝ 1/r² — the real dilution law. */
function SphericalShells({ field, half }: { field: WaveField; half: boolean }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(() => {
    for (let i = 0; i < field.n; i++) {
      const mesh = meshes.current[i];
      const mat = mats.current[i];
      if (!mesh || !mat) continue;
      const rM = field.radius(i);
      if (rM < 0.12) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.scale.setScalar(rM * SCALE);
      mat.opacity = Math.min(0.5, 0.5 / (rM * rM));
    }
  });

  return (
    <group position={[0, SRC_Y, 0]} rotation={half ? [0, Math.PI / 2, 0] : [0, 0, 0]}>
      {Array.from({ length: field.n }, (_, i) => (
        <mesh
          key={i}
          visible={false}
          ref={(el) => {
            meshes.current[i] = el;
          }}
        >
          {half ? (
            <sphereGeometry args={[1, 48, 24, 0, Math.PI]} />
          ) : (
            <sphereGeometry args={[1, 48, 24]} />
          )}
          <meshBasicMaterial
            ref={(el) => {
              mats.current[i] = el;
            }}
            color="#fb7185"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Expanding rings on the water plane. Opacity ∝ 1/r — the 2-D dilution law. */
function RippleRings({ field }: { field: WaveField }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(() => {
    for (let i = 0; i < field.n; i++) {
      const mesh = meshes.current[i];
      const mat = mats.current[i];
      if (!mesh || !mat) continue;
      const rM = field.radius(i);
      if (rM < 0.12) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.scale.setScalar(rM * SCALE);
      mat.opacity = Math.min(0.55, 0.55 / rM);
    }
  });

  return (
    <group position={[0, 0.05, 0]}>
      {Array.from({ length: field.n }, (_, i) => (
        <mesh
          key={i}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}
          ref={(el) => {
            meshes.current[i] = el;
          }}
        >
          <ringGeometry args={[0.94, 1, 96]} />
          <meshBasicMaterial
            ref={(el) => {
              mats.current[i] = el;
            }}
            color="#fb7185"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Laser cylinder with travelling wavefront discs at CONSTANT opacity — no spreading. */
function BeamPulses({ field }: { field: WaveField }) {
  const discs = useRef<(THREE.Mesh | null)[]>([]);
  const len = field.maxR * SCALE;

  useFrame(() => {
    for (let i = 0; i < field.n; i++) {
      const disc = discs.current[i];
      if (!disc) continue;
      const rM = field.radius(i);
      if (rM < 0.12) {
        disc.visible = false;
        continue;
      }
      disc.visible = true;
      disc.position.x = rM * SCALE;
    }
  });

  return (
    <group position={[0, SRC_Y, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2]} position={[len / 2, 0, 0]}>
        <cylinderGeometry args={[BEAM_VIS_R, BEAM_VIS_R, len, 24, 1, true]} />
        <meshBasicMaterial
          color="#fb7185"
          transparent
          opacity={0.14}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {Array.from({ length: field.n }, (_, i) => (
        <mesh
          key={i}
          visible={false}
          rotation={[0, Math.PI / 2, 0]}
          ref={(el) => {
            discs.current[i] = el;
          }}
        >
          <circleGeometry args={[BEAM_VIS_R * 1.35, 32]} />
          <meshBasicMaterial
            color="#fb7185"
            transparent
            opacity={0.45}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

function Detector({
  geometry,
  rDet,
  detSize,
  P,
}: {
  geometry: Geometry;
  rDet: number;
  detSize: number;
  P: number;
}) {
  const onPlane = geometry === "ripple";
  const x = rDet * SCALE;
  const y = onPlane ? 0.16 : SRC_Y;
  // schematic plate size — physics uses detSize itself, not this
  const s = SCALE * (0.35 + 0.9 * Math.sqrt(detSize));
  // glow ∝ I(r)/I(1 m): the plate visibly dims as it is dragged out
  const glow = Math.min(
    1.8,
    Math.max(0.05, intensityAt(geometry, P, rDet) / intensityAt(geometry, P, 1)) * 1.8,
  );

  return (
    <group position={[x, y, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.035, onPlane ? 0.28 : s, s]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive="#fb7185"
          emissiveIntensity={glow}
          metalness={0.4}
          roughness={0.4}
        />
      </mesh>
      {/* stand for the airborne cases */}
      {!onPlane && (
        <mesh position={[0, -SRC_Y / 2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, SRC_Y, 10]} />
          <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
        </mesh>
      )}
      <Html position={[0, onPlane ? 0.34 : s / 2 + 0.18, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
          detector · r = {rDet.toFixed(1)} m
        </div>
      </Html>
    </group>
  );
}

function Source({ geometry, P }: { geometry: Geometry; P: number }) {
  const onPlane = geometry === "ripple";
  const y = onPlane ? 0.08 : SRC_Y;
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <sphereGeometry args={[0.09, 32, 32]} />
        <meshStandardMaterial
          color="#fecdd3"
          emissive="#f43f5e"
          emissiveIntensity={2.2}
          roughness={0.3}
        />
      </mesh>
      <pointLight color="#fb7185" intensity={0.5 + P * 0.25} distance={9} decay={2} />
      <Html position={[0, 0.32, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          source · P = {P.toFixed(1)} W
        </div>
      </Html>
    </group>
  );
}

export default function IntensityScene({
  field,
  geometry,
  rDet,
  detSize,
  P,
}: {
  field: WaveField;
  geometry: Geometry;
  rDet: number;
  detSize: number;
  P: number;
}) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [4.6, 3.2, 6.6], fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 13, 30]} />

      <hemisphereLight args={["#334155", "#0b0f17", 0.7]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[5, 7, 4]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={8}
        shadow-camera-top={6}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-4, 3, -3]} intensity={0.3} color="#93c5fd" />

      <Stepper field={field} />

      {geometry === "sphere" && <SphericalShells field={field} half={false} />}
      {geometry === "hemisphere" && <SphericalShells field={field} half />}
      {geometry === "ripple" && <RippleRings field={field} />}
      {geometry === "beam" && <BeamPulses field={field} />}

      {/* wall the hemisphere source sits against */}
      {geometry === "hemisphere" && (
        <mesh position={[-0.03, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[6, 3.2]} />
          <meshStandardMaterial color="#131c2c" roughness={0.9} />
        </mesh>
      )}

      {/* water surface for the ripple tank */}
      {geometry === "ripple" && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[field.maxR * SCALE, 64]} />
          <meshStandardMaterial color="#0a1a2e" roughness={0.35} metalness={0.2} />
        </mesh>
      )}

      <Source geometry={geometry} P={P} />
      <Detector geometry={geometry} rDet={rDet} detSize={detSize} P={P} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial color="#0d1220" roughness={0.95} />
      </mesh>
      <Grid
        args={[20, 20]}
        cellSize={SCALE}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={SCALE * 5}
        sectionThickness={1}
        sectionColor="#2b3a52"
        fadeDistance={18}
        fadeStrength={2.5}
        followCamera={false}
      />

      <OrbitControls
        makeDefault
        target={[2.2, 0.9, 0]}
        enablePan={false}
        minDistance={2}
        maxDistance={14}
        maxPolarAngle={Math.PI / 2 - 0.04}
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  );
}
