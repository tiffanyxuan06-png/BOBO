// Knowledge base and memory retrieval (TRD §6.4): no embeddings, no extra AI call.
// The 5 files in knowledge/ are split into passages at "##" headings at start-up. A query and each passage
// are tokenised (lower-case, no punctuation, no stop-words); score = sum over the query's words found in the
// passage of log(N / df). Top k with score > 0. bobo_limits.md is always included when the query mentions
// HP, revive, die or death. Saved memories use the same scoring on title + text.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const KNOWLEDGE_DIR = join(import.meta.dir, "..", "knowledge");

// Short English (and a few Malay) function words that carry no topic.
const STOP = new Set(
  ("a about after again all am an and any are as at be been before being but by can cant could did didnt do does " +
    "doesnt dont down for from get go going got had has have having he her here hers him his how i im if in into is " +
    "isnt it its ive just keep let lets like me more most my no not now of off on once only or other our out over " +
    "really same she should so some still such than that thats the their them then there these they this those " +
    "through to too up very was wasnt we were what when where which while who why will with wont would you youre " +
    "your yours any every much many also even well yes ok okay " +
    "saya aku nak ke dan yang ini itu tak ada dah je lah pun la")
    .split(/\s+/),
);

/** Lower-case words without punctuation or stop-words ("can't" → "cant", then dropped). */
export function tokenise(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

export type Passage = { file: string; heading: string; text: string; tokens: Set<string> };

let cache: { passages: Passage[]; df: Map<string, number> } | null = null;

function build() {
  const passages: Passage[] = [];
  for (const file of readdirSync(KNOWLEDGE_DIR).filter((f) => f.endsWith(".md")).sort()) {
    const body = readFileSync(join(KNOWLEDGE_DIR, file), "utf8");
    for (const section of body.split(/^## /m).slice(1)) {
      const [heading = "", ...rest] = section.split("\n");
      const text = rest.join("\n").trim();
      passages.push({ file, heading: heading.trim(), text, tokens: new Set(tokenise(`${heading} ${text}`)) });
    }
  }
  const df = new Map<string, number>();
  for (const p of passages) for (const t of p.tokens) df.set(t, (df.get(t) ?? 0) + 1);
  return { passages, df };
}

export function loadPassages(): Passage[] {
  cache ??= build();
  return cache.passages;
}

function score(query: string[], tokens: Set<string>, df: Map<string, number>, n: number): number {
  let s = 0;
  for (const q of new Set(query)) if (tokens.has(q)) s += Math.log(n / (df.get(q) ?? n));
  return s;
}

const LIMITS_TOPIC = /\b(hp|revives?|reviv\w*|die|dies|dying|died|dead|death)\b/i;

/** Top k knowledge passages for the user's message (score > 0), plus bobo_limits.md for HP / death questions. */
export function retrieve(query: string, k = 3): Passage[] {
  const passages = loadPassages();
  const { df } = cache!;
  const q = tokenise(query);
  const ranked = passages
    .map((p) => ({ p, s: score(q, p.tokens, df, passages.length) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  let top = ranked.slice(0, k).map((x) => x.p);
  if (LIMITS_TOPIC.test(query) && !top.some((p) => p.file === "bobo_limits.md")) {
    const limits = ranked.find((x) => x.p.file === "bobo_limits.md")?.p ?? passages.find((p) => p.file === "bobo_limits.md" && /hp/i.test(p.heading))!;
    top = [...top.slice(0, k - 1), limits];
  }
  return top;
}

export type MemoryLike = { id: number; title: string; text: string };

/** Saved memories with the same scoring on title + text (TRD §6.4), top k with score > 0. */
export function rankMemories<M extends MemoryLike>(query: string, memories: M[], k = 3): M[] {
  const docs = memories.map((m) => ({ m, tokens: new Set(tokenise(`${m.title} ${m.text}`)) }));
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.tokens) df.set(t, (df.get(t) ?? 0) + 1);
  const q = tokenise(query);
  // +1 keeps a word that appears in every memory from scoring 0 when there are only a few memories.
  return docs
    .map((d) => ({ m: d.m, s: score(q, d.tokens, df, docs.length + 1) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.m);
}
