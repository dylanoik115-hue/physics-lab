import type { Metadata } from "next";
import GratingLab from "@/components/grating/GratingLab";
import { ConfirmBanner } from "@/components/shared/ConfirmBanner";

export const metadata: Metadata = {
  title: "Diffraction Grating Lab — Physics Sims",
  description:
    "Interactive 3D diffraction grating: orders drawn at the real angles from d sin θ = nλ, a live table of every order with n_max = ⌊d/λ⌋, white-light spectra fanning out with red deviating most, a double-slit vs grating sharpness comparison, and a measure-the-wavelength mode.",
};

export default function GratingPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <ConfirmBanner />
      </div>
      <GratingLab />
    </>
  );
}
