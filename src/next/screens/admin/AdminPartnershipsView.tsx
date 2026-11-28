/**
 * §PHASE 4 / §WAVE 3k (2026-11-28) — PARTNERSHIPS & FUNDRAISING, PRESENTATION ONLY.
 *
 * Every figure here is passed in by `AdminPartnershipsScreen`, which is the layer allowed to
 * read the canonical owners (`validate-console-founder-views.mjs` §D: a VIEW must call no
 * owner engine — this file calls none). It renders exclusively through the ONE shared
 * `PanelCard` (§E), and every panel that has somewhere to go drills with `onNavigate` (§F).
 */
import { ConsolePageHeader } from '@/next/components/ConsolePageHeader';
import { PanelCard } from '@/next/components/ConsolePanels';
import { EmptyStateBlock } from '@/next/components/ConsolePrimitives';
import type { FinancierLifecycleSummary } from '@/lib/finance/financierLifecycle';
import type { FinancierUniverseSummary } from '@/lib/finance/financierUniverse';
import type { FounderOutreachSummary } from '@/lib/finance/founderOutreach';

export interface AdminPartnershipsViewProps {
  universe: FinancierUniverseSummary;
  outreach: FounderOutreachSummary;
  lifecycle: FinancierLifecycleSummary;
  /** Where a panel drills to — a REAL console view id, resolved by the shell. */
  onNavigate: (viewId: string) => void;
}

/** Render a derived rule flag as the word the reader can act on. */
const yesNo = (v: boolean) => (v ? 'yes' : 'no');

export function AdminPartnershipsView({
  universe,
  outreach,
  lifecycle,
  onNavigate,
}: AdminPartnershipsViewProps) {
  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title="Partnerships & Fundraising"
        description="The financier universe, the founder outreach cadence and the financier lifecycle — every figure derived from its canonical owner, never re-typed here."
        meta={
          <span>
            <span className="font-mono tabular-nums">{universe.realCount}</span> real provider(s) ·{' '}
            <span className="font-mono tabular-nums">{universe.illustrativeCount}</span> illustrative ·{' '}
            <span className="font-mono tabular-nums">{outreach.cadenceCount}</span> cadence step(s)
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard
          id="partnerships-universe"
          title="Financier universe"
          description="Who may be researched, and who fails closed."
          lead={{ value: String(universe.realCount), label: 'real provider(s) in the universe today' }}
          facts={[
            { label: 'illustrative', value: String(universe.illustrativeCount) },
            { label: 'allowed', value: String(universe.allowedCount) },
            { label: 'refused', value: String(universe.refusedCount) },
          ]}
          rows={universe.illustrative.slice(0, 4).map((r) => ({
            label: `${r.legalName} · ${r.providerTypeLabel}`,
            value: r.allowed ? 'allowed' : r.reason,
            tone: r.allowed ? ('default' as const) : ('warning' as const),
          }))}
          onOpen={() => onNavigate('super_admin')}
          openLabel="Universe rules"
          footnote={universe.basis}
        />

        <PanelCard
          id="partnerships-outreach"
          title="Founder outreach cadence"
          description="The declared channels and the deterministic touchpoint cadence."
          lead={{ value: String(outreach.cadenceCount), label: 'cadence step(s)' }}
          facts={[
            { label: 'channels', value: String(outreach.channels.length) },
            { label: 'touchpoint types', value: String(outreach.touchpointTypes.length) },
            { label: 'illustrative touchpoints', value: String(outreach.demoTouchpoints.length) },
          ]}
          rows={outreach.demoTouchpoints.slice(0, 4).map((t) => ({
            label: `day ${t.dayOffset} · ${t.channelLabel} · ${t.typeLabel}`,
            value: t.allowed ? t.providerLabel : (t.refusal ?? 'refused'),
            tone: t.allowed ? ('default' as const) : ('warning' as const),
          }))}
          onOpen={() => onNavigate('messages')}
          openLabel="Outreach"
          footnote={outreach.basis}
        />

        <PanelCard
          id="partnerships-lifecycle"
          title="Financier lifecycle"
          description="The forward-only path and its two off-ramps."
          lead={{ value: String(lifecycle.candidateCount), label: 'candidate(s)' }}
          facts={[
            { label: 'active', value: String(lifecycle.activeCount) },
            { label: 'researched', value: String(lifecycle.researchedCount) },
            { label: 'stages', value: String(lifecycle.stageCount) },
          ]}
          rows={lifecycle.candidates.slice(0, 4).map((c) => ({
            label: c.label,
            value: `${c.stageLabel} → ${c.nextStages.map((n) => n.label).join(' / ') || 'terminal'}`,
          }))}
          onOpen={() => onNavigate('founder_centre')}
          openLabel="Investor centre"
          footnote={lifecycle.basis}
        />

        <PanelCard
          id="partnerships-rules"
          title="Rules in force"
          description="Derived by the owners, shown rather than described."
          rows={[
            { label: 'one owner per value', value: yesNo(universe.oneOwner && lifecycle.oneOwner) },
            { label: 'universe fails closed', value: yesNo(universe.failsClosed) },
            { label: 'a named source is required', value: yesNo(universe.requiresNamedSource) },
            { label: 'a research date is required', value: yesNo(universe.requiresResearchDate) },
            { label: 'lifecycle is forward-only', value: yesNo(lifecycle.forwardOnly) },
            { label: 'active requires a pilot', value: yesNo(lifecycle.activeRequiresPilot) },
            { label: 'follow-up requires prior contact', value: yesNo(outreach.followUpRequiresContact) },
            { label: 'cadence strictly increasing', value: yesNo(outreach.cadenceStrictlyIncreasing) },
          ]}
          footnote={universe.disclaimer}
        />
      </div>

      {universe.illustrativeCount === 0 ? (
        <EmptyStateBlock
          title="No illustrative financiers"
          description="The universe holds no labelled placeholders, so nothing is shown in their place."
          actionLabel="Universe rules"
          onAction={() => onNavigate('super_admin')}
        />
      ) : null}
    </div>
  );
}
