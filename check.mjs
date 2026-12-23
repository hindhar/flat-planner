// Runs on Vercel before every publish. If anything here fails, the old version stays live.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const bad = [], SKIP = new Set([".git", ".vercel", "node_modules"]);
const walk = d => readdirSync(d).filter(n => !SKIP.has(n)).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = process.env.VERCEL ? walk(".") : execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).trim().split("\n").filter(existsSync);

// 1. No personal details. The private words are kept in Vercel's settings, not here, because this repo is public.
const words = process.env.PRIVATE_WORDS;
if (!words && process.env.VERCEL_ENV === "production") bad.push("PRIVATE_WORDS is not set in Vercel");
const rules = [/[\w.+-]+@(gmail|hotmail|outlook|icloud|yahoo)\.\w+/i, /\b[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}\b/, /\b07\d{3} ?\d{6}\b/];
if (words) rules.push(new RegExp(words, "i"));
for (const f of files.filter(f => /\.(js|mjs|html|json|md|css|txt|sh|svg)$/.test(f))) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => { if (rules.some(r => r.test(line))) bad.push(`${f}:${i + 1} looks like a name, address, email or phone number`); });
}

// 2. The code has no typos that would stop the page loading.
for (const f of files.filter(f => /^site[\\/][^\\/]+\.js$/.test(f))) {
  try { execFileSync(process.execPath, ["--input-type=module", "--check"], { input: readFileSync(f), stdio: "pipe" }); }
  catch (e) { bad.push(`${f} has a code error: ${String(e.stderr).split("\n").find(l => /Error/.test(l))}`); }
}

// 3. Every 360 view has its three pictures.
try {
  for (const s of JSON.parse(readFileSync("site/pano/spots.json", "utf8")).spots) for (const l of s.layouts) for (const z of ["", "-m", "-s"]) {
    const f = `site/pano/${l}/${s.id}${z}.webp`; if (!existsSync(f)) bad.push(`missing picture: ${f}`);
  }
} catch (e) { bad.push(`site/pano/spots.json: ${e.message}`); }

if (bad.length) { console.error("NOT PUBLISHED:\n- " + bad.join("\n- ")); process.exit(1); }
console.log("checks passed");
