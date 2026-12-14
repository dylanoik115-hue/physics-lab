"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { memo, useEffect, useMemo, useRef } from "react";
import { alphaOf, COLORS, TWO_PI, type Sim } from "./sim";

const DISC_Y = 1.5; // top surface of the turntable
const DISC_Z = 1.5; // turntable centre, in front of the wall
const PEG_H = 0.24;
const TIP_Y = DISC_Y + PEG_H; // beam height = peg-tip height
const WALL_Z = -0.55;
const WALL_W = 3.0;
const WALL_H = 2.7;
const WALL_BOTTOM = 0.2;
const WALL_TOP = WALL_BOTTOM + WALL_H;
const LAMP_Z = 2.75;

const BEST_POS: [number, number, number] = [2.45, 3.05, 5.4];
const BEST_TARGET: [number, number, number] = [0, 1.45, 0.4];

function CameraRig({ token }: { token: number }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as {
    target: THREE.Vector3;
    update: () => void;
  } | null;
  useEffect(() => {
    camera.position.set(...BEST_POS);
    if (controls) {
      controls.target.set(...BEST_TARGET);
      controls.update();
    }
  }, [token, camera, controls]);
  return null;
}

function Turntable({ sim }: { sim: Sim }) {
  const spin = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = spin.current;
    if (!g) return;
    g.rotation.y = alphaOf(sim);
    const r = sim.params.x0;
    g.scale.set(r, 1, r); // uniform in the disc plane, so rim marks stay round
  });
  const marks = useMemo(() => Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4), []);
  return (
    <group position={[0, 0, DISC_Z]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.5, 0.62, 0.06, 40]} />
        <meshStandardMaterial color="#1b2434" roughness={0.9} />
      </mesh>
      <mesh position={[0, (DISC_Y - 0.11) / 2 + 0.06, 0]}>
        <cylinderGeometry args={[0.07, 0.09, DISC_Y - 0.11, 20]} />
        <meshStandardMaterial color="#232f44" roughness={0.8} />
      </mesh>
      <group ref={spin} position={[0, DISC_Y - 0.03, 0]}>
        <mesh>
          <cylinderGeometry args={[1, 1, 0.06, 72]} />
          <meshStandardMaterial color="#28354d" metalness={0.25} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.031, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.93, 1, 72]} />
          <meshBasicMaterial color="#3d4f6e" side={THREE.DoubleSide} />
        </mesh>
        {marks.map((a) => (
          <mesh key={a} position={[Math.sin(a) * 0.82, 0.034, Math.cos(a) * 0.82]}>
            <cylinderGeometry args={[0.03, 0.03, 0.012, 12]} />
            <meshBasicMaterial color="#46587a" />
          </mesh>
        ))}
        {/* rotating radius spoke — the 3D twin of the x-phasor */}
        <mesh position={[0, 0.036, 0.5]}>
          <boxGeometry args={[0.022, 0.01, 1]} />
          <meshBasicMaterial color={COLORS.x} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
          <meshStandardMaterial color="#111827" emissive={COLORS.accent} emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** Peg, glowing tip, dashed projection ray, shadow dot on the wall, and the circular tip path. */
