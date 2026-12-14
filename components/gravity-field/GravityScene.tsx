"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { memo, useEffect, useMemo, useRef } from "react";
import {
  SHELLS_RU,
  clamp,
  fibonacciSphere,
  fillContourGrid,
  fmtSci,
  gAt,
  gSurface,
  makeContourGrid,
  marchSquares,
  netFieldUW,
  netPhiUW,
  neutralPoint,
  phiAt,
  R_MAX_R,
  twoMassLevels,
} from "./physics";

/** Everything the render loop needs, held in a ref so slider drags never re-render the scene. */
export type SceneParams = {
  M: number;
  R: number;
  m: number;
  arrowK: number;
  M1: number;
  R1: number;
  M2: number;
  R2: number;
  d: number;
  arrowK2: number;
};

export type Mode = "single" | "two";
export type Display = "vectors" | "lines";

const UP = new THREE.Vector3(0, 1, 0);
/** Body 1 → body 2 always spans this many world units, whatever d is. */
const WORLD_D = 8;
const FIELD_COLOR = "#818cf8";
const FORCE_COLOR = "#f472b6";
const EQUIP_COLOR = "#22d3ee";
/** Azimuth in the x–z plane where the field-line-crosses-shell demo is drawn. */
const DEMO_AZ = 1.15;
/** Shells that carry a printed φ — every other one, so equal steps still read. */
const LABELLED_SHELLS = [0, 2, 4];
/** Shells that carry a right-angle marker where the highlighted field line cuts them. */
const MARKED_SHELLS = [1, 3];

const tmpDir = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();

/** Unit-length arrow centred on the origin, pointing +y. Scaled/rotated per frame. */
function useArrow(color: string, onTop = false) {
  const kit = useMemo(
    () => ({
      shaft: new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8),
      head: new THREE.ConeGeometry(0.12, 0.28, 10),
      mat: new THREE.MeshBasicMaterial({ color, depthTest: !onTop }),
    }),
    [color, onTop],
  );
  useEffect(
    () => () => {
      kit.shaft.dispose();
      kit.head.dispose();
      kit.mat.dispose();
    },
    [kit],
  );
  return kit;
}

type ArrowKit = ReturnType<typeof useArrow>;

function ArrowBody({ kit, order = 0 }: { kit: ArrowKit; order?: number }) {
  return (
    <>
      <mesh geometry={kit.shaft} material={kit.mat} position={[0, -0.14, 0]} renderOrder={order} />
      <mesh geometry={kit.head} material={kit.mat} position={[0, 0.36, 0]} renderOrder={order} />
    </>
  );
}

/* ────────────────────────── single planet ────────────────────────── */

/** Shells of inward arrows. Length ∝ g at that point, so 1/r² is the picture. */
function FieldVectors({ params }: { params: { current: SceneParams } }) {
  const kit = useArrow(FIELD_COLOR);
  const groups = useRef<(THREE.Group | null)[]>([]);

  const samples = useMemo(() => {
    const shells = [
      { r: 1.35, n: 30 },
      { r: 1.95, n: 24 },
      { r: 2.8, n: 18 },
      { r: 4.0, n: 14 },
    ];
    const out: { pos: [number, number, number]; quat: THREE.Quaternion; rU: number }[] = [];
    for (const s of shells) {
      for (const dir of fibonacciSphere(s.n)) {
        const v = new THREE.Vector3(dir[0], dir[1], dir[2]);
        out.push({
          pos: [v.x * s.r, v.y * s.r, v.z * s.r],
          quat: new THREE.Quaternion().setFromUnitVectors(UP, v.clone().negate()),
          rU: s.r,
        });
      }
    }
    return out;
  }, []);

  useFrame(() => {
    const p = params.current;
    for (let i = 0; i < samples.length; i++) {
      const grp = groups.current[i];
      if (!grp) continue;
      const g = gAt(p.M, p.R, samples[i].rU * p.R);
      const L = clamp(p.arrowK * g, 0.025, 0.7);
      const t = Math.pow(L, 0.55); // thickness only — length stays exactly ∝ g
      grp.scale.set(t, L, t);
    }
  });

  return (
    <>
      {samples.map((s, i) => (
        <group
          key={i}
          position={s.pos}
          quaternion={s.quat}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <ArrowBody kit={kit} />
        </group>
      ))}
    </>
  );
}

