/**
 * §PUBLIC SURFACES BATCH 5 (2026-11-27) — THE ONE OWNER OF WHAT EACH CATEGORY IS.
 *
 * WHY THIS EXISTS. The categories page used to print the ten approved categories as ten identical
 * pills (measured: `PublicContentPage.tsx` mapped `APPROVED_CATEGORIES` into styled `<li>`s). A pill
 * tells a brand its category exists; it does not tell it whether its product BELONGS there, whether
 * it is the kind of product that works, or what usually goes wrong. Those are the three questions a
 * brand actually arrives with, so each category now answers them.
 *
 * Keyed to the approved list, not to a copy of it: `category` is typed `ApprovedCategory`, so a
 * category that is not approved cannot be written here at all — the build fails on the type — and
 * `scripts/validate-category-guides.mjs` fails if any approved category is missing.
 *
 * WHAT THIS COPY MAY NOT DO (the same four rules as `publicPages.ts`):
 *   · it never names the retail channel;
 *   · it makes no claim about results, sales, clients or rankings — there is not one figure here;
 *   · it never states a programme rule as fact;
 *   · it never describes Mercenta's mechanism or commercial terms.
 * What it does is describe PRODUCTS and the practical thing that decides whether they work in UK
 * retail. That is knowledge the business already has, and it is why this page is worth reading
 * rather than a list of names.
 */
import type { ApprovedCategory } from '@/types';
import type { PublicImageRole } from '@/config/homepageImagery';

export interface CategoryGuide {
  /** One of the ten approved categories. The type makes an unapproved one impossible. */
  category: ApprovedCategory;
  /** What belongs in this category, in plain words. */
  belongs: string;
  /** The qualities a product needs to do well here. */
  strong: string;
  /** What usually goes wrong — the honest part, and the reason to trust the page. */
  watchOut: string;
  /** A representative photograph of this kind of product. Alt text lives with the picture. */
  image: PublicImageRole;
  /** What the photograph shows, for the caption under it. */
  caption: string;
}

export const CATEGORY_GUIDES: readonly CategoryGuide[] = [
  {
    category: 'Home',
    belongs:
      'Storage, textiles, small furniture, lighting and the household essentials a home replaces or upgrades every year.',
    strong:
      'Compact, obviously useful at a glance, packed to survive a courier, and light enough that carriage does not eat the margin.',
    watchOut:
      'Glass and flat-pack are where this category loses money — breakage in transit and dimensional weight both cost more than the sale returns.',
    image: 'cat-home',
    caption: 'Household goods of the kind that fill this category.',
  },
  {
    category: 'Baby',
    belongs:
      'Feeding, bathing, nursery textiles, travel accessories and early-years play — the repeat purchases of a child’s first three years.',
    strong:
      'Complete safety paperwork before the first listing, unambiguous age grading, and something a parent buys again within the year.',
    watchOut:
      'Anything without traceable safety documentation stops at compliance, however strong the demand looks.',
    image: 'cat-baby',
    caption: 'Feeding, bathing and nursery items typical of this category.',
  },
  {
    category: 'Office Products',
    belongs:
      'Stationery, paper, filing, desk accessories and the consumables an office reorders without thinking about it.',
    strong:
      'Sold in packs, reordered on a cycle, and named precisely enough that a buyer can find the exact size or specification again.',
    watchOut:
      'Single units move slowly here; this is a category that rewards the multipack and a consistent pack size.',
    image: 'cat-office',
    caption: 'Stationery and desk supplies typical of this category.',
  },
  {
    category: 'Health & Personal Care',
    belongs:
      'Skincare, oral care, supplements, first aid and personal hygiene — products bought on routine rather than on impulse.',
    strong:
      'Ingredient and claim wording that is compliant at the first submission, and packaging that survives a postal journey without leaking.',
    watchOut:
      'An unsubstantiated claim is the most common reason a product in this category stalls, and the hardest to fix after launch.',
    image: 'cat-health',
    caption: 'Personal care and wellness products typical of this category.',
  },
  {
    category: 'Kitchen',
    belongs: 'Cookware, bakeware, utensils, food storage and small countertop appliances.',
    strong:
      'One clear job done well, durable materials, and dimensions stated plainly enough to know it fits a standard cupboard.',
    watchOut:
      'Hand-wash-only items come back. The expectation here is dishwasher-safe, and anything less generates returns.',
    image: 'cat-kitchen',
    caption: 'Cookware and kitchen tools typical of this category.',
  },
{
    category: 'Consumer Electronics',
    belongs:
      'Accessories, audio, charging and small connected devices, where the accessory is often the volume.',
    strong:
      'Compatibility stated precisely, UK plug and voltage correct, and a warranty route that genuinely exists for a UK buyer.',
    watchOut:
      'A missing UK plug, or a compatibility line that assumes too much, is an immediate return and a poor review.',
    image: 'cat-electronics',
    caption: 'Consumer electronics and accessories typical of this category.',
  },
  {
    category: 'Automotive',
    belongs:
      'Car care, interior accessories, tools, mats and seasonal kit — much of it bought against a specific vehicle.',
    strong:
      'Fitment stated by make, model and year of manufacture, and materials that survive weather and washing.',
    watchOut:
      '“Universal fit” causes returns. A fitment table removes the guesswork, and most of the complaints with it.',
    image: 'cat-automotive',
    caption: 'A classic car — the kind whose parts this category supplies.',
  },
  {
    category: 'Grocery',
    belongs:
      'Ambient food and drink, snacks, store-cupboard ingredients and speciality lines that travel without refrigeration.',
    strong:
      'Shelf life long enough to clear a distribution cycle, allergen information complete, and packaging that survives a pallet.',
    watchOut:
      'A short shelf life destroys the economics of a slow-moving line long before the product itself is at fault.',
    image: 'cat-grocery',
    caption: 'Packaged ambient grocery products typical of this category.',
  },
  {
    category: 'Personal Computer',
    belongs:
      'Laptops, desktops, monitors, components and peripherals — the hardware bought against a specification.',
    strong:
      'The specification written exactly as it ships, and a warranty honoured in the UK rather than referred abroad.',
    watchOut:
      'A model number that differs from the marketed name is the classic mismatch here, and it is the buyer who discovers it.',
    image: 'cat-computer',
    caption: 'Computer hardware and peripherals typical of this category.',
  },
  {
    category: 'Apparel',
    belongs:
      'Everyday clothing, workwear, accessories and footwear, where size and fit decide everything.',
    strong:
      'A size guide that matches the actual garment, consistent sizing across the range, and returns handling that does not swallow the margin.',
    watchOut:
      'Inconsistent sizing is the biggest single cause of returns in this category — and returns are where the profit goes.',
    image: 'cat-apparel',
    caption: 'Clothing on a retail rail, typical of this category.',
  },
] as const;

