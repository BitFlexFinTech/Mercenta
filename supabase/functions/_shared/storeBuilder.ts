/* §Stage 0.4u — the Amazon-UK STORE builder, extracted VERBATIM from the platform's own
   server/talentAgencySeed.ts (types + SKU blueprints + the tailored-store builder), so the Edge
   Function serves the SAME store records the local server did. The SVG/theme helpers live in
   ./storefrontMockupSvg.ts (copied verbatim too). */
import { buildProductMockupUrl, resolveBrandStoreTheme, type ProductSilhouette } from './storefrontMockupSvg.ts';

/** §Stage 0.4u — declared LOCALLY so this module needs no server-only import (the platform declares
 *  the same four roles in its RBAC module; the set is asserted identical by the project's gates). */
export type AgencyTeamRole = 'agency_admin' | 'design_team' | 'marketing_team' | 'talent_manager';
export interface AgencyTeamMemberRecord {
  id: string;
  agencyId: string;
  fullName: string;
  email: string;
  teamRole: AgencyTeamRole;
  department: string;
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
}

export interface AgencyTalentRecord {
  id: string;
  agencyId: string;
  name: string;
  vertical: 'Film & TV' | 'Sports' | 'Digital Creators' | 'Music' | 'Podcasts & Media';
  primaryMarket: string;
  roleSummary: string;
  portraitUrl: string;
  primaryBrandId: string;
  brandNames: string[];
  ownedAsins: string[];
  portalAccessStatus: 'active' | 'invited' | 'unprovisioned' | 'revoked';
  invitedBy: string;
  portalEnabledAt?: string;
  ukOpportunitySummary: string;
  ukOpportunityType: string;
}

export interface TalentAgencyRecord {
  id: string;
  name: string;
  shortCode: string;
  region: 'North America' | 'United Kingdom & Europe' | 'Africa' | 'Asia-Pacific' | 'Global';
  headquarters: string;
  logoVariant:
    | 'caa'
    | 'wme'
    | 'uta'
    | 'wasserman'
    | 'ymu'
    | 'night'
    | 'rocnation'
    | 'hybe'
    | 'intertalent'
    | 'studio71'
    | 'webedia'
    | 'mavin'
    | 'temple'
    | 'spaceship'
    | 'plugged'
    | 'rising88'
    | 'sment'
    | 'yrf'
    | 'custom';
  customLogoUrl?: string;
  accentHex: string;
  onboardingStatus: 'active' | 'pending_review' | 'suspended';
  specialties: string[];
  leadContactName: string;
  leadContactEmail: string;
  authorizedSignatory: string;
  teamMembers: AgencyTeamMemberRecord[];
  talents: AgencyTalentRecord[];
}

export interface ConceptRevisionEntry {
  id: string;
  version: number;
  authorRole: 'agency' | 'talent';
  authorName: string;
  authorTeamRole?: string;
  action: 'submitted' | 'changes_requested' | 'resubmitted' | 'approved' | 'rejected';
  targetArea: string;
  comment: string;
  createdAt: string;
}

export interface MerchConceptRecord {
  id: string;
  agencyId: string;
  talentId: string;
  talentName: string;
  brandId: string;
  brandName: string;
  collectionName: string;
  title: string;
  category: string;
  asin: string;
  sku: string;
  rrpGbp: number;
  materialSpec: string;
  colorway: string;
  imageUrl: string;
  status: 'Draft' | 'Pending Review' | 'Changes Requested' | 'Approved' | 'Rejected';
  version: number;
  updatedAt: string;
  revisions: ConceptRevisionEntry[];
}

export interface AmazonStoreProductCard {
  id: string;
  asin: string;
  title: string;
  priceGbp: number;
  rating: number;
  reviewCount: number;
  primeEligible: boolean;
  imageUrl: string;
  badgeText?: string;
  material: string;
  dispatchHub: string;
  categoryPage: string;
}

export interface AmazonAPlusModuleBlock {
  id: string;
  type: 'HeaderText' | 'StandardThreeUp' | 'InteractiveHotspots' | 'ComparisonChart' | 'BrandStory';
  heading: string;
  subhead: string;
  bodyCopy: string;
  imageUrl: string;
  features?: Array<{ title: string; detail: string; spec: string }>;
  hotspots?: Array<{ id: string; xPct: number; yPct: number; label: string; detail: string }>;
}

