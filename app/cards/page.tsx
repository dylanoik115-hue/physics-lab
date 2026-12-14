import { CardsBrowser } from "@/components/shared/CardsBrowser";

export const metadata = { title: "Cards Explorer — PhysicsLab" };

export default function CardsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
          Cards Explorer
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Search a card, tap it, prove it.
        </p>
      </div>
      <CardsBrowser />
    </div>
  );
}
