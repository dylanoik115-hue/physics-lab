"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Grid, Html, OrbitControls } from "@react-three/drei";
import {
  C,
  DX_BEAD,
  L,
  N_BEADS,
  T_END,
  pulseY,
  resultantY,
  type PulseRuntime,
} from "./physics";

export interface PulseHud {
  update: (rt: PulseRuntime) => void;
}

// World layout: string along x, centred on the origin.
const SX = 0.45; // world units per metre along the string
const SY = 1.2; // world units per metre of DISPLACEMENT (exaggerated to be visible)
const CURVE_PTS = 320;
const BEAD_R = 0.035;
const FLOOR_Y = -1.6;

const wx = (x: number) => (x - L / 2) * SX;
const wy = (y: number) => y * SY;

const dummy = new THREE.Object3D();

interface LoopProps {
  runtime: RefObject<PulseRuntime>;
  hud: RefObject<PulseHud>;
  beadsRef: RefObject<THREE.InstancedMesh | null>;
  resRef: RefObject<THREE.Line | null>;
  aRef: RefObject<THREE.Line | null>;
  bRef: RefObject<THREE.Line | null>;
  compGroupRef: RefObject<THREE.Group | null>;
}

/**
 * Single driver. Advances t, then writes every curve from the SAME two
 * component functions — the bold curve is literally the sum of the two faint
 * ones, sampled at identical x. No React state is touched per frame.
 */
function SimLoop({
  runtime,
  hud,
  beadsRef,
  resRef,
  aRef,
  bRef,
  compGroupRef,
}: LoopProps) {
  useFrame((_, delta) => {
    const rt = runtime.current;
    if (rt.playing) {
      const dt = Math.min(delta, 0.05) * (rt.slow ? 0.25 : 1);
      rt.t += dt;
      if (rt.t > T_END) rt.t -= T_END; // loop the crossing
    }
    const t = rt.t;

    const g = compGroupRef.current;
    if (g) g.visible = rt.showComponents;

    const writeCurve = (
      line: THREE.Line | null,
      f: (x: number) => number,
    ) => {
      if (!line) return;
      const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i <= CURVE_PTS; i++) {
        const x = (i / CURVE_PTS) * L;
        pos.setXYZ(i, wx(x), wy(f(x)), 0);
      }
      pos.needsUpdate = true;
    };

    writeCurve(resRef.current, (x) => resultantY(rt.a, rt.b, x, t));
    if (rt.showComponents) {
      writeCurve(aRef.current, (x) => pulseY(rt.a, x, t));
      writeCurve(bRef.current, (x) => pulseY(rt.b, x, t));
    }

    // beads ride the RESULTANT — this is what the string actually does
    const beads = beadsRef.current;
    if (beads) {
      for (let i = 0; i < N_BEADS; i++) {
        const x = i * DX_BEAD;
        dummy.position.set(wx(x), wy(resultantY(rt.a, rt.b, x, t)), 0);
        dummy.updateMatrix();
        beads.setMatrixAt(i, dummy.matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
    }

    hud.current.update(rt);
  });
  return null;
}

export default function PulseScene({
  runtime,
  hud,
}: {
  runtime: RefObject<PulseRuntime>;
  hud: RefObject<PulseHud>;
}) {
  const beadsRef = useRef<THREE.InstancedMesh | null>(null);
  const resRef = useRef<THREE.Line | null>(null);
  const aRef = useRef<THREE.Line | null>(null);
  const bRef = useRef<THREE.Line | null>(null);
  const compGroupRef = useRef<THREE.Group | null>(null);

  const assets = useMemo(() => {
    const mkCurve = (color: string, width: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array((CURVE_PTS + 1) * 3), 3),
      );
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
        linewidth: width,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      return { geo, mat, line };
    };

    const res = mkCurve("#e879f9", 2, 1);
    const ca = mkCurve("#38bdf8", 1, 0.4);
    const cb = mkCurve("#fbbf24", 1, 0.4);

    const beadGeo = new THREE.SphereGeometry(BEAD_R, 12, 12);
    const beadMat = new THREE.MeshStandardMaterial({
      color: "#f0abfc",
      emissive: "#701a75",
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.25,
    });

    // equilibrium line: every bead's rest position — beads never leave their tick in x
    const axisGeo = new THREE.BufferGeometry();
    axisGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([wx(0), 0, 0, wx(L), 0, 0]), 3),
    );
    const axisMat = new THREE.LineBasicMaterial({
      color: "#475569",
      transparent: true,
      opacity: 0.6,
    });
    const axisLine = new THREE.Line(axisGeo, axisMat);

    // marker at the crossing point x = 5 m
    const crossGeo = new THREE.BufferGeometry();
    crossGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([wx(L / 2), -0.14, 0, wx(L / 2), 0.14, 0]),
        3,
      ),
    );
    const crossMat = new THREE.LineBasicMaterial({
      color: "#e879f9",
      transparent: true,
      opacity: 0.45,
    });
    const crossLine = new THREE.Line(crossGeo, crossMat);

    return {
      res,
      ca,
      cb,
      beadGeo,
      beadMat,
      axisLine,
      crossLine,
      all: [
        res.geo,
        res.mat,
        ca.geo,
        ca.mat,
        cb.geo,
        cb.mat,
        beadGeo,
        beadMat,
        axisGeo,
        axisMat,
        crossGeo,
        crossMat,
      ],
    };
  }, []);

  useEffect(() => () => assets.all.forEach((r) => r.dispose()), [assets]);

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.5, 4.3], fov: 45 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 9, 18]} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 2]} intensity={1.05} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#e879f9" />

      <primitive object={assets.axisLine} />
      <primitive object={assets.crossLine} />

      {/* faint components — each pulse on its own, as if the other were absent */}
      <group ref={compGroupRef}>
        <primitive object={assets.ca.line} ref={aRef} />
        <primitive object={assets.cb.line} ref={bRef} />
      </group>

      {/* bold resultant = algebraic sum */}
      <primitive object={assets.res.line} ref={resRef} />

      <instancedMesh
        ref={beadsRef}
        args={[assets.beadGeo, assets.beadMat, N_BEADS]}
        frustumCulled={false}
      />

      <Html
        position={[wx(L / 2), -0.28, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-fuchsia-400/70">
          x = {L / 2} m
        </span>
      </Html>
      <Html
        position={[wx(0.6), 0.95, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-sky-400/70">
          pulse 1 → {C} m s⁻¹
        </span>
      </Html>
      <Html
        position={[wx(L - 0.6), 0.95, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="select-none whitespace-nowrap font-mono text-[10px] text-amber-400/70">
          ← pulse 2 {C} m s⁻¹
        </span>
      </Html>

      <Grid
        position={[0, FLOOR_Y, 0]}
        args={[18, 18]}
        cellSize={SX}
        cellThickness={0.6}
        cellColor="#1a2434"
        sectionSize={SX * 5}
        sectionThickness={1}
        sectionColor="#2a2140"
        fadeDistance={14}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.3}
        scale={10}
        blur={2.4}
        far={2.4}
        resolution={512}
      />

      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        enableDamping
        enablePan={false}
        minDistance={1.6}
        maxDistance={11}
        maxPolarAngle={Math.PI * 0.55}
      />

      <SimLoop
        runtime={runtime}
        hud={hud}
        beadsRef={beadsRef}
        resRef={resRef}
        aRef={aRef}
        bRef={bRef}
        compGroupRef={compGroupRef}
      />
    </Canvas>
  );
}
