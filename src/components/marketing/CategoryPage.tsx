/**
 * §PHASE 11 (2026-11-28, owner request) — ONE CATEGORY'S OWN PAGE.
 *
 * WHAT THIS IS FOR. The categories page explains ten categories side by side; a brand whose product sits in
 * ONE of them needs that category's depth, not a paragraph inside a ten-way comparison. Each of the ten
 * approved categories therefore has its own address (`/categories/<slug>`), linked from the footer and from
 * the categories page.
 *
 * WHERE THE CONTENT COMES FROM — nowhere new. `src/config/categoryGuides.ts` is the ONE owner: the three
 * questions a brand arrives with (`belongs` / `strong` / `watchOut`) plus the deeper page content
 * (`checks` / `range` / `questions` / `title` / `description`). This component renders that content and
 * invents none of it, so a correction is made in one file and reaches every surface.
 *
 * THE FOUR CONTENT RULES HOLD HERE TOO: the retail channel is never named, no figure or result is claimed,
 * no programme rule is stated as fact, and nothing outside the ten approved categories can appear (the type
 * makes it impossible).
 *
 * It uses the ESTABLISHED public shell — the same `PublicNav`, `PublicFooter`, shell theme and image
 * component as every other public page — so it is indistinguishable from them in behaviour.
 */
import { ArrowRight } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { PublicNav } from './PublicNav';
import { PublicFooter } from './PublicFooter';
import { PublicImage } from './PublicImage';
import { cn } from '@/utils/cn';
import type { PublicLinkPage } from '@/config/positioning';
import {
  CATEGORY_GUIDES,
  CATEGORY_PAGE_CONTENT,
  type CategoryGuide,
  type CategoryPageContent,
} from '@/config/categoryGuides';
import { CATEGORIES_PATH } from '@/lib/seo/publicRoutes';
import { EXPLORE_UK_MARKET_FIT_CTA } from '@/config/ukMarketFit';

interface CategoryPageProps {
  guide: CategoryGuide;
  page: CategoryPageContent;
  onNavigate: (page: PublicLinkPage) => void;
  onOpenPortal: () => void;
}

