#!/usr/bin/env node
/**
 * §13 RULE MAINTENANCE — the rules-structure gate.
 *
 * WHY THIS EXISTS (defect it was born from, 2026-12-06): in
 * `.clinerules/operating-model.md`, the §11.4 sentence had been SPLIT — the head
 * "...states something weaker or" sat at the end of §11.4, and the tail
 * "different is superseded by this section." was stranded at the very END of the
 * file, because §12 had been inserted into the MIDDLE of that paragraph. Nothing
 * checked the rules files' structure, so the broken sentence survived for months
 * and only surfaced when §13 was added.
 *
 * This gate fails when a prose line is left DANGLING — it ends in a connector
 * word ("and", "or", "that", ...) and the next non-blank line is a heading, a
 * horizontal rule, or the end of the file. That is exactly the shape a section
 * inserted into the middle of a paragraph leaves behind, so the class cannot
 * quietly return.
 *
 * It also asserts `.clinerules/operating-model.md` carries §13 and that the
 * §11.4 sentence "superseded by this section" appears EXACTLY once (a second
 * copy is the stranded fragment coming back).
 *
 * The file list is DISCOVERED from the directory, never retyped, so a new rule
 * file cannot fall outside the gate (see the "discover your gates" rule).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rulesDir = join(root, '.clinerules');

const failures = [];
const note = (m) => failures.push(m);

let files;
try {
  files = readdirSync(rulesDir).filter((f) => f.endsWith('.md')).sort();
} catch (err) {
  console.error(`✗ cannot read ${rulesDir}: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}

/* A check that finds NOTHING is a FAILURE, never a comfortable green. */
if (files.length === 0) {
  console.error(`✗ ${rulesDir} holds no .md rule files — the gate would be vacuous.`);
  process.exit(1);
}

/* A prose line ending in one of these words, followed (past blank lines) by a
   heading / rule / end-of-file, is a split sentence. Ordinary wrapped prose is
   followed by more prose, so it is not matched. */
const CONNECTORS = new Set([
  'and', 'or', 'but', 'the', 'a', 'an', 'of', 'to', 'for', 'with', 'by', 'in',
  'on', 'at', 'is', 'are', 'was', 'were', 'be', 'been', 'that', 'which', 'who',
  'whose', 'as', 'than', 'from', 'into', 'over', 'under', 'so', 'nor', 'yet',
]);

const isFence = (line) => /^\s*```/.test(line);
const isHeading = (line) => /^\s*#{1,6}\s/.test(line);
const isRule = (line) => /^\s*(---|\*\*\*|___)\s*$/.test(line);
const isComment = (line) => /^\s*<!--/.test(line);
/* Structural lines are never "dangling prose". */
const isStructural = (line) =>
  line.trim() === '' ||
  isHeading(line) ||
  isRule(line) ||
  isComment(line) ||
  /^\s*>/.test(line) ||
  /^\s*[-*+]\s/.test(line) ||
  /^\s*\d+[.)]\s/.test(line) ||
  /^\s*\|/.test(line) ||
  /^\s*<[A-Za-z]/.test(line);

for (const f of files) {
  const lines = readFileSync(join(rulesDir, f), 'utf8').split(/\r?\n/);
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isFence(line)) { inFence = !inFence; continue; }
    if (inFence || isStructural(line)) continue;

    /* A COMPLETE sentence ends in terminal punctuation — it is never dangling,
       even when its last word happens to be a connector ("…must say so."). */
    if (/[.!?:;]$/.test(line.trimEnd())) continue;

    const words = line.trim().split(/\s+/);
    const last = words[words.length - 1].replace(/[`*_"'()[\].,:;]+$/g, '').toLowerCase();
    if (!CONNECTORS.has(last)) continue;

    let j = i + 1;
    while (j < lines.length && lines[j].trim() === '') j++;
    const atEnd = j >= lines.length;
    const next = atEnd ? '' : lines[j];
    if (atEnd || isHeading(next) || isRule(next) || isComment(next)) {
      note(
        `${f}:${i + 1}: dangling prose line ends with "${last}" then ` +
        `${atEnd ? 'end of file' : 'a heading/rule'} — "${line.trim().slice(0, 90)}"`
      );
    }
  }
}

/* operating-model.md must carry §13 and keep the §11.4 sentence WHOLE. */
const omPath = join(rulesDir, 'operating-model.md');
if (!files.includes('operating-model.md')) {
  note('.clinerules/operating-model.md is missing (the §13 rule text lives there)');
} else {
  const om = readFileSync(omPath, 'utf8');
  if (!/^##\s+13\.\s+RULE MAINTENANCE/m.test(om)) {
    note('.clinerules/operating-model.md: the "## 13. RULE MAINTENANCE" heading is missing');
  }
  const hits = (om.match(/superseded by this section/g) || []).length;
  if (hits !== 1) {
    note(
      `.clinerules/operating-model.md: "superseded by this section" appears ${hits} time(s), ` +
      `expected exactly 1 — a second copy is the stranded §11.4 fragment returning`
    );
  }
}

if (failures.length) {
  console.error('✗ rules-structure gate FAILED:');
  for (const m of failures) console.error(`   - ${m}`);
  process.exit(1);
}
console.log(`✓ rules-structure gate PASSED — ${files.length} rule files scanned, no dangling prose, §13 present.`);