export interface AmazonUkStoreConfig {
  brandId: string;
  agencyId: string;
  talentId: string;
  talentName: string;
  storeName: string;
  amazonUkSlug: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  talentPortraitUrl?: string;
  brandLogoUrl?: string;
  brandPrimaryHex?: string;
  brandAccentHex?: string;
  brandMonogram?: string;
  brandWordmark?: string;
  talentSignatureText?: string;
  signatureImageUrl?: string;
  brandStoryBgUrl: string;
  brandStoryQuote: string;
  navPages: string[];
  followersCount: number;
  approvalStatus: 'Live on Amazon UK' | 'Pending Talent Review' | 'Draft';
  products: AmazonStoreProductCard[];
  aPlusModules: AmazonAPlusModuleBlock[];
}
/** §Stage 0.4u — the SAME value the platform's seed declares. Written as a COMPUTED string because the
 *  Supabase bundler tries to READ a bare '/src/...' literal as a static asset and the deploy fails. */
const SRC_ASSETS_DIR = ['', 'src', 'assets', 'images'].join('/');
export const DEFAULT_GENERATED_HERO = `${SRC_ASSETS_DIR}/store_hero_streetwear_1795945707559.jpg`;
const BRAND_LOGO_BY_ID: Record<string, string> = {
  'brd-speed-store': '/images/brands/speed-store.jpg',
  'brd-the-outset': '/images/brands/the-outset.png',
  'brd-draper-james': '/images/brands/draper-james.jpg',
  'brd-feastables': '/images/brands/feastables.jpg',
  'brd-cecred': '/images/brands/cecred.jpg',
  'brd-prime': '/images/brands/prime-hydration.png',
  'brd-florence': '/images/brands/florence-by-mills.jpg',
  'brd-aviation-wrexham': '/images/brands/aviation-gin.png',
};

const REAL_SKU_IMAGE_BY_BRAND: Record<string, string[]> = {
  'brd-speed-store': ['/images/products/speed-hoodie.jpg', '/images/products/speed-fwc-tee.png'],
  'brd-the-outset': ['/images/products/the-outset-kit.png'],
  'brd-draper-james': ['/images/products/draper-james-denim-jacket.jpg'],
  'brd-feastables': ['/images/products/feastables-milk-pack.png', '/images/products/feastables-pb-cups.png'],
  'brd-cecred': ['/images/products/cecred-ritual-shampoo.jpg'],
  'brd-prime': ['/images/products/prime-ksi-nightmare.png'],
  'brd-florence': ['/images/products/florence-suite-trio.jpg'],
  'brd-aviation-wrexham': ['/images/products/aviation-gin-bottle.webp'],
};

interface SkuBlueprint {
  suffix: string;
  titleBuilder: (brandLabel: string, cleanTalent: string) => string;
  silhouette: ProductSilhouette;
  subtitle: string;
  priceGbp: number;
  rating: number;
  reviewCount: number;
  badgeText: string;
  material: string;
  categorySlot: number; // index into navPages
}

