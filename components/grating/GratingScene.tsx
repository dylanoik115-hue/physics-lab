"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import {
  findOverlaps,
  LAMBDA_MAX,
  LAMBDA_MIN,
  maxOrder,
  orderRow,
  spectrumSpans,
  toNm,
  wavelengthToHex,
  wavelengthToRgb,
} from "./physics";

export type SceneMode = "mono" | "white" | "measure";

/** world radius of the detection arc */
const R_SCREEN = 3.15;
const BEAM_LEN = 3.0;
const AMBER = "#fbbf24";

/**
 * Angle → world direction. A group rotated about +Y by a maps local +x to
 * (cos a, 0, −sin a), so an order at θ on the +n side gets rotation-y = +θ.
 */
function dirAngle(thetaDeg: number, sign: number): number {
  return (sign * thetaDeg * Math.PI) / 180;
}

const fmtNm = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? v.toFixed(0) : v.toFixed(1));

function BeamDots({ color }: { color: string }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const t = useRef(0);
  const N = 6;

  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.05);
    for (let i = 0; i < N; i++) {
      const m = meshes.current[i];
      if (!m) continue;
      const u = (t.current * 0.5 + i / N) % 1;
      m.position.x = -BEAM_LEN + u * BEAM_LEN;
    }
  });

  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <mesh
          key={i}
          position={[-BEAM_LEN, 0, 0]}
          ref={(el) => {
            meshes.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

function IncidentBeam({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[-BEAM_LEN / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, BEAM_LEN, 16, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <BeamDots color={color} />
      {/* over the middle of the beam, not its far end: the far end projects outside
          the frame at the default camera and the text gets cut off at the left edge */}
      <Html position={[-BEAM_LEN * 0.483, 0.6, 0]} center distanceFactor={7} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded border border-slate-700 bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          collimated beam
        </div>
      </Html>
    </group>
  );
}

/** d and the ruling count are read off the fixed corner panel, not off the plate. */
function GratingPlate({ linesPerMm }: { linesPerMm: number }) {
  // schematic ruling count — density tracks linesPerMm, spacing is not to scale
  const count = Math.min(70, Math.max(9, Math.round(linesPerMm / 17)));
  const halfW = 0.62;
  const zs = useMemo(
    () => Array.from({ length: count }, (_, i) => -halfW + ((2 * halfW) / (count - 1)) * i),
    [count],
  );

  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.03, 0.92, 2 * halfW + 0.1]} />
        <meshStandardMaterial color="#111a2b" metalness={0.35} roughness={0.55} />
      </mesh>
      {zs.map((z, i) => (
        <mesh key={i} position={[0.019, 0, z]}>
          <boxGeometry args={[0.006, 0.86, 0.008]} />
          <meshBasicMaterial color="#64748b" />
        </mesh>
      ))}
    </group>
  );
}