/** Radial field lines converging inward — spacing widens outward as the field weakens. */
function FieldLines() {
  const kit = useArrow(FIELD_COLOR);

  const lines = useMemo(() => {
    const pts: number[] = [];
    for (const d of fibonacciSphere(56)) {
      pts.push(d[0] * 1.03, d[1] * 1.03, d[2] * 1.03, d[0] * 4.7, d[1] * 4.7, d[2] * 4.7);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: FIELD_COLOR,
      transparent: true,
      opacity: 0.42,
    });
    return new THREE.LineSegments(geo, mat);
  }, []);

  useEffect(
    () => () => {
      lines.geometry.dispose();
      (lines.material as THREE.Material).dispose();
    },
    [lines],
  );

  const heads = useMemo(() => {
    const out: { pos: [number, number, number]; quat: THREE.Quaternion; s: number }[] = [];
    for (const d of fibonacciSphere(20)) {
      const v = new THREE.Vector3(d[0], d[1], d[2]);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, v.clone().negate());
      out.push({ pos: [v.x * 1.75, v.y * 1.75, v.z * 1.75], quat: q, s: 0.34 });
      out.push({ pos: [v.x * 3.3, v.y * 3.3, v.z * 3.3], quat: q, s: 0.34 });
    }
    return out;
  }, []);

  return (
    <>
      <primitive object={lines} />
      {heads.map((h, i) => (
        <group key={i} position={h.pos} quaternion={h.quat} scale={[h.s, h.s, h.s]}>
          <ArrowBody kit={kit} />
        </group>
      ))}
    </>
  );
}

/**
 * Surfaces of equal potential, drawn at EQUAL STEPS OF φ.
 * The radii come from inverting φ = −GM/r, so the shells crowd near the mass
 * and spread out far away — spacing ∝ 1/g. The ladder is scale-free (GM and R
 * cancel), so the geometry is static and only the φ labels change per frame.
 */
