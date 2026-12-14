import type { Metadata } from "next"
import RadarEmLab from "@/components/radar-em/RadarEmLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Radar & EM Spectrum Lab — Waves",
  description:
    "Interactive radar d⁴ return-intensity machine and EM spectrum explorer for H2 Physics 9749: four-step formula assembler, log-log slope −4 vs −2, pulse energy, wavelength sweep with f = c/λ, and a 3D transverse E/B wave.",
}

export default function RadarEmPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <RadarEmLab />
    </>
  );
}
