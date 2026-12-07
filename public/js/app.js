import { copy } from "./copy.js";
import { config } from "./config.js";
import { api } from "./api.js";
import { el, hasUnsentInput, pxIcon } from "./dom.js";
import { assets } from "./assets.js";
import { findRoute, groups, redirectFor, routes } from "./routes.js";
import { createStore } from "./store.js";
import { renderAuth } from "./views/auth.js";
import { renderForgotPassword, renderGoogleFinish, renderResetPassword } from "./views/password.js";
import { renderChat } from "./views/chat.js";
import { renderReplay } from "./views/replay.js";
import { clearTutorial, renderTutorial } from "./views/tutorial.js";
import { renderRestMode } from "./views/rest_mode.js";
import { renderAbout } from "./views/about.js";
import { renderHandbook } from "./views/handbook.js";
import { mountMusic } from "./music.js";
import { mountSfx } from "./sfx.js";
import { renderColours } from "./views/colours.js";
import { openCrisisCard } from "./views/crisis.js";
import { mountDemoPanel, showDemoPanel } from "./views/demo_panel.js";
import { renderHome } from "./views/home.js";
import { renderLog } from "./views/log.js";
import { renderMemories, renderMemory } from "./views/memories.js";
import { renderMood } from "./views/mood.js";
import { renderReminder } from "./views/reminder.js";
import { renderBody } from "./views/body.js";
import { renderReport } from "./views/report.js";
import { renderFaint } from "./views/faint.js";
import { renderDeath, renderMemorial } from "./views/memorial.js";
import { deathSeen, faintBannerTo, homeRedirect } from "./memorial_rules.js";
import { renderCareCircle, renderNudgeInbox } from "./views/care_circle.js";
import { createNudgePoller } from "./nudges.js";
import { hugToast } from "./friends_rules.js";
import { showPhoneHug } from "./views/hug_moment.js";
import { openStressCheck, stressCheckBusy } from "./views/stress_check.js";
import { mountWatch, showWatch } from "./views/watch.js";
import { renderProfile } from "./views/profile.js";
import { renderSettings, renderSetData, renderSetMemory, renderSetQuiet, renderSetReminders, renderSetSound } from "./views/settings.js";
import { renderDevices } from "./views/devices.js";
import { renderGarden } from "./views/garden.js";
import { renderFriendChat } from "./views/friend_chat.js";
import { renderRecap } from "./views/recap.js";
import { renderStork } from "./views/stork.js";
import { renderDemoLogin, renderWelcome } from "./views/welcome.js";
import { bobosDay } from "./reminder_rules.js";

// In-memory app state. The signed-in user comes from the server session on every load.
const state = {
  user: null,
  has_pet: false, // no pet yet → S2 Stork (App Flow §4)
  is_demo: false, // shows the "demo" label (F15)
  loaded: false, // true once the server has said who is signed in
};

// Pet, HP, growth, quests: optimistic UI, then reconciled with GET /api/me (store.js).
const store = createStore({ api });

const els = {
  title: document.getElementById("page-title"),
  back: document.getElementById("back-btn"),
  gear: document.getElementById("gear-link"),
  add: document.getElementById("add-link"),
  view: document.getElementById("view"),
  tabbar: document.getElementById("tabbar"),
  demoBadge: document.getElementById("demo-badge"),
  help: document.getElementById("help-btn"),
  phone: document.querySelector(".phone"),
  demoPanel: document.getElementById("demo-panel"),
  watch: document.getElementById("watch"),
};
// The top-bar gear to Settings: one pixel drawing, from assets (shared with nothing else on the page).
els.gear?.replaceChildren(pxIcon(assets.gear.viewBox, assets.gear.d));

// ---------- Need help: the crisis card on every screen, signed in or not, with no server call ----------
// Only when the server said nobody is signed in is the shield call left out; if unsure, it is still made.
const openHelp = () => openCrisisCard(els.help, { signedOut: state.loaded && !state.user });
els.help.addEventListener("click", openHelp);

// ---------- Music: after the first tap, paused when hidden, stopped in safety mode (5-A) ----------
mountMusic({ api, store, state, button: document.getElementById("music-btn") });
mountSfx({ store });