function EquipotentialShells({
  params,
  marker,
}: {
  params: { current: SceneParams };
  marker: { current: number };
}) {
  const kit = useArrow(FIELD_COLOR);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const live = useRef<THREE.Group>(null);
  const liveLabel = useRef<HTMLSpanElement>(null);

  const dir = useMemo(
    () => new THREE.Vector3(Math.cos(DEMO_AZ), 0, Math.sin(DEMO_AZ)),
    [],
  );

  /** The one field line singled out for the perpendicularity check. */
  const ray = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [dir.x * 1.02, 0, dir.z * 1.02, dir.x * 5.08, 0, dir.z * 5.08],
        3,
      ),
    );
    const mat = new THREE.LineBasicMaterial({ color: FIELD_COLOR, transparent: true, opacity: 0.95 });
    return new THREE.Line(geo, mat);
  }, [dir]);

  /** Right-angle corners: one arm along the field line, one along the shell. */
  const corners = useMemo(() => {
    const pts: number[] = [];
    const a = 0.14;
    for (const i of MARKED_SHELLS) {
      const P = dir.clone().multiplyScalar(SHELLS_RU[i]);
      const A = P.clone().addScaledVector(dir, a);
      const B = A.clone().setY(a);
      const C = P.clone().setY(a);
      pts.push(A.x, A.y, A.z, B.x, B.y, B.z, B.x, B.y, B.z, C.x, C.y, C.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: "#e2e8f0", transparent: true, opacity: 0.85 });
    return new THREE.LineSegments(geo, mat);
  }, [dir]);

  useEffect(
    () => () => {
      ray.geometry.dispose();
      (ray.material as THREE.Material).dispose();
      corners.geometry.dispose();
      (corners.material as THREE.Material).dispose();
    },
    [ray, corners],
  );

  /** Inward arrowheads on the highlighted line, so it is unmistakably a field line. */
  const heads = useMemo(() => {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().negate());
    return [2.0, 3.7].map((r) => ({
      pos: [dir.x * r, 0, dir.z * r] as [number, number, number],
      quat: q,
    }));
  }, [dir]);

  useFrame(() => {
    const p = params.current;
    const rU = clamp(marker.current, 0.05, R_MAX_R);

    for (let i = 0; i < SHELLS_RU.length; i++) {
      const mesh = rings.current[i];
      if (mesh) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.abs(SHELLS_RU[i] - rU) < 0.02 ? 0.95 : 0.42;
      }
      const lab = labels.current[i];
      if (lab) lab.textContent = `φ = ${fmtSci(phiAt(p.M, p.R, SHELLS_RU[i] * p.R))}`;
    }

    if (live.current) live.current.scale.setScalar(rU);
    if (liveLabel.current) {
      liveLabel.current.textContent = `this shell · φ = ${fmtSci(phiAt(p.M, p.R, rU * p.R))} J kg⁻¹`;
    }
  });

  return (
    <group position={[0, 0.004, 0]}>
      {SHELLS_RU.map((rU, i) => (
        <group key={i}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            ref={(el) => {
              rings.current[i] = el;
            }}
          >
            <ringGeometry args={[rU - 0.008, rU + 0.008, 160]} />
            <meshBasicMaterial
              color={EQUIP_COLOR}
              transparent
              opacity={0.42}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* the same shell seen edge-on, so it reads as a surface not a circle */}
          <mesh rotation={[0, -DEMO_AZ, 0]}>
            <ringGeometry args={[rU - 0.006, rU + 0.006, 160]} />
            <meshBasicMaterial
              color={EQUIP_COLOR}
              transparent
              opacity={0.13}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {LABELLED_SHELLS.map((i) => (
        <Html
          key={i}
          position={[-SHELLS_RU[i], 0, 0]}
          center
          distanceFactor={11}
          zIndexRange={[10, 0]}
        >
          <span
            className="whitespace-nowrap rounded border border-cyan-500/40 bg-slate-900/85 px-1 py-0.5 font-mono text-[9px] text-cyan-300"
            ref={(el) => {
              labels.current[i] = el;
            }}
          />
        </Html>
      ))}

      <primitive object={ray} />
      <primitive object={corners} />
      {heads.map((h, i) => (
        <group key={i} position={h.pos} quaternion={h.quat} scale={[0.32, 0.32, 0.32]}>
          <ArrowBody kit={kit} />
        </group>
      ))}
      <Html
        position={[dir.x * SHELLS_RU[1] + 0.3, 0.3, dir.z * SHELLS_RU[1]]}
        center
        distanceFactor={11}
        zIndexRange={[10, 0]}
      >
        <div className="whitespace-nowrap rounded border border-slate-600 bg-slate-900/85 px-1 py-0.5 font-mono text-[9px] text-slate-200">
          90° — field line ⟂ shell
        </div>
      </Html>

      {/* the shell the test mass is actually on, live */}
      <group ref={live} position={[0, 0.005, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.993, 1.007, 180]} />
          <meshBasicMaterial color={EQUIP_COLOR} transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1, 28, 18]} />
          <meshBasicMaterial color={EQUIP_COLOR} wireframe transparent opacity={0.07} />
        </mesh>
        <Html position={[0, 0, 1]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <span
            className="whitespace-nowrap rounded border border-cyan-400/60 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300"
            ref={liveLabel}
          />
        </Html>
      </group>
    </group>
  );
}

