import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {strict as assert} from "node:assert";

const read = path => readFileSync(new URL("src/" + path, import.meta.url), "utf8");
let page = read("template.html");
for (const [slot, content] of [
  ["/* STYLES */",read("style.css")],
  ["<!-- LICENCE -->",read("licence.html")],
  ["/* ENGINE */",'"use strict";\n' + read("plan.mjs").replace(/^export /gm,"")],
  ["/* APP */",read("app.js")],
]) {
  assert.equal(page.split(slot).length, 2);
  page = page.replace(slot, () => content);
}
const dest = fileURLToPath(new URL("Split-Shop.html",import.meta.url));
if (process.argv.includes("--check")) {
  assert.equal(readFileSync(dest,"utf8"),page,"Run node build.mjs to refresh Split-Shop.html");
} else {
  writeFileSync(dest,page);
}
