import type { Metadata } from "next"
import WaveAnatomyLab from "@/components/wave-anatomy/WaveAnatomyLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Wave Anatomy Lab — Waves",
  description:
    "Interactive 3D transverse progressive wave for H2 Physics 9749: bead-chain string, snapshot vs y–t graphs, live Δφ between two picked particles, v = fλ crest tracking, ghost-profile wave-shift trick.",
}

export default function WaveAnatomyPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <WaveAnatomyLab />
    </>
  );
}
