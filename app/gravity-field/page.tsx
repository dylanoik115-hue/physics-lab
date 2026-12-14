import type { Metadata } from "next";
import GravityFieldLab from "@/components/gravity-field/GravityFieldLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Gravitational Field & Force Lab — Physics Sims",
  description:
    "Interactive 3D gravitational field lab: inverse-square field vectors and field lines around a planet, a draggable test mass showing F = GMm/r², the g–r graph inside and outside the surface, and a numerically solved Earth–Moon neutral point.",
};

export default function GravityFieldPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <GravityFieldLab />
    </>
  );
}
