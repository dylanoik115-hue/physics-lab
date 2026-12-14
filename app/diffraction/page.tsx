import type { Metadata } from "next";
import DiffractionLab from "@/components/diffraction/DiffractionLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Diffraction & Resolving Power Lab — Physics Sims",
  description:
    "Interactive diffraction lab: a computed Huygens ripple tank for wide-gap vs narrow-gap spreading, the true sinc² single-slit pattern with sinθ = λ/b marked on both sides, and the Rayleigh criterion θ ≈ λ/b drawn as two star images merging.",
};

export default function DiffractionPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <DiffractionLab />
    </>
  );
}
