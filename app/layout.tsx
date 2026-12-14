import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PhysicsLab — H2 3D Simulations",
  description:
    "Interactive 3D simulations for H2 Physics 9749: Gravitational Field, Oscillations, Wave Motion and Superposition",
};

const MENUS: { label: string; items: { href: string; label: string }[] }[] = [
  {
    label: "Gravitation",
    items: [
      { href: "/gravity-field", label: "Field & Force" },
      { href: "/gravity-potential", label: "Potential & Energy" },
      { href: "/orbits", label: "Circular Orbits" },
    ],
  },
  {
    label: "Oscillations",
    items: [
      { href: "/mass-spring", label: "Mass–Spring" },
      { href: "/pendulum", label: "Pendulum" },
      { href: "/shm-graphs", label: "SHM Test & Graphs" },
      { href: "/shm-energy", label: "Energy in SHM" },
      { href: "/circular-shm", label: "Circular ↔ SHM" },
      { href: "/resonance", label: "Resonance & Damping" },
    ],
  },
  {
    label: "Waves",
    items: [
      { href: "/wave-anatomy", label: "Wave Anatomy" },
      { href: "/longitudinal", label: "Longitudinal & Sound" },
      { href: "/polarisation", label: "Polarisation" },
      { href: "/intensity", label: "Intensity & Spreading" },
      { href: "/wavefronts", label: "Wavefronts & Geometry" },
      { href: "/boundary", label: "Boundary & Energy" },
      { href: "/measurement", label: "Measurement" },
      { href: "/radar-em", label: "Radar & EM" },
    ],
  },
  {
    label: "Superposition",
    items: [
      { href: "/superposition", label: "Principle" },
      { href: "/stationary-waves", label: "Stationary Waves" },
      { href: "/interference", label: "Two-Source Interference" },
      { href: "/diffraction", label: "Diffraction" },
      { href: "/grating", label: "Diffraction Grating" },
    ],
  },
];

function Dropdown({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  return (
    <div className="group relative">
      <button className="flex items-center gap-1 py-2 text-sm text-slate-400 transition-colors group-hover:text-slate-100">
        {label}
        <svg width="10" height="10" viewBox="0 0 10 10" className="mt-0.5 opacity-60">
          <path d="M2 3.5 L5 6.5 L8 3.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </button>
      <div className="invisible absolute left-0 top-full z-50 min-w-52 rounded-xl border border-slate-800 bg-[#0d1320] p-1.5 opacity-0 shadow-2xl transition-all group-hover:visible group-hover:opacity-100">
        {items.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="block rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800/70 hover:text-white"
          >
            {n.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#0b0f17]/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
            <Link href="/" className="font-semibold tracking-tight text-slate-100">
              Physics<span className="text-cyan-400">Lab</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-x-5">
              <Link href="/cards" className="py-2 text-sm text-slate-400 transition-colors hover:text-slate-100">
                Cards
              </Link>
              {MENUS.map((m) => (
                <Dropdown key={m.label} label={m.label} items={m.items} />
              ))}
            </nav>
            <span className="ml-auto hidden text-xs text-slate-600 lg:block">H2 Physics 9749</span>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