function OrderRay({
  thetaDeg,
  sign,
  color,
  highlight,
}: {
  thetaDeg: number;
  sign: number;
  color: string;
  highlight: boolean;
}) {
  const r = highlight ? 0.032 : 0.014;
  return (
    <group rotation={[0, dirAngle(thetaDeg, sign), 0]}>
      <mesh position={[R_SCREEN / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[r, r, R_SCREEN, 10, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={highlight ? 0.95 : 0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[R_SCREEN, 0, 0]}>
        <sphereGeometry args={[highlight ? 0.085 : 0.055, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * One order of a white-light spectrum, drawn as a real fan: the wedge is sampled
 * across 400–700 nm and each sample sits at its own asin(nλ/d). Vertex colours
 * come from the wavelength, so red genuinely lands furthest out.
 */
function SpectrumFan({ dM, order, sign }: { dM: number; order: number; sign: number }) {
  const geom = useMemo(() => {
    const dNm = toNm(dM);
    const lamCut = Math.min(LAMBDA_MAX, dNm / order);
    if (lamCut <= LAMBDA_MIN + 1e-6) return null;

    const K = 44;
    const pos: number[] = [];
    const col: number[] = [];
    const pt = (lam: number, rad: number) => {
      const s = Math.min(1, (order * lam) / dNm);
      const th = Math.asin(s);
      return [Math.cos(th) * rad, 0, -sign * Math.sin(th) * rad] as const;
    };

    for (let i = 0; i < K; i++) {
      const lamA = LAMBDA_MIN + ((lamCut - LAMBDA_MIN) * i) / K;
      const lamB = LAMBDA_MIN + ((lamCut - LAMBDA_MIN) * (i + 1)) / K;
      const cA = wavelengthToRgb(lamA);
      const cB = wavelengthToRgb(lamB);
      const aIn = pt(lamA, 0.06);
      const bIn = pt(lamB, 0.06);
      const aOut = pt(lamA, R_SCREEN);
      const bOut = pt(lamB, R_SCREEN);
      const aBand = pt(lamA, R_SCREEN + 0.18);
      const bBand = pt(lamB, R_SCREEN + 0.18);

      // faint fan body
      const dim = 0.4;
      pos.push(...aIn, ...aOut, ...bOut);
      col.push(cA.r * dim, cA.g * dim, cA.b * dim, cA.r * dim, cA.g * dim, cA.b * dim, cB.r * dim, cB.g * dim, cB.b * dim);
      pos.push(...aIn, ...bOut, ...bIn);
      col.push(cA.r * dim, cA.g * dim, cA.b * dim, cB.r * dim, cB.g * dim, cB.b * dim, cB.r * dim, cB.g * dim, cB.b * dim);

      // bright band where the spectrum lands on the arc
      pos.push(...aOut, ...aBand, ...bBand);
      col.push(cA.r, cA.g, cA.b, cA.r, cA.g, cA.b, cB.r, cB.g, cB.b);
      pos.push(...aOut, ...bBand, ...bOut);
      col.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b, cB.r, cB.g, cB.b);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [dM, order, sign]);

  useEffect(() => {
    return () => {
      geom?.dispose();
    };
  }, [geom]);

  if (!geom) return null;
  return (
    <mesh geometry={geom} position={[0, 0.004, 0]}>
      <meshBasicMaterial
        vertexColors
        transparent
        opacity={0.85}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/** Detection arc at ±90°, with 15° ticks. Angles are read straight off it. */
function ScreenArc() {
  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let a = -90; a <= 90; a += 15) out.push(a);
    return out;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[R_SCREEN + 0.19, R_SCREEN + 0.205, 128, 1, -Math.PI / 2, Math.PI]} />
        <meshBasicMaterial color="#334155" side={THREE.DoubleSide} />
      </mesh>
      {ticks.map((a) => {
        const major = a % 30 === 0;
        return (
          <group key={a} rotation={[0, (a * Math.PI) / 180, 0]}>
            <mesh position={[R_SCREEN + 0.28, 0.001, 0]}>
              <boxGeometry args={[major ? 0.16 : 0.09, 0.004, 0.012]} />
              <meshBasicMaterial color={major ? "#64748b" : "#3d4d66"} />
            </mesh>
            {major && (
              <Html position={[R_SCREEN + 0.62, 0, 0]} center distanceFactor={11} zIndexRange={[5, 0]}>
                <div className="whitespace-nowrap font-mono text-[10px] text-slate-500">{a}°</div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

/**
 * The angular sector where two white-light orders land on the same directions.
 * Bounds are the two edges that meet — the upper order's 400 nm violet and the
 * lower order's own red — so the bracket spans exactly the θ range in which one
 * direction carries two different wavelengths. Mirrored onto both sides.
 */
function OverlapBand({ thetaLoDeg, thetaHiDeg }: { thetaLoDeg: number; thetaHiDeg: number }) {
  const a0 = (thetaLoDeg * Math.PI) / 180;
  const span = ((thetaHiDeg - thetaLoDeg) * Math.PI) / 180;
  if (span <= 1e-4) return null;

  const R_IN = 2.02;
  const R_OUT = 2.1;

  return (
    <>
      {[1, -1].map((sign) => {
        const start = sign > 0 ? a0 : -(a0 + span);
        return (
          <group key={sign}>
            {/* tinted sector, stopped short of the arc so the spectrum band stays true colour.
                renderOrder keeps it above the additive fans, which are almost coplanar */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} renderOrder={2}>
              <ringGeometry args={[R_OUT, R_SCREEN - 0.02, 96, 1, start, span]} />
              <meshBasicMaterial color={AMBER} transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {/* the bracket itself */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={3}>
              <ringGeometry args={[R_IN, R_OUT, 96, 1, start, span]} />
              <meshBasicMaterial color={AMBER} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {[thetaLoDeg, thetaHiDeg].map((t) => (
              <group key={t} rotation={[0, dirAngle(t, sign), 0]}>
                <mesh position={[(R_IN + R_OUT) / 2, 0.01, 0]} renderOrder={3}>
                  <boxGeometry args={[0.46, 0.004, 0.02]} />
                  <meshBasicMaterial color={AMBER} transparent opacity={0.85} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </>
  );
}

/**
 * θ arc from the normal out to the highlighted order, drawn at its real angle.
 * The tag rides the bisector close in, where the only fixed neighbour is the 0°
 * mark on the arc — the ruling panel it used to run into now lives in the corner.
 */
function AngleArc({ thetaDeg, label, sub }: { thetaDeg: number; label: string; sub?: string }) {
  const rad = (thetaDeg * Math.PI) / 180;
  if (thetaDeg < 0.4) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[1.02, 1.06, 64, 1, 0, rad]} />
        <meshBasicMaterial color={AMBER} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group rotation={[0, rad / 2, 0]}>
        {/* lifted off the floor so it reads over the spectra and the overlap tint */}
        <Html position={[1.15, 0.2, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div className="whitespace-nowrap rounded border border-amber-500/50 bg-slate-900/90 px-1.5 py-0.5 text-center font-mono text-[10px] leading-tight text-amber-300">
            {label}
            {sub && (
              <>
                <br />
                {sub}
              </>
            )}
          </div>
        </Html>
      </group>
    </group>
  );
}

function Normal() {
  return (
    <group>
      <mesh position={[R_SCREEN / 2 + 0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.004, R_SCREEN + 0.4, 6]} />
        <meshBasicMaterial color="#475569" />
      </mesh>
    </group>
  );
}

export default function GratingScene({
  linesPerMm,
  dM,
  lambdaNm,
  mode,
  nSel,
}: {
  linesPerMm: number;
  dM: number;
  lambdaNm: number;
  mode: SceneMode;
  nSel: number;
}) {
  const nMax = maxOrder(dM, mode === "white" ? LAMBDA_MIN : lambdaNm);
  const monoColor = mode === "measure" ? AMBER : wavelengthToHex(lambdaNm);
  const beamColor = mode === "white" ? "#f8fafc" : monoColor;

  const monoOrders = useMemo(() => {
    if (mode === "white") return [];
    const out: { n: number; thetaDeg: number }[] = [];
    for (let n = 0; n <= maxOrder(dM, lambdaNm); n++) {
      const row = orderRow(n, lambdaNm, dM);
      if (row.exists && row.thetaDeg !== null) out.push({ n, thetaDeg: row.thetaDeg });
    }
    return out;
  }, [dM, lambdaNm, mode]);

  const selRow = orderRow(nSel, mode === "white" ? 550 : lambdaNm, dM);
  const selTheta = selRow.exists && selRow.thetaDeg !== null ? selRow.thetaDeg : null;

  // lowest pair of orders that share directions; the panel lists any others
  const overlap = useMemo(
    () => (mode === "white" ? (findOverlaps(spectrumSpans(dM, 1))[0] ?? null) : null),
    [dM, mode],
  );

  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-none absolute left-3 top-3 z-30 rounded-md border border-amber-500/40 bg-slate-900/85 px-2.5 py-1.5 font-mono text-[10px] leading-tight text-amber-300 backdrop-blur">
        grating · {linesPerMm} lines/mm
        <br />d = 1/N = {(toNm(dM) / 1000).toFixed(3)} µm
      </div>

      {overlap && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-30 flex items-start gap-2 rounded-md border border-amber-500/40 bg-slate-900/85 px-2.5 py-1.5 font-mono text-[10px] leading-tight text-amber-300 backdrop-blur">
          <span className="mt-1 h-1 w-4 shrink-0 rounded-full bg-amber-400/90" />
          <span>
            orders {overlap.lower} + {overlap.upper} overlap · {overlap.thetaLoDeg.toFixed(1)}° →{" "}
            {overlap.thetaHiDeg.toFixed(1)}°
            <br />
            <span className="text-amber-200/70">
              {overlap.lower} × {fmtNm(overlap.fromLambda)} nm = {overlap.upper} × {LAMBDA_MIN} nm
            </span>
          </span>
        </div>
      )}

      <Canvas shadows dpr={[1, 2]} camera={{ position: [-0.4, 4.0, 4.6], fov: 46 }}>
        <color attach="background" args={["#0b0f17"]} />
        <fog attach="fog" args={["#0b0f17", 12, 26]} />

        <hemisphereLight args={["#334155", "#0b0f17", 0.75]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[3, 6, 4]} intensity={0.9} castShadow shadow-mapSize={[1024, 1024]} />

        <IncidentBeam color={beamColor} />
        <Normal />
        <ScreenArc />
        <GratingPlate linesPerMm={linesPerMm} />

        {mode === "white" ? (
          <>
            {/* zero order: every λ has sinθ = 0, so all colours land together — white */}
            <OrderRay thetaDeg={0} sign={1} color="#ffffff" highlight={nSel === 0} />
            {Array.from({ length: nMax }, (_, i) => i + 1).map((n) => (
              <group key={n}>
                <SpectrumFan dM={dM} order={n} sign={1} />
                <SpectrumFan dM={dM} order={n} sign={-1} />
              </group>
            ))}
            {overlap && (
              <OverlapBand thetaLoDeg={overlap.thetaLoDeg} thetaHiDeg={overlap.thetaHiDeg} />
            )}
          </>
        ) : (
          monoOrders.map(({ n, thetaDeg }) => (
            <group key={n}>
              <OrderRay thetaDeg={thetaDeg} sign={1} color={monoColor} highlight={n === nSel} />
              {n > 0 && (
                <OrderRay thetaDeg={thetaDeg} sign={-1} color={monoColor} highlight={n === nSel} />
              )}
            </group>
          ))
        )}

        {selTheta !== null && nSel > 0 && (
          <AngleArc
            thetaDeg={selTheta}
            label={`n = ${nSel} · θ = ${selTheta.toFixed(1)}°`}
            sub={mode === "white" ? "at 550 nm" : undefined}
          />
        )}
        {nSel === 0 && (
          <Html position={[R_SCREEN * 0.55, 0.36, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
            <div className="whitespace-nowrap rounded border border-amber-500/50 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
              n = 0 · θ = 0.0°
            </div>
          </Html>
        )}

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <circleGeometry args={[9, 64]} />
          <meshStandardMaterial color="#0d1220" roughness={0.95} />
        </mesh>
        <Grid
          args={[16, 16]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#1a2637"
          sectionSize={2}
          sectionThickness={1}
          sectionColor="#26344a"
          fadeDistance={16}
          fadeStrength={2.5}
          followCamera={false}
          position={[0, -0.015, 0]}
        />

        <OrbitControls
          makeDefault
          target={[0.9, 0, 0]}
          enablePan={false}
          minDistance={2.4}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 - 0.05}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>
    </div>
  );
}
