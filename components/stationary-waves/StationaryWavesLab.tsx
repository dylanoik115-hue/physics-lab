"use client"

import { useState } from "react"
import FormationStation, { EMPTY_READOUT } from "./FormationStation"
import type { FormReadout } from "./FormationStation"
import ResonanceTubeStation from "./ResonanceTubeStation"
import SystemStation from "./SystemStation"
import { TENSION } from "./physics"
import { Card, Stat, fmtSig } from "./ui"

const COMPARE: Array<[string, string, string]> = [
  [
    "Amplitude",
    "Every particle has the same amplitude A.",
    "Amplitude depends on position: 0 at a node, 2A at an antinode.",
  ],
  [
    "Phase",
    "Neighbouring particles are out of step: Δφ = 2πΔx/λ takes any value.",
    "Only two answers exist: in phase within a loop, antiphase across a node.",
  ],
  [
    "Waveform",
    "The profile advances one λ every period.",
    "The profile stays put and only changes size; nodes never move.",
  ],
  [
    "Wavelength",
    "Distance between adjacent particles in phase.",
    "Twice the node-to-node distance (λ = 2 × N→N).",
  ],
  [
    "Frequency",
    "Every particle vibrates at the source frequency.",
    "Every particle vibrates at the same frequency, except the nodes, which never move.",
  ],
]

