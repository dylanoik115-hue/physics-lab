import type { Metadata } from "next"
import ShmGraphsLab from "@/components/shm-graphs/ShmGraphsLab"
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "The SHM Test & The Four Graphs Lab — Oscillations",
  description:
    "Interactive SHM lab for H2 Physics 9749 Topic 10: run candidate laws through the a = −ω²x test and watch only true SHM trace a straight line, build v–t and a–t from tangents drawn on the graph above, and verify v = ±ω√(x₀² − x²) on the v–x ellipse.",
}

export default function ShmGraphsPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <ShmGraphsLab />
    </>
  );
}
