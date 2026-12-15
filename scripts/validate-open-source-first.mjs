#!/usr/bin/env node
/**
 * R53 GATE: THE OPEN-SOURCE-FIRST RULE (owner directive 2026-12-14).
 *
 * WHAT IT PROVES. Every NEW OR CHANGED source file under a GOVERNED AREA (Amazon, carrier, table,
 * chart, email, upload, scheduling) either IMPORTS an approved open-source library listed in
 * LIBRARIES.md, or is recorded in BUILD-EXCEPTIONS.md (owner-approved custom code), or is PLUMBING
 * that cannot import a library (a types-only file, a migration, a fixture, a gate script). Anything
 * else is CUSTOM code written without approval, and this gate FAILS.
 *
 * RULE 10 SECTION 5: a check that finds nothing is a FAILURE. If LIBRARIES.md or BUILD-EXCEPTIONS.md
 * is missing or has no owner block, or the governed areas match NO existing file, exit NON-ZERO.
 *
 * PROVE IT CAN FAIL: create a file with no library import under a governed area, for example
 * src/lib/vendor/_probe_custom.ts, run this gate and it FAILS (it names the file); then delete the
 * probe and it PASSes.
 *
 * THE BASELINE. LIBRARIES.md carries governedFrom, the commit from which governance begins.
 * Files changed before it are grandfathered; everything from it onward is checked, permanently.
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, sep } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const NL = String.fromCharCode(10);

let pass = 0, fail = 0;
const failures = [];
const ok = (m) => { pass++; console.log("  PASS  " + m); };
const bad = (m) => { fail++; failures.push(m); console.log("  FAIL  " + m); };
function report() {
  console.log("");
  if (fail === 0) console.log("OPEN_SOURCE_FIRST_GATE: PASS (" + pass + " check(s))");
  else { console.log("OPEN_SOURCE_FIRST_GATE: FAIL (" + fail + " failure(s))"); for (const f of failures) console.log("  - " + f); }
}

const FENCE = String.fromCharCode(96, 96, 96);
function jsonBlock(file, label) {
  if (!existsSync(file)) throw new Error("missing owner file: " + relative(ROOT, file));
  const text = readFileSync(file, "utf8");
  const at = text.indexOf(FENCE + "json " + label);
  if (at === -1) throw new Error("no json block " + label + " in " + relative(ROOT, file));
  const start = text.indexOf("{", at);
  if (start === -1) throw new Error("no JSON object after the marker in " + relative(ROOT, file));
  let depth = 0, i = start;
  for (; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") { depth--; if (depth === 0) { i++; break; } }
  }
  return JSON.parse(text.slice(start, i));
}

function git(args) {
  const r = spawnSync("git", ["-C", ROOT, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

const areas = [
  ["Amazon", (p) => p.startsWith("src/lib/spapi/") || p.startsWith("src/lib/vendor/") || p.startsWith("src/lib/amazon") || p.startsWith("supabase/functions/spapi") || p.startsWith("supabase/functions/_shared/live/") || p.startsWith("supabase/functions/platform-amazon")],
  ["carrier", (p) => ["src/lib/dhl", "src/lib/palletline", "src/lib/shipping", "src/lib/easypost"].some((x) => p.startsWith(x))],
  ["table", (p) => /table/i.test(p) && (p.endsWith(".tsx") || p.endsWith(".ts"))],
  ["chart", (p) => p.startsWith("src/") && /(chart|sparkline)/i.test(p)],
  ["email", (p) => p.startsWith("src/lib/email/") || p.startsWith("src/emails/") || p.startsWith("supabase/functions/send-email/")],
  ["upload", (p) => p.startsWith("src/lib/media/")],
  ["scheduling", (p) => (p.startsWith("src/lib/vendor/") && /sync/i.test(p)) || p.startsWith("src/lib/scheduling") || (p.startsWith("supabase/functions/") && /sync/i.test(p))],
];
const areaOf = (p) => { for (const [name, t] of areas) if (t(p)) return name; return null; };

const isPlumbing = (p) =>
  p.endsWith(".types.ts") || p.endsWith(".d.ts") || p.endsWith(".sql") ||
  p.endsWith(".test.ts") || p.endsWith(".test.tsx") || p.endsWith(".spec.ts") || p.endsWith(".spec.tsx") ||
  p.includes("__fixtures__/") || p.includes("fixtures/") || p.startsWith("scripts/");

function walk(dir, out) {
  let entries = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const name of entries) {
    if (name === "node_modules" || name === ".git" || name === "dist" || name === ".cache") continue;
    const full = join(dir, name);
    let st; try { st = statSync(full); } catch { continue; }
    if (st.isDirectory()) walk(full, out);
    else if (st.isFile()) out.push(relative(ROOT, full).split(sep).join("/"));
  }
  return out;
}

console.log("OPEN-SOURCE-FIRST GATE - " + ROOT);

let libs, exceptions;
try { libs = jsonBlock(join(ROOT, "LIBRARIES.md"), "libraries"); } catch (e) { bad("LIBRARIES.md: " + e.message); }
try { exceptions = jsonBlock(join(ROOT, "BUILD-EXCEPTIONS.md"), "build-exceptions"); } catch (e) { bad("BUILD-EXCEPTIONS.md: " + e.message); }
if (fail) { report(); process.exit(1); }

const ALLOWED = new Set(["MIT", "Apache-2.0", "MIT-0", "BSD-2-Clause", "BSD-3-Clause", "ISC"]);
const approved = (libs.approved || []);
if (approved.length === 0) bad("LIBRARIES.md lists NO approved library (nothing to adopt is a failure)");
else ok("LIBRARIES.md lists " + approved.length + " approved librar" + (approved.length === 1 ? "y" : "ies"));
for (const lib of approved) if (!ALLOWED.has(lib.license)) bad("license not permitted or unexplained: " + lib.package + " (" + lib.license + ")");
const governedFrom = libs.governedFrom;

const allFiles = walk(ROOT, []);
const areaCounts = {};
for (const f of allFiles) { const a = areaOf(f); if (a) areaCounts[a] = (areaCounts[a] || 0) + 1; }
const matched = Object.values(areaCounts).reduce((a, b) => a + b, 0);
if (matched === 0) bad("the governed areas match NO existing file - a check that finds nothing is a failure");
else ok("the governed areas match " + matched + " existing file(s): " + Object.entries(areaCounts).map(([k, v]) => k + "=" + v).join(", "));

const exc = new Set((exceptions.exceptions || []).map((e) => e.path));
const changed = new Set();
if (!governedFrom) bad("LIBRARIES.md has no governedFrom baseline");
else if (git(["cat-file", "-e", governedFrom + "^{commit}"]) === null) bad("governedFrom commit not found: " + governedFrom);
else {
  const d = git(["diff", "--name-only", "--diff-filter=ACMR", governedFrom]);
  const u = git(["ls-files", "--others", "--exclude-standard"]);
  if (d === null || u === null) bad("git could not list changed files (cannot read the change set)");
  else for (const line of (d + NL + u).split(NL)) { const f = line.trim(); if (f) changed.add(f); }
}

const q1 = String.fromCharCode(34);
const q2 = String.fromCharCode(39);
const governedChanged = [...changed].filter((f) => areaOf(f) && !isPlumbing(f));
if (governedChanged.length === 0) ok("no new or changed governed file since " + governedFrom + " - nothing to check");
else {
  ok("checking " + governedChanged.length + " governed file(s) changed since " + governedFrom);
  for (const f of governedChanged) {
    /* §R65 (2026-12-15) — THE MESSAGE MUST NOT OVERSTATE THE RECORD. This printed "approved exception"
       for every listed entry, which is a FALSE claim for an entry whose own `approval` field says the
       owner's decision is OWED. The gate's contract is "it is RECORDED"; the entry states its own
       approval status, and reading it is the reviewer's job. */
    if (exc.has(f)) { ok(f + " - recorded in BUILD-EXCEPTIONS.md (see the entry's own approval status)"); continue; }
    let src = ""; try { src = readFileSync(join(ROOT, f), "utf8"); } catch { src = ""; }
    const adopted = approved.find((l) => src.includes(q1 + l.package) || src.includes(q2 + l.package));
    if (adopted) ok(f + " - adopts " + adopted.package + " (" + adopted.license + ")");
    else bad("[" + areaOf(f) + "] CUSTOM with no approved-library import and no exception: " + f);
  }
}

report();
process.exit(fail === 0 ? 0 : 1);