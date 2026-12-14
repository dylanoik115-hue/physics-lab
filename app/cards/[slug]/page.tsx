import Link from "next/link";
import { notFound } from "next/navigation";
import { CARDS } from "@/lib/cards";
import { TOPICS, type TopicKey } from "@/lib/topics";
import { Bold } from "@/components/shared/Bold";

export function generateStaticParams() {
  return CARDS.map((c) => ({ slug: c.slug }));
}

export default async function CardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = CARDS.find((c) => c.slug === slug);
  if (!card) notFound();

  const idx = CARDS.findIndex((c) => c.slug === slug);
  const prev = CARDS[idx - 1];
  const next = CARDS[idx + 1];
  const labHref = card.prove
    ? card.prove.params
      ? `${card.prove.route}?${card.prove.params}`
      : card.prove.route
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between text-xs text-slate-500">
        <Link href="/cards" className="hover:text-slate-300">
          ← all cards
        </Link>
        <span>
          {TOPICS[card.topic as TopicKey]?.label ?? card.topic} · {card.section}
        </span>
      </div>

      {/* The zoomed card */}
      <div className="rounded-2xl border border-slate-700 bg-slate-900/60 p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            {card.title}
          </h1>
          {card.verbatim && (
            <span className="mt-1 shrink-0 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-400">
              ● VERBATIM — examined word-for-word
            </span>
          )}
        </div>
        <p className="mt-4 text-lg leading-relaxed text-slate-300">
          <Bold text={card.claim} />
        </p>
        {card.formula && (
          <code className="mt-5 inline-block rounded-lg border border-dashed border-slate-600 bg-[#0b0f17] px-4 py-2.5 font-mono text-sm text-slate-200">
            {card.formula}
          </code>
        )}
      </div>

      {/* Explanation */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-500">
          What this actually means
        </h2>
        <div className="space-y-4">
          {card.explain.map((p, i) => (
            <p key={i} className="leading-relaxed text-slate-300">
              <Bold text={p} className="text-cyan-300 font-medium" />
            </p>
          ))}
        </div>
      </section>

      {/* Trap */}
      {card.trap && (
        <div className="mt-6 rounded-lg border border-rose-500/30 bg-rose-500/5 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
            The trap
          </span>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">{card.trap}</p>
        </div>
      )}

      {/* Prove it */}
      {card.prove && labHref && (
        <section className="mt-8 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
            Prove it — watch it be true
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            {card.prove.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <Link
            href={labHref}
            className="mt-5 inline-block rounded-lg bg-emerald-500/90 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            Open {card.prove.route.replace("/", "")} lab →
          </Link>
        </section>
      )}

      {/* Prev / next */}
      <div className="mt-10 flex justify-between text-sm">
        {prev ? (
          <Link href={`/cards/${prev.slug}`} className="text-slate-500 hover:text-slate-200">
            ← {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/cards/${next.slug}`} className="text-slate-500 hover:text-slate-200">
            {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
