import type { Metadata } from "next";
import OrbitsLab from "@/components/orbits/OrbitsLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Circular Orbits & Satellites Lab — Physics Sims",
  description:
    "Interactive 3D orbits lab: drag the radius and watch T² vs r³ build a straight line whose gradient is 4π²/GM, break each geostationary condition and see the ground track drift, read KE = −½PE and E = −KE live at every radius, and switch on air resistance to watch a decaying satellite lose energy while its speed rises.",
};

export default function OrbitsPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <OrbitsLab />
    </>
  );
}
