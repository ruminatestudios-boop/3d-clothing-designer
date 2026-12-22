// Joins src/ into the single file index.html. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(`src/${f}`, import.meta.url), "utf8");
const helpers = "const mix = (a, b, t) => a + (b - a) * t;\nconst smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };\n";
const code = helpers + ["tops.js", "shorts.js", "draw.js", "app.js"].map((f) => read(f) + "\n").join("");
writeFileSync(new URL("index.html", import.meta.url), read("page.html").replace("/*CODE*/", () => code));
