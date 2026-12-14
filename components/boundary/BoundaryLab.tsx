"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import BoundaryScene, { type SceneOut, type SceneParams } from "./BoundaryScene";
import IntensityStation from "./IntensityStation";
import SpreadDampStation from "./SpreadDampStation";
import { F_SOURCE, LAMBDA1, V1, fmt } from "./physics";
import { Btn, Card, SliderRow, Stat } from "./ui";

export default function BoundaryLab() {
  const [vRatio, setVRatio] = useState(0.5);
  const [a2Ratio, setA2Ratio] = useState(0.5);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [count, setCount] = useState(0);

  const paramsRef = useRef<SceneParams>({
    vRatio: 0.5,
    a2Ratio: 0.5,
    paused: false,
    slow: false,
  });
  const outRef = useRef<SceneOut>({ count: 0, t: 0 });

  paramsRef.current.vRatio = vRatio;
  paramsRef.current.a2Ratio = a2Ratio;
  paramsRef.current.paused = paused;
  paramsRef.current.slow = slow;

  // React readouts throttled to 5 Hz — the 60 fps state lives in refs
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount(outRef.current.count);
    }, 200);
    return () => window.clearInterval(id);
  }, []);

  const v2 = V1 * vRatio;
  const lam2 = LAMBDA1 * vRatio;
  const iRatio = a2Ratio * a2Ratio;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header>
        <Link
          href="/"
          className="text-sm text-slate-400 transition-colors hover:text-emerald-300"
        >
          ← All labs
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-100">
          Boundary &amp; Energy Lab
          <span className="ml-3 align-middle text-sm font-normal text-emerald-400">
            Waves · H2 9749
          </span>
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">
          Three wave facts from the notes, made undeniable with sliders.
        </p>
      </header>

      {/* ---------------- STATION 1 ---------------- */}
      <Card title="Station 1 — Medium Boundary" badge="λ changes, f cannot">
        <div className="mb-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          <b>Try first:</b> drag v₂/v₁ — the two counters never drift apart.
        </div>
        <div className="mb-3 rounded-lg border border-emerald-700/50 bg-emerald-950/40 px-4 py-2.5 text-sm font-medium text-emerald-200">
          frequency is set by the SOURCE — it cannot change at a boundary
        </div>

        <BoundaryScene params={paramsRef} out={outRef} />

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              <SliderRow
                label="speed ratio v₂/v₁ (property of medium 2)"
                value={vRatio}
                min={0.3}
                max={3}
                step={0.05}
                display={`${fmt(vRatio)} → v₂ = ${fmt(v2)} m/s`}
                onChange={setVRatio}
              />
              <SliderRow
                label="transmitted amplitude A₂/A₁ (transmission losses)"
                value={a2Ratio}
                min={0.2}
                max={1}
                step={0.05}
                display={fmt(a2Ratio)}
                onChange={setA2Ratio}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn onClick={() => setPaused((p) => !p)} active={paused}>
                {paused ? "▶ resume" : "⏸ pause"}
              </Btn>
              <Btn onClick={() => setSlow((s) => !s)} active={slow}>
                {slow ? "slow-mo ¼× ON" : "slow-mo ¼×"}
              </Btn>
              <Btn
                onClick={() => {
                  setVRatio(0.5);
                  setA2Ratio(0.5);
                }}
              >
                match exam row: v½, A½ → (0.25 I, f, 0.50 λ)
              </Btn>
            </div>

            {/* exam-row readout table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="border-b border-slate-800 px-2 py-1.5" />
                    <th className="border-b border-slate-800 px-2 py-1.5 text-sky-300">
                      before (medium 1)
                    </th>
                    <th className="border-b border-slate-800 px-2 py-1.5 text-emerald-300">
                      after (medium 2)
                    </th>
                  </tr>
                </thead>
                <tbody className="font-mono text-slate-200">
                  <tr>
                    <td className="border-b border-slate-800/60 px-2 py-1.5 text-slate-400">
                      I
                    </td>
                    <td className="border-b border-slate-800/60 px-2 py-1.5">
                      I₁
                    </td>
                    <td className="border-b border-slate-800/60 px-2 py-1.5 text-emerald-300">
                      {fmt(iRatio)} I₁{" "}
                      <span className="text-[11px] text-slate-500">
                        (I ∝ A² : ({fmt(a2Ratio)})²)
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="border-b border-slate-800/60 px-2 py-1.5 text-slate-400">
                      f
                    </td>
                    <td className="border-b border-slate-800/60 px-2 py-1.5">
                      {fmt(F_SOURCE, 1)} Hz
                    </td>
                    <td className="border-b border-slate-800/60 px-2 py-1.5 text-emerald-300">
                      {fmt(F_SOURCE, 1)} Hz{" "}
                      <span className="text-[11px] text-slate-500">
                        (unchanged — always)
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5 text-slate-400">λ = v/f</td>
                    <td className="px-2 py-1.5">{fmt(LAMBDA1)} m</td>
                    <td className="px-2 py-1.5 text-emerald-300">
                      {fmt(lam2)} m{" "}
                      <span className="text-[11px] text-slate-500">
                        ({fmt(vRatio)} λ₁)
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">
                oscillation counters — one tick per cycle
              </div>
              <div className="mt-1 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-pink-400">
                    probe LEFT (x = −λ₁)
                  </div>
                  <div className="font-mono text-2xl text-pink-300">
                    {count}
                  </div>
                </div>
                <div className="rounded-full border border-emerald-600/60 bg-emerald-900/40 px-2 py-1 text-[11px] font-semibold text-emerald-300">
                  ALWAYS IN SYNC
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-amber-400">
                    probe RIGHT (x = +λ₂)
                  </div>
                  <div className="font-mono text-2xl text-amber-300">
                    {count}
                  </div>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Never drift apart — f is fixed by the source.
              </p>
            </div>
            <Stat
              label="λ₂ = v₂/f"
              value={`${fmt(lam2)} m`}
              sub={`v₂ = ${fmt(v2)} m/s ÷ f = ${fmt(F_SOURCE, 1)} Hz`}
            />
            <Stat
              label="transmitted intensity"
              value={`${fmt(iRatio)} I₁`}
              sub="I ∝ A² (reflected wave hidden for clarity)"
              tone="amber"
            />
          </div>
        </div>
      </Card>

      {/* ---------------- STATION 2 ---------------- */}
      <IntensityStation />

      {/* ---------------- STATION 3 ---------------- */}
      <SpreadDampStation />

      {/* ---------------- CONFIRMS ---------------- */}
      <Card>
        <details>
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-wider text-emerald-400">
            What this confirms
            <span className="ml-2 rounded-full border border-emerald-700/60 bg-emerald-900/30 px-2 py-0.5 text-[11px] font-normal normal-case tracking-normal text-emerald-300">
              Wave Motion — Everything to Memorise
            </span>
          </summary>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “Boundary crossing — f is sacred”
              </span>{" "}
              — the two cycle counters either side of the boundary tick in sync
              forever, at any v₂/v₁: frequency never changes at a boundary.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “Wave speed is a property of the medium”
              </span>{" "}
              — you set v₂ with the medium slider, the source cannot; λ₂ = v₂/f
              stretches or compresses instantly to match.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “The intensity chain from SHM”
              </span>{" "}
              — E = ½mω²y₀² per particle forces I ∝ f²A²: the A ×2 and f ×2
              buttons each jump the meter ×4, both together ×16.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “Proportionality → ratio, always”
              </span>{" "}
              — the snapshot panel live-computes I₂/I₁ = (A₂/A₁)²(f₂/f₁)² and
              the meter ratio always equals the product; Station 1&apos;s exam
              row (v and A halved → 0.25 I, f, 0.50 λ) is the same move.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “Shrinking amplitude — two opposite stories”
              </span>{" "}
              — spreading: A ∝ 1/r with total power P = I·4πr² pinned constant
              (energy NOT lost); damping: exponential y–t decay with energy
              converted to thermal (energy IS lost).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-400">▸</span>
            <span>
              <span className="font-semibold text-slate-100">
                “Energy lost between two amplitudes”
              </span>{" "}
              — pick any two peaks on the damping trace and ΔE = ½mω²(y₀₁² −
              y₀₂²) is evaluated live in real units.
            </span>
          </li>
          </ul>
        </details>
      </Card>
    </main>
  );
}
