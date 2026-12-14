import type { Metadata } from "next"
import StationaryWavesLab from "@/components/stationary-waves/StationaryWavesLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Stationary Waves Lab — Superposition",
  description:
    "Interactive stationary-wave lab for H2 Physics 9749 Topic 12: build a standing wave graphically from two opposed progressive waves, snap through t = 0 to T/2, drive a 3D string, closed pipe and open pipe through their harmonics with live λ/2 and λ/4 measurement brackets, and run a resonance tube with an end correction to measure λ from the difference of two resonance lengths.",
}

export default function StationaryWavesPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <StationaryWavesLab />
    </>
  )
}
