// SEAB H2 Physics 9749 topic numbering — the single source of truth for labels.
// Gravitational Field = 7, Oscillations = 10, Wave Motion = 11, Superposition = 12.

export type TopicKey = "gravitation" | "oscillations" | "waves" | "superposition";

export const TOPICS: Record<
  TopicKey,
  { number: number; name: string; short: string; label: string }
> = {
  gravitation: {
    number: 7,
    name: "Gravitational Field",
    short: "Gravitation",
    label: "Topic 7 · Gravitational Field",
  },
  oscillations: {
    number: 10,
    name: "Oscillations",
    short: "Oscillations",
    label: "Topic 10 · Oscillations",
  },
  waves: {
    number: 11,
    name: "Wave Motion",
    short: "Waves",
    label: "Topic 11 · Wave Motion",
  },
  superposition: {
    number: 12,
    name: "Superposition",
    short: "Superposition",
    label: "Topic 12 · Superposition",
  },
};

/** Syllabus order, for consistent display everywhere. */
export const TOPIC_ORDER: TopicKey[] = [
  "gravitation",
  "oscillations",
  "waves",
  "superposition",
];
