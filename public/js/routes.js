// Every screen in BOBO, in one table.
//
//   access   "public"  = signed-out only (signed-in users are sent to Home)
//            "private" = needs an account (the default; signed-out users are sent to Welcome)
//            "any"     = open to everyone, signed in or not (the S25 tutorial: browser only, no account data)
//   tab      which bottom tab is highlighted
//   tabbar   false hides the tab bar (onboarding and full-screen moments)
//   back     where the top-bar back arrow goes when there's no in-app history
//   gear     true shows the Settings gear in the top bar (S30 Profile)
//   add      true shows the "+" (Add a friend) in the top bar (Friends, canvas board)
//   group    section of Demo Controls' screen list (headings: copy.groups)
//   sample   a concrete URL for routes with a :param
//   view     a custom renderer in app.js; otherwise the generic placeholder is used
// Page titles, and the blurb of the two screens that show one, are in copy.js (copy.routes, by path).

import { copy } from "./copy.js";

export const routes = [
  // ---------- Signed out ----------
  {
    path: "/welcome", // S1
    access: "public",
    view: "welcome",
  },
  {
    path: "/demo-login", // S1b
    access: "public",
    back: "/welcome",
    view: "demoLogin",
  },
  {
    path: "/auth",
    access: "public",
    back: "/welcome",
    view: "auth",
  },
  {
    path: "/forgot-password", // forgot password (team decision 7 Dec 2026)
    access: "public",
    back: "/auth?mode=signin",
    view: "forgotPassword",
  },
  {
    path: "/reset-password", // the reset email's link lands here, signed in or not
    access: "any",
    tabbar: false,
    view: "resetPassword",
  },
  {
    path: "/google-finish", // a first-time Google user picks a username and ticks 18+ / PDPA
    access: "public",
    back: "/auth?mode=signin",
    view: "googleFinish",
  },

  // ---------- Onboarding ----------
  {
    path: "/stork",
    group: "onboarding",
    tabbar: false,
    view: "stork",
  },
  {
    path: "/tutorial", // S25: browser only; signed out (Welcome → Start) or signed in (from Me)
    access: "any",
    group: "onboarding",
    tabbar: false, // no back arrow either, so Part 1 (no skip) can't be left half-way
    view: "tutorial",
  },

  // ---------- Home tab ----------
  {
    path: "/home",
    tab: "home",
    group: "home",
    view: "home",
  },
  {
    path: "/watch", // S15 alone on a second device, same account (dual device, 4 Dec)
    group: "home",
    tabbar: false,
    view: "watchOnly",
  },
  {
    path: "/home/mood",
    tab: "home",
    group: "home",
    back: "/home",
    view: "mood",
  },
  {
    path: "/home/log",
    tab: "home",
    group: "home",
    back: "/home",
    view: "log",
  },
  {
    path: "/home/reminder", // S7
    tab: "home",
    group: "home",
    back: "/home",
    view: "reminder",
  },

  // ---------- Body tab ----------
  {
    path: "/body", // S16
    tab: "body",
    group: "body",
    view: "body",
  },
  {
    path: "/body/report", // 7-day report
    tab: "body",
    group: "body",
    back: "/body",
    view: "report",
  },
  {
    path: "/body/faint", // S21
    view: "faint",
    tab: "body",
    group: "life",
    back: "/body",
  },
  {
    path: "/death", // S21b
    view: "death",
    group: "life",
    tabbar: false,
    back: "/home",
  },

  // ---------- Chat tab ----------
  {
    path: "/chat",
    tab: "chat",
    group: "chat",
    view: "chat",
  },

  // ---------- Memories tab ----------
  {
    path: "/memories", // S11
    tab: "memories",
    group: "memories",
    view: "memories",
  },
  // Listed before /memories/:id so "replay" isn't read as a memory id.
  {
    path: "/memories/replay", // S13
    tab: "memories",
    group: "memories",
    back: "/memories",
    view: "replay",
  },
  {
    path: "/memories/recap", // S13 weekly recap player (UI · C40)
    tab: "memories",
    group: "memories",
    tabbar: false,
    back: "/memories",
    view: "recap",
  },
  {
    path: "/memories/:id", // S12
    sample: "/memories/1",
    tab: "memories",
    group: "memories",
    back: "/memories",
    view: "memory",
  },
  {
    path: "/memorial", // S22 memorial garden (?user= a friend's); UI · C45
    view: "memorial",
    tab: "friends",
    keepTab: true, // the tab (and Back) of the screen that opened it: Home after a death, Friends from the list (yj, 5 Dec 2026)
    group: "friends",
    back: "/friends",
  },

  // ---------- Friends tab (S18, S20, S29; UI · C42–C45) ----------
  {
    path: "/friends",
    tab: "friends",
    group: "friends",
    add: true,
    view: "careCircle",
  },
  {
    path: "/friends/nudge", // S20 (listed before /friends/:username)
    tab: "friends",
    group: "friends",
    back: "/friends",
    view: "nudgeInbox",
  },
  {
    path: "/friends/:username/chat", // friend chat (4 Dec 2026): text between two friends
    sample: "/friends/jason/chat",
    tab: "friends",
    group: "friends",
    back: "/friends",
    tabbar: false,
    view: "friendChat",
  },
  {
    path: "/friends/:username", // S29 friend's garden
    sample: "/friends/jason",
    tab: "friends",
    group: "friends",
    back: "/friends",
    view: "garden",
  },

  // ---------- Profile and Settings (S30, S14, S14a–g, S28; from the Home avatar) ----------
  {
    path: "/profile",
    tab: "home",
    group: "me",
    back: "/home",
    gear: true,
    view: "profile",
  },
  {
    path: "/settings",
    tab: "home",
    group: "me",
    back: "/profile",
    view: "settings",
  },
  { path: "/settings/devices", tab: "home", group: "me", back: "/settings", view: "devices" }, // S28
  { path: "/settings/reminders", tab: "home", group: "me", back: "/settings", view: "setReminders" }, // S14a
  { path: "/settings/quiet", tab: "home", group: "me", back: "/settings", view: "setQuiet" }, // S14b
  { path: "/settings/rest", tab: "home", group: "me", back: "/settings", view: "restMode" }, // S14c
  { path: "/settings/look", tab: "home", group: "me", back: "/settings", view: "colours" }, // S14d
  { path: "/settings/sound", tab: "home", group: "me", back: "/settings", view: "setSound" }, // S14e
  { path: "/settings/memory", tab: "home", group: "me", back: "/settings", view: "setMemory" }, // S14f
  { path: "/settings/data", tab: "home", group: "me", back: "/settings", view: "setData" }, // S14g
  { path: "/settings/about", tab: "home", group: "me", back: "/settings", view: "about" }, // S24
  { path: "/profile/handbook", tab: "home", group: "me", back: "/profile", view: "handbook" },
  { path: "/settings/demo", tab: "home", group: "me", back: "/settings", view: "demo" },
];

// Order of sections in Demo Controls' screen list.
export const groups = Object.keys(copy.groups);

for (const route of routes) {
  route.access ??= "private";
  Object.assign(route, copy.routes[route.path]);
  const keys = [];
  const pattern = route.path.replace(/:(\w+)/g, (_, key) => {
    keys.push(key);
    return "([^/]+)";
  });
  route.keys = keys;
  route.regex = new RegExp(`^${pattern}/?$`);
}

export function findRoute(pathname) {
  for (const route of routes) {
    const match = route.regex.exec(pathname);
    if (!match) continue;
    const params = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
    return { route, params };
  }
  return null;
}

// Where a screen sends you instead, or null to show it (App Flow §4 "Access and accounts").
//   signed out + private screen  → S1 Welcome
//   signed in, no pet yet        → S2 Stork, from anywhere
//   signed in + S1 / S1b / S26   → S4 Home
// There is no "return to where you were" after sign-in: users always go to Home (decision 6).
export function redirectFor(route, state) {
  if (route.access === "any") return null;
  if (!state.user) return route.access === "private" ? "/welcome" : null;
  if (!state.has_pet) return route.path === "/stork" ? null : "/stork";
  return route.access === "public" ? "/home" : null;
}
