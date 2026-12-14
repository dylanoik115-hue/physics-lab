import type { Metadata } from "next"
import PolarisationLab from "@/components/polarisation/PolarisationLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Polarisation Lab — Waves",
  description:
    "Interactive 3D polarisation simulation for H2 Physics 9749: transverse vs longitudinal waves through a slot, why sound cannot be polarised, unpolarised light halving, Malus's law cos² curve and the crossed-polars middle-filter paradox.",
}

export default function PolarisationPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <PolarisationLab />
    </>
  );
}
