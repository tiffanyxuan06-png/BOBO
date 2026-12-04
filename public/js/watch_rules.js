// Watch screens (team picture, 4 Dec 2026): pure rules behind Health and Stress. Tested in test/watch_rules.test.ts.
// Input is GET /api/watch (own data only). Nothing here invents a number: no reading → nothing shown.

/**
 * Today's HRV against the person's own last 7 days (Health: "Within your usual range").
 * band = how far from the week's average (in %) still counts as usual. Needs 3 days with a reading to compare.
 * @returns {"usual" | "higher" | "lower" | null}
 */
export function hrvRange(latest, week, band) {
  const values = (week ?? []).map((d) => d.hrv).filter((v) => v != null);
  if (latest == null || values.length < 3) return null;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const diff = ((latest - mean) / mean) * 100;
  return Math.abs(diff) <= band ? "usual" : diff > 0 ? "higher" : "lower";
}

/** Points for the HRV 7-day line inside a w × h box with `pad` around it. Days with no reading are skipped. */
export function hrvChart(week, w, h, pad) {
  const days = week ?? [];
  const values = days.map((d) => d.hrv).filter((v) => v != null);
  if (!values.length) return [];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const stepX = days.length > 1 ? (w - 2 * pad) / (days.length - 1) : 0;
  return days.flatMap((d, i) => d.hrv == null ? [] : [{
    hrv: d.hrv,
    date: d.date,
    x: Math.round(pad + i * stepX),
    y: hi === lo ? Math.round(h / 2) : Math.round(pad + ((hi - d.hrv) / (hi - lo)) * (h - 2 * pad)),
  }]);
}

/** Water drops on Activity: one per reminder time (the goal), filled up to today's count. No goal → no drops. */
export const waterDrops = (count, goal) => (goal ? Array.from({ length: goal }, (_, i) => i < count) : []);
