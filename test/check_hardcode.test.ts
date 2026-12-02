import { expect, test } from "bun:test";
import { Glob } from "bun";
import { readFileSync } from "node:fs";
import { assets } from "../public/js/assets.js";
import { config } from "../public/js/config.js";
import { copy } from "../public/js/copy.js";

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