// ---------- Toasts: short, bottom of screen, 3 s, never blaming (App Flow §6) ----------
const toastEl = el("div", { class: "toast", role: "status", "aria-live": "polite", hidden: true });
els.phone.append(toastEl);
let toastTimer = null;
function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), config.toastMs);
}

// ---------- Things the store changes outside the current view ----------
let demoRefreshShown = false;
let faintShownThisVisit = false;
// BOBO's day changed (Demo +1 day / +3 days, or midnight): redraw the screen so every date on it (Home's week,
// Body's "Today", Memories' week) is the new day's, fetched again from the server (QA 5 Dec).
// Not while a field holds an unsent draft: that screen redraws on the next navigation instead (QA 5 Dec).
let shownDay = null;
store.subscribe((s) => {
  const day = bobosDay(s.model);
  if (!day) return;
  const changed = shownDay && day !== shownDay;
  shownDay = day;
  if (changed && state.user && !hasUnsentInput(document.querySelector("main"))) render();
});
// The session ended on the server (expired, or deleted in another tab): back to S1, never a stuck screen (7-A review).
store.subscribe((s) => {
  if (state.user && s.model && !s.model.user) {
    toast(copy.errors.signInAgain);
    signedOut();
  }
});
store.subscribe((s) => {
  // 4-C (App Flow §4, Journey 6): on Home, a dead BOBO → S21b; a fainted one → S21 once per app open.
  // Never in quiet hours (PRD F14). Home itself shows a calm note then.
  if (state.user && s.model && location.pathname === "/home") {
    const to = homeRedirect(s.model, deathSeen(state.user.id)) ?? faintBannerTo(s.model, { shownThisVisit: faintShownThisVisit });
    if (to === "/body/faint") faintShownThisVisit = true;
    if (to) queueMicrotask(() => navigate(to, { replace: to === "/death" }));
  }
  // S17: the server says a check is due (TRD §5.6) → the sheet opens over whatever screen is showing.
  // Not on /watch (dual device): the phone asks; the watch shows the live score and Breathe.
  if (state.user && s.model?.stress_check_due && !stressCheckBusy() && location.pathname !== "/watch") openStressCheck({ api, store, toast, navigate });
  // Silent colour unlock → a dot on the Home avatar and Settings › Look (D21: no sound); drawn by those views.
  // BOBO's own reduced-motion setting, on top of the phone's (CSS handles both).
  document.documentElement.dataset.reducedMotion = String(!!s.model?.settings.reduced_motion);
  document.documentElement.dataset.sfx = String(s.model?.settings.sfx_on !== false); // stork wing sound (stork_opening.js)
  document.documentElement.dataset.music = String(s.model?.settings.music_on !== false); // the stork Sound chip starts from both
  // Settings › Sound & motion, saved on the account (PATCH /api/settings): petals hide through CSS, haptics gate buzz().
  document.documentElement.dataset.petals = String(s.model?.settings.petals_on !== false);
  document.documentElement.dataset.haptics = String(s.model?.settings.haptics_on !== false);
  // The lazy nightly demo reset ran (App Flow §4): say so once per reset.
  if (!s.model?.demo_refreshed) demoRefreshShown = false;
  else if (!demoRefreshShown) {
    demoRefreshShown = true;
    toast(copy.app.demoRefreshed);
  }
});

// S27 Demo Controls: built once, shown only for a demo account (CSS hides it on phones).
mountDemoPanel(els.demoPanel, { api, store, toast });

// S15 watch: one store with the phone, so an action on either updates both at once (PRD F09).
mountWatch(els.watch, { api, store, toast });

