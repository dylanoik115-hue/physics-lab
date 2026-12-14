import type { Metadata } from "next";
import ResonanceLab from "@/components/resonance/ResonanceLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Resonance & Damping Lab",
  description:
    "Interactive forced-oscillation, resonance-curve and damping simulation for H2 Physics (9749) — Oscillations.",
};

export default function ResonancePage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <ResonanceLab />
    </>
  );
}