export default function StationaryWavesLab() {
  const [readout, setReadout] = useState<FormReadout>(EMPTY_READOUT)
  const netRatio =
    Math.abs(readout.avgR) > 1e-9 ? Math.abs(readout.avgS) / Math.abs(readout.avgR) : 0

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5 text-slate-200">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-lime-400/80">
            Superposition · Stationary Waves
          </p>
          <h1 className="text-2xl font-semibold text-slate-100">Stationary Waves Lab</h1>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 font-mono text-sm text-slate-400">
          y₁ + y₂ = 2A sin kx · cos ωt
        </div>
      </header>

      <FormationStation readout={readout} onReadout={setReadout} />

      <SystemStation />

      {/* STATION 3 */}
      <section className="mb-6">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="rounded-md bg-lime-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-lime-300">
            Station 3
          </span>
          <h2 className="text-lg font-semibold text-slate-100">Progressive vs stationary</h2>
          <span className="font-mono text-xs text-slate-500">P = −T (∂y/∂x)(∂y/∂t)</span>
        </div>

        <Card title="Energy transfer — measured, not asserted">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="⟨P⟩ of y₁ alone" value={fmtSig(readout.avgR)} unit="W" />
            <Stat label="⟨P⟩ of y₂ alone" value={fmtSig(readout.avgL)} unit="W" />
            <Stat label="⟨P⟩ of y₁ + y₂" value={readout.avgS.toFixed(4)} unit="W" accent />
            <Stat
              label="averaged over whole cycles"
              value={readout.avgTime > 0 ? fmtSig(readout.avgTime) : "—"}
              unit="s"
            />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="P of y₁ right now" value={fmtSig(readout.pR)} unit="W" />
            <Stat label="P of y₂ right now" value={fmtSig(readout.pL)} unit="W" />
            <Stat label="P of resultant now" value={fmtSig(readout.pS)} unit="W" />
            <Stat
              label="|⟨P⟩ net| ÷ |⟨P⟩ of one wave|"
              value={netRatio.toExponential(1)}
            />
          </div>
          <p className="mt-2 text-[11px] leading-snug text-slate-400">
            Each travelling wave carries power one way ({fmtSig(readout.avgR)} W measured against
            the analytic ½TA²kω = {fmtSig(readout.theory)} W). Their superposition carries none: the
            resultant&apos;s instantaneous power swings hard both ways and integrates to zero.
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer text-[10px] text-slate-500">ⓘ more</summary>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
              Power crossing one cross-section of a string is P = −T (∂y/∂x)(∂y/∂t), integrated here
              by midpoint substeps inside the animation loop with tension T = {TENSION.toFixed(1)} N
              at x = {fmtSig(readout.probe)} m — a point λ/8 from a node, chosen so the resultant&apos;s
              instantaneous power is at full swing rather than trivially zero. Each frame is split
              at exact period boundaries so the average always covers complete cycles. Energy is not
              destroyed: it sloshes between kinetic and potential inside each loop, but no loop ever
              hands energy to the next.
            </p>
          </details>
        </Card>

        <details className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
            The other four rows of the comparison
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-slate-500">
                  <th className="w-24 border-b border-slate-800 py-2 pr-3 font-semibold">
                    Feature
                  </th>
                  <th className="border-b border-slate-800 py-2 pr-3 font-semibold">
                    Progressive wave
                  </th>
                  <th className="border-b border-slate-800 py-2 font-semibold text-lime-400/80">
                    Stationary wave
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="align-top">
                  <td className="border-b border-slate-800/70 py-2 pr-3 font-semibold text-slate-300">
                    Energy
                  </td>
                  <td className="border-b border-slate-800/70 py-2 pr-3 text-slate-400">
                    Transfers energy along the direction of travel.
                  </td>
                  <td className="border-b border-slate-800/70 py-2 text-lime-200/90">
                    No net energy transfer — see the measured ⟨P⟩ above.
                  </td>
                </tr>
                {COMPARE.map(([feature, prog, stat]) => (
                  <tr key={feature} className="align-top">
                    <td className="border-b border-slate-800/70 py-2 pr-3 font-semibold text-slate-300">
                      {feature}
                    </td>
                    <td className="border-b border-slate-800/70 py-2 pr-3 text-slate-400">{prog}</td>
                    <td className="border-b border-slate-800/70 py-2 text-lime-200/90">{stat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <ResonanceTubeStation />

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <details>
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
            What this confirms
          </summary>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
            <li>
              <span className="font-semibold text-lime-300">
                Formation by superposition — LO 12(a), 12(d).
              </span>{" "}
              Station 1 draws two identical waves travelling in opposite directions and adds them
              point by point. The bold curve is the literal sum, never the collapsed
              2A sin kx cos ωt identity, so the standing pattern is a result of the addition.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                The canonical T/8 sequence — LO 12(d) &quot;graphical method&quot;.
              </span>{" "}
              t = 0: the two waves coincide, resultant 2A. t = T/4: they are antiphase at every
              point and the string is completely flat. t = T/2: coincident again but inverted, −2A.
              The amplitude readout shows the ×2A factor collapsing to 0 and back.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Nodes are pinned — LO 12(d) &quot;identify nodes and antinodes&quot;.
              </span>{" "}
              The zeros of the resultant are found by bisection every frame and compared with the
              predicted m·λ/2. The worst drift stays at the numerical tolerance for the whole run,
              while the loops flip up and down between them.
            </li>
            <li>
              <span className="font-semibold text-lime-300">λ/2 and λ/4 spacings — LO 12(d).</span>{" "}
              The brackets subtract computed marker positions: node to node and antinode to
              antinode both equal λ/2, node to nearest antinode equals λ/4. The ratio readouts sit
              at 1.000 for every mode and every system.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Harmonics of a string — LO 12(c) &quot;stretched strings&quot;.
              </span>{" "}
              Fixed ends force a node at each end, so only λ = 2L/n fits and f_n = n·f₁. Every whole
              harmonic exists; the L and v sliders move f = v/λ live.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Closed pipe: odd harmonics only — LO 12(c) &quot;air columns&quot;.
              </span>{" "}
              A displacement node at the closed end and an antinode at the open end forces
              λ = 4L/(2n−1). The selector shows the even harmonics struck out because they cannot
              satisfy both boundary conditions, and f₁ = v/4L is an octave below the open pipe of
              the same length.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Open pipe: antinodes at both ends — LO 12(c).
              </span>{" "}
              λ = 2L/n and the full harmonic series returns, so the same L gives double the
              fundamental of the closed pipe.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Longitudinal reality behind the transverse picture — LO 12(c).
              </span>{" "}
              The air particles oscillate along the pipe and bunch up at displacement nodes, which
              is why those points are pressure antinodes. The green curve is the same displacement
              plotted sideways so its zeros are visible.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                No net energy transfer — Station 3.
              </span>{" "}
              P = −T (∂y/∂x)(∂y/∂t) is integrated numerically. One travelling wave gives a
              one-signed average matching ½TA²kω; the superposition averages to zero at a point
              where its instantaneous power swings at full amplitude.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                Phase inside a stationary wave — LO 12(b).
              </span>{" "}
              Two placeable markers report the sign of ψ(x₁)·ψ(x₂) alongside the count of nodes
              between them. Same loop gives Δφ = 0, across one node gives Δφ = π, and no
              intermediate value is ever produced — unlike a progressive wave, where Δφ = 2πΔx/λ
              takes any value.
            </li>
            <li>
              <span className="font-semibold text-lime-300">
                End correction — LO 12(c), and the resonance-tube experiment.
              </span>{" "}
              Station 4 drives a closed tube at fixed f and varies the air column. Resonance is
              detected where the driven amplitude peaks, and those peaks land at L + c =
              (2n − 1)λ/4 with the antinode drawn c beyond the rim, where the air is still moving.
              Marking two of them gives λ = 2(L₂ − L₁), which matches v/f because c subtracts out,
              while λ = 4L₁ misses by 4c — the percentage error is printed alongside. c itself is
              then recovered from (L₂ − 3L₁)/2 and agrees with the 0.6 r that was used.
            </li>
          </ul>
        </details>
      </section>
    </div>
  )
}
