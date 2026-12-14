"use client"

import Link from "next/link"
import CroExperiment from "./CroExperiment"
import StandingWaveExperiment from "./StandingWaveExperiment"

const CONFIRMS: { card: string; fact: string }[] = [
  {
    card: "CRO — determining frequency of sound",
    fact: "T = (cursor separation in divisions) × time-base. The trap is real: traces rarely show whole cycles — bracket the largest WHOLE number of cycles and divide by that count.",
  },
  {
    card: "Period & frequency",
    fact: "f = 1/T comes out of a measurement, not recall — your cursor-derived T grades against the hidden source to within your reading error.",
  },
  {
    card: "Wavelength of sound via stationary waves",
    fact: "Adjacent signal maxima are λ/2 apart, so λ = 2d̄ and v = fλ lands on 340 m s⁻¹ — but only when you divide the flag span by INTERVALS (5 flags → 4 intervals).",
  },
  {
    card: "Pressure graphs — two flavours",
    fact: "The mic senses pressure: its maxima sit at displacement NODES (pressure antinodes). Displacement and pressure envelopes are offset λ/4 (π/2), yet both repeat every λ/2.",
  },
]

export default function MeasurementLab() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8">
      <header className="mb-6">
        <Link href="/" className="text-xs text-slate-500 hover:text-slate-300">
          ← all labs
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-100">
          Measurement Lab <span className="text-orange-400">— the two experiments</span>
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">
          Read a hidden frequency off a CRO, then map a stationary sound wave with a microphone.
        </p>
        <div className="mt-2 flex gap-2">
          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            LO (j) · CRO frequency
          </span>
          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            LO (k) · stationary-wave λ
          </span>
          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            v_sound = 340 m s⁻¹
          </span>
        </div>
      </header>

      <div className="space-y-6">
        <CroExperiment />
        <StandingWaveExperiment />

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <details>
            <summary className="cursor-pointer text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
              What this confirms — from &ldquo;Wave Motion — Everything to Memorise&rdquo;
            </summary>
            <ul className="mt-3 space-y-2.5">
            {CONFIRMS.map((c) => (
              <li key={c.card} className="flex gap-2 text-sm text-slate-300">
                <span className="mt-0.5 shrink-0 text-orange-400">▸</span>
                <span>
                  <span className="font-semibold text-orange-300">{c.card}:</span> {c.fact}
                </span>
              </li>
            ))}
            </ul>
          </details>
        </section>
      </div>
    </main>
  )
}
