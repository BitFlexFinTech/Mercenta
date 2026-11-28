/**
 * §PHASE 4 / §WAVE 3k (2026-11-28) — FOUNDER INVESTOR CENTRE, PRESENTATION ONLY.
 *
 * Every figure is passed in by `AdminFounderCentreScreen`, the layer allowed to read the
 * canonical owners (`validate-console-founder-views.mjs` §D: a VIEW calls no owner engine —
 * this file calls none). It renders through the ONE shared `PanelCard` (§E) and every panel
 * with a destination drills with `onNavigate` (§F).
 *
 * The `destination` values the control-centre owner already carries are used AS GIVEN: the
 * owner decides where a figure opens, so the surface cannot invent a destination that does
 * not exist.
 */
import { ConsolePageHeader } from '@/next/components/ConsolePageHeader';
import { PanelCard } from '@/next/components/ConsolePanels';
import { EmptyStateBlock } from '@/next/components/ConsolePrimitives';
import type { ControlCentreModel } from '@/lib/commandCentre/controlCentre';
import {
  FUNDING_APPLICATION_STAGES,
  FUNDING_STAGE_LABELS,
  type FundingPipelineEntry,
  type FundingPipelineSummary,
} from '@/lib/founder/fundingPipeline';

export interface AdminFounderCentreViewProps {
  pipeline: FundingPipelineEntry[];
  summary: FundingPipelineSummary;
  control: ControlCentreModel;
  /** Where a panel drills to — a REAL console view id, resolved by the shell. */
  onNavigate: (viewId: string) => void;
}

export function AdminFounderCentreView({
  pipeline,
  summary,
  control,
  onNavigate,
}: AdminFounderCentreViewProps) {
  const urgent = control.attention.filter((a) => a.priority === 'urgent').length;

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title="Founder Investor Centre"
        description="The funding pipeline, what needs the founder next, and the platform's own control position — each figure derived from its canonical owner."
        meta={
          <span>
            generated for <span className="font-mono">{control.generatedFor}</span> ·{' '}
            <span className="font-mono tabular-nums">{summary.total}</span> application(s) ·{' '}
            <span className="font-mono tabular-nums">{control.attention.length}</span> attention item(s)
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard
          id="founder-funding-pipeline"
          title="Funding pipeline"
          description="Every application and the one clear next action at its stage."
          lead={{ value: String(summary.total), label: 'application(s) in the pipeline' }}
          facts={[
            { label: 'recorded submissions', value: String(summary.recordedSubmissions) },
            { label: 'awaiting founder approval', value: String(summary.awaitingFounderApproval.length) },
            { label: 'approved, not submitted', value: String(summary.approvedNotYetSubmitted.length) },
          ]}
          rows={FUNDING_APPLICATION_STAGES.map((s) => ({
            label: FUNDING_STAGE_LABELS[s],
            value: String(summary.byStage[s] ?? 0),
          }))}
          onOpen={() => onNavigate('partnerships')}
          openLabel="Partnerships"
          /* The footnote names the OWNER in prose on purpose: this is a view, and the gate
             that forbids a view from calling an owner engine matches on `name(` — a real
             call here would be the defect it exists to catch. */
          footnote={`Derived from the funding-pipeline owner — ${pipeline.length} entry(ies).`}
        />

        <PanelCard
          id="founder-next-actions"
          title="What needs the founder next"
          description="The stage-by-stage next action the owner states for each application."
          rows={pipeline.slice(0, 8).map((e) => ({
            label: `${e.opportunityId} · ${FUNDING_STAGE_LABELS[e.stage]}`,
            value: e.nextAction,
            tone: e.approval || e.submission ? ('default' as const) : ('warning' as const),
          }))}
          onOpen={() => onNavigate('super_admin')}
          openLabel="Super Admin"
          footnote="Mercenta never records a submission that has not happened — a stage cannot advance past approval without the founder's own record."
        />

        <PanelCard
          id="founder-attention"
          title="Needs attention"
          description="Raised by the platform's own control position, most urgent first."
          lead={{ value: String(control.attention.length), label: 'item(s)' }}
          facts={[{ label: 'urgent', value: String(urgent) }]}
          rows={control.attention.slice(0, 8).map((a) => ({
            label: a.title,
            value: a.destination,
            tone: a.priority === 'urgent' ? ('warning' as const) : ('default' as const),
          }))}
          onOpen={() => onNavigate(control.attention[0]?.destination ?? 'overview')}
          openLabel="Open first"
          footnote="Each item carries the EXISTING destination the control-centre owner chose — the surface does not invent one."
        />

        <PanelCard
          id="founder-platform-position"
          title="Platform position"
          description="The control centre's own counts, read from its one model."
          facts={[
            { label: 'brands', value: String(control.counts.brands) },
            { label: 'active brands', value: String(control.counts.activeBrands) },
            { label: 'open work', value: String(control.counts.openWork) },
            { label: 'overdue', value: String(control.counts.overdueWork) },
          ]}
          rows={[
            { label: 'critical work', value: String(control.counts.criticalWork) },
            { label: 'approvals pending', value: String(control.counts.approvalsPending) },
            { label: 'prospects in pipeline', value: String(control.counts.prospectsInPipeline) },
            { label: 'commercial ready', value: String(control.counts.commercialReady) },
            { label: 'commercial needs decision', value: String(control.counts.commercialNeedsDecision) },
            { label: 'audit entries', value: String(control.counts.auditEntries) },
          ]}
          onOpen={() => onNavigate('overview')}
          openLabel="Control Centre"
        />
      </div>

      {control.attention.length === 0 ? (
        <EmptyStateBlock
          title="Nothing needs attention"
          description="The control position raised no items, so nothing is listed in their place."
          actionLabel="Open Overview"
          onAction={() => onNavigate('overview')}
        />
      ) : null}
    </div>
  );
}