function ProjectionRig({ sim }: { sim: Sim }) {
  const peg = useRef<THREE.Mesh>(null);
  const tip = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const path = useRef<THREE.Mesh>(null);

  const rayLine = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineDashedMaterial({
      color: COLORS.x,
      dashSize: 0.07,
      gapSize: 0.05,
      transparent: true,
      opacity: 0.85,
    });
    return new THREE.Line(geo, mat);
  }, []);
  useEffect(
    () => () => {
      rayLine.geometry.dispose();
      (rayLine.material as THREE.Material).dispose();
    },
    [rayLine],
  );

  useFrame(() => {
    const al = alphaOf(sim);
    const r = sim.params.x0;
    const px = r * Math.sin(al);
    const pz = DISC_Z + r * Math.cos(al);
    peg.current?.position.set(px, DISC_Y + PEG_H / 2, pz);
    tip.current?.position.set(px, TIP_Y, pz);
    dot.current?.position.set(px, TIP_Y, WALL_Z + 0.015);
    path.current?.scale.set(r, r, 1);
    const pos = rayLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    pos.setXYZ(0, px, TIP_Y, pz);
    pos.setXYZ(1, px, TIP_Y, WALL_Z + 0.02);
    pos.needsUpdate = true;
    rayLine.computeLineDistances();
  });

  return (
    <group>
      <mesh ref={peg}>
        <cylinderGeometry args={[0.03, 0.03, PEG_H, 16]} />
        <meshStandardMaterial color="#c4b5fd" roughness={0.4} />
      </mesh>
      <mesh ref={tip}>
        <sphereGeometry args={[0.05, 20, 20]} />
        <meshStandardMaterial color="#000000" emissive={COLORS.x} emissiveIntensity={2.2} />
      </mesh>
      <mesh ref={dot}>
        <sphereGeometry args={[0.045, 20, 20]} />
        <meshBasicMaterial color={COLORS.x} />
      </mesh>
      {/* circular path traced by the peg tip */}
      <mesh ref={path} position={[0, TIP_Y, DISC_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.994, 1.006, 96]} />
        <meshBasicMaterial color="#584a8f" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      <primitive object={rayLine} />
    </group>
  );
}

