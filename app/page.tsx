import Link from "next/link";
import { CARDS } from "@/lib/cards";
import { TOPICS, TOPIC_ORDER, type TopicKey } from "@/lib/topics";

type Sim = { href: string; title: string; accent: string; tag: string; desc: string };

const LABS: Record<TopicKey, Sim[]> = {
  gravitation: [
    {
      href: "/gravity-field",
      title: "Field & Force",
      accent: "hover:border-indigo-400/70",
      tag: "F = Gm₁m₂/r² · g = GM/r²",
      desc: "Field arrows shrink outward as 1/r². Two-mass mode finds the Earth–Moon neutral point numerically.",
    },
    {
      href: "/gravity-potential",
      title: "Potential & Energy",
      accent: "hover:border-sky-400/70",
      tag: "φ = −GM/r · g = −dφ/dr",
      desc: "A 3D potential well, a live tangent proving g is the gradient, and an escape-velocity launcher.",
    },
    {
      href: "/orbits",
      title: "Circular Orbits",
      accent: "hover:border-cyan-400/70",
      tag: "T² ∝ r³ · geostationary",
      desc: "Drag r and Kepler III builds itself. Break any geostationary condition and the ground track drifts.",
    },
  ],
  oscillations: [
    {
      href: "/mass-spring",
      title: "Mass–Spring",
      accent: "hover:border-cyan-400/70",
      tag: "x/v/a · energy · damping",
      desc: "Spring in 3D with live graphs — v peaks at equilibrium, a at the extremes.",
    },
    {
      href: "/pendulum",
      title: "Pendulum",
      accent: "hover:border-amber-400/70",
      tag: "small angles · g presets",
      desc: "Real pendulum vs 2π√(L/g). Crank θ₀ and watch them split; change mass, nothing happens.",
    },
    {
      href: "/shm-graphs",
      title: "SHM Test & Graphs",
      accent: "hover:border-teal-400/70",
      tag: "a = −ω²x · v–x ellipse",
      desc: "Run fake SHM against real: only a = −ω²x traces a straight a–x line. Graphs built by taking gradients.",
    },
    {
      href: "/shm-energy",
      title: "Energy in SHM",
      accent: "hover:border-emerald-400/70",
      tag: "2f energy graphs · ¾E",
      desc: "Energy against displacement AND against time, side by side — the 2f doubling made countable.",
    },
    {
      href: "/circular-shm",
      title: "Circular ↔ SHM",
      accent: "hover:border-violet-400/70",
      tag: "phasors · phase leads",
      desc: "A rotating peg's shadow IS SHM — why v leads x by π/2, as geometry.",
    },
    {
      href: "/resonance",
      title: "Resonance & Damping",
      accent: "hover:border-rose-400/70",
      tag: "f_d sweep · response curve",
      desc: "Drive the spring, build the response curve, watch damping lower and broaden the peak.",
    },
  ],
  waves: [
    {
      href: "/wave-anatomy",
      title: "Wave Anatomy",
      accent: "hover:border-teal-400/70",
      tag: "two graphs · Δφ · who leads",
      desc: "Beads stay put while the shape travels. Pick two particles for live phase difference.",
    },
    {
      href: "/longitudinal",
      title: "Longitudinal & Sound",
      accent: "hover:border-amber-400/70",
      tag: "C/R at zero · Δp shift λ/4",
      desc: "Compressions travel down a particle tube; guide lines land exactly on the graph zeros.",
    },
    {
      href: "/polarisation",
      title: "Polarisation",
      accent: "hover:border-violet-400/70",
      tag: "why sound can't · Malus",
      desc: "A slit kills a crossed transverse rope but does nothing to a longitudinal wave, at any angle.",
    },
    {
      href: "/intensity",
      title: "Intensity & Spreading",
      accent: "hover:border-rose-400/70",
      tag: "1/r² · diluted not lost",
      desc: "Sphere, hemisphere, ripple, beam — total power through the wavefront never budges.",
    },
    {
      href: "/wavefronts",
      title: "Wavefronts & Geometry",
      accent: "hover:border-sky-400/70",
      tag: "rays ⊥ fronts · d·sinθ",
      desc: "λ-caliper on the rings, the oblique-incidence triangle, and the sin θ = y/y₀ protractor.",
    },
    {
      href: "/boundary",
      title: "Boundary & Energy",
      accent: "hover:border-emerald-400/70",
      tag: "f never changes · I ∝ f²A²",
      desc: "Cycle counters across a boundary never drift; doubling buttons prove the intensity chain.",
    },
    {
      href: "/measurement",
      title: "Measurement",
      accent: "hover:border-orange-400/70",
      tag: "working CRO · λ = 2d rig",
      desc: "The two syllabus experiments as instruments — the CRO grades your reading of a hidden f.",
    },
    {
      href: "/radar-em",
      title: "Radar & EM Spectrum",
      accent: "hover:border-indigo-400/70",
      tag: "d⁴ machine · f = c/λ",
      desc: "The PkS/16π²d⁴ formula assembles itself as the pulse flies.",
    },
  ],
  superposition: [
    {
      href: "/superposition",
      title: "Principle",
      accent: "hover:border-fuchsia-400/70",
      tag: "pulses pass through · 2A cos(Δφ/2)",
      desc: "Two pulses cancel to a flat string, then emerge unchanged. Coherent vs randomised phase, side by side.",
    },
    {
      href: "/stationary-waves",
      title: "Stationary Waves",
      accent: "hover:border-lime-400/70",
      tag: "N–N = λ/2 · odd harmonics",
      desc: "Watch the flat moment at T/4, then see a closed pipe visibly skip every even harmonic.",
    },
    {
      href: "/interference",
      title: "Two-Source Interference",
      accent: "hover:border-rose-400/70",
      tag: "λ = ax/D · path difference",
      desc: "Fringes computed from real path lengths. Probe any point for a BRIGHT or DARK verdict.",
    },
    {
      href: "/diffraction",
      title: "Diffraction",
      accent: "hover:border-violet-400/70",
      tag: "sinθ = λ/b · Rayleigh",
      desc: "Wide gap vs narrow gap in a ripple tank, then two stars merging at the resolving limit.",
    },
    {
      href: "/grating",
      title: "Diffraction Grating",
      accent: "hover:border-amber-400/70",
      tag: "d sinθ = nλ · orders",
      desc: "Orders at true angles, impossible orders greyed out, white light fanning into real spectra.",
    },
  ],
};