// Desktop (phone + Demo Controls + watch side by side): a modal sheet lives in the browser's top layer and would centre
// in the whole window, half off the phone. When one opens on a wide screen, centre it over the phone instead (4 Dec).
// shortcut: placed when it opens; resizing the window while a sheet is open doesn't move it.
if (globalThis.MutationObserver) {
  new MutationObserver((records) => {
    for (const { target: d } of records) {
      if (d.tagName !== "DIALOG" || !d.open || !d.classList.contains("sheet")) continue;
      const phone = document.querySelector(".phone")?.getBoundingClientRect();
      const wide = innerWidth >= 600 && phone?.width && !document.body.classList.contains("watch-only");
      d.classList.toggle("on-phone", !!wide);
      if (wide) {
        d.style.setProperty("--phone-x", `${phone.left + phone.width / 2}px`);
        d.style.setProperty("--phone-y", `${phone.top + phone.height / 2}px`);
        d.style.setProperty("--phone-w", `${phone.width}px`);
      }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
}

// Queued offline logs go out as soon as the network is back (App Flow decision 3).
window.addEventListener("online", () => {
  if (state.user) store.flush().catch(() => {});
});

// ---------- Navigation ----------

// Views register clean-up (timers, store listeners) here; it runs before the next screen is built.
let leaveFns = [];
let lastTab = null; // the tab of the last screen shown, for routes with keepTab
const onLeave = (fn) => leaveFns.push(fn);
function leaveView() {
  for (const fn of leaveFns.splice(0)) {
    try {
      fn();
    } catch {
      /* a failed clean-up must not block navigation */
    }
  }
}

// history.state.idx counts in-app steps, so Back knows whether it can go back
// or should fall to the screen's parent (e.g. when a deep link was opened directly).
function navigate(to, { replace = false } = {}) {
  const idx = (history.state?.idx ?? 0) + (replace ? 0 : 1);
  history[replace ? "replaceState" : "pushState"]({ idx }, "", to);
  render({ focus: !replace });
}

// Reload who is signed in (user, has_pet, is_demo) from the server session.
async function loadMe() {
  const me = await api.me();
  state.user = me.user;
  state.has_pet = !!me.has_pet;
  state.is_demo = !!me.is_demo;
  state.loaded = true;
}

// After sign-up, sign-in or Demo Login: always Home (decision 6); the guard sends a user with no pet to S2.
async function afterSignIn() {
  clearTutorial(); // App Flow Journey 1 step 4: tutorial data is cleared from the browser after sign-up
  store.clear(); // never show the previous account's cached Home
  await loadMe();
  navigate("/home", { replace: true });
}

// After Sign out or Delete everything: forget the account in this tab and go to S1 Welcome.
function signedOut() {
  Object.assign(state, { user: null, has_pet: false, is_demo: false });
  store.clear(); // forget this account's cached Home (queued logs stay tagged to this user)
  navigate("/welcome", { replace: true });
}

const ctx = { state, api, store, navigate, afterSignIn, onLeave, toast, signOutBlock, signedOut, openHelp };

// Haptics: a little buzz when a button, link-button, chip or switch is tapped, if the account has it on
// (Android; iPhone Safari has no vibrate).
document.addEventListener("click", (event) => {
  if (document.documentElement.dataset.haptics === "false") return;
  if (event.target.closest?.("button, a.btn, .chip, [role=switch]")) navigator.vibrate?.(10);
}, { capture: true });

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target || link.hasAttribute("download")) return;
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin) return;
  event.preventDefault();
  if (url.pathname + url.search !== location.pathname + location.search) navigate(url.pathname + url.search);
});

window.addEventListener("popstate", () => render({ focus: true }));

els.back.addEventListener("click", () => {
  if ((history.state?.idx ?? 0) > 0) history.back();
  else navigate(els.back.dataset.to, { replace: true });
});

// ---------- Rendering ----------

// ---------- Care Circle polling (TRD §8): every 2 s while visible, 30 s hidden; only while signed in ----------
let poller = null;
function syncPoller() {
  if (state.user && !poller) {
    poller = createNudgePoller({
      api,
      onNudges: (nudges) => {
        for (const n of nudges) {
          if (n.type !== "hug") continue;
          // Hug moment (yj, 7 Dec 2026): both BOBOs hug on the phone and on the watch; the toast stays for screen readers.
          toast(hugToast(n.from)); // App Flow Journey 5 step 5: a heart lands on BOBO; HP +10 (3 a day)
          if (location.pathname !== "/watch") showPhoneHug({ api, store, from: n.from });
          document.dispatchEvent(new CustomEvent("bobo:hug", { detail: { from: n.from } }));
          const room = document.querySelector(".room");
          room?.classList.add("hugged");
          setTimeout(() => room?.classList.remove("hugged"), config.hugMs);
        }
        store.load({ userId: state.user?.id }); // HP, the banner and the watch update from the server
      },
      // Dual device (4 Dec, TRD §8): a log, check-in or reply on the other device → reload here within ~2 s.
      onChange: () => {
        store.load({ userId: state.user?.id });
        document.dispatchEvent(new CustomEvent("bobo:sync"));
      },
    });
    poller.start();
  } else if (!state.user && poller) {
    poller.stop();
    poller = null;
  }
}

