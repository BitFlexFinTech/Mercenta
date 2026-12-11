#!/usr/bin/env node
/**
 * §P11(d) (2026-12-12) — GATE: THE VAT POSTURE HAS ONE OWNER.
 *
 * WHY THIS EXISTS. The VAT posture had THREE authors and they DISAGREED:
 *   · `src/config/vat.ts` owned the rate and the vocabulary `'standard'`;
 *   · `src/config/commercial.ts` owned a SECOND vocabulary (`ConfiguredVatTreatment`,
 *     spelling the rated treatment `'standard_20'`), a second configured flag
 *     (`VAT_TREATMENT_CONFIGURED`) and a second name for the rate
 *     (`VAT_RATE_PCT_PLACEHOLDER`) — while `src/types.ts` declared a THIRD copy of the
 *     same `'standard_20'` union;
 *   · `src/lib/finance/financialReconciliation.ts` re-derived the posture from that pair;
 *   · `src/lib/finance/hmrcAccountingLink.ts` applied a REGISTRATION-ONLY rule that would
 *     have permitted an output VAT figure while no production treatment had been decided.
 *
 * A written fact with two authors is a false statement about the product
 * (`10-describers-must-match-reality`), and the drift was INVISIBLE because nothing
 * stored `'standard_20'`.
 *
 * THE THREE SECTIONS.
 *   A. EXECUTED (esbuild + node): the REAL owner module is bundled and RUN, so the
 *      guarantee is measured rather than described — an undecided treatment yields
 *      `undefined` (never 0) and output VAT is refused for EVERY input, while the
 *      configured path is proved to be REAL (not a permanent false).
 *   B. DISCOVERED (comments stripped): the vocabulary and the rate are declared exactly
 *      once, and the removed second vocabulary, second flag, second rate name and
 *      rate-baked treatment name appear NOWHERE.
 *   C. DISCOVERED: the former consumer DELEGATES to the owner instead of re-deriving.
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** A comment is not a definition — the §Phase records that QUOTE the old names are not live. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

console.log('VAT POSTURE — ONE OWNER (executed, then discovered)\n');
/* ---------- A. THE OWNER'S BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE OWNER MODULE IS BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p11d-vat-'));
const probe = `
const vat = await import('${join(ROOT, 'src/config/vat.ts')}');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('    PROBE FAIL: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');

/* 1. THE UNDECIDED STATE IS HONEST AND FAILS CLOSED. */
const posture = vat.resolveVatPosture();
eq(posture.configured, false, 'no treatment has been decided');
eq(posture.treatment, 'configuration_required', 'the undecided treatment is carried explicitly');
eq(posture.standardRatePct, 20, 'the standard rate is owned here');
eq(posture.ratePct, undefined, 'NO rate is applied while the treatment is undecided');
eq(posture.entityVatRegistered, true, 'the registration fact is DERIVED from the company owner');
eq(posture.vatNumber, 'GB532445309', 'the VAT number is DERIVED from the company owner');

/* 2. THE GUARANTEE: no production tax figure is computed. undefined, never 0. */
eq(vat.productionVatAmountFor(1000), undefined, 'NO production VAT amount is computed while the treatment is undecided');
ok(vat.productionVatAmountFor(1000) !== 0, 'the unconfigured amount is undefined, NOT a silent zero');

/* 3. THE ONE ACCOUNTING RULE: refused for EVERY input while the treatment is undecided,
      INCLUDING when the entity is positively VAT-registered (the old fail-OPEN bug). */
eq(vat.outputVatPermitted({ entityVatRegistered: true }).permitted, false, 'registered but undecided: output VAT is REFUSED (the old rule permitted it)');
eq(vat.outputVatPermitted({ entityVatRegistered: true }).failClosed, true, 'that refusal is explicitly fail-closed');
eq(vat.outputVatPermitted({ entityVatRegistered: false }).permitted, false, 'unregistered: output VAT is refused');
eq(vat.outputVatPermitted().permitted, false, 'the default posture refuses output VAT');
eq(vat.outputVatPermitted({ entityVatRegistered: false, treatment: 'standard' }).permitted, false, 'a rated treatment cannot out-vote an unregistered entity');

/* 4. THE RULE IS NOT A PERMANENT FALSE: the configured path really works. */
eq(vat.outputVatPermitted({ entityVatRegistered: true, treatment: 'standard' }).permitted, true, 'registered + rated treatment: output VAT IS permitted (the rule can say yes)');
eq(vat.outputVatPermitted({ entityVatRegistered: true, treatment: 'zero_rated' }).permitted, false, 'a non-rated treatment is refused even when registered');

