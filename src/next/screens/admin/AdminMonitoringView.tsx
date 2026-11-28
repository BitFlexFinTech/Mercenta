import {
  InlineStatus,
  MetricStrip,
  } from '@/next/components/ConsolePrimitives';
import { ConsolePageHeader } from '@/next/components/ConsolePageHeader';
import { SectionCard } from '@/next/components/ConsoleCharts';

export interface HealthCheckItem {
  id: string;
  timestamp: string;
  healthy: boolean;
  summary: string;
  severity: 'critical' | 'high' | 'info';
  triageSummary?: string;
}

export interface AdminMonitoringViewProps {
  environmentLabel: string;
  running: boolean;
  entries: HealthCheckItem[];
  onRunHealthCheck: () => Promise<void>;
}

export function AdminMonitoringView({
  environmentLabel,
  running,
  entries,
  onRunHealthCheck,
}: AdminMonitoringViewProps) {
  const latest = entries[0] ?? null;

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title="System Monitoring"
        description="Readiness checks evaluated from local integration configuration, dependency advisories, and triage summaries."
        meta={<span>Environment: {environmentLabel}</span>}
        actions={
          <button
            type="button"
            disabled={running}
            onClick={() => void onRunHealthCheck()}
            className="px-3.5 py-2 rounded-ds-sm bg-[var(--mr-accent)] text-on-dark text-ds-label font-medium hover:bg-[var(--mr-accent-600)] disabled:opacity-40 whitespace-nowrap"
          >
            {running ? 'Running check…' : 'Run Health Check'}
          </button>
        }
      />

      <MetricStrip
        columns={3}
        items={[
          {
            id: 'mon-latest',
            label: 'Latest Readiness',
            value: latest ? (latest.healthy ? 'Healthy' : 'Degraded') : 'Not run',
            context: latest ? new Date(latest.timestamp).toLocaleTimeString() : 'Run a check above',
          },
          {
            id: 'mon-checks',
            label: 'Session Checks',
            value: String(entries.length),
            context: 'Evaluated against real local integration modes',
          },
          {
            id: 'mon-deps',
            label: 'Dependency Scanner',
            value: 'Configured',
            context: '.github/dependabot.yml (weekly scans)',
          },
        ]}
      />

      <SectionCard
        title="Dependency Monitoring"
        description="Automated repository security advisory scanning."
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-ds-body text-secondary">
          <p className="max-w-2xl">
            Dependabot is configured in <code className="font-mono text-ink-950">.github/dependabot.yml</code> to scan npm and GitHub Actions dependencies weekly.
          </p>
          <InlineStatus label="Configured" tone="success" />
        </div>
      </SectionCard>

      <SectionCard
        title="Health Check History"
        description="Checks start empty each session and read local provider readiness via computeReadiness()."
      >
        {entries.length === 0 ? (
          <p className="text-ds-body text-ink-600">
            No health checks have been run in this session. Press &ldquo;Run Health Check&rdquo; to evaluate current platform readiness.
          </p>
        ) : (
          <div className="divide-y divide-hairline-06 -m-4">
            {entries.map((e) => (
              <div key={e.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-ds-body font-medium text-ink-950">{e.summary}</div>
                  <div className="text-ds-micro font-mono text-faint mt-0.5">
                    {new Date(e.timestamp).toLocaleString()} · severity: {e.severity}
                  </div>
                  {e.triageSummary && (
                    <div className="text-ds-label text-state-warning mt-1">Triage: {e.triageSummary}</div>
                  )}
                </div>
                <InlineStatus
                  label={e.healthy ? 'Healthy' : 'Degraded'}
                  tone={e.healthy ? 'success' : 'warning'}
                />
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
