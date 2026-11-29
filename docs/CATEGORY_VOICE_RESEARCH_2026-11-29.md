# Category voice — the research behind the copy (2026-11-29)

**Why this document exists.** The owner asked for the category pages to be rewritten so a brand can read them and
understand *why it should partner with Mercenta*, with the instruction: *"research how other competitors and
amazon actually describe the categories and make it the mercenta voice. don't just rush to generate content,
actually research the best verbiage to use."* The code comments cite this document, so this is the record of what
was actually read, what it said, and what was deliberately **not** copied.

**What this document is NOT.** It is not a template for our copy. Nothing here is lifted into the site: the
sources describe *their* offer, and much of what they say about themselves is precisely what our wording rules
forbid us from saying about ourselves. What was taken is **structure and construction**, not sentences.

---

## 1. Doors tried, and what each one said

| Source | Result | What it provided |
|---|---|---|
| `sell.amazon.co.uk` (UK seller home) | **Read** | The clearest example of the construction, quoted below |
| `sell.amazon.com/learn/product-categories` | **404 — no such page** | Nothing |
| `sell.amazon.co.uk/learn/categories` | **404 — no such page** | Nothing |
| `sell.amazon.co.uk/learn/sell-on-amazon` | **404 — no such page** | Nothing |
| `bestwaywholesale.co.uk` (UK cash & carry) | **Read** | A "Why Join Us" reason block, and "Category Advice" as a first-class product |
| `bidfood.co.uk` (UK foodservice) | **Read** | "Why choose us", a sector-by-sector frame, second-person address |
| `hancocks.co.uk` | **403 — blocked** | Nothing |

Recorded because "I could not find it" after one attempt is not a search: three Amazon URLs 404'd before the
fourth answered, and one competitor sits behind a WAF.

## 2. What Amazon actually wrote (verbatim, from `sell.amazon.co.uk`)

**Verb first, outcome second**, in as few words as possible:

- "**Outsource** shipping, returns and customer service"
- "**Get** faster, cheaper and more accurate deliveries"
- "**Protect and build** your brand"
- "**Make** your products stand out"
- "**Connect** with business customers"
- "**Reach** customers around the world"
- "**Collaborate** to unlock seller growth"
- "Expert guidance with Strategic Account Services"
- "**Find** your product category · **Explore** what is selling · **Discover** what's selling"

The hedging is consistent: *"Here's what **can** help you"*, *"Transparency **can help** brands…"*, *"brands
**generally need to** meet eligibility requirements"*, *"subject to separate eligibility criteria"*. No absolute
promise anywhere, even on their own site. Their navigation is grouped by **the job, not the product**:
Start · Fulfil · Grow · Pricing · Resources.

## 3. What the UK wholesalers wrote

**Bestway** — a wholesale business selling a *partnership* to independent retailers:

- "The **Best way to grow** your food & drinks business" (a pun on their own name)
- A literal **"Why Join Us?"** block, then "**Be part of something bigger** — Join our symbol group built on
  partnerships, innovation, and tailored support for your business growth."
- "**Understanding your catering needs** — We know what it takes to deliver the best products at the best prices
  for our customers."
- Reasons phrased as *things they do*: "Attractive rebate schemes", "Personalised store development plans",
  "Sector leading marketing support and digital tools to drive local footfall and loyalty".
- **"Category Advice"** is a top-level navigation item — advice treated as a product, not a footnote.
- Category names plain and literal: *Bread & cakes · Frozen foods · Grocery · Pets · Soft drinks*.

**Bidfood**:

- "Wholesale food, **inspired by you**", "**Delivering service excellence** across 12 sectors",
  "**Why choose Bidfood**", "**Grow your business**", "**Unlock Your Menu**".
- Direct second person throughout ("your menu", "your business", "your bottom line").
- Six "key ingredients to success" as a short, parallel list: *Service excellence · Passion for food · Real value
  · Best team · Positive force · Forward thinking*.
## 4. The patterns extracted (and why each one is safe for us)

| Pattern found in all three | What we did with it |
|---|---|
| **Verb-first reasons** ("Outsource…", "Get…", "Protect…") | Each category page carries exactly three reasons, every one beginning with **"We"** and a verb: *"We question the packing…"*, *"We settle how each product is classified…"*. The claim stays about what we DO, never about a result that "will" follow. |
| **A "why" block before the detail** (Bestway "Why Join Us?", Bidfood "Why choose…") | `/categories` now opens with *"Why brands partner with us in these categories"*, BEFORE the ten names. The names are the evidence; the argument comes first. |
| **Advice as a product** (Bestway's "Category Advice") | "What a UK buyer checks before this kind of product can be ranged" is a full section on every category page. |
| **Plain, literal category nouns** | Confirms our approved-list naming: one name per category, everywhere, no invented marketing names. |
| **Hedged, never absolute** | No "guaranteed", no "will", no promise of sales. Our wording gate already forbids the phrases; the sources show the hedge is normal practice, not weakness. |
| **Second person, "your brand"** | Every lede and reason addresses the brand directly. |
| **A single next step** ("Register now", "Become a customer") | Each category page ends with one primary action and one secondary, never a menu of options. |

## 5. What we deliberately did NOT copy

1. **Their numbers.** Bestway leads with "70 depots", "50 years", "25,000 products"; Bidfood with "10,000
   products", "45,000 caterers". Those are *their* operational facts, true because they count them. We hold no
   published figures of that kind, and inventing equivalents would break the rule that every number on this
   site comes from a named source. Our category copy contains **no digit and no percentage** — enforced by
   `validate-category-guides` C11.
2. **Their absolute claims.** "Sector leading", "award-winning", "the best products at the best prices" are
   claims about being best. We do not make them.
3. **Their channel vocabulary.** Amazon's copy is saturated with programme and product names that mean
   something only inside Amazon. Our wording rules forbid naming the retail channel or stating a programme
   status as fact, so none of that vocabulary appears.
4. **Their slogans.** "The Best way to grow" is Bestway's; "inspired by you" is Bidfood's. A borrowed cadence is
   fine; a borrowed line is not.

## 6. What the Mercenta voice is, stated once

**Specific, plain, and about the product.** Every category page opens by saying what that category is *like to
sell in* — the courier, the shelf life, the fitment, the sizing — because that is what a brand owner recognises
and cannot get from a list of names. Then three sentences beginning with "We" describe what Mercenta actually
does. Then the buyer's checks, how a range is built, and the questions we will ask before starting.

No superlatives. No promised outcomes. No channel named. No figure that is not published.

## 7. Where the copy lives

- The ten category pages: `src/config/categoryGuides.ts` → `CATEGORY_PAGE_CONTENT` (`lede` + `why` + the existing
  `belongs` / `strong` / `watchOut` / `checks` / `range` / `questions`).
- The index page: `src/config/publicPages.ts` → the `categories` entry (`lede` + the why-partner block).
- Rendered by `src/components/marketing/CategoryPage.tsx` and `PublicContentPage.tsx`.
- Enforced by `scripts/validate-category-guides.mjs` C11; proven rendered by `e2e/category-pages.spec.ts`.
- Category names plain again: *Meat & poultry · Bakery · Desserts · Everyday essentials*.