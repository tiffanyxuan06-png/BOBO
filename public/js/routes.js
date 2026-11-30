// Every screen in BOBO, in one table.
//
//   access   "public"  = signed-out only (signed-in users are sent to Home)
//            "private" = needs an account (the default; signed-out users are sent to Welcome)
//            "any"     = open to everyone, signed in or not (the S25 tutorial: browser only, no account data)
//   tab      which bottom tab is highlighted
//   tabbar   false hides the tab bar (onboarding and full-screen moments)
//   back     where the top-bar back arrow goes when there's no in-app history
//   group    section heading in Demo Controls' screen list
//   sample   a concrete URL for routes with a :param
//   view     a custom renderer in app.js; otherwise the generic placeholder is used
//   actions  buttons under the placeholder; links: list of related screens

export const routes = [
  // ---------- Signed out ----------
  {
    path: "/welcome", // S1
    title: "Welcome",
    access: "public",
    view: "welcome",
  },
  {
    path: "/demo-login", // S1b
    title: "Demo Login",
    access: "public",
    back: "/welcome",
    view: "demoLogin",
  },
  {
    path: "/auth",
    title: "Sign up / Sign in",
    access: "public",
    back: "/welcome",
    view: "auth",
  },

  // ---------- Onboarding ----------
  {
    path: "/stork",
    title: "Stork delivery and name",
    group: "Onboarding",
    tabbar: false,
    view: "stork",
    blurb: "A stork delivers your BOBO, and you give your new pet a name.",
    actions: [{ to: "/preferences", label: "Next: Preferences", primary: true }],
  },
  {
    path: "/preferences",
    title: "Preferences",
    group: "Onboarding",
    tabbar: false,
    back: "/me",
    view: "preferences",
    blurb: "Choose reminder times, check-in style and the self-care areas BOBO should help with.",
    actions: [{ to: "/tutorial", label: "Next: Tutorial", primary: true }],
  },
  {
    path: "/tutorial", // S25: browser only; signed out (Welcome → Start) or signed in (from Me)
    title: "Onboarding tutorial",
    access: "any",
    group: "Onboarding",
    tabbar: false, // no back arrow either, so Part 1 (no skip) can't be left half-way
    view: "tutorial",
    blurb: "Meet a practice BOBO and see how caring for yourself keeps BOBO well.",
  },

  // ---------- Home tab ----------
  {
    path: "/home",
    title: "Home",
    tab: "home",
    group: "Home",
    view: "home",
    blurb: "BOBO's room: your pet, its mood and today's self-care at a glance.",
    links: ["/home/mood", "/home/log", "/home/reminder"],
  },
  {
    path: "/home/mood",
    title: "Mood check-in",
    tab: "home",
    group: "Home",
    back: "/home",
    view: "mood",
    blurb: "A quick way to tell BOBO how you're feeling right now.",
  },
  {
    path: "/home/log",
    title: "Quick log",
    tab: "home",
    group: "Home",
    back: "/home",
    view: "log",
    blurb: "Log water, meals, sleep or movement in a couple of taps.",
  },
  {
    path: "/home/reminder", // S7
    title: "Reminders",
    tab: "home",
    group: "Home",
    back: "/home",
    view: "reminder",
  },

  // ---------- Body tab ----------
  {
    path: "/body", // S16
    title: "Body",
    tab: "body",
    group: "Body",
    view: "body",
  },
  {
    path: "/body/stress",
    title: "Stress check",
    tab: "body",
    group: "Body",
    back: "/body",
    blurb: "A short check-in that gauges your stress and suggests a calming break.",
  },
  {
    path: "/body/faint", // S21
    view: "faint",
    title: "Faint and revive",
    tab: "body",
    group: "Life events",
    back: "/body",
    blurb: "When self-care slips, BOBO faints; a small act of care brings it back.",
  },
  {
    path: "/death", // S21b
    view: "death",
    title: "Death screen",
    group: "Life events",
    tabbar: false,
    back: "/home",
    blurb: "The moment BOBO passes away after a long stretch of neglect, with a gentle goodbye.",
    actions: [{ to: "/memorial", label: "Go to Memorial", primary: true }],
  },

  // ---------- Chat tab ----------
  {
    path: "/chat",
    title: "Chat",
    tab: "chat",
    group: "Chat",
    view: "chat",
    blurb: "Talk to BOBO about your day.",
    links: ["/chat/safety"],
  },
  {
    path: "/chat/safety", // S10 (it opens over any screen; this page is for Demo Controls' screen list)
    title: "Safety mode",
    tab: "chat",
    group: "Chat",
    back: "/chat",
    view: "safety",
    blurb: "A calm screen with support options and helplines when a conversation signals distress.",
  },

  // ---------- Memories tab ----------
  {
    path: "/memories", // S11
    title: "Memories",
    tab: "memories",
    group: "Memories",
    view: "memories",
  },
  // Listed before /memories/:id so "replay" isn't read as a memory id.
  {
    path: "/memories/replay", // S13
    title: "Life Replay",
    tab: "memories",
    group: "Memories",
    back: "/memories",
    view: "replay",
    blurb: "Your week with BOBO as share cards.",
  },
  {
    path: "/memories/:id", // S12
    sample: "/memories/1",
    title: "Memory",
    tab: "memories",
    group: "Memories",
    back: "/memories",
    view: "memory",
  },
  {
    path: "/memorial", // S22
    view: "memorial",
    title: "Memorial",
    tab: "memories",
    group: "Memories",
    back: "/memories",
    blurb: "A quiet place that remembers every BOBO that has passed away.",
    links: ["/memorial/1"],
  },
  {
    path: "/memorial/:id", // S23
    view: "tomb",
    sample: "/memorial/1",
    title: "Tomb detail",
    tab: "memories",
    group: "Memories",
    back: "/memorial",
    blurb: "One past BOBO's resting place, with its name, life span and favourite memories.",
  },

  // ---------- Me tab ----------
  {
    path: "/me",
    title: "Me / Settings",
    tab: "me",
    group: "Me",
    view: "me",
    blurb: "Your profile, preferences, privacy and account.",
    links: ["/preferences", "/me/colours", "/me/care-circle", "/tutorial", "/me/about", "/me/demo"],
  },
  {
    path: "/me/colours",
    title: "Colours & accessories",
    tab: "me",
    group: "Me",
    back: "/me",
    view: "colours",
    blurb: "Pick a colour BOBO has unlocked by growing.",
  },
  {
    path: "/me/about", // S24
    title: "About BOBO",
    tab: "me",
    group: "Me",
    back: "/me",
    view: "about",
    blurb: "What BOBO is, how it uses your data, and who made it.",
  },
  {
    path: "/me/rest-mode",
    title: "Rest mode",
    tab: "me",
    group: "Me",
    back: "/me",
    view: "restMode",
    blurb: "Rest for 1 to 3 days, once a month: HP doesn't drop.",
  },
  {
    path: "/me/care-circle", // S18
    view: "careCircle",
    title: "Care Circle",
    tab: "me",
    group: "Me",
    back: "/me",
    blurb: "The trusted friends who can check in on you and BOBO.",
    links: ["/me/care-circle/nudge"],
  },
  {
    path: "/me/care-circle/nudge", // S20
    view: "nudgeInbox",
    title: "Friend nudge",
    tab: "me",
    group: "Me",
    back: "/me/care-circle",
    blurb: "A friendly nudge sent to, or received from, someone in your Care Circle.",
  },
  {
    path: "/me/demo",
    title: "Demo Controls",
    tab: "me",
    group: "Me",
    back: "/me",
    view: "demo",
    blurb: "Tools for demos: jump to any screen and set BOBO's state on the spot.",
  },
];

// Order of sections in Demo Controls' screen list.
export const groups = ["Onboarding", "Home", "Body", "Chat", "Memories", "Life events", "Me"];

for (const route of routes) {
  route.access ??= "private";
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
