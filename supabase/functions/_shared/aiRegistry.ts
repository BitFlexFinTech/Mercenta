export type AiFeatureId =
  | 'discovery'
  | 'research'
  | 'compliance'
  | 'outreach'
  | 'alert_triage'
  | 'founder_assistant'
  | 'campaign_copy'
  | 'creative_prompt';

export interface OpenRouterModelOption {
  id: string;
  label: string;
  tier: 'free' | 'low_cost' | 'ceiling_flash';
  pricingSummary: string;
  note: string;
}

export const OPENROUTER_MAX_PAID_MODEL = 'deepseek/deepseek-v4.1-flash';

export const OPENROUTER_RATE_LIMIT_NOTE =
  'OpenRouter :free endpoints generally allow ~20 requests/min and 50 requests/day (expanding to 1,000 requests/day once the account holds $10+ lifetime credits). Creating separate OpenRouter keys per service allows exact spend caps ($0.00 for free workflows, small $2-$5 limits for Flash tasks).';

export const OPENROUTER_MODEL_OPTIONS: OpenRouterModelOption[] = [
  {
    id: 'openrouter/free',
    label: 'OpenRouter Free Auto-Router (free)',
    tier: 'free',
    pricingSummary: '$0.00 / M tokens',
    note: 'Routes automatically to healthy zero-cost OpenRouter models.',
  },
  {
    id: 'deepseek/deepseek-r1:free',
    label: 'DeepSeek R1 Free (deepseek/deepseek-r1:free)',
    tier: 'free',
    pricingSummary: '$0.00 / M tokens',
    note: 'Strong zero-cost reasoning for compliance, research & ICP scoring.',
  },
  {
    id: 'nvidia/nemotron-3.5-super-vl:free',
    label: 'NVIDIA Nemotron 3.5 Super Free (:free)',
    tier: 'free',
    pricingSummary: '$0.00 / M tokens',
    note: 'Clean zero-cost model for outreach drafts and campaign copy.',
  },
  {
    id: 'openai/gpt-oss-20b',
    label: 'OpenAI GPT-OSS 20B (Ultra-Low Cost)',
    tier: 'low_cost',
    pricingSummary: '~$0.03 / $0.14 per M tokens',
    note: 'Sub-cent speed for high-volume alert triage and short drafts.',
  },
  {
    id: 'deepseek/deepseek-v4.1-flash',
    label: 'DeepSeek V4.1 Flash (Highest Allowed Model)',
    tier: 'ceiling_flash',
    pricingSummary: 'Paid ceiling · Fast Frontier Flash',
    note: 'Recommended highest-tier model for structured JSON, research & copy.',
  },
];

export const ALLOWED_OPENROUTER_MODEL_IDS = new Set(OPENROUTER_MODEL_OPTIONS.map((m) => m.id));

export interface AiFeatureDefinition {
  id: AiFeatureId;
  name: string;
  workspaceScope: string;
  whereItRuns: string;
  recommendedPaidModel: string;
  recommendedFreeModel: string;
  rationale: string;
  defaultModel: string;
}

export const AI_FEATURES_CATALOG: AiFeatureDefinition[] = [
  {
    id: 'discovery',
    name: '1. Brand Discovery & ICP Fit Scoring',
    workspaceScope: 'Core Wholesale · BWS · Talent',
    whereItRuns: 'Brand Discovery engine, prospect enrichment & UK retail eligibility scoring',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'deepseek/deepseek-r1:free',
    rationale: 'Structured multi-factor UK import fit & wholesale channel JSON scoring.',
    defaultModel: 'deepseek/deepseek-r1:free',
  },
  {
    id: 'research',
    name: '2. UK Market & Gap Research Briefs',
    workspaceScope: 'BWS · Talent Commerce',
    whereItRuns: 'Country/Brand opportunity audits, duty-paid feasibility & gap research briefs',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'deepseek/deepseek-r1:free',
    rationale: 'Commercial reasoning across HMRC duty, distributor gaps & category whitespace.',
    defaultModel: 'deepseek/deepseek-v4.1-flash',
  },
  {
    id: 'compliance',
    name: '3. UK Compliance & CAP/ASA Pre-Screen',
    workspaceScope: 'BWS Spirits & Wine · Core',
    whereItRuns: 'Alcohol CAP §18 copy screening, A+ ToS checks & product regulatory flags',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'deepseek/deepseek-r1:free',
    rationale: 'Policy boundary verification — DeepSeek R1 Free evaluates rules cleanly at $0 spend.',
    defaultModel: 'deepseek/deepseek-r1:free',
  },
  {
    id: 'outreach',
    name: '4. Partner Outreach Pitch Drafting',
    workspaceScope: 'Core Wholesale · BWS · Agencies',
    whereItRuns: 'Outreach sequence & custom wholesale pitch generator',
    recommendedPaidModel: 'openai/gpt-oss-20b',
    recommendedFreeModel: 'nvidia/nemotron-3.5-super-vl:free',
    rationale: 'Conversational B2B emails need light reasoning; runs crisply on zero-cost tiers.',
    defaultModel: 'nvidia/nemotron-3.5-super-vl:free',
  },
  {
    id: 'alert_triage',
    name: '5. Monitoring Alert Triage Summaries',
    workspaceScope: 'All Workspaces (Ops Monitoring)',
    whereItRuns: 'SLA exception cards & operational anomaly 2-sentence triage',
    recommendedPaidModel: 'openai/gpt-oss-20b',
    recommendedFreeModel: 'openrouter/free',
    rationale: 'Short deterministic alert rewrites can run 100% on OpenRouter free routing.',
    defaultModel: 'openrouter/free',
  },
  {
    id: 'founder_assistant',
    name: '6. Founder Brief & Ask Mercenta Assistant',
    workspaceScope: 'Founder Control Centre · Super Admin',
    whereItRuns: 'Executive brief narration & interactive KPI Q&A grounded in deterministic metrics',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'openrouter/free',
    rationale: 'Synthesizing grounded financial & PO metrics works well on Flash or OpenRouter Free.',
    defaultModel: 'deepseek/deepseek-v4.1-flash',
  },
  {
    id: 'campaign_copy',
    name: '7. Amazon UK Campaign Ad Copy Writer',
    workspaceScope: 'BWS · Core · Talent Commerce',
    whereItRuns: 'Sponsored Brands 50-char headlines, A+ Story prose & deal copy',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'openrouter/free',
    rationale: 'Character-bounded retail copy benefits from DeepSeek V4.1 Flash speed.',
    defaultModel: 'openrouter/free',
  },
  {
    id: 'creative_prompt',
    name: '8. Creative Artwork & Media Prompt Assist',
    workspaceScope: 'Talent Assets Studio · BWS Media',
    whereItRuns: 'Banner & product mockup prompt enhancement (pixels render locally at $0 cost)',
    recommendedPaidModel: 'deepseek/deepseek-v4.1-flash',
    recommendedFreeModel: 'openrouter/free',
    rationale: 'Text prompt polishing uses OpenRouter Free/Flash while SVG/Canvas mockups render free.',
    defaultModel: 'openrouter/free',
  },
];

