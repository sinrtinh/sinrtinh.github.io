#!/usr/bin/env node
/**
 * Build minified production CSS/JS + source maps from readable source files.
 * Usage: node scripts/build-assets.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function runEsbuild(args) {
  try {
    execFileSync("pnpx", ["esbuild", ...args], { cwd: root, stdio: "inherit" });
  } catch {
    execFileSync("npx", ["-y", "esbuild", ...args], { cwd: root, stdio: "inherit" });
  }
}

runEsbuild([
  "js/app.js",
  "--minify",
  "--sourcemap",
  "--target=es2020",
  "--outfile=js/app.min.js",
]);

runEsbuild([
  "css/style.css",
  "--minify",
  "--sourcemap",
  "--outfile=css/style.min.css",
]);

const sizes = [
  ["js/app.js", "js/app.min.js"],
  ["css/style.css", "css/style.min.css"],
];
for (const [src, out] of sizes) {
  const s1 = fs.statSync(path.join(root, src)).size;
  const s2 = fs.statSync(path.join(root, out)).size;
  const pct = (((s1 - s2) / s1) * 100).toFixed(1);
  console.log(`${src} (${(s1 / 1024).toFixed(1)} KiB) -> ${out} (${(s2 / 1024).toFixed(1)} KiB, -${pct}%)`);
}