/**
 * §PHASE 11 (2026-11-28, owner request) — THE DEEPER PER-CATEGORY PAGE CONTENT.
 *
 * WHY A SECOND MAP IN THE SAME FILE. `CATEGORY_GUIDES` above already owns the three questions a brand
 * arrives with (what belongs here · what works · what to watch). Each category now has its OWN PAGE, and a
 * page needs more: its address, its heading, its search description, the practical checks a UK buyer
 * expects, how a range is normally built, and what a brand should be able to answer before we start.
 *
 * ONE OWNER, ONE FILE, AND THE TYPE IS THE GUARD: this is a `Record<ApprovedCategory, …>`, so a category
 * added to the approved list cannot be forgotten here (the build fails), and a category OUTSIDE the
 * approved ten cannot be written at all. `scripts/validate-category-guides.mjs` also asserts the two maps
 * cover exactly the same set, in the same order.
 *
 * THE SAME FOUR RULES AS THE GUIDES ABOVE: no retail channel named, no figure or result claimed, no
 * programme rule stated as fact, nothing outside the ten approved categories. This is product and
 * operational knowledge the business genuinely holds — the "better content" the owner asked for, written
 * as plain specifics rather than marketing.
 */
export interface CategoryPageContent {
  /** The address segment: the page lives at `/categories/<slug>`. Declared once, here. */
  slug: string;
  /** The page's own `<h1>` — plain, specific, never a slogan. */
  title: string;
  /** The page's one-sentence search description. Factual, no claim. */
  description: string;
  /**
   * §PHASE 13 (2026-11-29, owner request) — THE OPENING THAT ARGUES FOR THE BRAND, NOT FOR US.
   *
   * The owner's words: the categories "should be appealing to brands, they should be able to read and
   * understand why they should partner with mercenta … research how other competitors and amazon actually
   * describe the categories and make it the mercenta voice". The RESEARCH behind this shape (recorded in
   * `docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md`) found the same structure on every source that actually sells
   * a partnership: a plain statement of what the category is like to sell in, then a short list of REASONS,
   * each starting with a verb, hedged rather than promised.
   *
   * RULES this copy obeys (enforced by `scripts/validate-category-guides.mjs` C11):
   *   · two sentences, no digits and no percentages — there is not one invented figure;
   *   · it describes the CATEGORY and the BUYER's expectations, not Mercenta's mechanism;
   *   · the retail channel is never named.
   */
  lede: string;
  /**
   * Exactly three reasons to work with Mercenta in THIS category, each starting with "We".
   * Verb-first on purpose: it is the one construction every researched source used, and it keeps the claim
   * about what we DO rather than what the outcome "will" be.
   */
  why: readonly string[];
  /** The practical checks a UK buyer expects before this kind of product can be ranged. */
  checks: readonly string[];
  /** How a range in this category is normally put together. */
  range: string;
  /** What a brand should be able to answer before the work starts. */
  questions: readonly string[];
}

