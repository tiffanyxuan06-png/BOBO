// Life Replay card content (prompt 4-E; PRD F11; App Flow S13, Journey 7). No DOM, so `bun test` checks it.
//
// cardLines() is the ONLY source of text for the canvas: a hidden stat is left out here, before drawing,
// so it can never reach the PNG. Dates come from the data (GET /api/replay), never from the design.

// The 5 private stats, hidden by default (PRD F11: "Stress, HRV, HP, chat text and memory notes").
export const PRIVATE_DEFAULT = ["stress", "hrv", "hp", "chat", "notes"];
// Every stat on the cards has an eye toggle (same list as server/replay.ts ALL_STATS).
export const ALL_STATS = ["meals", "rests", "quests", "checkins", "weather", "unlocks", "hugs", "persona", ...PRIVATE_DEFAULT];

export const STAT_LABELS = {
  meals: "Meals", rests: "Rests", quests: "Quests", checkins: "Check-ins", weather: "Mood weather",
  unlocks: "Unlocks", hugs: "Hugs", persona: "Persona", stress: "Watch stress", hrv: "HRV", hp: "HP",
  chat: "Chats", notes: "Memory note",
};

export const SLIDES = [
  { id: "hello", title: "Hello", stats: [] },
  { id: "wins", title: "Top wins", stats: ["meals", "rests", "quests", "checkins"] },
  { id: "weather", title: "Mood weather", stats: ["weather"] },
  { id: "room", title: "Room and friends", stats: ["unlocks", "hugs"] },
  { id: "persona", title: "Persona", stats: ["persona"] },
  { id: "summary", title: "Summary", stats: ALL_STATS },
];

export const REPLAY_TEXT = {
  loading: "Drawing your week…", // App Flow §4, S13 row
  empty: "Not enough this week yet. Log a few things and come back.",
  error: "Couldn't make the card.",
  downloaded: "Saved to your downloads", // App Flow Journey 7 step 4
  shared: "Shared",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parts = (day) => {
  const [y, m, d] = day.split("-").map(Number);
  return { y, m, d, weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] };
};