/** Draggable test mass + the F arrow acting on it. Position lives in refs, never in state. */
function TestMassLayer({
  params,
  marker,
  angle,
  lockR,
}: {
  params: { current: SceneParams };
  marker: { current: number };
  angle: { current: number };
  lockR: { current: boolean };
}) {
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  // drawn on top: the mass stays readable even when dragged inside the planet (g ∝ r branch)
  const kit = useArrow(FORCE_COLOR, true);
  const dragging = useRef(false);
  const grp = useRef<THREE.Group>(null);
  const arrow = useRef<THREE.Group>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stop = () => {
      if (!dragging.current) return;
      dragging.current = false;
      if (controls) controls.enabled = true;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [controls]);

  useFrame(() => {
    const p = params.current;
    const rU = marker.current;
    const a = angle.current;
    const x = Math.cos(a) * rU;
    const z = Math.sin(a) * rU;
    if (grp.current) grp.current.position.set(x, 0, z);

    if (arrow.current) {
      const gs = gSurface(p.M, p.R);
      const g = gAt(p.M, p.R, rU * p.R);
      // drawn relative to its own surface value → the arrow IS the 1/r² fall
      const L = clamp(0.8 * (g / gs), 0.05, 0.9);
      const t = Math.pow(L, 0.55);
      tmpDir.set(-x, 0, -z).normalize();
      tmpQuat.setFromUnitVectors(UP, tmpDir);
      arrow.current.quaternion.copy(tmpQuat);
      arrow.current.scale.set(t, L, t);
      arrow.current.position.set(tmpDir.x * (L / 2), 0, tmpDir.z * (L / 2));
    }

    if (label.current) {
      const g = gAt(p.M, p.R, rU * p.R);
      label.current.textContent = `m · r = ${rU.toFixed(2)} R · F = ${fmtSci(p.m * g)} N`;
    }
  });

  const grab = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    dragging.current = true;
    if (controls) controls.enabled = false;
  };

  return (
    <>
      {/* invisible catch plane: only reads pointer moves while the mass is held */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={(e) => {
          if (!dragging.current) return;
          e.stopPropagation();
          // r held fixed on request, so a drag is a genuine move along one shell
          if (!lockR.current) {
            marker.current = clamp(Math.hypot(e.point.x, e.point.z), 0.05, R_MAX_R);
          }
          angle.current = Math.atan2(e.point.z, e.point.x);
        }}
      >
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={grp}>
        <mesh onPointerDown={grab} renderOrder={6}>
          <sphereGeometry args={[0.085, 24, 18]} />
          <meshStandardMaterial
            color="#fbcfe8"
            emissive={FORCE_COLOR}
            emissiveIntensity={1.6}
            roughness={0.35}
            depthTest={false}
          />
        </mesh>
        {/* fat invisible grab volume so it is easy to catch on a phone */}
        <mesh onPointerDown={grab}>
          <sphereGeometry args={[0.3, 12, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <group ref={arrow}>
          <ArrowBody kit={kit} order={6} />
        </group>
        <Html position={[0, 0.3, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
          <span className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-pink-300" ref={label} />
        </Html>
      </group>
    </>
  );
}

function Planet({ color, emissive, name }: { color: string; emissive: string; name: string }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.45} roughness={0.85} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.004, 32, 24]} />
        <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.09} />
      </mesh>
      {[1, 2, 3, 4].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.006, r + 0.006, 128]} />
          <meshBasicMaterial color="#334155" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Html position={[0, 1.25, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          {name} · surface = 1 R
        </div>
      </Html>
    </group>
  );
}

/* ────────────────────────── two masses ────────────────────────── */