function getSkuBlueprintsForVertical(
  brandId: string,
  vertical: AgencyTalentRecord['vertical'],
  brandLabel: string
): SkuBlueprint[] {
  const hay = `${brandId} ${brandLabel}`.toLowerCase();
  const isBeauty =
    hay.includes('outset') ||
    hay.includes('cecred') ||
    hay.includes('fenty') ||
    hay.includes('beauty') ||
    hay.includes('skincare') ||
    hay.includes('nush');
  const isFoodDrink =
    hay.includes('feastables') ||
    hay.includes('prime') ||
    hay.includes('aviation') ||
    hay.includes('pizza') ||
    hay.includes('pam') ||
    hay.includes('wine');

  if (isBeauty) {
    return [
      {
        suffix: 'SERUM',
        titleBuilder: (b) => `${b} Signature Prep Barrier Serum (30ml)`,
        silhouette: 'bottle',
        subtitle: 'Hyaluroset Complex',
        priceGbp: 42.0,
        rating: 4.9,
        reviewCount: 418,
        badgeText: 'Amazon UK Bestseller',
        material: 'Clinically Tested Botanical Formula · 30ml',
        categorySlot: 0,
      },
      {
        suffix: 'CREAM',
        titleBuilder: (b) => `${b} Daily Botanical Moisture Elixir (50ml)`,
        silhouette: 'bottle',
        subtitle: 'Daily Barrier Care',
        priceGbp: 38.5,
        rating: 4.8,
        reviewCount: 264,
        badgeText: 'UK Prime Exclusive',
        material: 'Vegan Fragrance-Free Emulsion · 50ml',
        categorySlot: 1,
      },
      {
        suffix: 'VANITY',
        titleBuilder: (b, t) => `${b} × ${t} Organic Canvas Vanity Tote`,
        silhouette: 'tote',
        subtitle: 'Autograph Edition',
        priceGbp: 29.0,
        rating: 4.8,
        reviewCount: 152,
        badgeText: 'Limited Capsule',
        material: '14oz Unbleached Organic Canvas with Signature Print',
        categorySlot: 2,
      },
      {
        suffix: 'FLEECE',
        titleBuilder: (b) => `${b} Studio Lounge Heavyweight Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Atelier Collection',
        priceGbp: 68.0,
        rating: 4.9,
        reviewCount: 119,
        badgeText: 'Official Merch',
        material: '420gsm Brushed Organic Fleece · Embroidered Crest',
        categorySlot: 1,
      },
      {
        suffix: 'BOOK',
        titleBuilder: (b, t) => `${t}: ${b} Ritual Hardcover Lookbook`,
        silhouette: 'book',
        subtitle: 'Foil Signed Sleeve',
        priceGbp: 26.0,
        rating: 4.7,
        reviewCount: 94,
        badgeText: 'Collector Print',
        material: 'Linen-Bound 180pp Hardcover with Gold Foil Stamp',
        categorySlot: 2,
      },
    ];
  }

  if (isFoodDrink) {
    return [
      {
        suffix: 'PACK',
        titleBuilder: (b) => `${b} Official UK Hero Pack & Signature Bundle`,
        silhouette: 'bottle',
        subtitle: 'Official UK Pack',
        priceGbp: 24.99,
        rating: 4.9,
        reviewCount: 842,
        badgeText: 'Amazon UK Choice',
        material: 'UK Compliant Multipack Formulation · Brand Registry',
        categorySlot: 0,
      },
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${b} × ${t} Heavyweight Signature Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Crest & Autograph',
        priceGbp: 64.0,
        rating: 4.8,
        reviewCount: 310,
        badgeText: 'Fan Favourite',
        material: '440gsm Heavyweight Cotton · Chest Logo & Signature',
        categorySlot: 1,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b) => `${b} Official Studio Graphic Crewneck Tee`,
        silhouette: 'tee',
        subtitle: 'UK Drop 2026',
        priceGbp: 34.0,
        rating: 4.8,
        reviewCount: 225,
        badgeText: 'Prime Next-Day',
        material: '280gsm Combed Jersey · Screenprinted Crest',
        categorySlot: 1,
      },
      {
        suffix: 'FLASK',
        titleBuilder: (b) => `${b} Matte Insulated Hydration Tumbler (750ml)`,
        silhouette: 'tumbler',
        subtitle: 'Laser Engraved',
        priceGbp: 28.0,
        rating: 4.9,
        reviewCount: 194,
        badgeText: 'Official Drinkware',
        material: 'Double-Wall Stainless Steel · Laser Autograph',
        categorySlot: 2,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Embroidered Structured 6-Panel Cap`,
        silhouette: 'cap',
        subtitle: 'Woven Crest Badge',
        priceGbp: 26.0,
        rating: 4.7,
        reviewCount: 141,
        badgeText: 'UK Exclusive',
        material: 'Brushed Cotton Twill · 3D Raised Crest Embroidery',
        categorySlot: 2,
      },
    ];
  }

  if (vertical === 'Music') {
    return [
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${t} · ${b} Heavyweight UK Tour Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Official Tour Crest',
        priceGbp: 68.0,
        rating: 4.9,
        reviewCount: 486,
        badgeText: 'Amazon UK Bestseller',
        material: '440gsm Organic Heavyweight Fleece · Woven Emblem & Autograph',
        categorySlot: 0,
      },
      {
        suffix: 'VINYL',
        titleBuilder: (b, t) => `${t} — ${b} Deluxe 180g Collector Gatefold Vinyl`,
        silhouette: 'vinyl',
        subtitle: 'UK Collector Pressing',
        priceGbp: 36.0,
        rating: 4.9,
        reviewCount: 612,
        badgeText: 'Deluxe 180g LP',
        material: 'Gatefold Sleeve + Foil Stamped Signature Insert',
        categorySlot: 0,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b, t) => `${t} · ${b} Boxy Graphic Tour T-Shirt`,
        silhouette: 'tee',
        subtitle: 'London Live Capsule',
        priceGbp: 36.0,
        rating: 4.8,
        reviewCount: 304,
        badgeText: 'Prime Next-Day',
        material: '280gsm Vintage Wash Cotton · Front Crest Print',
        categorySlot: 1,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Embroidered Monogram Tour Cap`,
        silhouette: 'cap',
        subtitle: 'Side Signature Stitch',
        priceGbp: 28.0,
        rating: 4.8,
        reviewCount: 179,
        badgeText: 'Official Tour Drop',
        material: 'Structured Twill · 3D Crest & Side Autograph',
        categorySlot: 2,
      },
      {
        suffix: 'TOTE',
        titleBuilder: (b, t) => `${t} · ${b} Heavy Canvas Record Tote & Photobook`,
        silhouette: 'tote',
        subtitle: 'Vinyl Carry Spec',
        priceGbp: 32.0,
        rating: 4.8,
        reviewCount: 148,
        badgeText: 'Collector Bundle',
        material: '16oz Heavy Canvas · Reinforced LP Strap Sizing',
        categorySlot: 2,
      },
    ];
  }

  if (vertical === 'Sports') {
    return [
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${t} · ${b} Pro-Weight Stadium Crest Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Player Signature Spec',
        priceGbp: 65.0,
        rating: 4.9,
        reviewCount: 392,
        badgeText: 'Amazon UK Choice',
        material: '440gsm Athletic Terry · Raised Emblem & Autograph',
        categorySlot: 0,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b, t) => `${t} · ${b} Matchday Performance Graphic Tee`,
        silhouette: 'tee',
        subtitle: 'UK Matchday Drop',
        priceGbp: 35.0,
        rating: 4.8,
        reviewCount: 247,
        badgeText: 'Official Kit',
        material: 'Breathable 260gsm Cotton-Tech Jersey',
        categorySlot: 1,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Structured Sideline Crest Cap`,
        silhouette: 'cap',
        subtitle: 'Embroidered Crest',
        priceGbp: 27.0,
        rating: 4.8,
        reviewCount: 185,
        badgeText: 'Prime Eligible',
        material: 'Structured Performance Twill · Official Hologram Tag',
        categorySlot: 2,
      },
      {
        suffix: 'FLASK',
        titleBuilder: (b, t) => `${t} · ${b} Matte Insulated Pitch Tumbler`,
        silhouette: 'tumbler',
        subtitle: 'Hydration Series',
        priceGbp: 29.0,
        rating: 4.9,
        reviewCount: 163,
        badgeText: 'Athlete Spec',
        material: 'Laser-Etched Signature Steel Vessel (750ml)',
        categorySlot: 2,
      },
      {
        suffix: 'TOTE',
        titleBuilder: (b) => `${b} Clubhouse Heavy Canvas Gear Tote`,
        silhouette: 'tote',
        subtitle: 'Reinforced Webbing',
        priceGbp: 34.0,
        rating: 4.7,
        reviewCount: 118,
        badgeText: 'Limited UK Run',
        material: '16oz Heavyweight Duck Canvas with Internal Zip Pocket',
        categorySlot: 1,
      },
    ];
  }

  // Digital Creators, Film & TV, Podcasts & Media
  return [
    {
      suffix: 'HOODIE',
      titleBuilder: (b, t) => `${b} · ${t} Official Heavyweight Signature Hoodie`,
      silhouette: 'hoodie',
      subtitle: 'Crest & Autograph',
      priceGbp: 59.0,
      rating: 4.9,
      reviewCount: 412,
      badgeText: 'Amazon UK Bestseller',
      material: '440gsm 100% Organic Cotton · Printed Crest & Autograph',
      categorySlot: 0,
    },
    {
      suffix: 'TEE',
      titleBuilder: (b, t) => `${b} × ${t} Official UK Studio Graphic Tee`,
      silhouette: 'tee',
      subtitle: 'Signature Drop',
      priceGbp: 32.0,
      rating: 4.8,
      reviewCount: 289,
      badgeText: 'Prime Next-Day',
      material: '280gsm Heavyweight Combed Cotton · Screenprinted Lockup',
      categorySlot: 1,
    },
    {
      suffix: 'CAP',
      titleBuilder: (b) => `${b} Embroidered Monogram Structured Cap`,
      silhouette: 'cap',
      subtitle: '3D Crest Stitch',
      priceGbp: 26.0,
      rating: 4.8,
      reviewCount: 174,
      badgeText: 'Official Merch',
      material: '100% Organic Cotton Twill · Autograph Side Stitch',
      categorySlot: 2,
    },
    {
      suffix: 'TOTE',
      titleBuilder: (b, t) => `${b} · ${t} Archival Canvas Carryall Tote`,
      silhouette: 'tote',
      subtitle: 'Official Print Spec',
      priceGbp: 28.0,
      rating: 4.7,
      reviewCount: 143,
      badgeText: 'UK Capsule',
      material: '14oz Reinforced Organic Canvas · Woven Brand Tag',
      categorySlot: 2,
    },
    {
      suffix: 'BOOK',
      titleBuilder: (b, t) => `${t} — ${b} Signed Collector Lookbook & Flask Gift Set`,
      silhouette: 'tumbler',
      subtitle: 'Signed Collector Edition',
      priceGbp: 38.0,
      rating: 4.9,
      reviewCount: 126,
      badgeText: 'Gift Edition',
      material: 'Matte Engraved Vessel + Signed Authenticity Card',
      categorySlot: 0,
    },
  ];
}

