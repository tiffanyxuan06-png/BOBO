// Fails when a screen hard-codes something the user sees (docs/UIUX_RECHECK_LOG.md "Debug pass", phase 6).
//   bun scripts/check_hardcode.ts      (also run by `bun test`: test/check_hardcode.test.ts)
// In public/js/views/*.js, app.js and music.js: no colours, no image / sound paths, no words.
// Words live in public/js/copy.js, paths in assets.js, limits and timings in config.js, colours in css/tokens.css.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Literal = { line: number; text: string; before: string };

/** Every string literal in a JS source, with template `${…}` parts shown as "${}" (and scanned themselves). */
export function literals(src: string): Literal[] {
  const out: Literal[] = [];
  const lineAt = (i: number) => src.slice(0, i).split("\n").length;
  function code(i: number, inTemplate: boolean): number {
    let depth = 0;
    while (i < src.length) {
      const c = src[i]!;
      if (c === "/" && src[i + 1] === "/") i = src.indexOf("\n", i) < 0 ? src.length : src.indexOf("\n", i);
      else if (c === "/" && src[i + 1] === "*") i = src.indexOf("*/", i) + 2;
      else if (c === "/" && /(^|[=(,:[!&|?{};]|return)\s*$/.test(src.slice(Math.max(0, i - 12), i))) {
        for (i++; src[i] !== "/" || src[i - 1] === "\\"; i++); // a regular expression
        i++;
      } else if (c === '"' || c === "'") {
        const start = i++;
        while (src[i] !== c) i += src[i] === "\\" ? 2 : 1;
        out.push({ line: lineAt(start), text: src.slice(start + 1, i++), before: src.slice(Math.max(0, start - 60), start) });
      } else if (c === "`") {
        const start = i++;
        let text = "";
        while (src[i] !== "`") {
          if (src[i] === "\\") { text += src.slice(i, i + 2); i += 2; }
          else if (src[i] === "$" && src[i + 1] === "{") { text += "${}"; i = code(i + 2, true); }
          else text += src[i++];
        }
        i++;
        out.push({ line: lineAt(start), text, before: src.slice(Math.max(0, start - 60), start) });
      } else if (c === "{") { depth++; i++; }
      else if (c === "}") { if (inTemplate && depth === 0) return i + 1; depth--; i++; }
      else i++;
    }
    return i;
  }
  code(0, false);
  return out.sort((a, b) => a.line - b.line);
}

// Places where a string is code, not words: class names, element ids, selectors, attribute values, imports…
const TECHNICAL = /(\bclass(Name)?\s*[:=]\s*(\$\{\})?|\b(type|id|for|role|autocomplete|autocapitalize|inputmode|spellcheck|name|method|href|src|rel|style|key|scope|viewBox|d|points|decoding|draggable|preload|kind|font)\s*[:=]\s*|"(aria-(controls|describedby|labelledby|live|haspopup|hidden|current|expanded|pressed|busy|invalid|atomic)|data-[\w-]+|text-anchor)":\s*|\b(from|import|case)\s+|(===|!==)\s*|\bart\([^()]*,\s*|(querySelector(All)?|closest|matches|getElementById|getContext|createElement(NS)?|addEventListener|removeEventListener|dispatchEvent|CustomEvent|setAttribute|removeAttribute|toggleAttribute|hasAttribute|getAttribute|getPropertyValue|token|svg|el|classList\.\w+|toBlob|toDataURL|has|get|go|goTo|includes|navigate|DateTimeFormat|toLocaleString|findRoute)\(\s*)$/;

export const COLOUR = /#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i;
export const PATH = /(^|["'/ ])assets\/|\/(img|audio)\/|\.(png|jpe?g|svg|gif|mp3|wav|ogg)\b/i;

/** True when a literal reads as words for a person rather than as code. */
export function isWords({ text, before }: Literal): boolean {
  // HTML templates: only the text between tags and the attributes people see or hear.
  const html = text.replace(/<[^>]*>/g, (tag) => [...tag.matchAll(/(?:aria-label|alt|title|placeholder)="([^"]*)"/g)].map((m) => m[1]).join(" "));
  const t = html.replaceAll("${}", " ").trim();
  if (!/[A-Za-z]{2,}/.test(t) || TECHNICAL.test(before)) return false;
  if (/^(https?:|\/|\.\/|\.\.\/|#|\.|\[|--|data:|[a-z]+:\/\/)/.test(t)) return false;
  if (/\bBOBO\b/.test(t) || /\$\{\} [a-z]{2,}|[a-z]{2,} \$\{\}/.test(html)) return true;
  if (/^[a-z]+([A-Z][a-z]+)+$/.test(t)) return false; // isAdult, pushState
  if (/^[a-z0-9_:.\-]+$/.test(t) || /^[A-Z_]+$/.test(t)) return false; // one code word: "ginger", "not_now", "GET"
  if (/^[a-z][\w-]*( [a-z][\w-]*)+$/.test(t) && !/[.?!…,']/.test(t) && /class|className/.test(before)) return false;
  return /[A-Z][a-z]+|[a-z]{2,} [a-z]{2,}/.test(t);
}

const ALLOWED = new Set([
  "AbortError", "Enter", "Content-Type", // code words
  "Start", // test/tutorial.test.ts requires this link's label inside welcome.js
]);

export type Problem = { file: string; line: number; kind: "colour" | "path" | "words"; text: string };

export function check(file: string, src: string): Problem[] {
  return literals(src).flatMap((l): Problem[] => {
    if (ALLOWED.has(l.text)) return [];
    const add = (kind: Problem["kind"]) => [{ file, line: l.line, kind, text: l.text.replace(/\s+/g, " ").slice(0, 100) }];
    if (COLOUR.test(l.text) && !/querySelector|getElementById|href/.test(l.before)) return add("colour");
    if (PATH.test(l.text)) return add("path");
    return isWords(l) ? add("words") : [];
  });
}

export function checkAll(root = join(import.meta.dir, "..", "public", "js")): Problem[] {
  const files = [...readdirSync(join(root, "views")).filter((f) => f.endsWith(".js") && !f.endsWith("_rules.js")).map((f) => `views/${f}`), "app.js", "music.js"];
  return files.flatMap((f) => check(f, readFileSync(join(root, f), "utf8").replaceAll("\r\n", "\n")));
}

if (import.meta.main) {
  const problems = checkAll();
  for (const p of problems) console.log(`${p.file}:${p.line}  ${p.kind}  ${p.text}`);
  console.log(problems.length ? `${problems.length} hard-coded values found.` : "No hard-coded values found.");
  process.exit(problems.length ? 1 : 0);
}
