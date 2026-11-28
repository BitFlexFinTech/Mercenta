/**
 * §WAVE 3j / §PHASE 4 (2026-11-28) — THE CONTROL CENTRE'S SPECIALISED PANELS.
 *
 * WHY THIS MODULE EXISTS. `buildControlCentre()` derives ~38 sub-models, and the Control Centre
 * drew only its metric strip, its attention list and its provenance list — every other sub-model
 * was computed and then thrown away, and nothing in the repository could tell.
 * `scripts/validate-control-centre-panels.mjs` makes that impossible: it LOADS this module and the
 * owner, and fails unless EVERY key the owner builds is drawn by a panel here or by the view
 * itself (§B), unless every panel names a model key that exists (§C) and a canonical owner file
 * that exists on disk (§E), and unless a queue panel carries EVERY row the model carries (§F).
 *
 * WHAT IT IS. A declaration table: one panel per model key, each with the capability area it
 * belongs to and a renderer that flattens that sub-model into labelled rows. It DERIVES NOTHING —
 * every figure comes from the model it is handed, so a number here cannot drift from the owner.
 *
 * ZERO NETWORK, ZERO CLOCK, ZERO RANDOMNESS: it reads the model it is given and nothing else.
 */
import type { ControlCentreModel, ControlCentreSectionId } from '@/lib/commandCentre/controlCentre';

/** The canonical owner every panel reports on — the file the gate checks exists on disk. */
export const CONTROL_CENTRE_OWNER = 'src/lib/commandCentre/controlCentre.ts';

export interface ControlPanelRow {
  label: string;
  value: string;
}

export interface ControlPanelGroup {
  label: string;
  rows: ControlPanelRow[];
}

export interface ControlPanel {
  id: string;
  title: string;
  description: string;
  section: ControlCentreSectionId;
  /** The canonical module this panel reports on (must contain a real `src/...` path). */
  owner: string;
  /** The model keys this panel draws — checked both ways by the gate (§B/§C). */
  modelKeys: string[];
  groups: ControlPanelGroup[];
  /** A queue panel carries EVERY row the model carries (§F), never a curated subset. */
  queue?: { modelKey: string; rows: ControlPanelRow[] };
}

/** A model value that can be recursed into. */
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * One value as readable text. Never returns `undefined`, `NaN`, `null` or `[object Object]` —
 * the four shapes the gate refuses (§G) because they are what a renamed field silently produces.
 */
function scalar(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'string') return v.trim() === '' ? '—' : v;
  return '—'; /* objects and arrays are recursed by rowsFrom, never printed raw */
}

/** Flatten any model value into labelled rows, recursing arrays and objects. */
function rowsFrom(value: unknown, label: string): ControlPanelRow[] {
  if (Array.isArray(value)) {
    if (value.length === 0) return [{ label, value: 'none' }];
    return value.flatMap((item, i) =>
      isObject(item) || Array.isArray(item)
        ? rowsFrom(item, `${label} ${i + 1}`)
        : [{ label: `${label} ${i + 1}`, value: scalar(item) }]
    );
  }
  if (isObject(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) return [{ label, value: 'none' }];
    return entries.flatMap(([k, v]) =>
      isObject(v) || Array.isArray(v)
        ? rowsFrom(v, `${label} · ${k}`)
        : [{ label: `${label} · ${k}`, value: scalar(v) }]
    );
  }
  return [{ label, value: scalar(value) }];
}

/** A queue row, named by whatever identity the row carries and summarised from its own fields. */
function queueRows(rows: unknown[]): ControlPanelRow[] {
  return rows.map((r, i) => {
    if (!isObject(r)) return { label: `row ${i + 1}`, value: scalar(r) };
    const name =
      (r.id as string) ?? (r.label as string) ?? (r.name as string) ?? (r.sku as string) ?? `row ${i + 1}`;
    const summary = rowsFrom(r, 'row')
      .slice(0, 3)
      .map((x) => x.value)
      .join(' · ');
    return { label: scalar(name), value: summary || '—' };
  });
}

/** Does this model value carry the `{ rows, total }` shape a queue panel must mirror exactly? */
function asQueue(v: unknown): { rows: unknown[] } | null {
  return isObject(v) && Array.isArray(v.rows) ? { rows: v.rows } : null;
}

interface PanelDef {
  key: keyof ControlCentreModel;
  title: string;
  description: string;
  section: ControlCentreSectionId;
}

/**
 * ONE PANEL PER MODEL KEY THE VIEW DOES NOT ALREADY DRAW.
 *
 * The five keys the view renders itself (`counts`, `metrics`, `attention`, `dataSources`,
 * `generatedFor`) are deliberately absent — drawing them twice would be a second rendering of one
 * figure. Every other key the owner builds has a panel here, which is what §B requires: a NEW
 * sub-model added to the owner fails the gate until it is drawn.
 */
