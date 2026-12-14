import type { Metadata } from "next"
import MeasurementLab from "@/components/measurement/MeasurementLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Measurement Lab — the two experiments",
  description:
    "H2 Physics 9749 LO (j) & (k): measure a hidden frequency on a working CRO, then map a stationary sound wave with a microphone to get λ and v = fλ.",
}

export default function MeasurementPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <MeasurementLab />
    </>
  );
}
