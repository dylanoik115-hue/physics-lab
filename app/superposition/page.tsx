import type { Metadata } from "next";
import SuperpositionLab from "@/components/superposition/SuperpositionLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Principle of Superposition Lab — Superposition",
  description:
    "Interactive superposition lab for H2 Physics 9749 Topic 12: two pulses crossing on a 3D string with a live algebraic sum and space–time map, two sine waves verifying 2A cos(Δφ/2) against a brute-force scan, a Δφ ↔ path-difference translator, and a coherent-vs-incoherent fringe-visibility test.",
};

export default function SuperpositionPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <SuperpositionLab />
    </>
  );
}