export const CATEGORY_PAGE_CONTENT: Record<ApprovedCategory, CategoryPageContent> = {
  Home: {
    slug: 'home',
    title: 'Home & household',
    description:
      'What belongs in the home and household category, the checks a UK buyer expects, and what usually decides whether a product works on a retail shelf.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Home is the category where a product is judged in seconds and returned if it will not survive a courier. The brands that do well here are the ones whose range is quiet, useful, and packed to survive transit.',
    why: [
      'We do the retail work, so your range is presented by people the buyer already deals with.',
      'We question the packing, the dimensions and the declarations before a line is offered.',
      'We run the orders and the paperwork, so a replenishment cycle does not land on your team.',
    ],
    checks: [
      'How the item survives a courier: drop testing, transit packing, and whether the packaging is the product’s only protection.',
      'Dimensional weight against price point — bulky-but-light items are charged on the space they take, not on their weight.',
      'Declarations: textile fibre labelling, furniture stability statements, and any material claim printed on the pack.',
    ],
    range:
      'A home range is usually a small number of hero lines that carry the look, plus replenishable basics that bring people back. The basics need to be packable and stackable; the heroes need to survive being handled.',
    questions: [
      'What is the minimum order per line, and how deep is the first buy expected to be?',
      'If one component breaks, is there a spare-part or replacement route?',
      'Which lines are genuine repeat purchases, and how often is each bought again?',
    ],
  },
  Baby: {
    slug: 'baby',
    title: 'Baby & nursery',
    description:
      'What belongs in the baby and nursery category, the safety paperwork that decides entry, and the repeat-purchase shape of a child’s first years.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Baby is the category where the paperwork decides entry long before demand does. Parents buy on trust and replace constantly, which makes it a category worth being right in.',
    why: [
      'We treat safety documentation as the first gate, not a hurdle to clear later.',
      'We keep the age grading identical on the pack, the listing and the instructions.',
      'We plan the stages of a child’s early years, so the range moves with the customer.',
    ],
    checks: [
      'Safety documentation for the product type before anything is listed — the paperwork decides entry, not the demand.',
      'Unambiguous age grading, stated the same way on the pack, the listing and the instructions.',
      'Small-parts and choking-hazard assessment, plus the textile labelling and fire-safety statements nursery goods carry.',
    ],
    range:
      'Baby ranges are built around a child’s first three years, so they move in stages: feeding and bathing first, then travel and nursery textiles, then early-years play. Each stage is short, which is why depth matters more than breadth.',
    questions: [
      'Which safety standard applies to each product type, and is the current test report available?',
      'What is the age band, stated precisely, and does every surface agree with it?',
      'Which items are bought again within the year, and which are one-off?',
    ],
  },
  'Office Products': {
    slug: 'office-products',
    title: 'Office & stationery',
    description:
      'What belongs in the office products category, the pack configurations that decide reordering, and the checks a UK buyer expects.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Office products are bought on a cycle and reordered without thought, which is exactly why pack sizes and availability matter more than the pitch.',
    why: [
      'We build replenishables as reorder decisions: the same pack, the same unit price, the same decision.',
      'We keep the specification honest, so a buyer can check it against the sheet they already hold.',
      'We hold stock, so a reorder does not turn into a wait.',
    ],
    checks: [
      'Pack size and unit price: the same product in three pack sizes is often three separate buying decisions.',
      'Paper weights, sheet sizes, and any standard the buyer will check against a written specification.',
      'Storage and shelf life — stationery is bought in cycles, so it has to sit in a warehouse without degrading.',
    ],
    range:
      'Office ranges are built as consumables people reorder without thinking, plus a small number of better items bought once. The consumables need consistent pack sizes, so a reorder is the same decision every time.',
    questions: [
      'What pack sizes are offered, and is the unit price sensible at each one?',
      'Is the product branded, own-label, or both, and does the packaging change between them?',
      'How often is the line reordered, and what triggers the reorder?',
    ],
  },
  'Health & Personal Care': {
    slug: 'health-personal-care',
    title: 'Health & personal care',
    description:
      'What belongs in the health and personal care category, how claims are supported, and the packaging and labelling checks that decide entry.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Health and personal care rewards a product that genuinely performs, because the second purchase is the business. It also punishes a claim nobody can stand behind.',
    why: [
      'We settle how each product is classified before it is offered.',
      'We check that every claim on the pack can be supported, because an unsupportable claim stalls a line.',
      'We protect the repeat purchase with packaging that travels and a shelf life that holds.',
    ],
    checks: [
      'Every claim on the pack and the listing has to be supportable — an unsupported claim is the most common reason a product stalls here.',
      'The classification is settled before launch: a cosmetic, a supplement and a medicine are governed differently and are labelled differently.',
      'Ingredient and allergen declarations, plus packaging that survives a postal journey without leaking.',
    ],
    range:
      'Personal care ranges usually lead with one or two products that solve a specific problem, then extend into the routine around them. The extension only works if the first product genuinely performs, because this is a repeat-purchase category.',
    questions: [
      'Which claims are made, and what evidence stands behind each one?',
      'How is the product classified, and does the labelling match that classification?',
      'What is the shelf life, and does the packaging protect it through transit?',
    ],
  },
  Kitchen: {
    slug: 'kitchen',
    title: 'Kitchen & cookware',
    description:
      'What belongs in the kitchen category, the dishwasher and food-contact checks a UK buyer expects, and how a cookware range is normally built.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Kitchen is a category where one job done well beats a wide range. A pan that sears or a container that seals will outsell a set that does neither.',
    why: [
      'We start from the job the product does better than what is already in the cupboard.',
      'We test the three things that cause returns: dishwasher safety, food contact, and exact dimensions.',
      'We build the set around the hero product, not the other way round.',
    ],
    checks: [
      'Whether the “dishwasher safe” claim is true in practice — hand-wash-only items come back, and returns are where the margin goes.',
      'Food-contact compliance for anything that touches food, including coatings and handles.',
      'Dimensions stated plainly enough that a buyer can tell it fits a standard cupboard or drawer.',
    ],
    range:
      'Kitchen ranges are built around one clear job done well — a pan that sears, a container that seals — and then a small set of sizes or finishes around it. Sets sell, but only when every piece in the set earns its place.',
    questions: [
      'What is the single job this product does better than the one already in the cupboard?',
      'Is it dishwasher safe, and is that claim tested rather than assumed?',
      'What are the exact external dimensions, including handles and lids?',
    ],
  },
  'Consumer Electronics': {
    slug: 'consumer-electronics',
    title: 'Consumer electronics',
    description:
      'What belongs in the consumer electronics category, the plug, marking and compatibility checks that decide entry, and how accessories carry the volume.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Electronics is won on precision: the right plug, an accurate compatibility line, and a warranty that someone in the UK will actually honour.',
    why: [
      'We check the plug, the voltage and the conformity marking before a product is offered.',
      'We state compatibility exactly, because a vague line is a return waiting to happen.',
      'We plan the accessories around the device, where the volume usually sits.',
    ],
    checks: [
      'A correct UK plug and voltage, checked rather than assumed — a missing or wrong plug is an immediate return.',
      'The conformity marking and declaration for the product type, and a warranty route that genuinely exists for a UK buyer.',
      'Battery safety and transport restrictions, which decide how the item can legally be shipped.',
    ],
    range:
      'Electronics ranges are usually one core device plus the accessories around it, and the accessories often carry the volume. Compatibility has to be stated precisely, because a vague compatibility line is a return waiting to happen.',
    questions: [
      'Exactly which devices or standards is it compatible with, and is that stated precisely?',
      'Where is the warranty honoured, and who honours it?',
      'Does it contain a battery, and what does that mean for shipping and returns?',
    ],
  },
  Automotive: {
    slug: 'automotive',
    title: 'Automotive & car care',
    description:
      'What belongs in the automotive category, why fitment decides returns, and the durability and labelling checks a UK buyer expects.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Automotive turns on fitment. A product that fits exactly sells and stays sold; anything described as universal comes back.',
    why: [
      'We ask for fitment by make, model and year of manufacture before anything else.',
      'We separate the consumables that cycle from the parts that must fit one vehicle.',
      'We check that fluids and chemicals carry the handling and disposal wording they need.',
    ],
    checks: [
      'Fitment stated by make, model and year of manufacture — “universal fit” is the single biggest cause of returns here.',
      'Weather and wash durability for anything that lives outside the car or on the paint.',
      'Labelling for fluids and chemicals, including safe handling and disposal statements.',
    ],
    range:
      'Automotive ranges split into consumables bought on a cycle (car care, wipes, fluids) and fitment goods bought against a specific vehicle. The two behave differently: consumables turn over predictably, fitment goods need a fitment table to sell at all.',
    questions: [
      'What vehicles does it fit, exactly, and is there a fitment table?',
      'Is it a consumable or a fitment part, and which buying pattern does that imply?',
      'Does anything in the product require handling or disposal information on the label?',
    ],
  },
  Grocery: {
    slug: 'grocery',
    title: 'Grocery & ambient food',
    description:
      'What belongs in the grocery category, why shelf life decides the economics, and the allergen and packaging checks a UK buyer expects.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Grocery is an arithmetic category: shelf life, allergens and packaging decide whether a good product ever gets the chance to sell.',
    why: [
      'We test shelf life against the distribution cycle, not against the day it was made.',
      'We make the allergen declaration complete for every variant, not just the lead line.',
      'We pack for a pallet, because grocery travels in cases.',
    ],
    checks: [
      'Shelf life long enough to clear a distribution cycle — a short life destroys the economics long before the product itself is at fault.',
      'A complete allergen declaration and the nutrition information the label requires.',
      'Ambient storage stated plainly, and packaging that survives a pallet rather than a parcel.',
    ],
    range:
      'Grocery ranges are built as a small core of lines that sell steadily, plus speciality items that bring people in. Core lines need dependable shelf life and repeat supply; speciality lines need a reason to be on the shelf at all.',
    questions: [
      'What is the shelf life, and how much of it is left when the stock reaches a shelf?',
      'Which allergens are present, and is the declaration complete for every variant?',
      'Is the product genuinely ambient, and does the packaging say so accurately?',
    ],
  },
  'Personal Computer': {
    slug: 'personal-computer',
    title: 'Computers & peripherals',
    description:
      'What belongs in the computer category, why the specification must match what ships, and the warranty and packaging checks a UK buyer expects.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Computers are bought against a specification, so the specification has to be what actually ships — the model number, the memory, the warranty, all of it.',
    why: [
      'We make the marketed name match the model that ships.',
      'We confirm who honours the warranty, and where.',
      'We agree a returns route that can genuinely test a fault.',
    ],
    checks: [
      'The specification written exactly as it ships — a model number that differs from the marketed name is the classic mismatch here.',
      'A warranty honoured in the UK rather than referred abroad, stated where the buyer will look.',
      'Packaging that protects a screen or a drive in transit, and a returns route that can actually test a fault.',
    ],
    range:
      'Computer ranges are bought against a specification, so the range is really a ladder of specifications: an entry point, a sensible middle, and one or two high-specification lines. Peripherals are the opposite — they sell on compatibility and price.',
    questions: [
      'Does the marketed name match the model number that ships, exactly?',
      'Who honours the warranty, and where?',
      'What does a customer do if the item arrives faulty — and can that be tested?',
    ],
  },
  Apparel: {
    slug: 'apparel',
    title: 'Apparel & footwear',
    description:
      'What belongs in the apparel category, why sizing decides returns, and the labelling and range-consistency checks a UK buyer expects.',
    /* §PHASE 13 — researched, brand-facing opening (see the interface note and
       docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md). Two sentences + three verb-first reasons. */
    lede:
      'Apparel is a sizing business. A customer who buys the same size twice expects it to fit the same way twice, and returns are the category’s own cost.',
    why: [
      'We measure the size guide from the garment, not from a supplier sheet.',
      'We keep sizing consistent across the range, because inconsistency is what generates returns.',
      'We plan the returns route before the first order, not after it.',
    ],
    checks: [
      'A size guide that matches the actual garment, measured rather than copied from a supplier sheet.',
      'Fibre composition and care labelling that match the garment and survive a wash.',
      'A returns handling route that does not swallow the margin — apparel returns are the category’s own cost.',
    ],
    range:
      'Apparel ranges are built as a core shape repeated across colourways and sizes, with one or two statement pieces. Consistency matters more than size: a customer who buys the same size twice expects it to fit the same way twice.',
    questions: [
      'Is the size guide measured from the actual garment?',
      'Does sizing stay consistent across the range, or does it shift between lines?',
      'What is the expected returns rate, and how is it handled?',
    ],
  },
} as const;