export function buildTailoredStoreRecord(input: {
  brandId: string;
  agencyId: string;
  agencyName: string;
  agencyShortCode: string;
  agencyAccentHex: string;
  talent: AgencyTalentRecord;
  overrideMeta?: Partial<AmazonUkStoreConfig>;
}): AmazonUkStoreConfig {
  const { brandId, agencyId, agencyName, agencyShortCode, agencyAccentHex, talent, overrideMeta } = input;
  const brandLabel = talent.brandNames[0] || `${talent.name} Official`;
  const cleanTalent = talent.name.replace(/\s*\([^)]*\)/g, '').trim();
  const theme = resolveBrandStoreTheme({
    brandId,
    talentName: talent.name,
    brandName: brandLabel,
    vertical: talent.vertical,
    agencyAccentHex,
  });

  const navPages =
    overrideMeta?.navPages ??
    (talent.vertical === 'Music'
      ? ['Featured Drop', 'Tour Apparel', 'Vinyl & Collectibles', 'Brand Story']
      : talent.vertical === 'Sports'
        ? ['Featured Drop', 'Performance Apparel', 'Gear & Drinkware', 'Brand Story']
        : ['Featured Drop', 'Best Sellers', 'Collector Editions', 'Brand Story']);

  const blueprints = getSkuBlueprintsForVertical(brandId, talent.vertical, brandLabel);
  const realPhotos = REAL_SKU_IMAGE_BY_BRAND[brandId] ?? [];

  const products: AmazonStoreProductCard[] = blueprints.map((bp, idx) => {
    const mockupUrl = buildProductMockupUrl(theme, bp.silhouette, bp.subtitle);
    const chosenImg = realPhotos[idx] ?? mockupUrl;
    const categoryPage = navPages[Math.min(bp.categorySlot, navPages.length - 1)] || navPages[0];
    return {
      id: `prod-${brandId}-${idx + 1}`,
      asin:
        talent.ownedAsins[idx] ||
        `B0${agencyShortCode.slice(0, 3).toUpperCase()}${brandId.slice(-3).toUpperCase()}${idx + 1}`,
      title: bp.titleBuilder(brandLabel, cleanTalent),
      priceGbp: bp.priceGbp,
      rating: bp.rating,
      reviewCount: bp.reviewCount,
      primeEligible: true,
      imageUrl: chosenImg,
      badgeText: bp.badgeText,
      material: bp.material,
      dispatchHub: 'Amazon UK Prime · WePrep Ipswich / BHX4',
      categoryPage,
    };
  });

  const brandLogoUrl = BRAND_LOGO_BY_ID[brandId];
  const signatureImageUrl = brandId === 'brd-speed-store' ? '/images/talent/speed-signature.svg' : undefined;
  const heroImg = products[0]?.imageUrl ?? DEFAULT_GENERATED_HERO;

  const aPlusModules: AmazonAPlusModuleBlock[] = [
    {
      id: `ap-${brandId}-header`,
      type: 'HeaderText',
      heading: `${brandLabel} — Authenticated by ${agencyShortCode} · Powered by Mercenta`,
      subhead: 'Amazon.co.uk Brand Registry Verified · Direct 1P Fulfilment',
      bodyCopy:
        talent.ukOpportunitySummary ||
        `Official UK Storefront curated with ${agencyName} under verified Brand Registry protection and local UK replenishment.`,
      imageUrl: brandLogoUrl || products[1]?.imageUrl || heroImg,
    },
    {
      id: `ap-${brandId}-3up`,
      type: 'StandardThreeUp',
      heading: `${cleanTalent} Signature Collection Architecture`,
      subhead: `Custom branded hero SKUs featuring ${theme.wordmark} crest & talent autograph authentication`,
      bodyCopy: '',
      imageUrl: heroImg,
      features: products.slice(0, 3).map((p, idx) => ({
        title: p.title,
        spec: `${p.asin} · £${p.priceGbp.toFixed(2)}`,
        detail: `${p.material}. Ships Prime Next-Day via ${p.dispatchHub}. SKU #0${idx + 1} in the official ${agencyShortCode} launch assortment.`,
      })),
    },
    {
      id: `ap-${brandId}-hotspot`,
      type: 'InteractiveHotspots',
      heading: `Anatomy of the ${theme.wordmark} Flagship Release`,
      subhead: `Autograph authentication, crest craftsmanship & UK specification highlights`,
      bodyCopy: '',
      imageUrl: products[0]?.imageUrl || heroImg,
      hotspots: [
        {
          id: `hs-${brandId}-1`,
          xPct: 50,
          yPct: 36,
          label: `${theme.wordmark} Raised Crest & Monogram`,
          detail: `Precision woven/embossed ${theme.monogram} brand emblem calibrated strictly to ${agencyName} brand guidelines.`,
        },
        {
          id: `hs-${brandId}-2`,
          xPct: 50,
          yPct: 56,
          label: `Authorized ${cleanTalent} Autograph Lockup`,
          detail: `Verified reproduction of ${cleanTalent}'s official signature & Brand Registry serialized authenticity mark.`,
        },
        {
          id: `hs-${brandId}-3`,
          xPct: 35,
          yPct: 72,
          label: 'Amazon UK Prime Material & QC Standard',
          detail: `${products[0]?.material || 'Premium UK Retail Specification'} — pre-cleared for Vendor Central 1P UK dispatch.`,
        },
      ],
    },
  ];

  return {
    brandId,
    agencyId,
    talentId: talent.id,
    talentName: talent.name,
    storeName: overrideMeta?.storeName ?? `${brandLabel} · Official Amazon UK Storefront`,
    amazonUkSlug: overrideMeta?.amazonUkSlug ?? `${brandId.replace(/^brd-/, '')}-uk`,
    heroTitle: overrideMeta?.heroTitle ?? `${cleanTalent} — ${brandLabel} Official UK Drop`,
    heroSubtitle: overrideMeta?.heroSubtitle ?? talent.ukOpportunitySummary,
    heroImageUrl: heroImg,
    talentPortraitUrl: talent.portraitUrl,
    brandLogoUrl,
    brandPrimaryHex: theme.primaryHex,
    brandAccentHex: theme.accentHex,
    brandMonogram: theme.monogram,
    brandWordmark: theme.wordmark,
    talentSignatureText: theme.signatureText,
    signatureImageUrl,
    brandStoryBgUrl: brandLogoUrl || products[1]?.imageUrl || heroImg,
    brandStoryQuote:
      overrideMeta?.brandStoryQuote ??
      `Official Amazon.co.uk storefront curated by ${agencyName} (${agencyShortCode}) · Powered by Mercenta.`,
    navPages,
    followersCount: overrideMeta?.followersCount ?? 48500,
    approvalStatus: overrideMeta?.approvalStatus ?? 'Live on Amazon UK',
    products,
    aPlusModules,
  };
}
