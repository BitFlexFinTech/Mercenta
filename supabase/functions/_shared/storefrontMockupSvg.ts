export type ProductSilhouette =
  | 'hoodie'
  | 'tee'
  | 'cap'
  | 'tote'
  | 'vinyl'
  | 'bottle'
  | 'tumbler'
  | 'book';

export interface BrandStoreTheme {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  garmentHex: string;
  garmentInkHex: string;
  surfaceTintHex: string;
  monogram: string;
  wordmark: string;
  signatureText: string;
  categoryLabel: string;
}

function cleanTalentDisplayName(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+Collaborations$/i, '')
    .replace(/^Dame\s+/i, '')
    .trim();
}

function makeMonogram(brandLabel: string, talentName: string): string {
  const src = brandLabel || talentName;
  const words = src
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TC';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

const CURATED_THEMES: Record<string, Partial<BrandStoreTheme>> = {
  'brd-speed-store': {
    primaryHex: '#0F0F12',
    secondaryHex: '#1F1215',
    accentHex: '#FF2E00',
    garmentHex: '#141418',
    garmentInkHex: '#FFFFFF',
    monogram: 'SPD',
    wordmark: 'SPEED.STORE',
    signatureText: 'IShowSpeed',
  },
  'brd-the-outset': {
    primaryHex: '#25332C',
    secondaryHex: '#4A5D52',
    accentHex: '#A7C4B5',
    garmentHex: '#EFECE6',
    garmentInkHex: '#1F2A24',
    monogram: 'TO',
    wordmark: 'THE OUTSET',
    signatureText: 'Scarlett Johansson',
  },
  'brd-draper-james': {
    primaryHex: '#172554',
    secondaryHex: '#1E3A8A',
    accentHex: '#F472B6',
    garmentHex: '#F8FAFC',
    garmentInkHex: '#172554',
    monogram: 'DJ',
    wordmark: 'DRAPER JAMES',
    signatureText: 'Reese Witherspoon',
  },
  'brd-service95': {
    primaryHex: '#180B14',
    secondaryHex: '#4C0519',
    accentHex: '#FB7185',
    garmentHex: '#18181B',
    garmentInkHex: '#FFF1F2',
    monogram: 'S95',
    wordmark: 'SERVICE95',
    signatureText: 'Dua Lipa',
  },
  'brd-aviation-wrexham': {
    primaryHex: '#7F1D1D',
    secondaryHex: '#18181B',
    accentHex: '#EF4444',
    garmentHex: '#991B1B',
    garmentInkHex: '#FFFFFF',
    monogram: 'WRX',
    wordmark: 'WREXHAM AFC',
    signatureText: 'Ryan Reynolds',
  },
  'brd-artists-equity': {
    primaryHex: '#0F172A',
    secondaryHex: '#1E293B',
    accentHex: '#D4AF37',
    garmentHex: '#111827',
    garmentInkHex: '#F8FAFC',
    monogram: 'AE',
    wordmark: 'ARTISTS EQUITY',
    signatureText: 'Ben Affleck',
  },
  'brd-florence': {
    primaryHex: '#2C352B',
    secondaryHex: '#4C5B4A',
    accentHex: '#D97706',
    garmentHex: '#F5F2EB',
    garmentInkHex: '#2C352B',
    monogram: 'FLO',
    wordmark: 'COOKING WITH FLO',
    signatureText: 'Florence Pugh',
  },
  'brd-chalamet-uta': {
    primaryHex: '#1C1917',
    secondaryHex: '#451A03',
    accentHex: '#F59E0B',
    garmentHex: '#292524',
    garmentInkHex: '#FEF3C7',
    monogram: 'TC',
    wordmark: 'CHALAMET ARCHIVE',
    signatureText: 'Timothée Chalamet',
  },
  'brd-montero-uta': {
    primaryHex: '#3B0764',
    secondaryHex: '#701A75',
    accentHex: '#F472B6',
    garmentHex: '#1E1B4B',
    garmentInkHex: '#FDF4FF',
    monogram: 'LNX',
    wordmark: 'MONTERO',
    signatureText: 'Lil Nas X',
  },
  'brd-tru-kolors': {
    primaryHex: '#7C2D12',
    secondaryHex: '#18181B',
    accentHex: '#FACC15',
    garmentHex: '#1F2937',
    garmentInkHex: '#FEF08A',
    monogram: 'TK',
    wordmark: 'TRU KOLORS',
    signatureText: 'Travis Kelce',
  },
  'brd-stones-wass': {
    primaryHex: '#0C4A6E',
    secondaryHex: '#1E3A8A',
    accentHex: '#38BDF8',
    garmentHex: '#0F172A',
    garmentInkHex: '#E0F2FE',
    monogram: 'JS5',
    wordmark: 'JS5 ATHLETIC',
    signatureText: 'John Stones',
  },
  'brd-rapinoe-wass': {
    primaryHex: '#1E1B4B',
    secondaryHex: '#831843',
    accentHex: '#EC4899',
    garmentHex: '#18181B',
    garmentInkHex: '#FFFFFF',
    monogram: 'MR',
    wordmark: 'RAPINOE STUDIO',
    signatureText: 'Megan Rapinoe',
  },
  'brd-feastables': {
    primaryHex: '#0369A1',
    secondaryHex: '#1E1B4B',
    accentHex: '#38BDF8',
    garmentHex: '#0F172A',
    garmentInkHex: '#FFFFFF',
    monogram: 'FST',
    wordmark: 'FEASTABLES UK',
    signatureText: 'MrBeast',
  },
  'brd-cecred': {
    primaryHex: '#3E2723',
    secondaryHex: '#5D4037',
    accentHex: '#E6B17A',
    garmentHex: '#EFEBE9',
    garmentInkHex: '#3E2723',
    monogram: 'CÉ',
    wordmark: 'CÉCRED',
    signatureText: 'Beyoncé',
  },
  'brd-fenty-roc': {
    primaryHex: '#271219',
    secondaryHex: '#581C3C',
    accentHex: '#F9A8D4',
    garmentHex: '#18181B',
    garmentInkHex: '#FCE7F3',
    monogram: 'FB',
    wordmark: 'FENTY ROSTER',
    signatureText: 'Rihanna',
  },
  'brd-gn-wines': {
    primaryHex: '#7F1D1D',
    secondaryHex: '#450A0A',
    accentHex: '#FBBF24',
    garmentHex: '#FEF2F2',
    garmentInkHex: '#7F1D1D',
    monogram: 'CSD',
    wordmark: 'DIMZ INC.',
    signatureText: 'Amelia Dimoldenberg',
  },
  'brd-prime': {
    primaryHex: '#0F172A',
    secondaryHex: '#0284C7',
    accentHex: '#22D3EE',
    garmentHex: '#111827',
    garmentInkHex: '#FFFFFF',
    monogram: 'PRM',
    wordmark: 'PRIME UK',
    signatureText: 'KSI',
  },
  'brd-rema-mavin': {
    primaryHex: '#450A0A',
    secondaryHex: '#18181B',
    accentHex: '#F43F5E',
    garmentHex: '#111113',
    garmentInkHex: '#FFE4E6',
    monogram: 'R&R',
    wordmark: 'RAVE & ROSES',
    signatureText: 'Rema',
  },
  'brd-ayra-mavin': {
    primaryHex: '#4C1D95',
    secondaryHex: '#831843',
    accentHex: '#F472B6',
    garmentHex: '#1F122B',
    garmentInkHex: '#FCE7F3',
    monogram: 'AS',
    wordmark: 'TURNED 21',
    signatureText: 'Ayra Starr',
  },
  'brd-tiwa-temple': {
    primaryHex: '#0F172A',
    secondaryHex: '#1E3A8A',
    accentHex: '#38BDF8',
    garmentHex: '#F8FAFC',
    garmentInkHex: '#0F172A',
    monogram: 'W&G',
    wordmark: 'WATER & GARRI',
    signatureText: 'Tiwa Savage',
  },
  'brd-burna-space': {
    primaryHex: '#064E3B',
    secondaryHex: '#14532D',
    accentHex: '#F59E0B',
    garmentHex: '#0C1F17',
    garmentInkHex: '#FDE68A',
    monogram: 'SPC',
    wordmark: 'SPACESHIP',
    signatureText: 'Burna Boy',
  },
  'brd-asake-plug': {
    primaryHex: '#3B0764',
    secondaryHex: '#18181B',
    accentHex: '#C084FC',
    garmentHex: '#141417',
    garmentInkHex: '#F3E8FF',
    monogram: 'ASK',
    wordmark: 'WORK OF ART',
    signatureText: 'Asake',
  },
  'brd-bt21-hybe': {
    primaryHex: '#2E1065',
    secondaryHex: '#4C1D95',
    accentHex: '#C4B5FD',
    garmentHex: '#1E1B4B',
    garmentInkHex: '#EDE9FE',
    monogram: 'BTS',
    wordmark: 'BTS COLLECTOR',
    signatureText: 'BTS · HYBE IPX',
  },
  'brd-lesserafim-hybe': {
    primaryHex: '#18181B',
    secondaryHex: '#27272A',
    accentHex: '#E4E4E7',
    garmentHex: '#111113',
    garmentInkHex: '#FFFFFF',
    monogram: 'LSF',
    wordmark: 'LE SSERAFIM',
    signatureText: 'FEARLESS ARCHIVE',
  },
  'brd-newjeans-hybe': {
    primaryHex: '#1E3A8A',
    secondaryHex: '#3B82F6',
    accentHex: '#93C5FD',
    garmentHex: '#EFF6FF',
    garmentInkHex: '#1E3A8A',
    monogram: 'NJ',
    wordmark: 'NEWJEANS',
    signatureText: 'BUNNIES UK',
  },
  'brd-joji-88r': {
    primaryHex: '#7F1D1D',
    secondaryHex: '#0F172A',
    accentHex: '#F87171',
    garmentHex: '#18181B',
    garmentInkHex: '#FEE2E2',
    monogram: '88R',
    wordmark: 'SMITHEREENS',
    signatureText: 'Joji',
  },
  'brd-aespa-sm': {
    primaryHex: '#064E3B',
    secondaryHex: '#0F172A',
    accentHex: '#34D399',
    garmentHex: '#09090B',
    garmentInkHex: '#D1FAE5',
    monogram: 'Æ',
    wordmark: 'AESPA MY WORLD',
    signatureText: 'aespa · SMCU',
  },
  'brd-ranveer-yrf': {
    primaryHex: '#78350F',
    secondaryHex: '#18181B',
    accentHex: '#FBBF24',
    garmentHex: '#18181B',
    garmentInkHex: '#FEF3C7',
    monogram: 'RS',
    wordmark: 'RS SIGNATURE',
    signatureText: 'Ranveer Singh',
  },
};

export function resolveBrandStoreTheme(input: {
  brandId: string;
  talentName: string;
  brandName: string;
  vertical?: string;
  agencyAccentHex?: string;
}): BrandStoreTheme {
  const cleanTalent = cleanTalentDisplayName(input.talentName);
  const cleanBrand = input.brandName
    .replace(/·\s*Official Amazon UK Storefront/gi, '')
    .trim();

  const preset = CURATED_THEMES[input.brandId];
  const fallbackAccent = input.agencyAccentHex || '#FF6A00';
  const isBeauty =
    cleanBrand.toLowerCase().includes('beauty') ||
    cleanBrand.toLowerCase().includes('skincare') ||
    cleanBrand.toLowerCase().includes('botanical') ||
    cleanBrand.toLowerCase().includes('clean');

  return {
    primaryHex: preset?.primaryHex ?? (isBeauty ? '#27332C' : '#111827'),
    secondaryHex: preset?.secondaryHex ?? (isBeauty ? '#4B5B51' : '#1F2937'),
    accentHex: preset?.accentHex ?? fallbackAccent,
    garmentHex: preset?.garmentHex ?? (isBeauty ? '#F5F2EB' : '#18181B'),
    garmentInkHex: preset?.garmentInkHex ?? (isBeauty ? '#1F2937' : '#FFFFFF'),
    surfaceTintHex: '#F7F8F8',
    monogram: preset?.monogram ?? makeMonogram(cleanBrand, cleanTalent),
    wordmark:
      preset?.wordmark ??
      cleanBrand
        .replace(/Official.*/i, '')
        .trim()
        .slice(0, 18)
        .toUpperCase(),
    signatureText: preset?.signatureText ?? cleanTalent,
    categoryLabel: input.vertical || 'Official Brand Store',
  };
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildMockupQuery(params: {
  silhouette: ProductSilhouette;
  brand: string;
  talent: string;
  mark: string;
  garment: string;
  ink: string;
  accent: string;
  subtitle: string;
}): string {
  const qs = new URLSearchParams({
    s: params.silhouette,
    b: params.brand.slice(0, 26),
    t: params.talent.slice(0, 26),
    m: params.mark.slice(0, 4),
    g: params.garment.replace('#', ''),
    i: params.ink.replace('#', ''),
    a: params.accent.replace('#', ''),
    sub: params.subtitle.slice(0, 32),
  });
  return `/api/talent/mockup.svg?${qs.toString()}`;
}

export function buildProductMockupUrl(
  theme: BrandStoreTheme,
  silhouette: ProductSilhouette,
  subtitle: string
): string {
  return buildMockupQuery({
    silhouette,
    brand: theme.wordmark,
    talent: theme.signatureText,
    mark: theme.monogram,
    garment: theme.garmentHex,
    ink: theme.garmentInkHex,
    accent: theme.accentHex,
    subtitle,
  });
}

function renderCrestAndSignatureGroup(opts: {
  cx: number;
  cy: number;
  scale?: number;
  mark: string;
  brand: string;
  talent: string;
  subtitle: string;
  ink: string;
  accent: string;
}): string {
  const sc = opts.scale ?? 1;
  return `
    <g transform="translate(${opts.cx}, ${opts.cy}) scale(${sc})">
      <rect x="-78" y="-66" width="156" height="44" rx="4" fill="none" stroke="${opts.accent}" stroke-width="2.2" opacity="0.9"/>
      <text x="0" y="-36" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="24" letter-spacing="4" fill="${opts.ink}">${escapeXml(opts.mark)}</text>
      <text x="0" y="2" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="14" letter-spacing="3.2" fill="${opts.ink}">${escapeXml(opts.brand)}</text>
      <line x1="-54" y1="12" x2="54" y2="12" stroke="${opts.accent}" stroke-width="1.5" opacity="0.85"/>
      <text x="0" y="34" text-anchor="middle" font-family="'Brush Script MT','Segoe Script','Snell Roundhand',Georgia,serif" font-style="italic" font-size="22" fill="${opts.accent}">${escapeXml(opts.talent)}</text>
      <path d="M-48 41 Q-10 47 46 38" fill="none" stroke="${opts.accent}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
      <text x="0" y="58" text-anchor="middle" font-family="monospace" font-weight="600" font-size="9.5" letter-spacing="1.6" fill="${opts.ink}" opacity="0.72">${escapeXml(opts.subtitle.toUpperCase())}</text>
    </g>
  `;
}

export function renderBrandProductMockupSvg(query: {
  s?: string;
  b?: string;
  t?: string;
  m?: string;
  g?: string;
  i?: string;
  a?: string;
  sub?: string;
}): string {
  const silhouette = (query.s || 'hoodie') as ProductSilhouette;
  const brand = query.b || 'OFFICIAL';
  const talent = query.t || 'Signature Edition';
  const mark = query.m || 'TC';
  const garment = `#${(query.g || '18181B').replace(/[^0-9a-fA-F]/g, '').slice(0, 6) || '18181B'}`;
  const ink = `#${(query.i || 'FFFFFF').replace(/[^0-9a-fA-F]/g, '').slice(0, 6) || 'FFFFFF'}`;
  const accent = `#${(query.a || 'FF6A00').replace(/[^0-9a-fA-F]/g, '').slice(0, 6) || 'FF6A00'}`;
  const subtitle = query.sub || 'UK Official Edition';

  let itemSvg = '';

  if (silhouette === 'hoodie') {
    itemSvg = `
      <ellipse cx="400" cy="705" rx="190" ry="24" fill="#000000" opacity="0.12"/>
      <!-- Hoodie silhouette -->
      <path d="M295 145 Q400 105 505 145 L535 190 L645 270 L670 495 L595 510 L570 335 L560 665 Q400 680 240 665 L230 335 L205 510 L130 495 L155 270 L265 190 Z" fill="${garment}" stroke="rgba(0,0,0,0.16)" stroke-width="3"/>
      <!-- Hood inner & seam highlights -->
      <path d="M312 142 Q400 185 488 142 Q465 195 400 202 Q335 195 312 142 Z" fill="rgba(0,0,0,0.28)"/>
      <path d="M368 198 L368 295 M432 198 L432 295" stroke="${ink}" stroke-width="5" stroke-linecap="round" opacity="0.72"/>
      <circle cx="368" cy="297" r="4" fill="${accent}"/><circle cx="432" cy="297" r="4" fill="${accent}"/>
      <!-- Kangaroo pocket & rib hems -->
      <path d="M285 490 L515 490 L535 615 L265 615 Z" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
      <rect x="240" y="642" width="320" height="24" rx="3" fill="rgba(0,0,0,0.18)"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 365, scale: 1.02, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else if (silhouette === 'tee') {
    itemSvg = `
      <ellipse cx="400" cy="705" rx="185" ry="22" fill="#000000" opacity="0.11"/>
      <path d="M310 155 Q400 198 490 155 L645 240 L608 380 L550 355 L548 660 L252 660 L250 355 L192 380 L155 240 Z" fill="${garment}" stroke="rgba(0,0,0,0.16)" stroke-width="3"/>
      <path d="M310 155 Q400 208 490 155" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="11"/>
      <path d="M252 642 L548 642" stroke="rgba(255,255,255,0.12)" stroke-width="3" stroke-dasharray="4 4"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 375, scale: 1.05, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else if (silhouette === 'cap') {
    itemSvg = `
      <ellipse cx="400" cy="610" rx="220" ry="28" fill="#000000" opacity="0.13"/>
      <!-- Crown -->
      <path d="M190 450 C190 250 280 185 400 185 C520 185 610 250 610 450 Z" fill="${garment}" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>
      <path d="M400 185 L400 445" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
      <circle cx="400" cy="184" r="10" fill="${accent}"/>
      <!-- Brim -->
      <path d="M175 445 Q400 390 625 445 Q665 500 595 540 Q400 495 205 540 Q135 500 175 445 Z" fill="${garment}" stroke="${accent}" stroke-width="3"/>
      <path d="M205 495 Q400 452 595 495" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 330, scale: 0.85, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else if (silhouette === 'tote') {
    itemSvg = `
      <ellipse cx="400" cy="705" rx="185" ry="22" fill="#000000" opacity="0.12"/>
      <!-- Straps -->
      <path d="M295 270 C295 110 505 110 505 270" fill="none" stroke="${accent}" stroke-width="22" stroke-linecap="round"/>
      <path d="M305 270 C305 128 495 128 495 270" fill="none" stroke="${garment}" stroke-width="14" stroke-linecap="round"/>
      <!-- Tote Body -->
      <path d="M210 265 L590 265 L570 665 L230 665 Z" fill="${garment}" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>
      <rect x="210" y="265" width="380" height="24" fill="${accent}" opacity="0.22"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 465, scale: 1.05, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else if (silhouette === 'vinyl') {
    itemSvg = `
      <ellipse cx="390" cy="675" rx="260" ry="26" fill="#000000" opacity="0.14"/>
      <!-- Vinyl Disc peeking -->
      <g transform="translate(515, 405)">
        <circle r="190" fill="#111114" stroke="#27272A" stroke-width="3"/>
        <circle r="165" fill="none" stroke="#27272A" stroke-width="1.5"/>
        <circle r="140" fill="none" stroke="#27272A" stroke-width="1.5"/>
        <circle r="115" fill="none" stroke="#27272A" stroke-width="1.5"/>
        <circle r="66" fill="${accent}"/>
        <circle r="10" fill="#FAFAFA"/>
        <text x="0" y="-26" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="14" fill="#111111">${escapeXml(mark)}</text>
        <text x="0" y="40" text-anchor="middle" font-family="'Brush Script MT',Georgia,serif" font-style="italic" font-size="15" fill="#111111">${escapeXml(talent)}</text>
      </g>
      <!-- Gatefold Sleeve -->
      <rect x="115" y="185" width="420" height="420" rx="6" fill="${garment}" stroke="rgba(0,0,0,0.22)" stroke-width="3"/>
      <rect x="135" y="205" width="380" height="380" fill="none" stroke="${accent}" stroke-width="2" opacity="0.5"/>
      ${renderCrestAndSignatureGroup({ cx: 325, cy: 405, scale: 1.15, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else if (silhouette === 'bottle') {
    itemSvg = `
      <ellipse cx="400" cy="690" rx="140" ry="22" fill="#000000" opacity="0.14"/>
      <!-- Dropper Cap -->
      <rect x="368" y="125" width="64" height="58" rx="12" fill="${accent}"/>
      <rect x="352" y="175" width="96" height="38" rx="4" fill="#D4D4D8" stroke="#A1A1AA" stroke-width="2"/>
      <!-- Glass Bottle -->
      <path d="M352 213 L448 213 L485 268 L485 645 Q485 668 462 668 L338 668 Q315 668 315 645 L315 268 Z" fill="${garment}" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>
      <rect x="330" y="285" width="16" height="350" rx="8" fill="#FFFFFF" opacity="0.18"/>
      <!-- Textured Label -->
      <rect x="328" y="330" width="144" height="250" rx="4" fill="#FFFFFF" opacity="0.95" stroke="${accent}" stroke-width="2"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 460, scale: 0.72, mark, brand, talent, subtitle, ink: '#111827', accent })}
    `;
  } else if (silhouette === 'tumbler') {
    itemSvg = `
      <ellipse cx="400" cy="695" rx="135" ry="22" fill="#000000" opacity="0.14"/>
      <!-- Straw + Lid -->
      <rect x="394" y="105" width="12" height="90" rx="4" fill="${accent}"/>
      <rect x="315" y="185" width="170" height="32" rx="8" fill="#27272A"/>
      <!-- Tumbler Body -->
      <path d="M312 217 L488 217 L465 655 Q463 672 444 672 L356 672 Q337 672 335 655 Z" fill="${garment}" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>
      <rect x="332" y="245" width="16" height="390" rx="8" fill="#FFFFFF" opacity="0.14"/>
      ${renderCrestAndSignatureGroup({ cx: 400, cy: 445, scale: 0.8, mark, brand, talent, subtitle, ink, accent })}
    `;
  } else {
    // Hardcover Book / Photobook
    itemSvg = `
      <ellipse cx="400" cy="690" rx="195" ry="24" fill="#000000" opacity="0.14"/>
      <rect x="225" y="145" width="350" height="510" rx="8" fill="${garment}" stroke="rgba(0,0,0,0.2)" stroke-width="3"/>
      <rect x="225" y="145" width="36" height="510" rx="4" fill="rgba(0,0,0,0.22)"/>
      <rect x="275" y="175" width="275" height="450" fill="none" stroke="${accent}" stroke-width="2.5"/>
      ${renderCrestAndSignatureGroup({ cx: 412, cy: 405, scale: 1.05, mark, brand, talent, subtitle, ink, accent })}
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <radialGradient id="studioBg" cx="50%" cy="42%" r="62%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="70%" stop-color="#F5F6F8"/>
      <stop offset="100%" stop-color="#EAECEF"/>
    </radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#studioBg)"/>
  ${itemSvg}
  <!-- Subtle bottom-right studio authenticity mark -->
  <text x="765" y="772" text-anchor="end" font-family="monospace" font-size="14" font-weight="700" fill="#71717A" opacity="0.7">OFFICIAL ${escapeXml(mark)} · AMAZON.CO.UK</text>
</svg>`;
}
