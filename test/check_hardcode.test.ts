import { expect, test } from "bun:test";
import { Glob } from "bun";
import { readFileSync } from "node:fs";
import { assets } from "../public/js/assets.js";
import { config } from "../public/js/config.js";
import { copy } from "../public/js/copy.js";
import { check, checkAll } from "../scripts/check_hardcode";

const JS = `${import.meta.dir}/../public/js`;

test("every copy / config / assets value a screen uses exists", () => {
  const missing: string[] = [];
  for (const file of new Glob("**/*.js").scanSync(JS)) {
    const text = readFileSync(`${JS}/${file}`, "utf8");
    for (const [ref, root, path] of text.matchAll(/(?<![\w./])(copy|config|assets)((?:\.[a-zA-Z_]\w*)+)/g)) {
      if (file.endsWith(`${root}.js`) || path === ".js") continue;
      let value: any = { copy, config, assets }[root as "copy" | "config" | "assets"];
      for (const key of path.slice(1).split(".")) {
        if (Array.isArray(value) || typeof value === "string" || typeof value === "function") break; // .map, .length…
        value = value?.[key];
      }
      if (value === undefined) missing.push(`${file}: ${ref}`);
    }
  }
  expect(missing).toEqual([]);
});

test("the screens hard-code no words, colours or asset paths", () => {
  expect(checkAll()).toEqual([]);
});

test("the check finds each kind of hard-coded value, and leaves code alone", () => {
  const found = (src: string) => check("x.js", src).map((p) => p.kind);
  expect(found('el("p", {}, "Saved to your diary")')).toEqual(["words"]);
  expect(found('el("p", {}, `${n} friends`)')).toEqual(["words"]);
  expect(found('el("p", {}, "BOBO")')).toEqual(["words"]);
  expect(found('x.innerHTML = `<label>Password</label>`')).toEqual(["words"]);
  expect(found('el("button", { "aria-label": "Close" })')).toEqual(["words"]);
  expect(found('el("p", { style: "color:#ff0000" })')).toEqual(["colour"]);
  expect(found('img.src = "/assets/emotes/18_bobo_cheerful.png"')).toEqual(["path"]);
  expect(found('el("p", { class: "room time-day" }, copy.home.today); if (s === "Done") go("/home");')).toEqual([]);
});
