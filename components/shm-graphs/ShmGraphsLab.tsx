"use client";

import Link from "next/link";
import DefiningEquationStation from "./DefiningEquationStation";
import EllipseStation from "./EllipseStation";
import FourGraphsStation from "./FourGraphsStation";

export default function ShmGraphsLab() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 text-slate-200">
      <header>
        <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-teal-300">
          ← All labs
        </Link>
        <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-teal-400/80">
          Oscillations · H2 9749 Topic 10
        </p>
        <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">
          The SHM Test &amp; The Four Graphs Lab
        </h1>
        <p className="mt-1 font-mono text-sm text-slate-400">
          a = −ω²x · x = x₀ sin ωt · v = ±ω√(x₀² − x²)
        </p>
      </header>

      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
        <b>Try first:</b> press &ldquo;a = −k x³&rdquo; and watch the line bend.
      </div>

      <DefiningEquationStation />
      <FourGraphsStation />
      <EllipseStation />

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
        <details>
          <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-teal-300">
            What this confirms
          </summary>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
            <li>
              <span className="font-semibold text-teal-300">
                a = −ω²x is the DEFINING equation — LO (d).
              </span>{" "}
              Station 1 never assumes it. Each candidate law is integrated numerically and the
              (x, a) pairs it visits are plotted as they happen. Only a = −ω²x lays them on a straight
              line through the origin with negative gradient; the fitted gradient comes back as −ω²
              and √(−gradient) reproduces the ω on the slider.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                The a–x straight line is the TEST, not a decoration.
              </span>{" "}
              a = −kx³, a = −k|x|x and a = −k·sign(x) all point inward and all oscillate, yet every one
              of them leaves the line: the cubic bows away from it, the sign law collapses to two
              horizontal levels with a jump at the origin. Restoring force alone is not SHM.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                Both clauses of the definition, separated.
              </span>{" "}
              Proportionality is the straightness; direction is the negative gradient. The sign(x)
              candidate keeps the second clause and fails the first, which is exactly the mark lost by
              writing &ldquo;a ∝ x&rdquo; without &ldquo;always directed towards a fixed point&rdquo;.
            </li>
            <li>
              <span className="font-semibold text-teal-300">Restoring force F = −mω²x.</span>{" "}
              Multiply the a-axis of the SHM trace by m and it is the F–x graph the notes demand:
              straight, through the origin, negative gradient, so F is always directed back at
              equilibrium.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                The small-angle approximation, earned.
              </span>{" "}
              The pendulum candidate is the exact α = −(g/L) sin θ. At θ₀ = 2.5 rad the locus is a
              visible arc and the verdict is NOT SHM; shrink θ₀ and the arc straightens onto the
              dashed a = −ω²x line while the printed sin θ₀ vs θ₀ error falls below 0.5%. A pendulum is
              only approximately simple harmonic, and the slider says how approximately.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                Only SHM is isochronous — LO (c).
              </span>{" "}
              T is measured between successive upward zero-crossings. For a = −ω²x it stays at 2π/ω
              however far you pull the mass; drag the amplitude with any other candidate selected and T
              moves — the pendulum slows down at large swings, the cubic speeds up.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                x = x₀ sin ωt and x = x₀ cos ωt as solutions — LO (e), and why the choice is forced.
              </span>{" "}
              The start-convention toggle changes nothing about the motion, only the instant the clock
              starts: the sin setting opens at x = 0 with v at its largest, the cos setting opens at
              x = x₀ with v = 0. The t = 0 readout states both, so sin-or-cos is decided by the release
              condition rather than by memory.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                v = v₀ cos ωt built by taking gradients — LO (f), (g).
              </span>{" "}
              Station 2 constructs v–t from tangents drawn on x–t and a–t from tangents drawn on v–t:
              central-difference gradients, dropped onto the graph below and joined. The measured peak
              of the constructed v–t equals ωx₀ and the measured peak of a–t equals ω²x₀ — one factor
              of ω per differentiation.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                Phase relationships found, not recalled — LO (g).
              </span>{" "}
              The gap between the v peak and the nearest x peak is measured off the graphs as 0.250 T
              ⇒ φ = π/2 with v leading, and the a peak sits 0.500 T from the x peak ⇒ φ = π, antiphase.
              The scanned ratio a ÷ x comes back constant at −ω², which is the antiphase drawn as an
              equation.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                Reading directions off an x–t graph.
              </span>{" "}
              The movable probe reports the tangent gradient as v and the sign of a against the sign of
              x. When v and a share a sign the mass is speeding up and heading for equilibrium; when
              they oppose, it is slowing on its way out. That pairing is the whole
              &ldquo;when are v and a in opposite directions&rdquo; question.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                v = ±ω√(x₀² − x²) and the v–x ellipse — LO (f).
              </span>{" "}
              The simulated trail lands on the dashed formula curve, cutting the x-axis at ±x₀ (release
              point, v = 0) and the v-axis at ±ωx₀ (first pass through equilibrium), traversed
              clockwise. The probe returns two v values of equal size and opposite sign at one x, which
              is what the ± means. Both intercepts are verified by catching |v| as x crosses 0 and |x|
              as v crosses 0.
            </li>
            <li>
              <span className="font-semibold text-teal-300">
                Damping turns the ellipse into a spiral — LO (i).
              </span>{" "}
              With γ &gt; 0 the loop no longer closes: same centre, intercepts shrinking together, and
              the measured |v| at a fixed probe x now falls short of ω√(x₀² − x²) because x₀ itself is
              decaying. The formula assumes a constant amplitude.
            </li>
          </ul>
        </details>
      </section>
    </main>
  );
}
