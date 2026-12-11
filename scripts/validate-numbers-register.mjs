#!/usr/bin/env node
/**
 * GATE (HOMEPAGE REPO) — THE NUMBERS REGISTER MIRROR.
 *
 * WHY THIS EXISTS. This repo carries its own copy of the platform's app, and that copy
 * has ALREADY DRIFTED once: `src/config/shipping.ts` declared a 50% freight mark-up
 * while the owner's decision (D2, 2026-12-10) was 15%. Nothing could see it, because
 * nothing compared the copy with the register. This gate does.
 *
 * It checks, against the ONE register in the platform repo:
 *   A. every entry that declares `homepage` in its `repos` and whose owner file EXISTS
 *      in this repo holds the REGISTERED value — a disagreement FAILS;
 *   B. an owner file this repo does not carry is REPORTED as not-present (this repo's
 *      copy is partial; reducing it is an owner-recorded decision to revisit);
 *   C. `docs/NUMBERS_REGISTER.md` matches what the generator would write — a stale or
 *      hand-edited copy is a false describer and FAILS;
 *   D. FLOOR — if the platform register cannot be read, or almost nothing could be
 *      checked, the gate FAILS rather than reporting a comfortable green.
 *
 * Run: node scripts/validate-numbers-register.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { loadPlatformRegister, renderForHomepage } from './generate-numbers-register.mjs';

const ROOT = process.cwd();
const DOC = path.join(ROOT, 'docs', 'NUMBERS_REGISTER.md');
const FLOOR_CHECKED = 8;

let pass = 0;
let fail = 0;
const ok = () => { pass += 1; };
const bad = (m) => { fail += 1; console.log(`  FAIL: ${m}`); };

function stripCommentsAndStrings(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    const c2 = src[i + 1];
    if (c === '/' && c2 === '/') { while (i < n && src[i] !== '\n') { out += ' '; i += 1; } continue; }
    if (c === '/' && c2 === '*') {
      out += '  '; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i += 1; }
      if (i < n) { out += '  '; i += 2; }
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      out += ' '; i += 1;
      while (i < n) {
        if (src[i] === '\\') { out += '  '; i += 2; continue; }
        if (src[i] === c) { out += ' '; i += 1; break; }
        out += src[i] === '\n' ? '\n' : ' '; i += 1;
      }
      continue;
    }
    out += c; i += 1;
  }
  return out;
}

function literalsOf(file) {
  const clean = stripCommentsAndStrings(readFileSync(file, 'utf8')).replace(/(\d)_(?=\d)/g, '$1');
  const set = new Set();
  const re = /\b\d+(?:\.\d+)?\b/g;
  let m;
  while ((m = re.exec(clean)) !== null) set.add(Number(m[0]));
  return set;
}

async function main() {
  const reg = await loadPlatformRegister();
  if (!reg) {
    bad('the platform register could not be read — the mirror check could not run (a check that finds nothing proves nothing)');
    console.log('');
    console.log('NUMBERS_REGISTER_MIRROR: 0 checks PASS, 1 FAIL');
    console.log('NUMBERS_REGISTER_MIRROR: FAIL');
    process.exit(1);
  }
  ok();

  let checked = 0;
  const notPresent = [];
  for (const e of reg.entries) {
    if (!Array.isArray(e.repos) || !e.repos.includes('homepage')) continue;
    const abs = path.join(ROOT, e.ownerFile);
    if (!existsSync(abs)) { notPresent.push(`${e.id} (${e.ownerFile})`); continue; }
    checked += 1;
    const literals = literalsOf(abs);
    for (const v of Array.isArray(e.value) ? e.value : [e.value]) {
      if (!literals.has(Number(v))) {
        bad(`${e.id}: this repo's copy of ${e.ownerFile} does NOT contain the registered value ${v} — the copy has DRIFTED from the platform register`);
      }
    }
  }
  if (checked >= FLOOR_CHECKED) ok();
  else bad(`only ${checked} registered numbers could be checked in this repo (floor ${FLOOR_CHECKED}) — the mirror is not seeing the code`);

  if (!existsSync(DOC)) bad('docs/NUMBERS_REGISTER.md is missing — run node scripts/generate-numbers-register.mjs');
  else if (readFileSync(DOC, 'utf8') !== (await renderForHomepage(reg))) bad('docs/NUMBERS_REGISTER.md is STALE — re-run node scripts/generate-numbers-register.mjs');
  else ok();

  console.log('');
  console.log(`  checked ${checked} registered numbers against this repo's own copy.`);
  if (notPresent.length) {
    console.log(`  NOT PRESENT in this repo's copy (reported, not a failure — this copy is partial and reducing it is an owner-recorded decision to revisit):`);
    for (const n of notPresent) console.log(`    - ${n}`);
  }
  console.log('');
  console.log(`NUMBERS_REGISTER_MIRROR: ${pass} checks PASS, ${fail} FAIL`);
  if (fail > 0) { console.log('NUMBERS_REGISTER_MIRROR: FAIL'); process.exit(1); }
  console.log('NUMBERS_REGISTER_MIRROR: PASS');
}

main();
