import type { Metadata } from "next"
import BoundaryLab from "@/components/boundary/BoundaryLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Boundary & Energy Lab — Waves",
  description:
    "Interactive H2 Physics 9749 waves lab: frequency invariance at a medium boundary, the I ∝ f²A² intensity chain from SHM, and spreading (1/r) vs damping (exponential) amplitude decay.",
}

export default function BoundaryPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <BoundaryLab />
    </>
  );
}
