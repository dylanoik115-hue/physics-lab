import type { Metadata } from "next"
import LongitudinalLab from "@/components/longitudinal/LongitudinalLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Longitudinal & Sound Lab — Waves",
  description:
    "Interactive 3D longitudinal sound wave in a tube for H2 Physics 9749: travelling compressions and rarefactions, aligned s–x and Δp–x graphs with a λ/4 shift, λ vs λ/2 markers and live pattern-speed measurement.",
}

export default function LongitudinalPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <LongitudinalLab />
    </>
  );
}
