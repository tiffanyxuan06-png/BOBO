// S13 Save recap: the screen and the saved picture draw from the same slide blocks (recap_rules), so the
// picture always matches the slide on screen. No DOM here; the drawing is checked in a real browser.
import { describe, expect, test } from "bun:test";
import { recapSlideBlocks, recapSlideEmotes } from "../public/js/recap_rules.js";
import { renderRecap } from "../public/js/views/recap.js";
import { installDom, settle } from "./fake_dom";

const SLIDES = [
  { kind: "week", start: "2026-11-28", end: "2026-12-04" },
  { kind: "mood", word: "Calm", days_checked: 2, strip: [{ date: "2026-11-28", mood: "calm" }, { date: "2026-11-29", mood: null }, { date: "2026-11-30", mood: "happy" }] },
  { kind: "memories", count: 1, items: [{ title: "Teh tarik with Mei", memory_date: "2026-11-29", mood: "happy", mood_source: "user" }] },
  { kind: "proud", checkins: 3, water: 8, good_nights: 7 },
];
const texts = (blocks: any[]) => JSON.stringify(blocks);

describe("recap slide blocks (one description for the screen and the saved picture)", () => {
  test("week: BOBO, the title and the dates", () => {
    const b = recapSlideBlocks(SLIDES[0]);
    expect(b.map((x: any) => x.type)).toEqual(["pet", "title", "muted"]);
    expect(b[1].text).toBe("Your week with BOBO");
    expect(b[2].text).toContain("28 Nov");
  });
  test("mood: the word, a strip with empty days, the check-in line and the mood's face", () => {
    const b = recapSlideBlocks(SLIDES[1]);
    expect(b.map((x: any) => x.type)).toEqual(["label", "title", "strip", "muted", "pet"]);
    expect(b[1].text).toBe("Mostly calm");
    expect(b[2].days.map((d: any) => d.mood)).toEqual(["calm", null, "happy"]);
    expect(b[2].days[1].emote).toBeNull();
    expect(b[3].text).toBe("You checked in 2 of 7 days.");
  });
  test("memories: titles and dates only, never notes", () => {
    const b = recapSlideBlocks({ ...SLIDES[2], items: [{ ...SLIDES[2].items[0], note: "private words" }] });
    expect(b[2].items[0]).toMatchObject({ title: "Teh tarik with Mei", mood: "happy" });
    expect(texts(b)).not.toContain("private words");
    expect(recapSlideBlocks({ kind: "memories", count: 0, items: [] })[2].type).toBe("muted");
  });
  test("proud: the three numbers with their words", () => {
    const b = recapSlideBlocks(SLIDES[3]);
    expect(b[2].items).toEqual([{ value: "3", label: "check-ins" }, { value: "8", label: "glasses" }, { value: "7", label: "good nights" }]);
  });
  test("the faces to load cover every BOBO on the slide", () => {
    expect(recapSlideEmotes(recapSlideBlocks(SLIDES[1])).sort()).toEqual([18, 9].sort()); // calm (strip and big face) and happy
  });
});

test("the recap screen shows each slide from the same blocks the saved picture uses", async () => {
  const undo = installDom("/memories/recap");
  const g: any = globalThis;
  const hadMatch = "matchMedia" in g;
  g.matchMedia ??= () => ({ matches: true }); // reduced motion: slides wait for a tap
  try {
    const ctx: any = { api: { recap: async () => ({ slides: SLIDES }) }, onLeave() {}, navigate() {}, toast() {}, store: { state: { model: null } } };
    const root: any = renderRecap(ctx);
    await settle();
    for (const [i, s] of SLIDES.entries()) {
      for (const b of recapSlideBlocks(s).filter((x: any) => x.text)) expect(root.textContent).toContain(b.text);
      // 7 Dec 2026: share cards moved here from Memories: a Share button beside Pause, on the last slide only
      const share = root.querySelector('.recap-row a.recap-btn[href="/memories/replay"]');
      if (i < SLIDES.length - 1) expect(share).toBeNull();
      else {
        expect(share.getAttribute("aria-label")).toBe("Make share cards");
        const row = root.querySelector(".recap-row").childNodes; // Pause first, Share on its right
        expect(row[0]).toBe(root.querySelector(".recap-row button"));
        expect(row[1]).toBe(share);
      }
      if (i < SLIDES.length - 1) await root.querySelector(".recap-zone.right").fire("click");
    }
    expect(root.querySelectorAll(".stat b").map((b: any) => b.textContent)).toEqual(["3", "8", "7"]);
    expect(root.querySelector(".recap-end .btn.primary").textContent).toBe("Save recap");
  } finally {
    if (!hadMatch) delete g.matchMedia;
    undo();
  }
});