function render({ focus = false } = {}) {
  syncPoller();
  leaveView();
  const { pathname } = location;

  if (pathname === "/") return navigate(state.user ? "/home" : "/welcome", { replace: true });
  // Old addresses from before the UI/UX sync (Me tab, Preferences, tomb pages) still land somewhere sensible.
  const moved = config.movedRoutes[pathname] ?? (pathname.startsWith("/memorial/") ? "/memorial" : null);
  if (moved) return navigate(moved, { replace: true });

  const match = findRoute(pathname);
  if (!match) return paint({ title: copy.errors.notFoundTitle, tabbar: !!state.user }, notFoundView(), focus);

  const { route } = match;
  const redirect = redirectFor(route, state);
  if (redirect) return navigate(redirect, { replace: true });

  const showTabs = route.access === "private" && route.tabbar !== false;
  const kept = route.keepTab && lastTab ? { tab: lastTab, back: `/${lastTab}` } : {};
  if (!route.keepTab && route.tab) lastTab = route.tab;
  paint({ ...route, tabbar: showTabs, ...kept }, buildView(route, match.params), focus);
  // The side watch and Demo Controls draw from /api/me, but only some screens load it: opened first on
  // You, Handbook or Memories they stayed blank. Load it once here unless a screen already started.
  if (state.user && !store.state.model && !store.state.loading) store.load({ userId: state.user.id });
}

function paint(screen, content, focus) {
  els.title.textContent = screen.title;
  document.title = screen.title === copy.app.name ? copy.app.name : copy.app.pageTitle(screen.title);

  els.back.hidden = !screen.back;
  if (screen.back) els.back.dataset.to = screen.back;
  els.gear.hidden = !screen.gear;
  els.add.hidden = !screen.add;
  els.add.setAttribute("aria-label", copy.careCircle.addFriend);
  els.add.textContent = copy.careCircle.addShort;

  els.demoBadge.hidden = true; // top-bar "demo" label removed (Tiffany, 7 Dec 2026)
  els.demoPanel.hidden = !showDemoPanel(state);
  els.watch.hidden = !showWatch(state);
  document.body.classList.toggle("watch-only", screen.view === "watchOnly"); // /watch: the watch alone (dual device)
  els.tabbar.hidden = !screen.tabbar;
  for (const tab of els.tabbar.querySelectorAll("[data-tab]")) {
    if (tab.dataset.tab === screen.tab) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }

  els.view.replaceChildren(content);
  els.view.scrollTop = 0;
  document.dispatchEvent(new CustomEvent("bobo:screen", { detail: { view: screen.view ?? null } })); // music.js
  if (focus) els.view.focus({ preventScroll: true });
}

function buildView(route, params = {}) {
  switch (route.view) {
    case "watchOnly":
      store.load({ userId: state.user?.id }); // only Home loads the model otherwise; the watch draws from it
      return el("div"); // the watch is the #watch aside; CSS shows it alone (body.watch-only)
    case "welcome":
      return renderWelcome(ctx);
    case "demoLogin":
      return renderDemoLogin(ctx);
    case "auth":
      return renderAuth(ctx);
    case "forgotPassword":
      return renderForgotPassword(ctx);
    case "resetPassword":
      return renderResetPassword(ctx);
    case "googleFinish":
      return renderGoogleFinish(ctx);
    case "stork":
      return renderStork(ctx);
    case "profile":
      return renderProfile(ctx);
    case "settings":
      return renderSettings(ctx);
    case "setReminders":
      return renderSetReminders(ctx);
    case "setQuiet":
      return renderSetQuiet(ctx);
    case "setSound":
      return renderSetSound(ctx);
    case "setMemory":
      return renderSetMemory(ctx);
    case "setData":
      return renderSetData(ctx);
    case "devices":
      return renderDevices(ctx);
    case "garden":
      return renderGarden(ctx, params);
    case "friendChat":
      return renderFriendChat(ctx, params);
    case "recap":
      return renderRecap(ctx);
    case "home":
      return renderHome(ctx);
    case "chat":
      return renderChat(ctx);
    case "replay":
      return renderReplay(ctx);
    case "tutorial":
      return renderTutorial(ctx);
    case "memories":
      return renderMemories(ctx);
    case "memory":
      return renderMemory(ctx, params);
    case "mood":
      return renderMood(ctx);
    case "reminder":
      return renderReminder(ctx);
    case "body":
      return renderBody(ctx);
    case "report":
      return renderReport(ctx);
    case "faint":
      return renderFaint(ctx);
    case "careCircle":
      return renderCareCircle(ctx);
    case "nudgeInbox":
      return renderNudgeInbox(ctx);
    case "death":
      return renderDeath(ctx);
    case "memorial":
      return renderMemorial(ctx);
    case "log":
      return renderLog(ctx);
    case "colours":
      return renderColours(ctx);
    case "restMode":
      return renderRestMode(ctx);
    case "about":
      return renderAbout();
    case "handbook":
      return renderHandbook(ctx);
    case "demo":
      return state.is_demo ? demoView(route) : notFoundView(); // demo accounts only
    default:
      return placeholderView(route);
  }
}

