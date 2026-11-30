// S4 Home (App Flow §3 "Home and logging", §4 states, §7 banner order; PRD F02, F06, F13, F14).
// Unstyled on purpose: the design teammate owns the look (CLAUDE.md rule 11).
import { el } from "../dom.js";
import { COPY, HP_RULES_TEXT, hpBand, pickBanner, questTarget, reviveStars, ROOM_ITEMS } from "../home_rules.js";
import { emoteFor, frameAt, growthLevel, reactionLength, STRESS_LOOKS } from "../pet.js";
import { petImage, setEmote } from "./pet_figure.js";

// BOBO's clock: the browser's plus the demo fast-forward offset from /api/me (0 for real accounts).
const petNow = (model) => Date.now() + (model.clock_offset_ms ?? 0);

export function renderHome(ctx) {
  const { store, onLeave } = ctx;
  const root = el("div", { class: "home" });
  let petLine = ""; // the one cheerful line after tapping BOBO
  let reactionTimer = null;

  const draw = () => {
    // Keep keyboard focus on the same control across redraws.
    const key = document.activeElement?.dataset?.key;
    root.replaceChildren(content());
    if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
    scheduleReaction();
  };

  // While a reaction plays (feel-with, eating, tap), swap only the image at each frame boundary.
  function scheduleReaction() {
    clearTimeout(reactionTimer);
    const { reaction, model } = store.state;
    if (!reaction || !model?.pet) return;
    const elapsed = Date.now() - reaction.startedAt;
    if (elapsed >= reactionLength(reaction.frames)) return;
    let t = 0;
    for (const f of reaction.frames) {
      t += f.ms;
      if (t > elapsed) break;
    }
    reactionTimer = setTimeout(() => {
      setEmote(root.querySelector(".room"), currentEmote(), model.pet.name);
      scheduleReaction();
    }, t - elapsed + 10);
  }

  function currentEmote() {
    const { model, reaction } = store.state;
    const pet = model.pet;
    const playing = reaction ? frameAt(reaction.frames, Date.now() - reaction.startedAt) : null;
    if (pet.status !== "alive") return emoteFor({ status: pet.status, hp: pet.hp });
    return (
      playing ??
      emoteFor({ status: pet.status, hp: pet.hp, resting: !!pet.resting_until, stressLevel: model.stress_level, safety: model.safety })
    );
  }

  function content() {
    const { model, loading, error, offline } = store.state;
    if (loading && !model) return loadingState();
    if (!model) return errorState(error);
    if (!model.pet && model.last_pet) {
      // After a death: app.js sends Home to S21b, except in quiet hours (PRD F14: no death shown then).
      return el("p", { class: "status" }, model.quiet ? "It's quiet hours. BOBO will see you in the morning 🌙" : "Loading…");
    }
    if (!model.pet) return errorState(COPY.loadError);

    const frag = document.createDocumentFragment();
    if (offline) frag.append(el("p", { class: "offline-banner", role: "status" }, COPY.offline));
    frag.append(statusHeader(model), bannerSlot(model), room(model), quests(model), actions());
    return frag;
  }

  function loadingState() {
    return el("div", { class: "home-loading", role: "status", "aria-busy": "true" }, [
      el("div", { class: "skeleton skeleton-pet", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-bar", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-bar", "aria-hidden": "true" }),
      el("p", { class: "visually-hidden" }, "Loading BOBO…"),
    ]);
  }

  function errorState(message) {
    return el("div", { class: "status", role: "alert" }, [
      el("p", {}, message || COPY.loadError),
      el("button", { class: "btn primary", type: "button", "data-key": "retry", onclick: () => store.load({ userId: ctx.state.user?.id }) }, "Try again"),
    ]);
  }

  // ---------- Status header: name, HP (with number), revive stars, growth, 🔔, 👥 ----------
  function statusHeader(model) {
    const { pet } = model;
    const stars = reviveStars(pet.revives_left);
    const g = growthLevel(model.growth_points);
    const remindersWaiting = model.reminders_due.length;
    const nudgesWaiting = model.nudges.length;

    const hpButton = el(
      "button",
      { class: "hp", type: "button", "data-key": "hp", "aria-haspopup": "dialog", "aria-describedby": "hp-help", onclick: openHpSheet },
      [
        el("span", { class: "hp-label" }, "HP"),
        el("progress", { class: "hp-bar", max: 100, value: pet.hp, "data-band": hpBand(pet.hp), "aria-label": "HP" }),
        el("span", { class: "hp-number" }, `${pet.hp}%`),
      ],
    );

    const statusLines = [];
    if (pet.resting_until) {
      const days = Math.max(1, Math.ceil((Date.parse(pet.resting_until) - petNow(model)) / 86_400_000));
      statusLines.push(`Rest mode · ${days} ${days === 1 ? "day" : "days"} left`);
    }
    if (model.shield_until && Date.parse(model.shield_until) > petNow(model)) statusLines.push("BOBO is staying close to you");

    return el("section", { class: "status-header", "aria-labelledby": "pet-name" }, [
      el("div", { class: "status-top" }, [
        el("h2", { id: "pet-name" }, pet.name),
        el("div", { class: "status-icons" }, [
          el(
            "a",
            { class: "icon-btn", href: "/home/reminder", "data-key": "bell", "aria-label": remindersWaiting ? `Reminders, ${remindersWaiting} waiting` : "Reminders" },
            ["🔔", remindersWaiting ? el("span", { class: "dot", "aria-hidden": "true" }) : null],
          ),
          el(
            "button",
            {
              class: "icon-btn watch-toggle", type: "button", "data-key": "watch", "aria-controls": "watch",
              "aria-expanded": String(document.body.classList.contains("watch-open")), "aria-label": "Watch (simulated)",
              onclick: (e) => {
                const open = document.body.classList.toggle("watch-open");
                e.currentTarget.setAttribute("aria-expanded", String(open));
              },
            },
            "⌚",
          ),
          el(
            "a",
            { class: "icon-btn", href: "/me/care-circle", "data-key": "friends", "aria-label": nudgesWaiting ? `Care Circle, ${nudgesWaiting} new` : "Care Circle" },
            ["👥", nudgesWaiting ? el("span", { class: "dot", "aria-hidden": "true" }) : null],
          ),
        ]),
      ]),
      hpButton,
      el("p", { class: "visually-hidden", id: "hp-help" }, "Opens how HP works"),
      el("p", { class: "stars" }, [el("span", { "aria-hidden": "true" }, stars.text), el("span", { class: "visually-hidden" }, stars.label)]),
      el("div", { class: "growth" }, [
        el("span", { class: "growth-label", id: "growth-label" }, `Growth · level ${g.level}`),
        el("progress", {
          class: "growth-bar",
          max: g.next == null ? 1 : g.next - g.prev,
          value: g.next == null ? 1 : g.points - g.prev,
          "aria-labelledby": "growth-label",
        }),
        el("span", { class: "growth-number" }, g.next == null ? `${g.points} points` : `${g.points} / ${g.next}`),
      ]),
      ...statusLines.map((t) => el("p", { class: "status-line" }, t)),
      model.is_demo ? el("p", { class: "hint" }, [el("span", { class: "demo-badge" }, "demo"), " Demo values reset every night."]) : null,
    ]);
  }

  let hpSheet = null;
  function openHpSheet() {
    const dialog = (hpSheet = el("dialog", { class: "sheet", "aria-labelledby": "hp-sheet-title" }, [
      el("h2", { id: "hp-sheet-title" }, "How HP works"),
      el("ul", { class: "plain-list" }, HP_RULES_TEXT.map((t) => el("li", {}, t))),
      el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", onclick: () => dialog.close() }, "Close")),
    ]));
    dialog.addEventListener("close", () => {
      dialog.remove();
      hpSheet = null;
      root.querySelector('[data-key="hp"]')?.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  // ---------- One banner slot (App Flow §7) ----------
  function bannerSlot(model) {
    const banner = pickBanner(model, petNow(model));
    if (!banner) return el("div", { class: "banner-slot", hidden: true });
    return el("section", { class: "banner-slot", "aria-label": "Banner", "data-kind": banner.kind }, [
      el("a", { class: "banner", href: banner.to, "data-key": "banner" }, [
        el("span", {}, banner.text),
        banner.detail ? el("span", { class: "banner-detail" }, ` · ${banner.detail}`) : null,
        el("span", { "aria-hidden": "true" }, " ›"),
      ]),
      banner.extra ? el("a", { class: "btn", href: banner.extra.to, "data-key": "banner-extra" }, banner.extra.label) : null,
      banner.dismissible
        ? el(
            "button",
            {
              class: "btn",
              type: "button",
              "data-key": "banner-dismiss",
              onclick: async () => {
                const r = await store.dismissDailyPrompt();
                if (r.error) ctx.toast(r.error);
              },
            },
            "Not today",
          )
        : null,
    ]);
  }

  // ---------- Room with BOBO ----------
  function room(model) {
    const { pet } = model;
    if (pet.status === "dead") {
      return el("section", { class: "room", "aria-label": "BOBO's room" }, [
        el("p", {}, `${pet.name} has passed away.`),
        el("a", { class: "btn primary", href: "/memorial" }, "Go to Memorial"),
      ]);
    }
    const look = STRESS_LOOKS[model.stress_level] ?? STRESS_LOOKS.none;
    const reaction = store.state.reaction;
    const elapsed = reaction ? Date.now() - reaction.startedAt : Infinity;
    const bouncing = reaction?.bounce && elapsed < 600;
    const hopping = reaction?.frames.some((f) => f.emote === 31) && elapsed < reactionLength(reaction.frames); // celebrate hop
    const tapBtn = el(
      "button",
      {
        class: `pet-tap${hopping ? " hop" : bouncing ? " bounce" : ""}`,
        type: "button",
        "data-key": "pet",
        "aria-label": `Tap ${pet.name}`,
        onclick: () => {
          petLine = look.line;
          store.tap();
        },
      },
      petImage({ emote: currentEmote(), name: pet.name, colour: pet.colour, ring: model.has_watch_data ? model.stress_level : null }),
    );
    // Room unlocks (F10): never removed while BOBO lives. Words for now; the design teammate draws them.
    const items = pet.items.map((id) => ROOM_ITEMS[id]).filter(Boolean);
    return el("section", { class: "room", "aria-label": `${pet.name}'s room` }, [
      tapBtn,
      items.length ? el("ul", { class: "room-items", "aria-label": "In the room" }, items.map((t) => el("li", {}, t))) : null,
      el("p", { class: "pet-line", "aria-live": "polite" }, petLine),
      model.has_watch_data
        ? // F13: emote + coloured ring + word; every watch value is demo data until file import (P1) exists.
          el("p", { class: "stress-word" }, [`Watch stress score: ${look.word} `, el("span", { class: "demo-badge" }, "demo")])
        : el("div", { class: "empty-state" }, [
            el("p", { class: "empty" }, COPY.empty),
            el("div", { class: "actions" }, [
              loadWeekButton(),
              el("a", { class: "btn", href: "/home/log", "data-key": "empty-log" }, "Log something"),
            ]),
          ]),
    ]);
  }

  // "Load demo week" (PRD F01): the labelled watch week, into this account's empty state.
  function loadWeekButton() {
    const b = el("button", { class: "btn primary", type: "button", "data-key": "load-week" }, "Load demo week");
    b.addEventListener("click", async () => {
      b.disabled = true;
      b.setAttribute("aria-busy", "true");
      b.textContent = "Loading the demo week…";
      try {
        store.applyMe(await ctx.api.loadDemoWeek());
        ctx.toast("Demo week loaded");
      } catch (err) {
        ctx.toast(err.status ? err.message : "Couldn't connect. Try again.");
        b.disabled = false;
        b.removeAttribute("aria-busy");
        b.textContent = "Load demo week";
      }
    });
    return b;
  }

  // ---------- 3 quests with Skip ----------
  function quests(model) {
    const items = model.quests.slice(0, 3);
    return el("section", { class: "quests", "aria-labelledby": "quests-title" }, [
      el("h3", { id: "quests-title" }, "Today's quests"),
      items.length
        ? el(
            "ul",
            { class: "list" },
            items.map((q) =>
              el("li", { class: "quest", "data-status": q.status }, [
                q.status === "open"
                  ? el("a", { href: questTarget(q), "data-key": `quest-${q.id}` }, q.title ?? q.type)
                  : el("span", {}, [q.title ?? q.type, el("span", { class: "quest-status" }, q.status === "done" ? " · Done" : " · Skipped")]),
                q.status === "open"
                  ? el(
                      "button",
                      {
                        class: "btn",
                        type: "button",
                        "data-key": `skip-${q.id}`,
                        "aria-label": `Skip ${q.title ?? q.type}`,
                        onclick: async () => {
                          const r = await store.skipQuest(q.id);
                          if (r.error) ctx.toast(r.error);
                        },
                      },
                      "Skip",
                    )
                  : null,
              ]),
            ),
          )
        : el("p", { class: "empty" }, "Today's quests will appear here."),
    ]);
  }

  function actions() {
    return el("div", { class: "actions home-actions" }, [
      el("a", { class: "btn primary", href: "/home/mood", "data-key": "checkin" }, "+ Check in"),
      el("a", { class: "btn primary", href: "/home/log", "data-key": "log" }, "+ Log"),
    ]);
  }

  const unsubscribe = store.subscribe(draw);
  onLeave(() => {
    unsubscribe();
    clearTimeout(reactionTimer);
    hpSheet?.remove(); // never leave the sheet open over the next screen
  });
  draw();
  store.load({ userId: ctx.state.user?.id }); // settle on every visit (Journey 3 step 1)
  return root;
}
