import type { Metadata } from "next"
import WavefrontsLab from "@/components/wavefronts/WavefrontsLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Wavefronts, Rays & Phase Geometry — Waves",
  description:
    "Interactive 3D wavefront lab for H2 Physics 9749: point-source rings spaced λ apart, plane waves, oblique incidence with Δx = d·sinθ → Δφ, and a draggable phase protractor for the sin θ = y/y₀ trig method.",
}

export default function WavefrontsPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <WavefrontsLab />
    </>
  );
}
