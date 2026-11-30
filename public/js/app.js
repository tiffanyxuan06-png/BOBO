import { api } from "./api.js";
import { el } from "./dom.js";
import { findRoute, groups, routes } from "./routes.js";
import { renderAuth } from "./views/auth.js";

// In-memory app state. The signed-in user comes from the server session on every load.
const state = {
  user: null,
  returnTo: null, // a private screen someone tried to open while signed out
};

const els = {
  title: document.getElementById("page-title"),
  back: document.getElementById("back-btn"),
  view: document.getElementById("view"),
  tabbar: document.getElementById("tabbar"),
};

// ---------- Navigation ----------

// history.state.idx counts in-app steps, so Back knows whether it can go back
// or should fall to the screen's parent (e.g. when a deep link was opened directly).
function navigate(to, { replace = false } = {}) {
  const idx = (history.state?.idx ?? 0) + (replace ? 0 : 1);
  history[replace ? "replaceState" : "pushState"]({ idx }, "", to);
  render({ focus: !replace });
}

const ctx = { state, api, navigate };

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

function render({ focus = false } = {}) {
  const { pathname, search } = location;

  if (pathname === "/") return navigate(state.user ? "/home" : "/welcome", { replace: true });

  const match = findRoute(pathname);
  if (!match) return paint({ title: "Page not found", tabbar: !!state.user }, notFoundView(), focus);

  const { route } = match;
  if (route.access === "private" && !state.user) {
    state.returnTo = pathname + search;
    return navigate("/welcome", { replace: true });
  }
  if (route.access === "public" && state.user) return navigate("/home", { replace: true });

  const showTabs = route.access === "private" && route.tabbar !== false;
  paint({ ...route, tabbar: showTabs }, buildView(route), focus);
}

function paint(screen, content, focus) {
  els.title.textContent = screen.title;
  document.title = screen.title === "BOBO" ? "BOBO" : `${screen.title} · BOBO`;

  els.back.hidden = !screen.back;
  if (screen.back) els.back.dataset.to = screen.back;

  els.tabbar.hidden = !screen.tabbar;
  for (const tab of els.tabbar.querySelectorAll("[data-tab]")) {
    if (tab.dataset.tab === screen.tab) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }

  els.view.replaceChildren(content);
  els.view.scrollTop = 0;
  if (focus) els.view.focus({ preventScroll: true });
}

function buildView(route) {
  switch (route.view) {
    case "auth":
      return renderAuth(ctx);
    case "me":
      return meView(route);
    case "demo":
      return demoView(route);
    default:
      return placeholderView(route);
  }
}

// ---------- Views ----------

function titleFor(path) {
  return findRoute(path.split("?")[0])?.route.title ?? path;
}

function placeholderCard(route) {
  return el("section", { class: "placeholder", "aria-label": "Placeholder" }, [
    el("p", { class: "eyebrow" }, "Placeholder"),
    el("h2", {}, route.title),
    el("p", { class: "blurb" }, route.blurb),
    el("p", { class: "route" }, el("code", {}, location.pathname)),
  ]);
}

function actionsBlock(actions = []) {
  if (!actions.length) return null;
  return el(
    "div",
    { class: "actions" },
    actions.map((a) => el("a", { class: a.primary ? "btn primary" : "btn", href: a.to }, a.label)),
  );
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
  for (const block of [actionsBlock(route.actions), linkList("Screens from here", route.links)]) {
    if (block) frag.append(block);
  }
  return frag;
}

function meView(route) {
  const { user } = state;
  const error = el("p", { class: "form-error inline", role: "alert", hidden: true });
  const signOutBtn = el("button", { class: "btn danger", type: "button" }, "Sign out");

  signOutBtn.addEventListener("click", async () => {
    signOutBtn.disabled = true;
    signOutBtn.textContent = "Signing out…";
    error.hidden = true;
    try {
      await api.signOut();
      state.user = null;
      navigate("/welcome", { replace: true });
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
      signOutBtn.disabled = false;
      signOutBtn.textContent = "Sign out";
    }
  });

  const frag = document.createDocumentFragment();
  const blocks = [
    el("section", { class: "account", "aria-label": "Your account" }, [
      el("span", { class: "avatar", "aria-hidden": "true" }, user.username.charAt(0)),
      el("p", {}, [
        "Signed in as ",
        el("strong", {}, `@${user.username}`),
        el("br"),
        el("span", { class: "muted" }, user.email),
      ]),
    ]),
    placeholderCard(route),
    linkList("Settings and more", route.links),
    el("div", { class: "actions" }, signOutBtn),
    error,
  ];
  frag.append(...blocks.filter(Boolean));
  return frag;
}

function demoView(route) {
  const frag = document.createDocumentFragment();
  frag.append(placeholderCard(route));
  for (const group of groups) {
    const paths = routes.filter((r) => r.group === group).map((r) => r.sample ?? r.path);
    const list = linkList(group, paths);
    if (list) frag.append(list);
  }
  return frag;
}

function notFoundView() {
  return el("div", { class: "status" }, [
    el("p", {}, "There's no screen at this address."),
    el("a", { class: "btn primary", href: state.user ? "/home" : "/welcome" }, state.user ? "Go to Home" : "Go to Welcome"),
  ]);
}

function loadingView() {
  return el("div", { class: "status", role: "status" }, [el("div", { class: "spinner", "aria-hidden": "true" }), el("p", {}, "Loading BOBO…")]);
}

function errorView(message, retry) {
  return el("div", { class: "status", role: "alert" }, [
    el("p", {}, message),
    el("button", { class: "btn primary", type: "button", onclick: retry }, "Try again"),
  ]);
}

// ---------- Start ----------

async function boot() {
  history.replaceState({ idx: history.state?.idx ?? 0 }, "", location.href);
  paint({ title: "BOBO", tabbar: false }, loadingView(), false);
  try {
    const { user } = await api.me();
    state.user = user;
    render();
  } catch (err) {
    paint({ title: "BOBO", tabbar: false }, errorView(err.message, boot), false);
  }
}

boot();
