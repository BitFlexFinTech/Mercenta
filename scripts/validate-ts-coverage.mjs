#!/usr/bin/env node
/**
 * §09-editor-and-cli-agree — COVERAGE GATE (home repo).
 *
 * Proves the editor and the command line agree: the stray/non-project
 * TypeScript folders that once made the editor show ~2000 problems are gone,
 * the editor points at THIS project's own TypeScript, and every real project
 * is declared, referenced and run. It FAILS if a stray folder returns.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log(`✗ ${m}`); };
const pass = (m) => console.log(`✓ ${m}`);

// 1. Stray reference copies must not live inside the workspace.
if (!existsSync(join(ROOT, '.reference'))) pass('.reference is absent from the workspace');
else fail('.reference returned inside the workspace — it is not part of any project');

// 2. Business documents must carry NO active TypeScript project.
function hasActiveTsconfig(dir) {
  if (!existsSync(dir)) return false;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (hasActiveTsconfig(p)) return true;
    } else if (ent.name === 'tsconfig.json') {
      return true;
    }
  }
  return false;
}
if (hasActiveTsconfig(join(ROOT, '0. Company Documents'))) {
  fail('a stray tsconfig.json is active under 0. Company Documents');
} else {
  pass('0. Company Documents carries no active TypeScript project');
}

// 3. Editor must point at THIS project's own TypeScript (workspace-relative).
const settings = readFileSync(join(ROOT, '.vscode', 'settings.json'), 'utf8');
if (settings.includes('node_modules/typescript/lib')) pass('editor uses the project TypeScript (workspace-relative tsdk)');
else fail('editor must set typescript.tsdk to node_modules/typescript/lib');

// 4. Every real project is present and referenced from the solution root.
const expect = ['tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.e2e.json', 'tsconfig.functions.json'];
const root = readFileSync(join(ROOT, 'tsconfig.json'), 'utf8');
for (const p of expect) {
  if (existsSync(join(ROOT, p))) pass(`project config ${p} present`);
  else fail(`missing project config ${p}`);
  if (root.includes(p)) pass(`root solution references ${p}`);
  else fail(`root tsconfig must reference ${p}`);
}

// 5. scripts/ is not a TypeScript project — it holds the node-run .mjs/.js
//    validators (no .ts at all). It must stay EXCLUDED from TS checking, or the
//    editor's inferred project parses valid JavaScript as TypeScript and invents
//    "syntax error" squiggles (`} expected`) the command line never sees. This is
//    an absence guard for that whole class: if the exclusion is dropped, or a
//    .ts slips back in under scripts/ where the exclusion would hide it from tsc,
//    this fails.
const excludeBlock = (root.match(/"exclude"\s*:\s*\[([\s\S]*?)\]\s*,?/))?.[1] || '';
if (/^\s*"scripts"\s*,?\s*$/m.test(excludeBlock)) {
  pass('root tsconfig excludes scripts/ (node-run .mjs/.js validators stay out of TS)');
} else {
  fail('root tsconfig must exclude scripts/ so the editor stops parsing .mjs as TypeScript');
}
function walkTs(dir) {
  if (!existsSync(dir)) return [];
  let found = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) found = found.concat(walkTs(p));
    else if (ent.name.endsWith('.ts')) found.push(p);
  }
  return found;
}
const tsUnderScripts = walkTs(join(ROOT, 'scripts'));
if (tsUnderScripts.length === 0) {
  pass('scripts/ contains no .ts files (nothing hidden from tsc by the exclusion)');
} else {
  fail(`scripts/ has .ts files the exclusion would hide from tsc: ${tsUnderScripts.join(', ')}`);
}

console.log(`\nTS_COVERAGE: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
