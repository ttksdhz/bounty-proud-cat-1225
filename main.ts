// main.ts — entrypoint for "Proud Cat, Obvious Crime Scene".
// Runs the pure-Node generator in ./generate.js and writes the finished
// 1024x1024 PNG to /output/entry.png. No network, no dependencies.

import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./generate.js";

// Resolve our own directory from import.meta.url (never __dirname / cwd).
const here = dirname(fileURLToPath(import.meta.url));

const OUT_DIR = "/output";
const OUT_FILE = join(OUT_DIR, "entry.png");

mkdirSync(OUT_DIR, { recursive: true });
const png = render();
writeFileSync(OUT_FILE, png);
const sha256 = createHash("sha256").update(png).digest("hex");
console.log(`entry written from ${here}: ${OUT_FILE} (${png.length} bytes)`);
console.log(`sha256: ${sha256}`);
