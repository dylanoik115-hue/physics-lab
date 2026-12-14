"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CARDS } from "@/lib/cards";
import { TOPICS, TOPIC_ORDER, type TopicKey } from "@/lib/topics";
import { Bold } from "@/components/shared/Bold";

export function CardsBrowser() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<TopicKey | "all">("all");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const ranked = CARDS.filter(
      (c) =>
        (topic === "all" || c.topic === topic) &&
        (!needle ||
          c.title.toLowerCase().includes(needle) ||
          c.claim.toLowerCase().includes(needle) ||
          c.section.toLowerCase().includes(needle))
    );
    return ranked.sort(
      (a, b) =>
        TOPIC_ORDER.indexOf(a.topic as TopicKey) -
        TOPIC_ORDER.indexOf(b.topic as TopicKey)
    );
  }, [q, topic]);

  const groups = [...new Set(shown.map((c) => `${c.topic}|${c.section}`))];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search cards… (e.g. escape velocity, node, coherence)"
          className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:border-cyan-500/60 focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setTopic("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              topic === "all"
                ? "bg-cyan-500/20 text-cyan-300"
                : "bg-slate-800/60 text-slate-400 hover:text-slate-200"
            }`}
          >
            All
          </button>
          {TOPIC_ORDER.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                topic === t
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "bg-slate-800/60 text-slate-400 hover:text-slate-200"
              }`}
            >
              {TOPICS[t].short}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-600">{shown.length} cards</span>
      </div>

      {groups.map((key) => {
        const [t, s] = key.split("|");
        const cards = shown.filter((c) => c.topic === t && c.section === s);
        return (
          <div key={key} className="mb-8">
            <h3 className="mb-3 text-sm font-medium text-slate-400">
              <span className="text-slate-600">
                {TOPICS[t as TopicKey]?.label ?? t} ·{" "}
              </span>
              {s}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c) => (
                <Link
                  key={c.slug}
                  href={`/cards/${c.slug}`}
                  className="group rounded-lg border border-slate-800 bg-slate-900/40 p-4 transition-colors hover:border-cyan-500/60 hover:bg-slate-900/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-slate-100 group-hover:text-cyan-200">
                      {c.title}
                    </span>
                    {c.verbatim && (
                      <span className="shrink-0 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-400">
                        VERBATIM
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    <Bold text={c.claim} className="text-slate-400 font-medium" />
                  </p>
                </Link>
              ))}
            </div>
          </div>
        );
      })}

      {shown.length === 0 && (
        <p className="py-12 text-center text-sm text-slate-600">
          Nothing matches “{q}”. Try a formula word like <em>potential</em>,{" "}
          <em>fringe</em> or <em>damping</em>.
        </p>
      )}
    </div>
  );
}
