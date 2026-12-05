// S28 Connected devices (UI · C38; App Flow §1 "S28"). The watch and Apple Health are a labelled SIMULATOR
// (PRD D1 / D4 / D14): "Sync now" loads the demo week. Toggles choose what BOBO may read; Disconnect stops
// reading (rows are kept until the user deletes them). Data: GET / PATCH /api/devices, POST /api/devices/disconnect.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { switchRow } from "./settings.js";

const t = copy.devices;

export function renderDevices(ctx) {
  const { api, store, toast, state } = ctx;
  const root = el("div", { class: "settings-page devices" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  let d = null;

  const showError = (err) => {
    error.textContent = err?.status ? err.message : copy.errors.connect;
    error.hidden = false;
  };

  async function load() {
    try {
      d = await api.devices();
      draw();
    } catch (err) {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status ? err.message : copy.errors.connect),
        el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
      ]));
    }
  }

  async function sync(button) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    error.hidden = true;
    try {
      store.applyMe(await api.loadDemoWeek());
      toast(t.synced);
    } catch (err) {
      // 409: the demo week is already loaded (the simulator has nothing newer), so the watch is up to date.
      if (err?.status === 409) {
        await store.load({ userId: state.user?.id });
        toast(t.upToDate);
        return;
      }
      showError(err);
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }

  // Real Apple Watch through an iPhone Shortcut (5 Dec): the token is shown once, right after it is made.
  let token = null;
  const r = t.real;
  const hhmm = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  function copyField(id, label, value) {
    const input = el("input", { id, type: "text", readonly: true, value, class: "mono" });
    const status = el("small", { role: "status" });
    return el("div", { class: "set-row-text" }, [
      el("label", { for: id }, label),
      el("div", { class: "row" }, [
        input,
        el("button", {
          class: "btn", type: "button",
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(value);
              status.textContent = r.copied;
            } catch {
              input.select();
              status.textContent = r.copyFailed;
            }
          },
        }, r.copy),
      ]),
      status,
    ]);
  }

  function realCard() {
    const link = d.watch_link ?? { linked: false, synced_at: null };
    const state = link.synced_at ? r.lastSync(hhmm(link.synced_at)) : link.linked ? r.linked : r.notLinked;
    return el("section", { class: "set-card device" }, [
      el("div", { class: "row" }, [
        el("span", { class: "device-icon", "aria-hidden": "true" }, t.watchIcon),
        el("div", { class: "set-row-text" }, [el("b", {}, r.title), el("small", {}, r.hint)]),
      ]),
      el("p", {}, el("span", { class: `pill ${link.synced_at ? "on" : ""}` }, state)), // own line: the status text is long
      token ? copyField("watch-sync-url", r.urlLabel, `${location.origin}/api/watch/sync`) : null,
      token ? copyField("watch-sync-token", r.tokenLabel, token) : null,
      token ? el("ol", { class: "hint" }, r.steps.map((s) => el("li", {}, s))) : null,
      link.linked && !token ? el("p", { class: "hint" }, r.newWarn) : null,
      el("button", {
        class: "btn", type: "button", disabled: !d.connected,
        onclick: async (e) => {
          e.currentTarget.disabled = true;
          error.hidden = true;
          try {
            token = (await api.watchToken()).token;
            d = { ...d, watch_link: { ...link, linked: true } };
            draw();
          } catch (err) {
            showError(err);
            e.currentTarget.disabled = false;
          }
        },
      }, link.linked ? r.newLink : r.getLink),
    ].filter(Boolean));
  }

  function draw() {
    const watch = el("section", { class: "set-card device" }, [
      el("div", { class: "row" }, [
        el("span", { class: "device-icon", "aria-hidden": "true" }, t.watchIcon),
        el("div", { class: "set-row-text" }, [el("b", {}, t.watchName), el("small", {}, t.through)]),
        el("span", { class: `pill ${d.connected ? "on" : ""}` }, d.connected ? t.connected : t.notConnected),
      ]),
      el("p", { class: "demo-note" }, [el("span", { class: "demo-badge" }, copy.app.demo), t.simulated]),
      d.connected
        ? el("button", { class: "btn primary", type: "button", onclick: (e) => sync(e.currentTarget) }, t.sync)
        : el("button", {
            class: "btn primary", type: "button",
            onclick: async () => {
              try {
                d = { ...d, ...(await api.connectDevices()) };
                draw();
              } catch (err) {
                showError(err);
              }
            },
          }, t.connect),
    ]);

    const reads = el("section", { class: "set-card" }, [
      el("h2", { class: "set-head" }, t.whatTitle),
      ...Object.entries(t.reads).map(([key, r]) => switchRow({
        name: `read-${key}`, label: r.label, hint: r.hint, checked: d.data[key], disabled: !d.connected,
        onChange: async (on, revert) => {
          error.hidden = true;
          try {
            d = { ...d, ...(await api.patchDevices({ [key]: on })) };
            store.load({ userId: state.user?.id });
          } catch (err) {
            revert();
            showError(err);
          }
        },
      })),
      el("div", { class: "set-row" }, [el("div", { class: "set-row-text" }, [el("b", {}, t.stress.label), el("small", {}, t.stress.hint)])]),
    ]);

    const others = el("section", { class: "set-card" }, [
      el("h2", { class: "set-head" }, t.addTitle),
      ...t.others.map((o) => el("div", { class: "set-row" }, [
        el("div", { class: "set-row-text" }, [el("b", {}, o.name), el("small", {}, o.hint)]),
        el("button", { class: "btn", type: "button", disabled: true, "aria-describedby": "devices-soon" }, t.connect),
      ])),
      el("p", { class: "hint", id: "devices-soon" }, t.soon),
    ]);

    root.replaceChildren(...[
      el("p", { class: "intro" }, t.intro),
      realCard(),
      watch,
      el("p", { class: "hint" }, [t.secondDevice, " ", el("a", { href: "/watch" }, t.openWatch)]), // dual device (4 Dec)
      reads,
      others,
      el("p", { class: "hint" }, t.privacy),
      d.connected
        ? el("button", {
            class: "btn danger", type: "button",
            onclick: async () => {
              error.hidden = true;
              try {
                d = { ...d, ...(await api.disconnectDevices()) };
                token = null; // the server unlinked the Shortcut too
                toast(t.disconnected);
                draw();
                store.load({ userId: state.user?.id });
              } catch (err) {
                showError(err);
              }
            },
          }, t.disconnect)
        : null,
      error,
    ].filter(Boolean));
  }

  root.append(el("p", { class: "status", role: "status" }, copy.errors.loading));
  load();
  return root;
}
