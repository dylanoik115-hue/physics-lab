import type { Metadata } from "next";
import GravityPotentialLab from "@/components/gravity-potential/GravityPotentialLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Potential & Energy Lab — Physics Sims",
  description:
    "Interactive gravitational potential lab: a draggable test mass on a real φ = −GM/r potential well, paired φ and g graphs with a live tangent proving g = −dφ/dr, a work-done tool for W = mΔφ, and an RK4 escape-velocity launcher that flips at exactly √(2GM/R).",
};

export default function GravityPotentialPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <GravityPotentialLab />
    </>
  );
}
