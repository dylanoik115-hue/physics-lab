import type { Metadata } from "next";
import ShmEnergyLab from "@/components/shm-energy/ShmEnergyLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Energy in SHM Lab — Physics Sims",
  description:
    "Interactive energy lab for H2 Physics oscillations: KE = ½mω²(x₀²−x²) and PE = ½mω²x² plotted live against displacement and against time, showing the energy graphs running at 2f while displacement runs at f, the standard fractions at x₀/2 and x₀/√2, E ∝ x₀² and E ∝ f², and the vertical-spring GPE/EPE/KE breakdown.",
};

export default function ShmEnergyPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <ShmEnergyLab />
    </>
  );
}
