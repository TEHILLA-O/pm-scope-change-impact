export const SCORE = {
  scopeHalf: 0.0625,
  costHalf: 0.085,
  resourceHalf: 0.086,
  scheduleHalfDays: 7.7,
  weights: {
    scope: 0.3,
    budget: 0.25,
    resources: 0.2,
    timeline: 0.25,
  },
} as const;

/** Saturating map. `half` is the input that scores 50. Zero stays zero. */
export function saturate(value: number, half: number): number {
  if (value <= 0 || half <= 0) return 0;
  const ratio = value / half;
  return Math.round(100 * (ratio / (1 + ratio)));
}

export function overallScore(parts: {
  scope: number;
  budget: number;
  resources: number;
  timeline: number;
}): number {
  const { weights } = SCORE;
  const raw =
    parts.scope * weights.scope +
    parts.budget * weights.budget +
    parts.resources * weights.resources +
    parts.timeline * weights.timeline;
  return Math.round(raw);
}