/** "25 Nov – 1 Dec 2026", "1 – 7 Dec 2026", "29 Dec 2026 – 4 Jan 2027": always from the data. */
export function weekLabel({ start, end }) {
  const a = parts(start);
  const b = parts(end);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${a.d} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

// PRD F08: moods as weather, never scores.
const WEATHER_WORD = { happy: "sunny", calm: "calm", tired: "sleepy", stressed: "rainy", sad: "rainy", angry: "stormy" };

/** "Mostly sunny with a rainy Saturday" (PRD F11 example). */
export function weatherSummary(days) {
  const words = days.filter((d) => d.mood).map((d) => ({ word: WEATHER_WORD[d.mood], day: parts(d.date).weekday }));
  if (!words.length) return "A quiet week, no check-ins yet";
  const tally = new Map();
  for (const w of words) tally.set(w.word, (tally.get(w.word) ?? 0) + 1);
  const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0][0];
  const other = words.find((w) => w.word !== top);
  return other ? `Mostly ${top} with a ${other.word} ${other.day}` : `Mostly ${top}`;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const WIN_TEXT = {
  meals: (n) => plural(n, "meal logged", "meals logged"),
  rests: (n) => plural(n, "rest", "rests"),
  quests: (n) => plural(n, "quest done", "quests done"),
  checkins: (n) => plural(n, "check-in", "check-ins"),
};
const ROOM_ITEM_TEXT = { picnic_blanket: "a picnic blanket", cozy_bedroom: "a cozy bedroom" };
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Visible win stats with a count above zero. The Top wins slide shows up to 3; the summary shows them all. */
function winLines(data, hidden, max = 3) {
  return ["meals", "rests", "quests", "checkins"]
    .filter((k) => !hidden.includes(k) && (data.wins?.[k] ?? 0) > 0)
    .slice(0, max)
    .map((k) => ({ text: WIN_TEXT[k](data.wins[k]), stat: k, size: "big" }));
}

function weatherLines(data, hidden) {
  if (hidden.includes("weather")) return [];
  return [
    { text: weatherSummary(data.weather ?? []), stat: "weather", size: "big" },
    { text: (data.weather ?? []).map((d) => d.icon ?? "·").join("  "), stat: "weather", size: "big" },
  ];
}

function roomLines(data, hidden) {
  const lines = [];
  if (!hidden.includes("unlocks")) {
    const items = (data.unlocks?.items ?? []).map((i) => ROOM_ITEM_TEXT[i]).filter(Boolean);
    if (items.length) lines.push({ text: `BOBO got ${items.join(" and ")}`, stat: "unlocks", size: "big" });
    for (const c of data.unlocks?.colours ?? []) lines.push({ text: `New colour: ${capital(c)}`, stat: "unlocks", size: "body" });
  }
  if (!hidden.includes("hugs") && data.hugs > 0) lines.push({ text: plural(data.hugs, "hug from friends", "hugs from friends"), stat: "hugs", size: "big" });
  return lines;
}

function privateLines(data, hidden) {
  const p = data.private ?? {};
  const out = [];
  const add = (stat, value, text) => !hidden.includes(stat) && value != null && out.push({ text, stat, size: "body" });
  add("stress", p.stress, `Watch stress: mostly ${p.stress}`);
  add("hrv", p.hrv, `Average HRV ${p.hrv} ms`);
  add("hp", p.hp, `HP ${p.hp}%`);
  add("chat", p.chat, plural(p.chat, "chat with BOBO", "chats with BOBO"));
  add("notes", p.notes, `Best memory: ${p.notes}`);
  return out;
}

const personaLine = (data, hidden) => (hidden.includes("persona") || !data.persona ? [] : [{ text: `The ${data.persona}`, stat: "persona", size: "title" }]);

/** The text a slide draws, top to bottom. Hidden stats are never in it. */
export function cardLines(slideId, data, hidden) {
  const name = data.pet?.name ?? "BOBO";
  const week = { text: weekLabel(data.week), stat: null, size: "body" };
  switch (slideId) {
    case "hello":
      return [{ text: "Your week with BOBO", stat: null, size: "title" }, week, { text: `Hello from ${name}!`, stat: null, size: "big" }];
    case "wins": {
      const wins = winLines(data, hidden);
      return [{ text: "Top wins", stat: null, size: "title" }, ...(wins.length ? wins : [{ text: "Small steps count too", stat: null, size: "big" }])];
    }
    case "weather":
      return [{ text: "Mood weather", stat: null, size: "title" }, ...weatherLines(data, hidden)];
    case "room": {
      const room = roomLines(data, hidden);
      return [{ text: "Room and friends", stat: null, size: "title" }, ...(room.length ? room : [{ text: "A cozy week at home", stat: null, size: "big" }])];
    }
    case "persona":
      return [{ text: "This week you were", stat: null, size: "body" }, ...personaLine(data, hidden)];
    case "summary":
      return [
        { text: `My week with ${name}`, stat: null, size: "title" },
        week,
        ...winLines(data, hidden, 4).map((l) => ({ ...l, size: "body" })),
        ...weatherLines(data, hidden).slice(0, 1).map((l) => ({ ...l, size: "body" })),
        ...roomLines(data, hidden).map((l) => ({ ...l, size: "body" })),
        ...personaLine(data, hidden).map((l) => ({ ...l, size: "big" })),
        ...privateLines(data, hidden),
        { text: "#MyBOBOWeek", stat: null, size: "big" },
      ];
    default:
      return [];
  }
}

/** The short footer link: no protocol, no trailing slash; a clear placeholder until the Santai link exists. */
export function footerUrl(appUrl) {
  if (!appUrl) return "Link coming soon (placeholder)";
  return appUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/** Flip one stat's eye toggle. */
export const toggleHidden = (hidden, key) => (hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key]);