export function CategoryPage({ guide, page, onNavigate, onOpenPortal }: CategoryPageProps) {
  const { shellMode } = useTheme();

  /** The anchor to another category's own page. A real `<a href>` — crawlable, and it needs no router. */
  const categoryHref = (category: CategoryGuide['category']) =>
    `${CATEGORIES_PATH}/${CATEGORY_PAGE_CONTENT[category].slug}`;

  return (
    <div
      data-shell-theme={shellMode}
      className="min-h-screen font-plex"
      style={{ backgroundColor: 'var(--mr-bg)' }}
    >
      <PublicNav
        currentPage={'for-brands' as unknown as PublicLinkPage}
        onNavigate={onNavigate}
        onOpenPortal={onOpenPortal}
      />

      <main className="pb-20 pt-24">
        {/* ── Masthead: this category, named plainly ────────────────────────── */}
        <section className="px-6 pb-14">
          <div className="mx-auto max-w-6xl">
            <a
              href={CATEGORIES_PATH}
              className="font-mono text-ds-micro uppercase tracking-[0.14em] text-[var(--mr-accent)] hover:underline"
            >
              ← All categories
            </a>
            <p className="mt-6 font-mono text-ds-micro uppercase tracking-[0.2em] text-[var(--mr-text-muted)]">
              Category
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-ds-display leading-tight tracking-tight text-[var(--mr-text-strong)]">
              {page.title}
            </h1>
            <p className="mt-5 max-w-2xl text-ds-body leading-relaxed text-[var(--mr-text-muted)]">
              {page.lede}
            </p>
          </div>
        </section>

        {/* ── WHY PARTNER WITH US, IN THIS CATEGORY ──────────────────────────
            §PHASE 13 (2026-11-29, owner request) — the page argues for the BRAND. The research behind the
            shape is recorded in `docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md`: every source that actually
            sells a partnership states what the category is like to sell in, then gives a short list of
            reasons, each starting with a verb. Three, not five — a longer list reads as a claim. */}
        <section className="px-6 pb-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-ds-title font-bold tracking-tight text-[var(--mr-text-strong)]">
              {/* §PHASE 13 — a FIXED heading, not one assembled from the category name. Lower-casing the title
                  produced "…in baby & nursery" and "…in computers & peripherals": grammatically odd, and the
                  kind of fragment-built sentence that reads as machine output. The category is already the
                  page's h1 directly above, so the heading does not need to repeat it. */}
              Why brands partner with us in this category
            </h2>
            <ul className="mt-6 grid gap-px overflow-hidden border border-hairline bg-hairline md:grid-cols-3">
              {page.why.map((reason, index) => (
                <li key={reason} className="flex flex-col gap-3 bg-[var(--mr-bg)] p-6">
                  <span className="font-mono text-ds-micro text-[var(--mr-accent)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="text-ds-body leading-relaxed text-[var(--mr-text-strong)]">{reason}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── The picture, then the three questions a brand arrives with ────── */}
        <section className="px-6 pb-16">
          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2">
            <figure>
              <PublicImage role={guide.image} ratio="4/3" priority className="w-full" />
              <figcaption className="mt-3 text-ds-micro leading-relaxed text-[var(--mr-text-muted)]">
                {guide.caption}
              </figcaption>
            </figure>
            <div className="flex flex-col gap-6">
              {[
                { label: 'What belongs here', text: guide.belongs },
                { label: 'What works', text: guide.strong },
                { label: 'What to watch', text: guide.watchOut },
              ].map((row) => (
                <div key={row.label}>
                  <p className="font-mono text-ds-micro uppercase tracking-[0.14em] text-[var(--mr-accent)]">
                    {row.label}
                  </p>
                  <p className="mt-1.5 text-ds-body leading-relaxed text-[var(--mr-text-muted)]">
                    {row.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── The practical checks a UK buyer expects ───────────────────────── */}
        <section className="px-6 pb-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-ds-title font-bold tracking-tight text-[var(--mr-text-strong)]">
              What a UK buyer checks before this kind of product can be ranged
            </h2>
            <ol className="mt-6 flex flex-col divide-y divide-hairline border-y border-hairline">
              {page.checks.map((check, index) => (
                <li key={check} className="flex gap-5 py-5">
                  <span className="font-mono text-ds-micro text-[var(--mr-accent)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="text-ds-body leading-relaxed text-[var(--mr-text-muted)]">{check}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── How a range is built, and what to answer first ────────────────── */}
        <section className="px-6 pb-16">
          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2">
            <div>
              <h2 className="font-display text-ds-title font-bold tracking-tight text-[var(--mr-text-strong)]">
                How a range in this category is built
              </h2>
              <p className="mt-4 text-ds-body leading-relaxed text-[var(--mr-text-muted)]">
                {page.range}
              </p>
            </div>
            <div>
              <h2 className="font-display text-ds-title font-bold tracking-tight text-[var(--mr-text-strong)]">
                Questions worth answering before you start
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {page.questions.map((question) => (
                  <li
                    key={question}
                    className="border-l-2 border-[var(--mr-accent)] pl-4 text-ds-body leading-relaxed text-[var(--mr-text-muted)]"
                  >
                    {question}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      {/* ── The other categories, and the way forward ─────────────────────── */}
        <section className="px-6 pb-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-ds-title font-bold tracking-tight text-[var(--mr-text-strong)]">
              The other categories
            </h2>
            <ul className="mt-6 flex flex-wrap gap-2">
              {CATEGORY_GUIDES.filter((sibling) => sibling.category !== guide.category).map(
                (sibling) => (
                  <li key={sibling.category}>
                    <a
                      href={categoryHref(sibling.category)}
                      data-category-link={sibling.category}
                      className="inline-flex items-center gap-1.5 border border-hairline px-3 py-1.5 font-mono text-ds-micro uppercase tracking-[0.12em] text-[var(--mr-text-muted)] transition-colors hover:border-[var(--mr-accent)] hover:text-[var(--mr-text-strong)]"
                    >
                      {sibling.category}
                    </a>
                  </li>
                )
              )}
            </ul>
            <div className="mt-10 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explore-uk-market-fit' as unknown as PublicLinkPage)}
                className={cn(
                  'inline-flex items-center gap-2 px-5 py-3 font-mono text-ds-micro uppercase tracking-[0.14em]',
                  'bg-[var(--mr-accent)] text-[var(--mr-inverse-text)] transition-opacity hover:opacity-90'
                )}
              >
                {EXPLORE_UK_MARKET_FIT_CTA}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact' as unknown as PublicLinkPage)}
                className="inline-flex items-center gap-2 border border-hairline px-5 py-3 font-mono text-ds-micro uppercase tracking-[0.14em] text-[var(--mr-text-strong)] transition-colors hover:border-[var(--mr-accent)]"
              >
                Contact
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} onOpenPortal={onOpenPortal} />
    </div>
  );
}