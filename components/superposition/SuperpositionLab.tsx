"use client";

import Link from "next/link";
import CoherenceStation from "./CoherenceStation";
import PulseStation from "./PulseStation";
import SineStation from "./SineStation";

export default function SuperpositionLab() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 text-slate-200">
      <header>
        <Link
          href="/"
          className="text-sm text-slate-400 transition-colors hover:text-fuchsia-300"
        >
          ← All labs
        </Link>
        <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-fuchsia-400/80">
          Superposition · H2 9749 Topic 12
        </p>
        <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">
          Principle of Superposition Lab
        </h1>
        <p className="mt-1 font-mono text-sm text-slate-400">
          y_res = y₁ + y₂ · Δφ = 2πΔx/λ · R = 2A cos(Δφ/2)
        </p>
      </header>

      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
        <b>Try first:</b> hit “set equal &amp; opposite”, then “jump to full overlap”.
      </div>

      <PulseStation />
      <SineStation />
      <CoherenceStation />

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
        <details>
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-fuchsia-300">
            What this confirms
          </summary>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
            <li>
              <span className="font-semibold text-fuchsia-300">
                Principle of superposition — LO (a).
              </span>{" "}
              At every x the bold curve is the arithmetic sum of the two faint ones, computed
              point by point. Invert one pulse and the sum goes negative where the other is
              positive: it is a signed (vector) sum of displacements, not of amplitudes or
              intensities.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Total destructive interference is real — LO (a), (b).
              </span>{" "}
              Equal-and-opposite pulses at full overlap give “largest |y| on string” &lt; 0.5 mm:
              the string is momentarily flat everywhere. On the space–time map that is a black
              band straight across.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                A flat string still holds the energy.
              </span>{" "}
              At that same instant “largest |∂y/∂t|” is at its maximum — every particle is
              moving fastest as it passes through zero displacement. The energy is entirely
              kinetic, so nothing has been destroyed; a moment later the pulses reappear.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Waves pass through one another unchanged.
              </span>{" "}
              After the crossing, each pulse&apos;s peak measured off the resultant returns to
              exactly its launch amplitude, and its half-width and speed are unaltered. Two
              pulses do not collide, scatter or exchange anything — superposition applies only
              while they overlap.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Resultant amplitude of two sine waves — LO (a), (b).
              </span>{" "}
              With A₁ = A₂ the brute-force scan of y₁ + y₂ matches 2A cos(Δφ/2) to 3 d.p.; with
              unequal amplitudes it matches the general phasor result
              √(A₁² + A₂² + 2A₁A₂cos Δφ). Δφ = 0 → 2A; Δφ = π → 0.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Phase difference ↔ path difference — LO (b).
              </span>{" "}
              The translator strip is Δφ = 2πΔx/λ made visible. Constructive interference is
              flagged at Δx = nλ, destructive at Δx = (n + ½)λ — the standard conditions for
              two sources that are themselves in phase (RI notes §11.4).
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Interference needs coherence — LO (b), (g), (h).
              </span>{" "}
              Locked phase: the amplitude trace is a flat line, the averaged pattern keeps
              visibility ≈ 1, fringes stay put. Random phase: the trace becomes a staircase and
              the averaged pattern collapses onto the 2I₀ line with visibility → 0. Coherent
              means constant phase difference, not necessarily zero — drag the locked-phase
              slider and the fringes shift but stay sharp.
            </li>
            <li>
              <span className="font-semibold text-fuchsia-300">
                Why 2I₀ is the give-away number.
              </span>{" "}
              Averaged over random phases, ⟨cos Δφ⟩ = 0, so ⟨I⟩ = I₁ + I₂ = 2I₀ — intensities
              simply add, exactly as if there were no interference at all. Coherent and in
              phase gives 4I₀ instead: twice the amplitude, four times the intensity.
            </li>
          </ul>
        </details>
      </section>
    </main>
  );
}
