/**
 * §PHASE 4 / §WAVE 3k (2026-11-28) — PARTNERSHIPS & FUNDRAISING (the surface).
 *
 * This is the layer allowed to READ the canonical owners, and the only one: the three
 * summaries below are derived ONCE, here, and handed to the view as plain props
 * (`validate-console-founder-views.mjs` §C requires the screen to name its owners; §D
 * requires the VIEW to call none of them). Nothing is re-derived in the view, and nothing
 * is computed twice — each figure has exactly one owner.
 *
 * All three owners are SYNCHRONOUS and deterministic (no network, no clock, no randomness),
 * so no loading or error state is invented for them. Zero live calls: the console stays
 * fully usable without a single credential (§mercenta-business-model — simulation first).
 */
import { useMemo } from 'react';
import { buildFinancierLifecycleSummary } from '@/lib/finance/financierLifecycle';
import { buildFinancierUniverseSummary } from '@/lib/finance/financierUniverse';
import { buildFounderOutreachSummary } from '@/lib/finance/founderOutreach';
import { AdminPartnershipsView } from './AdminPartnershipsView';

export interface AdminPartnershipsScreenProps {
  /** The shell's navigation entry point — panels drill through it. */
  onNavigate: (viewId: string) => void;
}

export function AdminPartnershipsScreen({ onNavigate }: AdminPartnershipsScreenProps) {
  /* Derived ONCE, from the three owners. Nothing below re-derives them. */
  const universe = useMemo(() => buildFinancierUniverseSummary(), []);
  const outreach = useMemo(() => buildFounderOutreachSummary(), []);
  const lifecycle = useMemo(() => buildFinancierLifecycleSummary(), []);

  return (
    <AdminPartnershipsView
      universe={universe}
      outreach={outreach}
      lifecycle={lifecycle}
      onNavigate={onNavigate}
    />
  );
}
