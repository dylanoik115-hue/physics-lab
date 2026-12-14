import type { Metadata } from "next";
import CircularShmLab from "@/components/circular-shm/CircularShmLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Circular Motion ↔ SHM — Phase Relationships",
  description:
    "Rotating peg and shadow in 3D: SHM as the projection of uniform circular motion, with phasors showing why v leads x by π/2 and a is antiphase with x.",
};

export default function CircularShmPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <CircularShmLab />
    </>
  );
}
