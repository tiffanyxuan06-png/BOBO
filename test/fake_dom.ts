// A tiny stand-in for the browser's DOM, only what the views use, so `bun test` can draw a screen and read it.
// shortcut: simple selectors only (tag, #id, .class, [attr], [attr=v] and descendants); use a real DOM if more is needed.
type Handler = (e: any) => any;

class FakeNode {
  parent: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  get textContent(): string { return this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v: string) { this.childNodes = [new FakeText(String(v))]; }
}
class FakeText extends FakeNode {
  constructor(public data: string) { super(); }
  override get textContent() { return this.data; }
  override set textContent(v: string) { this.data = v; }
}

export class FakeElement extends FakeNode {
  attrs: Record<string, string> = {};
  handlers: Record<string, Handler[]> = {};
  disabled = false;
  checked = false;
  value = "";
  scrollTop = 0;
  // setProperty sets a CSS variable (e.g. the recap bar timing); it is stored like any other style value.
  style: Record<string, any> = { setProperty(name: string, value: string) { (this as any)[name] = value; } };
  clientWidth = 0;
  clientHeight = 0;
  constructor(public tag: string) { super(); }
  get className() { return this.attrs.class ?? ""; }
  set className(v: string) { this.attrs.class = v; }
  get hidden() { return "hidden" in this.attrs; }
  set hidden(v: boolean) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
  get id() { return this.attrs.id ?? ""; }
  get dataset(): Record<string, string> {
    const key = (k: string) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
    return new Proxy({}, {
      get: (_, k) => this.attrs[key(String(k))],
      set: (_, k, v) => ((this.attrs[key(String(k))] = String(v)), true),
      deleteProperty: (_, k) => delete this.attrs[key(String(k))],
    }) as any;
  }
  get classList() {
    const set = () => new Set(this.className.split(/\s+/).filter(Boolean));
    const save = (s: Set<string>) => (this.className = [...s].join(" "));
    return {
      contains: (c: string) => set().has(c),
      add: (c: string) => save(set().add(c)),
      remove: (c: string) => { const s = set(); s.delete(c); save(s); },
      toggle: (c: string, on = !set().has(c)) => { const s = set(); if (on) s.add(c); else s.delete(c); save(s); return on; },
    };
  }
  setAttribute(k: string, v: unknown) {
    this.attrs[k] = String(v);
    if (k === "disabled") this.disabled = true;
    if (k === "checked") this.checked = true;
    if (k === "value") this.value = String(v);
  }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  hasAttribute(k: string) { return k in this.attrs; }
  removeAttribute(k: string) { delete this.attrs[k]; }
  toggleAttribute(k: string, on = !(k in this.attrs)) { if (on) this.attrs[k] = ""; else delete this.attrs[k]; return on; }
  addEventListener(type: string, fn: Handler) { (this.handlers[type] ??= []).push(fn); }
  removeEventListener() {}
  async fire(type: string) {
    const event = { type, target: this, currentTarget: this, preventDefault() {} };
    for (const fn of this.handlers[type] ?? []) await fn(event);
  }
  append(...nodes: any[]) {
    for (const n of nodes) {
      const node: FakeNode = n instanceof FakeNode ? n : new FakeText(String(n)); // like the DOM: null becomes "null"
      node.parent = this;
      this.childNodes.push(node);
    }
  }
  replaceChildren(...nodes: any[]) { this.childNodes = []; this.append(...nodes); }
  remove() { if (this.parent) this.parent.childNodes = this.parent.childNodes.filter((c) => c !== this); }
  contains(n: any): boolean { for (let p = n; p; p = p.parent) if (p === this) return true; return false; }
  focus() {}
  select() {}
  showModal() {}
  close() {}
  matches(sel: string): boolean {
    const parts = sel.match(/^[a-z0-9]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]/gi) ?? [];
    return parts.every((p) => {
      if (p[0] === "#") return this.attrs.id === p.slice(1);
      if (p[0] === ".") return this.classList.contains(p.slice(1));
      if (p[0] === "[") {
        const [name, value] = p.slice(1, -1).replace(/["']/g, "").split("=");
        return value === undefined ? name! in this.attrs : this.attrs[name!] === value;
      }
      return this.tag === p;
    });
  }
  /** Like the DOM: the nearest element (itself first) matching any part of a comma list; parts may be "a b". */
  closest(sel: string): FakeElement | null {
    const path = (n: FakeElement, part: string) => {
      const steps = part.trim().split(/\s+/);
      if (!n.matches(steps.at(-1)!)) return false;
      let p = n.parent as FakeElement | null;
      for (let i = steps.length - 2; i >= 0; i--) {
        while (p && !p.matches(steps[i]!)) p = p.parent as FakeElement | null;
        if (!p) return false;
        p = p.parent as FakeElement | null;
      }
      return true;
    };
    for (let n: FakeElement | null = this; n instanceof FakeElement; n = n.parent as FakeElement | null) {
      if (sel.split(",").some((part) => path(n!, part))) return n;
    }
    return null;
  }
  all(): FakeElement[] {
    return this.childNodes.flatMap((c) => (c instanceof FakeElement ? [c, ...c.all()] : []));
  }
  querySelectorAll(sel: string): FakeElement[] {
    const steps = sel.trim().split(/\s+/);
    return this.all().filter((n) => {
      if (!n.matches(steps.at(-1)!)) return false;
      let p = n.parent as FakeElement | null;
      for (let i = steps.length - 2; i >= 0; i--) {
        while (p && !p.matches(steps[i]!)) p = p.parent as FakeElement | null;
        if (!p) return false;
        p = p.parent as FakeElement | null;
      }
      return true;
    });
  }
  querySelector(sel: string) { return this.querySelectorAll(sel)[0] ?? null; }
}

/** Put the fake browser globals in place; returns a function that takes them away again. */
export function installDom(path = "/home") {
  const body = new FakeElement("body");
  const [pathname, search = ""] = path.split("?");
  // Page-wide events (document.addEventListener / dispatchEvent), e.g. "bobo:flowers" between the phone and the watch.
  const listeners: Record<string, Handler[]> = {};
  const fakes: Record<string, unknown> = {
    Node: FakeNode,
    CustomEvent: class { type: string; detail: unknown; constructor(type: string, init?: { detail?: unknown }) { this.type = type; this.detail = init?.detail; } },
    document: {
      body,
      documentElement: new FakeElement("html"),
      createElement: (t: string) => new FakeElement(t),
      createElementNS: (_: string, t: string) => new FakeElement(t),
      getElementById: (id: string) => body.querySelector(`#${id}`),
      createDocumentFragment: () => new FakeElement("fragment"),
      querySelector: (s: string) => body.querySelector(s),
      addEventListener(type: string, fn: Handler) { (listeners[type] ??= []).push(fn); },
      removeEventListener(type: string, fn: Handler) { listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn); },
      dispatchEvent(e: { type: string }) { for (const fn of [...(listeners[e.type] ?? [])]) fn(e); return true; },
    },
    window: { addEventListener() {}, removeEventListener() {} },
    matchMedia: () => ({ matches: true }),
    location: { pathname, search: search && `?${search}` },
    requestAnimationFrame: (fn: () => void) => setTimeout(fn, 0),
    cancelAnimationFrame: (id: any) => clearTimeout(id),
  };
  const g = globalThis as any;
  const before = Object.keys(fakes).map((k) => [k, Object.getOwnPropertyDescriptor(g, k)] as const);
  for (const [k, value] of Object.entries(fakes)) Object.defineProperty(g, k, { value, configurable: true, writable: true });
  return () => {
    for (const [k, d] of before) if (d) Object.defineProperty(g, k, d); else delete g[k];
  };
}

/** Let promise chains and 0 ms timers finish. */
export const settle = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 1)); };
