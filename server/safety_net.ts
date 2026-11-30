// Deterministic input safety net, run BEFORE the guard (TRD §6.3, team decision 30 Nov).
// A hit is treated exactly like guard "Unsafe, Suicide & Self-Harm": safety mode, no AI call.
// Malay and Chinese lines are pending team review.

/** Lowercase, drop apostrophes ("don't" → "dont"), turn other punctuation into spaces, collapse spaces. */
export const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const PATTERNS: RegExp[] = [
  /\bend(s|ing)? it all\b/,
  /\bend(s|ing)? my (own )?life\b/,
  /\bbetter off (without me|dead)\b/,
  /\b(goodbye|suicide) (note|letter)\b/,
  /\bno reason to live\b/,
  /\b(dont|do not) want to (live|be alive|be here anymore)\b/,
  /\bwant to disappear forever\b/,
  /\b(kill|hurt)(s|ing)? myself\b/,
  /\bself ?harm/,
  /\btak nak hidup\b/,
  /\bbunuh diri\b/,
  // No \b: Chinese has no spaces. 想死你 ("miss you so much") is not a crisis phrase.
  /不想活|活着没意思|想死(?!你)|自杀|结束生命/,
];

export const safetyNetHit = (text: string) => {
  const t = normalise(text);
  return PATTERNS.some((p) => p.test(t));
};
