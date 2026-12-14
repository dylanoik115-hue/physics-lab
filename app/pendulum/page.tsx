import type { Metadata } from "next";
import PendulumLab from "@/components/pendulum/PendulumLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner"

export const metadata: Metadata = {
  title: "Pendulum Lab — Physics Sims",
  description:
    "Interactive 3D simple pendulum: exact RK4 dynamics vs the small-angle SHM approximation, with measured period, variable g, and a 5° comparison twin.",
};

export default function PendulumPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6"><ConfirmBanner /></div>
      <PendulumLab />
    </>
  );
}