export interface AiFeatureSecretEntry {
  featureId: AiFeatureId;
  selectedModel: string;
  allowMasterFallback: boolean;
  rawApiKey: string;
  updatedAt: string;
  lastVerifiedAt: string | null;
  lastVerificationOk: boolean | null;
  lastVerificationMessage: string | null;
  openRouterLabel?: string | null;
  isFreeTierKey?: boolean | null;
}

export interface AiFeaturePublicView {
  featureId: AiFeatureId;
  name: string;
  workspaceScope: string;
  whereItRuns: string;
  recommendedPaidModel: string;
  recommendedFreeModel: string;
  rationale: string;
  selectedModel: string;
  allowMasterFallback: boolean;
  hasKey: boolean;
  apiKeyMasked: string;
  updatedAt: string;
  lastVerifiedAt: string | null;
  lastVerificationOk: boolean | null;
  lastVerificationMessage: string | null;
  openRouterLabel?: string | null;
  isFreeTierKey?: boolean | null;
}

export function maskOpenRouterKey(rawKey: string): string {
  const clean = rawKey.trim();
  if (!clean) return '';
  if (clean.length <= 10) return '••••••••';
  const prefix = clean.slice(0, Math.min(9, clean.indexOf('-', 6) > 0 ? 9 : 8));
  const suffix = clean.slice(-4);
  return `${prefix}•••••${suffix}`;
}

export function createInitialAiFeatureStore(): Record<AiFeatureId, AiFeatureSecretEntry> {
  const now = new Date().toISOString();
  const entries = AI_FEATURES_CATALOG.map((def) => [
    def.id,
    {
      featureId: def.id,
      selectedModel: def.defaultModel,
      allowMasterFallback: true,
      rawApiKey: '',
      updatedAt: now,
      lastVerifiedAt: null,
      lastVerificationOk: null,
      lastVerificationMessage: null,
      openRouterLabel: null,
      isFreeTierKey: null,
    } satisfies AiFeatureSecretEntry,
  ]);
  return Object.fromEntries(entries) as Record<AiFeatureId, AiFeatureSecretEntry>;
}

export function serializeAiFeaturesPublic(
  store: Record<AiFeatureId, AiFeatureSecretEntry>
): AiFeaturePublicView[] {
  return AI_FEATURES_CATALOG.map((def) => {
    const entry = store[def.id];
    const hasKey = Boolean(entry?.rawApiKey?.trim());
    return {
      featureId: def.id,
      name: def.name,
      workspaceScope: def.workspaceScope,
      whereItRuns: def.whereItRuns,
      recommendedPaidModel: def.recommendedPaidModel,
      recommendedFreeModel: def.recommendedFreeModel,
      rationale: def.rationale,
      selectedModel: entry?.selectedModel || def.defaultModel,
      allowMasterFallback: entry?.allowMasterFallback ?? true,
      hasKey,
      apiKeyMasked: hasKey ? maskOpenRouterKey(entry.rawApiKey) : '',
      updatedAt: entry?.updatedAt || new Date().toISOString(),
      lastVerifiedAt: entry?.lastVerifiedAt ?? null,
      lastVerificationOk: entry?.lastVerificationOk ?? null,
      lastVerificationMessage: entry?.lastVerificationMessage ?? null,
      openRouterLabel: entry?.openRouterLabel ?? null,
      isFreeTierKey: entry?.isFreeTierKey ?? null,
    };
  });
}