function TwoBodyField({ params }: { params: { current: SceneParams } }) {
  const kit = useArrow(FIELD_COLOR);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const b1 = useRef<THREE.Mesh>(null);
  const b2 = useRef<THREE.Mesh>(null);
  const np = useRef<THREE.Group>(null);
  const npLabel = useRef<HTMLSpanElement>(null);

  const samples = useMemo(() => {
    const out: { u: number; w: number; pos: [number, number, number] }[] = [];
    const rows: { w: number; n: number }[] = [
      { w: 0, n: 21 },
      { w: 0.085, n: 15 },
      { w: -0.085, n: 15 },
      { w: 0.19, n: 13 },
      { w: -0.19, n: 13 },
      { w: 0.33, n: 11 },
      { w: -0.33, n: 11 },
    ];
    for (const row of rows) {
      for (let i = 0; i < row.n; i++) {
        const u = 0.08 + (0.84 * i) / (row.n - 1);
        if (Math.hypot(u, row.w) < 0.075) continue;
        if (Math.hypot(1 - u, row.w) < 0.075) continue;
        out.push({
          u,
          w: row.w,
          pos: [(u - 0.5) * WORLD_D, 0, row.w * WORLD_D],
        });
      }
    }
    return out;
  }, []);

  useFrame(() => {
    const p = params.current;

    for (let i = 0; i < samples.length; i++) {
      const grp = groups.current[i];
      if (!grp) continue;
      const s = samples[i];
      const f = netFieldUW(p.M1, p.R1, p.M2, p.R2, p.d, s.u, s.w);
      const L = clamp(p.arrowK2 * f.mag, 0.014, 0.55);
      const t = Math.pow(L, 0.55);
      grp.scale.set(t, L, t);
      if (f.mag > 0) {
        tmpDir.set(f.gx, 0, f.gz).normalize();
        tmpQuat.setFromUnitVectors(UP, tmpDir);
        grp.quaternion.copy(tmpQuat);
      }
    }

    // bodies drawn with r ∝ M^⅓ (uniform density) — indicative, not to scale
    const rv1 = clamp(0.34 * Math.cbrt(p.M1 / 5.972e24), 0.06, 0.9);
    const rv2 = clamp(0.34 * Math.cbrt(p.M2 / 5.972e24), 0.05, 0.9);
    if (b1.current) b1.current.scale.setScalar(rv1);
    if (b2.current) b2.current.scale.setScalar(rv2);

    const n = neutralPoint(p.M1, p.M2, p.d, 90);
    if (np.current) np.current.position.set((n.x / p.d - 0.5) * WORLD_D, 0, 0);
    if (npLabel.current) {
      npLabel.current.textContent = `neutral point · x = ${fmtSci(n.x)} m (${(n.x / p.d).toFixed(4)} d)`;
    }
  });

  return (
    <>
      <mesh ref={b1} position={[-WORLD_D / 2, 0, 0]}>
        <sphereGeometry args={[1, 40, 28]} />
        <meshStandardMaterial color="#3f6fd8" emissive="#132a5e" emissiveIntensity={0.5} roughness={0.85} />
      </mesh>
      <mesh ref={b2} position={[WORLD_D / 2, 0, 0]}>
        <sphereGeometry args={[1, 32, 22]} />
        <meshStandardMaterial color="#9aa3b2" emissive="#2a303c" emissiveIntensity={0.5} roughness={0.9} />
      </mesh>

      {samples.map((s, i) => (
        <group
          key={i}
          position={s.pos}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <ArrowBody kit={kit} />
        </group>
      ))}

      <group ref={np}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.17, 0.21, 48]} />
          <meshBasicMaterial color="#34d399" side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.05, 16, 12]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
        <Html position={[0, 0.42, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <span
            className="whitespace-nowrap rounded border border-emerald-500/50 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300"
            ref={npLabel}
          />
        </Html>
      </group>

      <Html position={[-WORLD_D / 2, -0.75, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          M₁
        </div>
      </Html>
      <Html position={[WORLD_D / 2, -0.75, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          M₂
        </div>
      </Html>
    </>
  );
}

/**
 * Equipotentials of the two-mass field, as real contours of
 * φ = −GM₁/r₁ − GM₂/r₂ found by marching squares on a sampled grid.
 * Levels are equally spaced in φ around the value at the neutral point, so the
 * outermost loop still encloses both bodies while the rest close in around each
 * one. Two contours can never cross: one point has exactly one φ.
 */
function TwoBodyEquipotentials({ params }: { params: { current: SceneParams } }) {
  const MAX_SEG = 24000;
  const kit = useMemo(() => {
    const pos = new Float32Array(MAX_SEG * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.LineBasicMaterial({
      color: EQUIP_COLOR,
      transparent: true,
      opacity: 0.6,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    // wide enough that every drawn contour closes inside it — the shallowest
    // level can reach ~0.95 d from the heavier body, whatever the mass ratio
    const grid = makeContourGrid(-1, 2, -1, 1, 260, 176);
    return { lines, pos, grid };
  }, []);

  useEffect(
    () => () => {
      kit.lines.geometry.dispose();
      (kit.lines.material as THREE.Material).dispose();
    },
    [kit],
  );

  // rebuilt only when the masses or the separation actually change
  const sig = useRef("");

  useFrame(() => {
    const p = params.current;
    const stamp = `${p.M1}|${p.M2}|${p.d}`;
    if (stamp === sig.current) return;
    sig.current = stamp;

    const phi = (u: number, w: number) => netPhiUW(p.M1, p.R1, p.M2, p.R2, p.d, u, w);
    fillContourGrid(kit.grid, phi);
    const { levels } = twoMassLevels(p.M1, p.R1, p.M2, p.R2, p.d);

    const pos = kit.pos;
    let n = 0;
    for (const level of levels) {
      marchSquares(
        kit.grid,
        level,
        (u1, w1, u2, w2) => {
          if (n >= MAX_SEG) return;
          const o = n * 6;
          pos[o] = (u1 - 0.5) * WORLD_D;
          pos[o + 1] = 0;
          pos[o + 2] = w1 * WORLD_D;
          pos[o + 3] = (u2 - 0.5) * WORLD_D;
          pos[o + 4] = 0;
          pos[o + 5] = w2 * WORLD_D;
          n++;
        },
        phi,
      );
    }
    kit.lines.geometry.attributes.position.needsUpdate = true;
    kit.lines.geometry.setDrawRange(0, n * 2);
  });

  // sits just under the arrow layer so the vectors stay the foreground
  return <primitive object={kit.lines} position={[0, -0.05, 0]} />;
}

/* ────────────────────────── canvas ────────────────────────── */

function GravityScene({
  mode,
  display,
  equip,
  planetColor,
  planetEmissive,
  planetName,
  params,
  marker,
  angle,
  lockR,
}: {
  mode: Mode;
  display: Display;
  equip: boolean;
  planetColor: string;
  planetEmissive: string;
  planetName: string;
  params: { current: SceneParams };
  marker: { current: number };
  angle: { current: number };
  lockR: { current: boolean };
}) {
  const single = mode === "single";
  return (
    <Canvas
      key={mode}
      dpr={[1, 2]}
      camera={
        single
          ? { position: [3.6, 3.0, 6.0], fov: 42 }
          : { position: [0, 6.2, 9.4], fov: 42 }
      }
    >
      <color attach="background" args={["#0b0f17"]} />
      <hemisphereLight args={["#334155", "#0b0f17", 0.8]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 7, 4]} intensity={1.15} />
      <directionalLight position={[-5, 2, -4]} intensity={0.35} color="#93c5fd" />

      {single ? (
        <>
          <Planet color={planetColor} emissive={planetEmissive} name={planetName} />
          {display === "vectors" ? <FieldVectors params={params} /> : <FieldLines />}
          {equip && <EquipotentialShells params={params} marker={marker} />}
          <TestMassLayer params={params} marker={marker} angle={angle} lockR={lockR} />
        </>
      ) : (
        <>
          <TwoBodyField params={params} />
          {equip && <TwoBodyEquipotentials params={params} />}
        </>
      )}

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={single ? 2.4 : 4}
        maxDistance={single ? 16 : 24}
        maxPolarAngle={Math.PI - 0.1}
        minPolarAngle={0.1}
        enableDamping
        dampingFactor={0.09}
      />
    </Canvas>
  );
}

export default memo(GravityScene);
