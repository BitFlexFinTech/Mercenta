import {
  Baby,
  Car,
  CookingPot,
  HeartPulse,
  Headphones,
  Home,
  Laptop,
  Paperclip,
  Shirt,
  ShoppingBasket,
  type LucideIcon,
} from "lucide-react";
/* §PHASE 12 (2026-11-29, owner report of a COMPLIANCE defect) — the homepage's category strip is built
   from the APPROVED list, not from a hand-written copy of it. */
import { APPROVED_CATEGORIES, type ApprovedCategory } from "@/types";

/**
 * Shared Mercenta copy. All four concepts use the same positioning and content;
 * only layout and art direction differ. Keep claims factual: no figures,
 * testimonials, client names, capacities or certifications.
 */

export const TAGLINE = "Global Brands. UK Distribution. Smarter Growth.";
export const TAGLINE_PARTS = ["Global Brands.", "UK Distribution.", "Smarter Growth."] as const;

export const NAV = [
  { label: "Infrastructure", href: "#infrastructure" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Why Mercenta", href: "#why-mercenta" },
  { label: "Who we work with", href: "#who-we-work-with" },
];

export const INFRASTRUCTURE = [
  {
    key: "wholesale",
    title: "Wholesale distribution",
    short: "Wholesale",
    body: "One accountable UK wholesale partner that takes your range to market — commercial terms, ordering and supply managed in a single relationship.",
  },
  {
    key: "shipping",
    title: "Shipping & logistics coordination",
    short: "Shipping",
    body: "From origin collection through freight, customs and inbound delivery, every movement is coordinated so stock arrives where and when it is needed.",
  },
  {
    key: "storage",
    title: "Storage & fulfilment infrastructure",
    short: "Storage",
    body: "Access to UK storage and fulfilment, with inbound, stock levels and replenishment planned around real demand.",
  },
  {
    key: "retail",
    title: "Retail-channel operations",
    short: "Retail",
    body: "Product data, listings, ordering and compliance managed across the UK retail channels that matter for your category.",
  },
  {
    key: "growth",
    title: "Commercial growth support",
    short: "Growth",
    body: "Range planning, pricing and commercial development that builds a durable UK position — not a one-off launch.",
  },
] as const;

export const STEPS = [
  {
    n: "01",
    title: "Assess",
    body: "We review your range, category and readiness for the UK — and agree where the opportunity is.",
  },
  {
    n: "02",
    title: "Structure",
    body: "Commercial terms, compliance, labelling and the right route to market are agreed and documented.",
  },
  {
    n: "03",
    title: "Ship",
    body: "Freight and customs are coordinated from origin into UK storage, with visibility at every stage.",
  },
  {
    n: "04",
    title: "Launch",
    body: "Your products go live through UK retail channels, with day-to-day operations run by Mercenta.",
  },
  {
    n: "05",
    title: "Grow",
    body: "We review performance together, refine the range and extend availability over time.",
  },
] as const;

export const REASONS = [
  {
    title: "UK market knowledge",
    body: "A UK-based team that understands how categories, retail channels and consumer demand work here.",
  },
  {
    title: "Distribution infrastructure",
    body: "Wholesale, freight, storage and retail operations connected into one route to market.",
  },
  {
    title: "Operational coordination",
    body: "One partner coordinating the moving parts, so your team is not managing a chain of suppliers.",
  },
  {
    title: "Technology-enabled processes",
    body: "Shipments, stock and orders tracked in one live view that partner brands can see.",
  },
  {
    title: "Long-term growth partnership",
    body: "Commercial alignment built around growing your brand in the UK year after year.",
  },
] as const;

/**
 * §PHASE 12 (2026-11-29) — THE HOMEPAGE WAS ADVERTISING A CATEGORY MERCENTA MAY NOT OPERATE IN.
 *
 * MEASURED DEFECT. This list was hand-written and had drifted from the approved ten in `src/types.ts`:
 *   · it advertised **"Beer & wine"** — an ALCOHOL category that is NOT one of the ten approved Amazon
 *     categories, so the live homepage was inviting brands in a category the ABSOLUTE LIMIT forbids
 *     prospecting, onboarding or uploading into (a commercial and compliance exposure, not copy drift);
 *   · it OMITTED **"Personal Computer"**, which IS approved;
 *   · it renamed five others ("Baby products" / "Kitchenware" / "Groceries" / "Office supplies" /
 *     "Automotive accessories"), so the homepage, the footer and the categories page each described a
 *     different set of ten — the inconsistency the owner could hear in the category copy.
 *
 * THE FIX IS DERIVATION, NOT EDITING THE LIST: the strip is now generated from `APPROVED_CATEGORIES`, so it
 * cannot contain a category that is not approved, cannot omit one that is, and cannot use a second name for
 * one. The icons are the only locally declared thing (a category has no icon in the type system), keyed by
 * `Record<ApprovedCategory, …>` so a new approved category fails the build here until it gets an icon.
 * `scripts/validate-category-guides.mjs` C10 pins the strip to the approved ten, in order.
 */
const CATEGORY_ICONS: Record<ApprovedCategory, LucideIcon> = {
  Home,
  Baby,
  "Office Products": Paperclip,
  "Health & Personal Care": HeartPulse,
  Kitchen: CookingPot,
  "Consumer Electronics": Headphones,
  Automotive: Car,
  Grocery: ShoppingBasket,
  "Personal Computer": Laptop,
  Apparel: Shirt,
};

export const CATEGORIES: { name: ApprovedCategory; icon: LucideIcon }[] = APPROVED_CATEGORIES.map(
  (name) => ({ name, icon: CATEGORY_ICONS[name] })
);

export const AUDIENCES = [
  "International brands entering the UK",
  "Established businesses seeking a UK distribution partner",
  "Commercial and strategic partners",
  "Institutional investors and funders",
];

export const TRACKER = {
  reference: "MCT-2418",
  cargo: "Consumer goods",
  freight: "AIR FREIGHT",
  stages: [
    { label: "Origin collected", done: true },
    { label: "Export airport", done: true },
    { label: "Air transit", done: true },
    { label: "UK customs cleared", done: true },
    { label: "On shelf", done: false },
  ] as { label: string; done: boolean }[],
  /* §PHASE 12 (2026-11-29, owner request) — THE `caption` FIELD IS DELETED, not merely unrendered.
     It held "An example of the live view partner brands see once onboarded": the sentence the owner asked
     to remove twice. Deleting the field means no surface can render it again, and a gate
     (`validate-shipment-tracker-surface.mjs`) fails if the phrase reappears anywhere in `src`. */
};
