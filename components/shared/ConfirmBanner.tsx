"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { CARDS } from "@/lib/cards";

function Inner() {
  const sp = useSearchParams();
  const slug = sp.get("confirm");
  if (!slug) return null;
  const card = CARDS.find((c) => c.slug === slug);
  if (!card) return null;
  return (
    <div className="mx-auto mb-6 max-w-7xl rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
          Confirming card
        </span>
        <Link
          href={`/cards/${card.slug}`}
          className="font-medium text-slate-100 underline-offset-2 hover:underline"
        >
          {card.title}
        </Link>
      </div>
      {card.prove && (
        <ol className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-300">
          {card.prove.steps.map((s, i) => (
            <li key={i} className="list-none">
              <span className="mr-1 font-bold text-emerald-400">{i + 1}.</span>
              {s}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Drop into any lab page; shows a guided banner when the URL has ?confirm=<card-slug>. */
export function ConfirmBanner() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
