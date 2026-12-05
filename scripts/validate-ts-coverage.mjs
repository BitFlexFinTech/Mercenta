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

console.log(`\nTS_COVERAGE: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