// ---------- Views ----------

function titleFor(path) {
  return findRoute(path.split("?")[0])?.route.title ?? path;
}

function placeholderCard(route) {
  return el("section", { class: "placeholder" }, [
    el("h2", {}, route.title),
    el("p", { class: "blurb" }, route.blurb),
  ]);
}

function linkList(heading, paths = []) {
  if (!paths.length) return null;
  return el("nav", { class: "section", "aria-label": heading }, [
    el("h3", {}, heading),
    el(
      "ul",
      { class: "list" },
      paths.map((to) => el("li", {}, el("a", { href: to }, titleFor(to)))),
    ),
  ]);
}

function placeholderView(route) {
  const frag = document.createDocumentFragment();
  frag.append(placeholderCard(route));
  return frag;
}

// Sign out button + its error line, used on Me (S14) and on S2.
function signOutBlock() {
  const error = el("p", { class: "form-error inline", role: "alert", hidden: true });
  const signOutBtn = el("button", { class: "btn danger", type: "button" }, copy.auth.signOut);

  signOutBtn.addEventListener("click", async () => {
    signOutBtn.disabled = true;
    signOutBtn.setAttribute("aria-busy", "true");
    signOutBtn.textContent = copy.auth.signingOut;
    error.hidden = true;
    try {
      await api.signOut();
      signedOut();
    } catch (err) {
      error.textContent = err.status ? err.message : copy.errors.connect;
      error.hidden = false;
      signOutBtn.disabled = false;
      signOutBtn.removeAttribute("aria-busy");
      signOutBtn.textContent = copy.auth.signOut;
    }
  });
  return [el("div", { class: "actions" }, signOutBtn), error];
}


function demoView(route) {
  const frag = document.createDocumentFragment();
  frag.append(placeholderCard(route));
  for (const group of groups) {
    const paths = routes.filter((r) => r.group === group).map((r) => r.sample ?? r.path);
    const list = linkList(copy.groups[group], paths);
    if (list) frag.append(list);
  }
  return frag;
}

function notFoundView() {
  return el("div", { class: "status" }, [
    el("p", {}, copy.errors.notFound),
    el("a", { class: "btn primary", href: state.user ? "/home" : "/welcome" }, state.user ? copy.errors.goHome : copy.errors.goWelcome),
  ]);
}

function loadingView() {
  return el("div", { class: "status", role: "status" }, [el("div", { class: "spinner", "aria-hidden": "true" }), el("p", {}, copy.app.loading)]);
}

function errorView(message, retry) {
  return el("div", { class: "status", role: "alert" }, [
    el("p", {}, message),
    el("button", { class: "btn primary", type: "button", onclick: retry }, copy.app.tryAgain),
  ]);
}

// ---------- Start ----------

async function boot() {
  history.replaceState({ idx: history.state?.idx ?? 0 }, "", location.href);
  paint({ title: copy.app.name, tabbar: false }, loadingView(), false);
  try {
    await loadMe();
    render();
  } catch (err) {
    paint({ title: copy.app.name, tabbar: false }, errorView(err.message, boot), false);
  }
}

boot();
