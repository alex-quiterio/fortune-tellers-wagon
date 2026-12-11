/** After the build: list every file in dist/ and write it, with a content hash, into dist/sw.js. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DIST = "dist";
const SKIP = new Set(["sw.js", "index.html"]);

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

const files = walk(DIST)
  .map((path) => relative(DIST, path).split(sep).join("/"))
  .filter((path) => !SKIP.has(path) && !path.split("/").some((part) => part.startsWith(".") || part.startsWith("_")))
  .sort();

const hash = createHash("sha256");
for (const file of ["index.html", ...files]) hash.update(file).update(readFileSync(join(DIST, file)));
const version = hash.digest("hex").slice(0, 12);

const source = readFileSync(join(DIST, "sw.js"), "utf8");
const filled = source
  .replace('const VERSION = "dev";', `const VERSION = "${version}";`)
  .replace("const FILES = [];", `const FILES = ${JSON.stringify(files)};`);
if (filled === source) throw new Error("public/sw.js no longer has the VERSION and FILES lines to fill in");
writeFileSync(join(DIST, "sw.js"), filled);
console.log(`sw.js: ${files.length + 1} files stored for offline use, version ${version}`);