function Grid({ sims }: { sims: Sim[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {sims.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          className={`rounded-xl border border-slate-800 bg-slate-900/40 p-4 transition-colors ${s.accent}`}
        >
          <h3 className="text-sm font-semibold text-slate-100">{s.title}</h3>
          <p className="mt-0.5 font-mono text-[10.5px] text-slate-500">{s.tag}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.desc}</p>
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  const labCount = TOPIC_ORDER.reduce((n, t) => n + LABS[t].length, 0);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
          The revision cards, made draggable
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          {labCount} labs across four H2 topics. Every lab names the cards it
          proves, and real physics runs under every slider.
        </p>
      </div>

      <div className="mb-10 grid gap-3 sm:grid-cols-2">
        <Link
          href="/cards"
          className="flex items-center justify-between rounded-xl border border-cyan-500/40 bg-cyan-500/5 px-5 py-4 transition-colors hover:border-cyan-400"
        >
          <div>
            <h2 className="font-medium text-slate-100">Cards Explorer</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Search all {CARDS.length} cards — claim, explanation, proof.
            </p>
          </div>
          <span className="text-lg text-cyan-400">→</span>
        </Link>
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-5 py-4">
          <h2 className="text-sm font-medium text-slate-300">
            Not sure where to start? Do these three:
          </h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Link href="/shm-graphs" className="rounded-full bg-teal-500/10 px-3 py-1 text-teal-300 hover:bg-teal-500/20">
              1 · SHM Test
            </Link>
            <Link href="/polarisation" className="rounded-full bg-violet-500/10 px-3 py-1 text-violet-300 hover:bg-violet-500/20">
              2 · Polarisation
            </Link>
            <Link href="/orbits" className="rounded-full bg-cyan-500/10 px-3 py-1 text-cyan-300 hover:bg-cyan-500/20">
              3 · Orbits
            </Link>
          </div>
        </div>
      </div>

      {TOPIC_ORDER.map((t) => (
        <section key={t} className="mb-10">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            {TOPICS[t].label}
            <span className="ml-2 text-slate-700">
              {LABS[t].length} labs · {CARDS.filter((c) => c.topic === t).length} cards
            </span>
          </h2>
          <Grid sims={LABS[t]} />
        </section>
      ))}

      <p className="mt-10 text-[11px] text-slate-600">
        Companions to the Gravitation, Oscillations and Wave Motion revision PDFs.
      </p>
    </div>
  );
}
