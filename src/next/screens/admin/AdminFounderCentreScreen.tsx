/**
 * §PHASE 4 / §WAVE 3k (2026-11-28) — FOUNDER INVESTOR CENTRE (the surface).
 *
 * The layer allowed to READ the canonical owners — and the only one. The three values
 * below are derived ONCE here and handed to the view as plain props
 * (`validate-console-founder-views.mjs` §C requires the screen to name its owners; §D
 * requires the VIEW to call none of them).
 *
 * All three owners are SYNCHRONOUS and deterministic, so no loading or error state is
 * invented for them, and no figure is recomputed in the view. The funding pipeline's
 * SUMMARY and its ENTRIES come from the same module, so the counts and the rows can never
 * disagree — the "two sources of truth" defect class this surface exists to avoid.
 */
import { useMemo } from 'react';
import { buildControlCentre } from '@/lib/commandCentre/controlCentre';
import { getFundingPipeline, fundingPipelineSummary } from '@/lib/founder/fundingPipeline';
import { AdminFounderCentreView } from './AdminFounderCentreView';

export interface AdminFounderCentreScreenProps {
  /** The shell's navigation entry point — panels drill through it. */
  onNavigate: (viewId: string) => void;
}

export function AdminFounderCentreScreen({ onNavigate }: AdminFounderCentreScreenProps) {
  const pipeline = useMemo(() => getFundingPipeline(), []);
  const summary = useMemo(() => fundingPipelineSummary(), []);
  const control = useMemo(() => buildControlCentre(), []);

  return (
    <AdminFounderCentreView
      pipeline={pipeline}
      summary={summary}
      control={control}
      onNavigate={onNavigate}
    />
  );
}