/** Parallel "light beam" slab from the lamp to the wall at peg-tip height. */
function Beam({ sim }: { sim: Sim }) {
  const beam = useRef<THREE.Mesh>(null);
  const lamp = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const w = 2 * sim.params.x0 + 0.3;
    beam.current?.scale.set(w, 1, 1);
    lamp.current?.scale.set(w + 0.1, 1, 1);
  });
  const len = LAMP_Z - WALL_Z;
  return (
    <group>
      <mesh ref={beam} position={[0, TIP_Y, (LAMP_Z + WALL_Z) / 2]}>
        <boxGeometry args={[1, 0.16, len]} />
        <meshBasicMaterial color="#b7a8ff" transparent opacity={0.055} depthWrite={false} />
      </mesh>
      <mesh ref={lamp} position={[0, TIP_Y, LAMP_Z + 0.08]}>
        <boxGeometry args={[1, 0.24, 0.14]} />
        <meshStandardMaterial color="#111827" emissive="#6d28d9" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

const TEX_W = 768;
const TEX_H = 692;
const uOf = (x: number) => ((x + WALL_W / 2) / WALL_W) * TEX_W;
const vOf = (y: number) => ((WALL_TOP - y) / WALL_H) * TEX_H;
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

function paintWall(ctx: CanvasRenderingContext2D, sim: Sim): void {
  const { omega, x0 } = sim.params;
  const al = alphaOf(sim);
  const x = x0 * Math.sin(al);
  const t = sim.t;
  // chart-recorder paper speed: ~1.2 periods visible on the strip
  const speed = Math.min(1.2, Math.max(0.15, 0.21 * omega));
  const axisV = vOf(TIP_Y);
  const pxPerM = TEX_H / WALL_H;

  ctx.fillStyle = "#0e1524";
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  ctx.fillStyle = "#64748b";
  ctx.font = `20px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText("SCREEN — shadow displacement x(t)", 18, 32);
  ctx.textAlign = "right";
  ctx.fillText(`x₀ = ${x0.toFixed(2)} m`, TEX_W - 18, 32);

  // vertical guides through the strip: equilibrium and ±x0 (extremes)
  for (const [gx, col] of [
    [0, "rgba(148,163,184,0.35)"],
    [x0, "rgba(139,92,246,0.35)"],
    [-x0, "rgba(139,92,246,0.35)"],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(uOf(gx), axisV + 8);
    ctx.lineTo(uOf(gx), TEX_H - 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // horizontal quarter-period marks down the strip (paper carries time downward)
  const T = TWO_PI / omega;
  for (let k = 1; ; k++) {
    const y = TIP_Y - k * (T / 4) * speed;
    if (y < WALL_BOTTOM + 0.06) break;
    const vy = vOf(y);
    const isPeriod = k % 4 === 0;
    ctx.strokeStyle = isPeriod ? "rgba(148,163,184,0.30)" : "rgba(148,163,184,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(uOf(-1.4), vy);
    ctx.lineTo(uOf(1.4), vy);
    ctx.stroke();
    if (isPeriod) {
      ctx.fillStyle = "#64748b";
      ctx.font = `17px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(`t−${k / 4}T`, TEX_W - 16, vy - 5);
    }
  }

  // displacement axis with ticks at −x0, 0, +x0
  ctx.strokeStyle = "#4b5c78";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(uOf(-1.35), axisV);
  ctx.lineTo(uOf(1.35), axisV);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(uOf(1.35) - 14, axisV - 8);
  ctx.lineTo(uOf(1.35), axisV);
  ctx.lineTo(uOf(1.35) - 14, axisV + 8);
  ctx.stroke();
  ctx.fillStyle = "#94a3b8";
  ctx.font = `22px ${MONO}`;
  ctx.textAlign = "center";
  ctx.fillText("x", uOf(1.35) - 4, axisV - 18);
  const ticks: Array<[number, string]> = [
    [-x0, "−x₀"],
    [0, "0"],
    [x0, "+x₀"],
  ];
  for (const [tx, lbl] of ticks) {
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(uOf(tx), axisV - 8);
    ctx.lineTo(uOf(tx), axisV + 8);
    ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `600 24px ${MONO}`;
    ctx.fillText(lbl, uOf(tx), axisV - 18);
  }
  ctx.font = `17px ${MONO}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText("equilibrium", uOf(0), TEX_H - 22);

  // the trace: shadow writes x(t) while the paper scrolls down
  ctx.strokeStyle = COLORS.x;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  let started = false;
  sim.buffer.forEach((ti, alphaI) => {
    const vy = axisV + (t - ti) * speed * pxPerM;
    if (vy > TEX_H - 10) return;
    const ux = uOf(x0 * Math.sin(alphaI));
    if (!started) {
      ctx.moveTo(ux, vy);
      started = true;
    } else {
      ctx.lineTo(ux, vy);
    }
  });
  ctx.stroke();

  // age fade toward the bottom of the strip
  const g = ctx.createLinearGradient(0, axisV, 0, TEX_H);
  g.addColorStop(0, "rgba(14,21,36,0)");
  g.addColorStop(1, "rgba(14,21,36,0.88)");
  ctx.fillStyle = g;
  ctx.fillRect(0, axisV + 2, TEX_W, TEX_H - axisV - 2);

  // the pen: shadow dot on the axis
  ctx.shadowColor = COLORS.x;
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#c4b5fd";
  ctx.beginPath();
  ctx.arc(uOf(x), axisV, 8, 0, TWO_PI);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function WallScreen({ sim }: { sim: Sim }) {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = TEX_W;
    c.height = TEX_H;
    return c;
  }, []);
  const texture = useMemo(() => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [canvas]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    paintWall(ctx, sim);
    texture.needsUpdate = true;
  });
  return (
    <group position={[0, WALL_BOTTOM + WALL_H / 2, WALL_Z]}>
      <mesh>
        <planeGeometry args={[WALL_W, WALL_H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.035]}>
        <boxGeometry args={[WALL_W + 0.14, WALL_H + 0.14, 0.05]} />
        <meshStandardMaterial color="#1b2436" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Scene3D({ sim, resetToken }: { sim: Sim; resetToken: number }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: BEST_POS, fov: 42 }}>
      <color attach="background" args={["#0b0f17"]} />
      <fog attach="fog" args={["#0b0f17", 13, 26]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 7, 5]} intensity={1.15} />
      <pointLight position={[0, TIP_Y, LAMP_Z + 0.4]} color="#8b5cf6" intensity={2.5} distance={7} />
      <Grid
        position={[0, 0, 0.5]}
        args={[16, 16]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#16213a"
        sectionSize={2.5}
        sectionThickness={1}
        sectionColor="#233355"
        fadeDistance={18}
        fadeStrength={2.5}
        infiniteGrid
      />
      <Turntable sim={sim} />
      <ProjectionRig sim={sim} />
      <Beam sim={sim} />
      <WallScreen sim={sim} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2.2}
        maxDistance={13}
        maxPolarAngle={Math.PI * 0.495}
      />
      <CameraRig token={resetToken} />
    </Canvas>
  );
}

export default memo(Scene3D);