/* 5. THE CANONICAL CALCULATION AGREES WITH THE RULE. */
const unconfigured = vat.computeVat({ netGbp: 100, treatment: 'configuration_required' });
eq(unconfigured.vatGbp, 0, 'an unconfigured treatment computes no tax amount');
eq(unconfigured.configured, false, 'and says so');
eq(unconfigured.grossGbp, 100, 'net is returned unchanged, never VAT-inclusive');
const rated = vat.computeVat({ netGbp: 100, treatment: 'standard' });
eq(rated.vatGbp, 20, 'a rated treatment computes the standard rate');
eq(rated.configured, true, 'and says so');

/* 6. THE DEMO ILLUSTRATION IS STILL AN ILLUSTRATION. */
eq(vat.computeIllustrativeVatGbp(100).vatGbp, 20, 'the demo illustration computes real arithmetic');
ok(/illustrat/i.test(vat.DEMO_VAT_ILLUSTRATION.label), 'the demo illustration is labelled as an illustration');
ok(/not configured|NOT configured|Illustration only/i.test(vat.DEMO_VAT_ILLUSTRATION.disclaimer), 'the demo illustration states that production is NOT configured');

console.log('    the owner resolved exactly as specified' + (fails ? ' (' + fails + ' PROBE FAIL(s))' : ''));
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the VAT-owner probe: ' + (bundle.stderr || '').trim().slice(0, 300));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 120000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass("the owner's behaviour is exactly as specified");
  else fail('the executed VAT-owner probe FAILED (see PROBE FAIL lines above)');
}
console.log('');
/* ---------- B. THE VOCABULARY, THE FLAG AND THE RATE ARE DECLARED ONCE ---------- */
console.log('B. ONE DECLARATION (discovered across the whole tree, comments stripped)');
const files = [join(ROOT, 'src'), join(ROOT, 'server')]
  .filter((d) => existsSync(d))
  .flatMap((d) => walk(d));
if (files.length < 200 || !files.includes('src/config/vat.ts')) {
  fail('only ' + files.length + ' source files were discovered (the VAT owner among them: ' +
    files.includes('src/config/vat.ts') + ') — a check that finds (almost) nothing is a FAILURE, not a pass');
}
const sources = new Map(files.map((f) => [f, stripComments(read(f))]));

const ONCE = [
  { what: 'the VAT treatment vocabulary', re: /export type VatTreatment\s*=/g, owner: 'src/config/vat.ts' },
  { what: 'the standard UK VAT rate', re: /UK_STANDARD_VAT_RATE_PCT\s*=\s*[\d.]+/g, owner: 'src/config/vat.ts' },
];
for (const rule of ONCE) {
  const hits = [...sources].flatMap(([f, s]) => [...s.matchAll(rule.re)].map(() => f));
  if (hits.length === 0) fail(rule.what + ' is declared NOWHERE — the discovery has stopped matching the code');
  else if (hits.length > 1) fail(rule.what + ' is declared ' + hits.length + ' times: ' + hits.join(', '));
  else if (hits[0] !== rule.owner) fail(rule.what + ' is declared in ' + hits[0] + ', not its owner ' + rule.owner);
  else pass(rule.what + ' is declared exactly once, in ' + rule.owner);
}

/* The four removed second authors. A LIVE definition of any of them FAILS. */
const REMOVED = [
  { what: 'the second vocabulary (ConfiguredVatTreatment)', re: /ConfiguredVatTreatment/ },
  { what: 'the second configured flag (VAT_TREATMENT_CONFIGURED, unqualified)', re: /(?<!PRODUCTION_)VAT_TREATMENT_CONFIGURED/ },
  { what: 'the second name for the rate (VAT_RATE_PCT_PLACEHOLDER)', re: /VAT_RATE_PCT_PLACEHOLDER/ },
  { what: "the rate-baked treatment name ('standard_20')", re: /standard_20/ },
];
for (const rule of REMOVED) {
  const hits = [...sources].filter(([, s]) => rule.re.test(s)).map(([f]) => f);
  if (hits.length) fail(rule.what + ' is LIVE again in: ' + hits.join(', ') + ' — the second author is back');
  else pass(rule.what + ' appears nowhere outside a comment');
}
console.log('');

/* ---------- C. THE FORMER CONSUMER DELEGATES ---------- */
console.log('C. THE FORMER CONSUMER DELEGATES TO THE OWNER (it does not re-derive)');
const recon = sources.get('src/lib/finance/financialReconciliation.ts') ?? '';
const pairs = [
  ['the reconciliation reads resolveVatPosture()', /resolveVatPosture/.test(recon)],
  ['the reconciliation reads productionVatAmountFor()', /productionVatAmountFor/.test(recon)],
  ['the reconciliation no longer reads the removed pair from config/commercial', !/VAT_TREATMENT\b/.test(recon)],
];
for (const [what, ok] of pairs) { if (ok) pass(what); else fail(what); }
console.log('');

console.log('VAT_POSTURE_SSOT: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);

