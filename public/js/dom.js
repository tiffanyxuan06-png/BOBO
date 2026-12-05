// Tiny element builder. Strings become text nodes, so user data is never parsed as HTML.
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

/** True when a field under root holds something the person typed or ticked and has not sent yet. */
export const hasUnsentInput = (root) =>
  [...(root?.querySelectorAll("input, textarea") ?? [])].some((i) => i.value !== i.defaultValue || i.checked !== i.defaultChecked);

/** Tabs keyboard (WAI-ARIA tabs pattern): Left / Right / Home / End move to a tab and pick it. */
export function tabKeys(e, list) {
  const tabs = [...list.querySelectorAll("[role=tab]")];
  const i = tabs.indexOf(document.activeElement);
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (i < 0 || to == null) return;
  e.preventDefault();
  const id = tabs[(to + tabs.length) % tabs.length].id;
  tabs.find((x) => x.id === id).click();
  document.getElementById(id)?.focus(); // the click may have redrawn the tabs
}

/** A one-colour pixel icon (drawn in currentColor), hidden from screen readers: the text next to it says what it is. */
export function pxIcon(viewBox, d, cls = "px-icon") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", cls);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

/** A pixel picture in several colours: each layer is one path with its own class (coloured in CSS). Hidden from screen readers. */
export function pxArt(viewBox, layers, cls = "px-art") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", cls);
  svg.setAttribute("shape-rendering", "crispEdges");
  for (const layer of layers) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", layer.d);
    path.setAttribute("class", layer.cls);
    svg.append(path);
  }
  return svg;
}
