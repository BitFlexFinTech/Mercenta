/**
 * §PHASE 4 / §WAVE 3k (2026-11-28) — THE CONSOLE'S ONE PANEL RENDERER.
 *
 * WHY THIS FILE EXISTS. The console's founder surfaces each grew their own card markup, so
 * the same idea (a titled panel with one lead figure, a few facts and a drill-down) was
 * written three times and drifted. `validate-console-founder-views.mjs` §E requires EXACTLY
 * ONE `export function PanelCard` under `src/next/`, in THIS file, and requires all three
 * founder views to render through it — so the renderer cannot be copy-pasted back out.
 *
 * WHAT IT IS. Presentation only: it derives nothing. Every figure, label and destination it
 * shows is passed in by the caller's SCREEN, which is the layer allowed to read a canonical
 * owner (`validate-console-founder-views.mjs` §D forbids a VIEW from calling one). Its
 * class names are the console's own tokens (`text-ds-*`, `rounded-ds-*`, `border-hairline`,
 * `bg-surface-raised`, `text-state-*`), declared in `src/next/next.css` — the dead-class
 * guard in `validate-next-console-tokens.mjs` fails if that stops being true.
 */
import type { ReactNode } from 'react';

/** A labelled figure. `value` is pre-formatted by the caller (money, count, date). */
export interface PanelFact {
  label: string;
  value: string;
}

/** A labelled line inside a panel. `warning` marks a state the reader must notice. */
export interface PanelRow {
  label: string;
  value: string;
  tone?: 'default' | 'warning';
}

export interface PanelCardProps {
  /** A stable hook so a test can find the panel without matching its copy. */
  id: string;
  title: string;
  description?: string;
  /** The one figure the panel leads with, rendered in mono/tabular. */
  lead?: PanelFact;
  /** Compact facts under the lead figure. */
  facts?: PanelFact[];
  /** Labelled lines, rendered as a definition list. */
  rows?: PanelRow[];
  /** Where this panel drills to. A panel with an `onOpen` renders a real control. */
  onOpen?: () => void;
  openLabel?: string;
  /** A provenance or honesty line, shown at the panel's foot. */
  footnote?: string;
  children?: ReactNode;
}

export function PanelCard({
  id,
  title,
  description,
  lead,
  facts = [],
  rows = [],
  onOpen,
  openLabel = 'Open',
  footnote,
  children,
}: PanelCardProps) {
  return (
    <section data-panel={id} className="border border-hairline rounded-ds-md bg-surface-raised">
      <header className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-ds-title font-semibold text-ink-950">{title}</h3>
          {description ? <p className="mt-0.5 text-ds-label text-faint">{description}</p> : null}
        </div>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="shrink-0 text-ds-label font-medium text-[var(--mr-accent)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--mr-accent)]"
          >
            {openLabel}
          </button>
        ) : null}
      </header>

      <div className="px-4 py-3">
        {lead ? (
          <div className="flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-ds-page font-semibold text-ink-950">
              {lead.value}
            </span>
            <span className="text-ds-label text-faint">{lead.label}</span>
          </div>
        ) : null}

        {facts.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {facts.map((f) => (
              <span key={f.label} className="text-ds-label text-secondary">
                <span className="font-mono tabular-nums text-ink-950">{f.value}</span>{' '}
                <span className="text-faint">{f.label}</span>
              </span>
            ))}
          </div>
        ) : null}

        {rows.length > 0 ? (
          <dl className="mt-3 divide-y divide-hairline-06">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start justify-between gap-3 py-1.5">
                <dt className="text-ds-label text-faint">{r.label}</dt>
                <dd
                  className={`text-right text-ds-label ${
                    r.tone === 'warning' ? 'text-state-warning' : 'text-ink-950'
                  }`}
                >
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {children}
      </div>

      {footnote ? (
        <p className="border-t border-hairline px-4 py-2 text-ds-micro text-faint">{footnote}</p>
      ) : null}
    </section>
  );
}
