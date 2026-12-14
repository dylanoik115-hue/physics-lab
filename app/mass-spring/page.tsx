import type { Metadata } from "next"
import MassSpringLab from "@/components/mass-spring/MassSpringLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Mass–Spring Lab — Oscillations",
  description:
    "Interactive 3D vertical mass–spring SHM simulation for H2 Physics 9749: RK4 integration, live x/v/a graphs, energy bars and damping.",
}

export default function MassSpringPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <MassSpringLab />
    </>
  );
}
