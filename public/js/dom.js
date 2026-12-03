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
