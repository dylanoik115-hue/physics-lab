import type { Metadata } from "next";
import InterferenceLab from "@/components/interference/InterferenceLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Two-Source Interference Lab — Physics Sims",
  description:
    "Interactive two-source interference lab: the field is computed from true path lengths at every pixel, a draggable probe reads S₁P, S₂P and Δ/λ with a bright/dark verdict, fringe spacing is measured off the pattern and checked against λD/a, and each coherence condition can be broken one at a time.",
};

export default function InterferencePage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <InterferenceLab />
    </>
  );
}