const PANEL_DEFS: PanelDef[] = [
  { key: 'acquisition', title: 'Acquisition pipeline', description: 'Stages, records and the follow-ups due.', section: 'acquisition' },
  { key: 'acquisitionConversion', title: 'Acquisition conversion', description: 'The funnel counts and the rates derived from them.', section: 'acquisition' },
  { key: 'capitalRequirement', title: 'Capital requirement', description: 'The facility, the draw and the financing fees.', section: 'finance' },
  { key: 'financingRouting', title: 'Financing routing', description: 'Where each purchase is financed, and why.', section: 'finance' },
  { key: 'financierLifecycle', title: 'Financier lifecycle', description: 'The forward-only path and its off-ramps.', section: 'finance' },
  { key: 'pitchWorkspace', title: 'Pitch workspace', description: 'The sections a pitch must carry, and which are ready.', section: 'finance' },
  { key: 'founderOutreach', title: 'Founder outreach', description: 'Declared channels and the deterministic cadence.', section: 'business' },
  { key: 'financierUniverse', title: 'Financier universe', description: 'Who may be researched, and who fails closed.', section: 'finance' },
  { key: 'acquisitionIntelligence', title: 'Acquisition intelligence', description: 'The dimensions, the declared sources and their state.', section: 'acquisition' },
  { key: 'ukOpportunityStates', title: 'UK opportunity states', description: 'The evidence chain and what may be asserted.', section: 'acquisition' },
  { key: 'objectResolution', title: 'Object resolution', description: 'How many references resolved, and how many did not.', section: 'operations' },
  { key: 'localisation', title: 'Localisation', description: 'Concepts kept separate, and the default locale.', section: 'compliance' },
  { key: 'localisationSeo', title: 'Localisation & SEO', description: 'Served locales, hreflang and the one owner.', section: 'compliance' },
  { key: 'amazonGovernance', title: 'Amazon governance', description: 'Programme status, declared sources and their limits.', section: 'compliance' },
  { key: 'founderIntelligence', title: 'Founder intelligence', description: 'The questions the founder asks, and what AI may do.', section: 'ai' },
  { key: 'integratedLoop', title: 'Integrated loop', description: 'The stages, their distinct owners and the closure.', section: 'business' },
  { key: 'countryFramework', title: 'Country framework', description: 'Roles, marketplaces and the priority policy.', section: 'compliance' },
  { key: 'learningLoop', title: 'Learning loop', description: 'The stages and the gate before validating.', section: 'brands' },
  { key: 'onboardingCurriculum', title: 'Onboarding curriculum', description: 'The teaching stages and the readiness gate.', section: 'brands' },
  { key: 'contextualEducation', title: 'Contextual education', description: 'The screens, the explanations and their reuse.', section: 'brands' },
  { key: 'sharedWorkflows', title: 'Shared workflows', description: 'One workflow, many consumers — and the tours it reuses.', section: 'operations' },
  { key: 'tutorialRecordings', title: 'Tutorial recordings', description: 'Which recordings match the served UI version.', section: 'operations' },
  { key: 'credentialVault', title: 'Credential vault', description: 'Which providers have a usable credential, and which do not.', section: 'compliance' },
  { key: 'preAudit', title: 'Pre-audit queue', description: 'Every assessment awaiting a decision.', section: 'compliance' },
  { key: 'commercial', title: 'Commercial readiness queue', description: 'Every commercial assessment awaiting a decision.', section: 'commercial' },
  { key: 'intelligence', title: 'Intelligence findings', description: 'Findings by domain and by basis.', section: 'ai' },
  { key: 'automation', title: 'Automation runs', description: 'Every declared automation and its last run.', section: 'automation' },
  { key: 'automationSummary', title: 'Automation summary', description: 'Declared, enabled, run and awaiting approval.', section: 'automation' },
  { key: 'approvals', title: 'Approvals', description: 'Everything waiting on a human decision.', section: 'business' },
  { key: 'dependencies', title: 'Dependencies', description: 'What this platform depends on, and its state.', section: 'operations' },
  { key: 'scheduler', title: 'Scheduler', description: 'The chosen mechanism, its cost and its entry point.', section: 'operations' },
  { key: 'ai', title: 'AI provider', description: 'The provider, its mode and whether it is simulation-safe.', section: 'ai' },
  { key: 'audit', title: 'Audit trail', description: 'The canonical audit entries behind every other figure.', section: 'audit' },
  /*
   * §PHASE 4 — `attention` has a panel because the VIEW DOES NOT RENDER IT. The gate's own comment
   * claims the screen draws "the metric strip, the attention list and the provenance list"; MEASURED
   * (`grep attention ControlCentreView.tsx`) the view contains no reference to it at all, so the
   * owner's attention list — the one list an operator most needs — was computed and thrown away.
   * Drawing it here fixes that, and the stale sentence in the gate was corrected in the same change
   * rather than left to describe a screen that does not exist (rule 10).
   */
  { key: 'attention', title: 'Needs attention', description: 'Everything the owner raised, most urgent first.', section: 'business' },
];

/** Build every specialised panel, reading the model it is given and deriving nothing itself. */
export function buildControlPanels(model: ControlCentreModel): ControlPanel[] {
  return PANEL_DEFS.map((def) => {
    const value = model[def.key];
    const queue = asQueue(value);
    const panel: ControlPanel = {
      id: `cc-${String(def.key)}`,
      title: def.title,
      description: def.description,
      section: def.section,
      owner: CONTROL_CENTRE_OWNER,
      modelKeys: [String(def.key)],
      groups: [{ label: def.title, rows: rowsFrom(value, def.title) }],
    };
    /* §F — a queue panel mirrors EVERY row the model carries, and the model's own total must agree
       with its rows; a curated subset here would be a quiet lie about the queue's length. */
    if (queue) panel.queue = { modelKey: String(def.key), rows: queueRows(queue.rows) };
    return panel;
  });
}

/** The panels of one capability area — the selector the view groups by. */
export function panelsForSection(
  panels: ControlPanel[],
  section: ControlCentreSectionId
): ControlPanel[] {
  return panels.filter((panel) => panel.section === section);
}

