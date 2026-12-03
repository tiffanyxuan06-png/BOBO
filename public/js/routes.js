// Every screen in BOBO, in one table.
//
//   access   "public"  = signed-out only (signed-in users are sent to Home)
//            "private" = needs an account (the default; signed-out users are sent to Welcome)
//            "any"     = open to everyone, signed in or not (the S25 tutorial: browser only, no account data)
//   tab      which bottom tab is highlighted
//   tabbar   false hides the tab bar (onboarding and full-screen moments)
//   back     where the top-bar back arrow goes when there's no in-app history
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

  // ---------- Onboarding ----------
  {
    path: "/stork",
    group: "onboarding",
    tabbar: false,
    view: "stork",
  },
  {
    path: "/preferences",
    group: "onboarding",
    tabbar: false,
    back: "/me",
    view: "preferences",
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
    path: "/body/stress",
    tab: "body",
    group: "body",
    back: "/body",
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
  {
    path: "/chat/safety", // S10 (it opens over any screen; this page is for Demo Controls' screen list)
    tab: "chat",
    group: "chat",
    back: "/chat",
    view: "safety",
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
    path: "/memories/:id", // S12
    sample: "/memories/1",
    tab: "memories",
    group: "memories",
    back: "/memories",
    view: "memory",
  },
  {
    path: "/memorial", // S22
    view: "memorial",
    tab: "memories",
    group: "memories",
    back: "/memories",
  },
  {
    path: "/memorial/:id", // S23
    view: "tomb",
    sample: "/memorial/1",
    tab: "memories",
    group: "memories",
    back: "/memorial",
  },

  // ---------- Me tab ----------
  {
    path: "/me",
    tab: "me",
    group: "me",
    view: "me",
  },
  {
    path: "/me/colours",
    tab: "me",
    group: "me",
    back: "/me",
    view: "colours",
  },
  {
    path: "/me/about", // S24
    tab: "me",
    group: "me",
    back: "/me",
    view: "about",
  },
  {
    path: "/me/rest-mode",
    tab: "me",
    group: "me",
    back: "/me",
    view: "restMode",
  },
  {
    path: "/me/care-circle", // S18
    view: "careCircle",
    tab: "me",
    group: "me",
    back: "/me",
  },
  {
    path: "/me/care-circle/nudge", // S20
    view: "nudgeInbox",
    tab: "me",
    group: "me",
    back: "/me/care-circle",
  },
  {
    path: "/me/demo",
    tab: "me",
    group: "me",
    back: "/me",
    view: "demo",
  },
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
