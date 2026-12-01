// §PHASE A4 — SHOP-FRONT CLOSURE ANALYST
//
// A read-only analysis tool (never imported by the app) that computes the
// transitive import closure of the PUBLIC shop-front surfaces, so the removal
// keeps exactly what the shop-front renders and can delete the rest.
//
// A file under src/ is KEPT when it is reachable from a "public seed" through
// quoted module specifiers that resolve to it. The seeds are the public render
// surfaces + the entry chain (index.html → main.tsx → App.tsx). A file under
// src/ that is NOT reachable is REMOVE-CANDIDATE.
//
// This is deliberately pure analysis: it writes a JSON report and exits 0. It
// is not the removal itself and never mutates the tree.
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, resolve } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');

function walk(dir, ext, out) {
  out = out || [];
  let entries;
  try { entries = readdirSync(dir); } catch { return out; }
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, ext, out);
    else if (ext.test(entry)) out.push(p);
  }
  return out;
}

const srcFiles = walk(SRC, /\.(ts|tsx)$/).filter((f) => !f.endsWith('.d.ts'));
const srcSet = new Set(srcFiles.map((f) => resolve(f)));

// Resolve a module specifier found in a file to an absolute src path (or null).
function resolveSpec(spec, fromFile) {
  if (spec.startsWith('.') || spec.startsWith('@/')) {
    let abs;
    if (spec.startsWith('@/')) abs = join(SRC, spec.slice(2));
    else abs = join(fromFile, '..', spec);
    if (srcSet.has(resolve(abs + '.ts'))) return resolve(abs + '.ts');
    if (srcSet.has(resolve(abs + '.tsx'))) return resolve(abs + '.tsx');
  }
  return null;
}

function specifiersIn(txt) {
  const out = [];
  const push = (re) => { let m; while ((m = re.exec(txt))) out.push(m[1]); };
  push(/\bfrom\s*['"`]([^'"`\n]+)['"`]/g);
  push(/\bimport\s+['"`]([^'"`\n]+)['"`]/g);
  push(/\bimport\s*\(\s*['"`]([^'"`\n]+)['"`]/g);
  push(/<script\b[^>]*\bsrc\s*=\s*['"`]([^'"`\n]+)['"`]/g);
  return out;
}

// ---- Public seeds (the shop-front render surfaces + the entry chain) ----
const publicSeeds = [
  'src/index.html',
  'src/main.tsx',
  'src/components/layout/HomeShell.tsx',
  'src/components/marketing/Home.tsx',
  'src/components/auth/Login.tsx',
  'src/components/auth/PartnerApplicationForm.tsx',
].map((p) => resolve(join(ROOT, p)));

// BFS closure over src dependencies.
const kept = new Set();
const queue = [];
for (const seed of publicSeeds) {
  if (srcSet.has(seed)) { kept.add(seed); queue.push(seed); }
}
while (queue.length) {
  const abs = queue.shift();
  let txt;
  try { txt = readFileSync(abs, 'utf8'); } catch { continue; }
  for (const spec of specifiersIn(txt)) {
    const target = resolveSpec(spec, abs);
    if (target && !kept.has(target)) { kept.add(target); queue.push(target); }
  }
}

const keepFiles = [...kept].sort();
const removeFiles = srcFiles.filter((f) => !kept.has(resolve(f))).sort();

const keepGroupCounts = {};
for (const f of keepFiles) {
  const top = relative(SRC, f).split('/')[0] ?? '(other)';
  keepGroupCounts[top] = (keepGroupCounts[top] ?? 0) + 1;
}
const groupCounts = {};
for (const f of removeFiles) {
  const top = relative(SRC, f).split('/')[0] ?? '(other)';
  groupCounts[top] = (groupCounts[top] ?? 0) + 1;
}

const report = {
  srcFilesTotal: srcFiles.length,
  keepSet: keepFiles.length,
  removeCandidates: removeFiles.length,
  keepByFolder: keepGroupCounts,
  removeByFolder: groupCounts,
  keepFiles: keepFiles.map((f) => relative(ROOT, f)),
  removeFiles: removeFiles.map((f) => relative(ROOT, f)),
};

const outPath = join(ROOT, 'reports', 'shopfront-closure-report.json');
mkdirSync(join(ROOT, 'reports'), { recursive: true });
writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(`Closure analysis written. src files: ${report.srcFilesTotal}`);
console.log(`Keep set: ${report.keepSet} · Remove candidates: ${report.removeCandidates}`);
console.log('\nKeep by folder:');
for (const [k, v] of Object.entries(keepGroupCounts).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);
console.log('\nRemove-candidate by folder:');
for (const [k, v] of Object.entries(groupCounts).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);

console.log('\nFull listing written to reports/shopfront-closure-report.json');