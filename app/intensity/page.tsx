import type { Metadata } from "next";
import IntensityLab from "@/components/intensity/IntensityLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Intensity & Spreading Lab — Physics Sims",
  description:
    "Interactive 3D intensity lab: one source power spread over a sphere, hemisphere, ripple ring, or laser beam — exact 1/r², 1/r and constant laws, a draggable detector, and a total-power readout that never changes.",
};

export default function IntensityPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <IntensityLab />
    </>
  );
}
