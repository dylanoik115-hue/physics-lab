const points: Array<{ color: string; head: string; body: string }> = [
  {
    color: "#a78bfa",
    head: "SHM is a projection",
    body: "Uniform circular motion at angular speed ω, viewed edge-on (the shadow), IS simple harmonic motion with the same ω. The radius of the circle is the amplitude x₀.",
  },
  {
    color: "#34d399",
    head: "v leads x by π/2",
    body: "The shadow is fastest sweeping through equilibrium (the peg moves parallel to the screen) and momentarily at rest at ±x₀ (the peg moves along the beam). So v peaks a quarter period before x — its phasor sits 90° ahead.",
  },
  {
    color: "#f59e0b",
    head: "a is antiphase with x",
    body: "a leads v by another π/2, which puts it 180° from x: whenever x is positive, a is equally negative. That is the geometric face of a = −ω²x — the defining equation of SHM.",
  },
  {
    color: "#94a3b8",
    head: "One revolution = one period",
    body: "Each full turn of the peg is exactly one oscillation of the shadow: 2π rad of phase per cycle. A quarter turn = T/4 = a 90° phase step — check it against the T/4 gridlines.",
  },
];

export default function NoticeCard() {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-slate-200">
          What to notice
        </summary>
        <ul className="mt-3 space-y-3">
          {points.map((p) => (
            <li key={p.head} className="flex gap-2.5">
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <p className="text-[13px] leading-snug text-slate-400">
                <span className="font-medium text-slate-200">{p.head}.</span> {p.body}
              </p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
