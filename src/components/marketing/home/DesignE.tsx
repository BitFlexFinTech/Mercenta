import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Plane,
  ScanLine,
  Store,
  TrendingUp,
  Warehouse,
} from "lucide-react";

import { ShipmentTracker } from "@/components/lovable/ShipmentTracker";
import { img } from "@/components/lovable/images";
/* §PHASE 12 (2026-11-29) — ONE CONTENT OWNER, NOT TWO. `src/components/lovable/mercenta.ts` was a
   BYTE-IDENTICAL second copy of `src/content/mercenta.ts` (verified with `diff -q`: identical), imported by
   this file while the tracker imported the other — one fact with two owners, which is how the two would
   eventually disagree. The duplicate was deleted and this import now points at the single owner. */
import { AUDIENCES, CATEGORIES, INFRASTRUCTURE, PARTNER_MARKS, REASONS, STEPS } from "@/content/mercenta";
import { cn } from "@/utils/cn";
import { HomeImage } from "./HomeImage";
import { IMAGERY_E } from "@/config/homepageImagery";

const MODULE_ICONS = [Boxes, Plane, Warehouse, Store, TrendingUp];

const FLOW = [
  { label: "Brand origin", sub: "Factory / HQ" },
  { label: "Freight", sub: "Air · Sea · Road" },
  { label: "UK customs", sub: "Clearance" },
  { label: "UK storage", sub: "Inbound · Stock" },
  { label: "Retail channels", sub: "Live listings" },
  { label: "Growth", sub: "Range · Pricing" },
];

function Eyebrow({ index, children, dark }: { index: string; children: string; dark?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em]",
        dark ? "text-paper/50" : "text-ink/50",
      )}
    >
      {/* §OWNER DECISION 2026-11-28 — THE ORANGE WRITING FOLLOWS THE SURFACE IT SITS ON.
          MEASURED DEFECT THIS CLOSES. `text-signal` is the fixed brand orange (#FF6A00), which
          reaches only **2.87:1** on a white surface — below WCAG AA (4.5:1) for text — and this
          eyebrow's index number is painted on the page's TWO LIGHT sections (`#infrastructure`
          and `#why-mercenta`, both `bg-paper text-ink`). Measured on the running product in BOTH
          appearances: six orange labels sat on `rgb(255,255,255)` at 2.87:1, while every other
          orange label on the same page sat on black at 7.31:1.
          THE OWNER'S DECISION (2026-11-28): keep the orange PATCHES exactly as they are — only
          orange WRITING on a light surface changes. So this is the `dark` flag's own rule: on a
          dark surface the brand orange stays; on a light one it becomes the brand's DEEPER step,
          `text-accent-700` (`--mr-accent-700` = `BRAND_PALETTE.orangeDeep` #B34700), which is
          **5.50:1** on white. No new colour was invented — the palette already declared it — and
          `bg-signal`, `border-signal` and `stroke-signal` are untouched everywhere.
          Pinned by `e2e/public-fixed-dark-surfaces.spec.ts`, which measures these labels in both
          appearances against a 4.5:1 floor. */}
      <span className={dark ? "text-signal" : "text-accent-700"}>{index}</span>
      <span className={cn("h-px w-8", dark ? "bg-paper/20" : "bg-ink/20")} />
      {children}
    </p>
  );
}

interface DesignEProps {
  content: {
    hero: {
      eyebrow: string;
      headingStart: string;
      headingHighlight: string;
      subheading: string;
      primaryCta: string;
      secondaryCta: string;
    };
    finalCta: {
      heading: string;
      buttonLabel: string;
    };
    services: {
      heading: string;
    };
  };
  onPrimary: () => void;
  onOpenPortal: () => void;
  /** §SHOP-FRONT CLOSURE (2026-12-02) — optional, for type compatibility with the
      shared design props. DesignE's own CTA remains Explore Market Fit, so the
      handler is unused here (declared so the registry's shared props type fits). */
  onRequestAccess?: () => void;
}

export function DesignE({ content, onPrimary, onOpenPortal }: DesignEProps) {
  return (
    /* §PHASE 12 (2026-11-29, owner report) — `font-geist` REMOVED. This root was the reason the homepage was
       set in Geist while every other public page was set in Plus Jakarta Sans. With it gone the hero inherits
       the ONE interface family, like the rest of the site. */
    <div className="bg-ink text-paper">
      {/* §OWNER DECISION 2026-11-27 — DESIGN E'S OWN TOP BAR IS DELETED.
          MEASURED DEFECT THIS CLOSES. `Home.tsx` renders the shared `<PublicNav>`
          for every public page, and Design E carried a second, `sticky` `<header>`
          as well — ported with the Concept 3 HTML. Both were pinned to the top of
          the same screen (the shared nav at z-50, this one at z-40), so the front
          page showed TWO overlapping bars: the owner's report was "the top menu is
          too cluttered".

          IT WAS A SECOND, NON-WORKING MENU. Its labels came from
          `@/components/lovable/mercenta` (`NAV`) — a second navigation model beside
          the owner in `src/config/positioning.ts` — and its links were hardcoded
          `href`s (`/ads-management`, `#contact`) rather than the app's own
          navigation, so they caused FULL page loads and `#contact` is not a route at
          all. The real nav reads its labels, groups and destinations from the owner,
          is the same menu on every public page, and works.

          WHAT REMAINS IS DESIGN E'S OWN LOOK, NOT ITS CHROME: the section below is
          the hero, and the `bg-ink` canvas stays, so the page is still the dark
          Concept 3 design — it simply no longer draws a second navigation on top of
          the real one. `scripts/validate-public-chrome.mjs` fails if any design
          renders its own `<header>` or `<footer>` again. */}


      {/* HERO — 12-col grid; copy left (7), Shipment Tracker top-right (5) */}
      {/* §DEFECT FIXED AT SOURCE (2026-11-25). This fifth design shipped WITHOUT the
          `home-hero` / `data-design` marker the other four carry, so
          `e2e/homepage-designs.spec.ts` — which §BATCH 3 extended to prove all FIVE
          designs render in a real browser — could never assert it: the marker it looked
          for was not in the DOM, so the spec failed for E whatever E rendered. A spec
          that cannot pass over the thing it names is not coverage. Found by RUNNING the
          browser suite, which is the reminder that the fast validators alone are not a
          functional check. */}
      <section
        data-testid="home-hero"
        data-design="e-concept"
        className="relative overflow-hidden"
      >
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-14 md:pt-20 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:pb-28">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/15 bg-paper/[0.03] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/80">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              {content.hero.eyebrow}
            </span>
            <h1 className="mt-7 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[4.4rem]">
              {content.hero.headingStart}{" "}
              <span className="text-signal">{content.hero.headingHighlight}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-paper/65 md:text-lg">
              {content.hero.subheading}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                onClick={onPrimary}
                className="inline-flex items-center gap-2 rounded-md bg-signal px-7 py-4 font-semibold text-ink transition-opacity hover:opacity-90"
              >
                Explore Market Fit <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={onOpenPortal}
                className="inline-flex items-center gap-2 border border-paper/20 px-7 py-4 font-semibold text-paper transition-opacity hover:border-signal hover:text-signal"
              >
                Partner Login
              </button>
            </div>
            <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-paper/10 bg-paper/10 sm:grid-cols-4">
              {[
                { k: "Wholesale", v: "distribution", i: Boxes },
                { k: "Freight &", v: "customs", i: Plane },
                { k: "UK storage &", v: "fulfilment", i: Warehouse },
                { k: "Retail-channel", v: "operations", i: Store },
              ].map(({ k, v, i: Icon }, idx) => (
                <div key={k} className="bg-ink p-4">
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-signal" />
                    <span className="font-mono text-[10px] text-paper/35">0{idx + 1}</span>
                  </div>
                  <dt className="mt-4 text-sm font-medium leading-tight">{k}</dt>
                  <dd className="text-sm leading-tight text-paper/55">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* §PHASE 12 (2026-11-29, owner request) — THE SHOWCASE IS BIGGER: 5 of 12 columns -> 6.
              Measured at a 1280px window the panel was ~494px wide; at 6/12 it is ~600px (+21%), and the
              text column keeps 6 columns, which the 4.4rem headline still fits without wrapping worse.
              `lg:pl-4` is gone: padding inside a wider column only shrank the showcase again. */}
          <div className="mt-14 lg:col-span-6 lg:mt-0">
            <ShipmentTracker />
          </div>
        </div>
      </section>

      {/* PHYSICAL LAYER — annotated photo */}
      <section className="border-y border-paper/10">
        <div className="relative">
          <HomeImage
            role="fulfillment-warehouse"
            ratio="16/9"
            className="h-[420px] w-full object-cover md:h-[560px]"
            priority
          />
          <div className="absolute inset-0 bg-ink/35" />
          <div className="absolute inset-0 mx-auto max-w-7xl px-6">
            {[
              { t: "Inbound", s: "Received · checked", x: "left-[8%]", y: "top-[22%]" },
              { t: "Stock", s: "Located · counted", x: "left-[52%]", y: "top-[40%]" },
              { t: "Dispatch", s: "Picked · to channel", x: "left-[30%]", y: "top-[70%]" },
            ].map((a) => (
              <div key={a.t} className={cn("absolute hidden items-center gap-3 sm:flex", a.x, a.y)}>
                <span className="relative flex h-4 w-4">
                  <span className="absolute inline-flex h-full w-full animate-tracker-ping rounded-full bg-signal opacity-60" />
                  <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-paper bg-signal" />
                </span>
                <span className="rounded-md border border-paper/15 bg-ink/80 px-3 py-2 backdrop-blur">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-signal">
                    {a.t}
                  </span>
                  <span className="block font-mono text-[11px] text-paper/70">{a.s}</span>
                </span>
              </div>
            ))}
            <div className="absolute bottom-8 left-6 right-6 max-w-lg md:bottom-12">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-paper/60">
                The physical layer
              </p>
              <p className="mt-3 text-2xl font-semibold leading-tight tracking-tight md:text-4xl">
                Technology you can see. Distribution you can stand in.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INFRASTRUCTURE — light treatment with route diagram */}
      <section id="infrastructure" className="bg-paper text-ink">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Eyebrow index="02">Distribution infrastructure</Eyebrow>
              <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
                One connected route from origin to UK shelf.
              </h2>
            </div>
            <p className="self-end text-lg leading-relaxed text-ink/65 lg:col-span-5 lg:col-start-8">
              Mercenta provides access to coordinated UK market-entry infrastructure. Each layer is
              connected to the next, so stock, data and orders move as one system.
            </p>
          </div>

          {/* Flow diagram */}
          <div className="mt-14 rounded-md border border-ink/10 bg-paper p-5 md:p-8">
            <div className="mb-6 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-ink/45">
              <span>Route map</span>
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-signal" /> Coordinated by Mercenta
              </span>
            </div>
            <ol className="flex flex-col gap-0 lg:flex-row lg:items-stretch">
              {FLOW.map((f, i) => (
                <li key={f.label} className="flex flex-col lg:flex-1 lg:flex-row lg:items-center">
                  {/* §BATCH 4b — DEFECT FIXED AT SOURCE (2026-11-28). This card used to
                      be TWO independent class arguments: an else-branch `bg-paper` for every
                      step that is not 3 or 4, PLUS a trailing `i === FLOW.length - 1 &&
                      "border-ink bg-ink text-paper"`. `cn()` (`src/utils/cn.ts`) JOINS its
                      arguments — it does not merge them — so the last step's element carried
                      BOTH `bg-paper` and `bg-ink`, and `border-ink/12` and `border-ink`. Both
                      paint `background-color`, so the winner was decided by stylesheet order,
                      and `bg-paper` (#FFFFFF) won while the card's text was `text-paper`
                      (#FFFFFF): the word "Growth" measured 1:1 — white on white — in BOTH
                      appearances. The branches are now MUTUALLY EXCLUSIVE (the shape this
                      file already uses for the stepper and the "Why Mercenta" cards below),
                      so exactly one background is authored and the final step reads as the
                      dark card the design intends. */}
                  <div
                    className={cn(
                      "flex items-center gap-4 rounded-md border p-4 lg:w-full lg:flex-col lg:items-start lg:gap-3",
                      i === FLOW.length - 1
                        ? "border-ink bg-ink text-paper"
                        : i === 3 || i === 4
                          ? "border-signal bg-signal/[0.06]"
                          : "border-ink/12 bg-paper",
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        i === FLOW.length - 1 ? "text-signal" : "text-ink/40",
                      )}
                    >
                      N{String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1">
                      <span className="block text-[15px] font-semibold leading-tight">{f.label}</span>
                      <span
                        className={cn(
                          "block font-mono text-[11px]",
                          i === FLOW.length - 1 ? "text-paper/55" : "text-ink/50",
                        )}
                      >
                        {f.sub}
                      </span>
                    </span>
                  </div>
                  {i < FLOW.length - 1 && (
                    <>
                      <svg className="mx-auto h-8 w-2 lg:hidden" viewBox="0 0 2 32" aria-hidden="true">
                        <line
                          x1="1"
                          y1="0"
                          x2="1"
                          y2="32"
                          className="animate-dash stroke-signal"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                        />
                      </svg>
                      <svg className="hidden h-2 w-10 shrink-0 lg:block" viewBox="0 0 40 2" aria-hidden="true">
                        <line
                          x1="0"
                          y1="1"
                          x2="40"
                          y2="1"
                          className="animate-dash stroke-signal"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                        />
                      </svg>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </div>

          {/* Modules — "Four ways to work with Mercenta" */}
          <div className="mt-14">
            {/* §OWNER DECISION 2026-11-28 — DEFECT FIXED AT SOURCE. This eyebrow carried `dark`,
                but it sits INSIDE `#infrastructure`, whose own fill is `bg-paper text-ink` — so
                `dark` painted its label `text-paper/50` (WHITE at 50%) on `#FFFFFF`: 1:1, white on
                white, the label was invisible in BOTH appearances. Its index number had the same
                fault in the brand orange (2.87:1). Two things were wrong and one flag caused both,
                so the flag is what is fixed: without `dark` the label uses the light-surface ladder
                (`text-ink/50`) and the index uses the deeper brand orange (`text-accent-700`,
                5.50:1) — exactly as its siblings `#infrastructure`'s "02" eyebrow and
                `#why-mercenta`'s "04" already did. FOUND BY A PROBE, not by the instrument: the
                walk skipped this label because it is a text node beside two element children — that
                blind spot is now closed in `scripts/visual-acceptance.mjs`, and with it open the
                walk reports this screen as a WARN (2 runs below 1.6:1) instead of a clean pass. */}
            <Eyebrow index="04">
              {content.services.heading}
            </Eyebrow>
            <h2 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.035em] md:text-6xl">
              {content.services.heading}
            </h2>
          </div>

          {/* Modules */}
          <div className="mt-6 grid gap-px overflow-hidden rounded-md border border-ink/10 bg-ink/10 md:grid-cols-2 lg:grid-cols-5">
            {INFRASTRUCTURE.map((m, i) => {
              const Icon = MODULE_ICONS[i] ?? Boxes;
              return (
                <article key={m.key} className="flex flex-col bg-paper p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-md bg-ink text-signal">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[10px] text-ink/40">MOD-0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold leading-snug tracking-tight">{m.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/60">{m.body}</p>
                  <p className="mt-6 flex items-center gap-2 border-t border-ink/10 pt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal" /> Included
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — dark stepper */}
      <section id="how-it-works" className="border-b border-paper/10">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 md:py-28 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <Eyebrow index="03" dark>
                How it works
              </Eyebrow>
              <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
                Five stages from first conversation to growing UK sales.
              </h2>
              <div className="relative mt-10 overflow-hidden rounded-md border border-paper/10">
                <img
                  src={img.airFreight}
                  alt="Air freight pallets being loaded into a cargo aircraft at dusk"
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-md border border-paper/15 bg-ink/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] backdrop-blur">
                  <Plane className="h-3.5 w-3.5 text-signal" /> Stage 03 · Ship
                </div>
                <div className="absolute bottom-4 left-4 right-4 rounded-md border border-paper/15 bg-ink/80 p-3 backdrop-blur">
                  <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-paper/55">
                    <span>Origin</span>
                    <span className="text-signal">UK</span>
                  </div>
                  <div className="relative mt-2 h-1 rounded-full bg-paper/10">
                    <div className="absolute inset-y-0 left-0 w-3/5 rounded-full bg-signal" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ol className="relative lg:col-span-7">
            <span className="absolute bottom-6 left-[23px] top-6 w-px bg-paper/10" aria-hidden="true" />
            <span
              className="absolute left-[23px] top-6 h-[42%] w-px bg-signal"
              aria-hidden="true"
            />
            {STEPS.map((s, i) => (
              <li key={s.n} className="relative flex gap-6 pb-6 last:pb-0">
                <span
                  className={cn(
                    "relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-md border font-mono text-sm",
                    i < 2
                      ? "border-signal bg-signal text-ink"
                      : i === 2
                        ? "border-signal bg-ink text-signal"
                        : "border-paper/15 bg-ink text-paper/50",
                  )}
                >
                  {s.n}
                </span>
                <div className="flex-1 rounded-md border border-paper/10 bg-paper/[0.02] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-2xl font-semibold tracking-tight">{s.title}</h3>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em]",
                        i === 2
                          ? "bg-signal text-ink"
                          : "border border-paper/12 text-paper/50",
                      )}
                    >
                      Stage {i + 1} of 5
                    </span>
                  </div>
                  <p className="mt-3 max-w-lg leading-relaxed text-paper/60">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WHY MERCENTA — bento, light */}
      <section id="why-mercenta" className="bg-paper text-ink">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
          <Eyebrow index="04">Why Mercenta</Eyebrow>
          <h2 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
            Built for brands that want to be in the UK for the long term.
          </h2>
          <div className="mt-14 grid gap-4 md:grid-cols-6 lg:grid-rows-[auto_auto_auto]">
            <figure className="relative overflow-hidden rounded-md md:col-span-6 lg:col-span-3 lg:row-span-3">
              <HomeImage
                role="merc-7"
                ratio="4/3"
                className="h-full min-h-[320px] w-full object-cover"
              />
              <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 rounded-md bg-ink/85 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-paper">
                <ScanLine className="h-3.5 w-3.5 text-signal" /> Every carton accounted for
              </figcaption>
            </figure>
            {REASONS.map((r, i) => (
              <article
                key={r.title}
                className={cn(
                  "flex flex-col justify-between rounded-md border p-6 md:col-span-3",
                  i === 3
                    ? "border-signal bg-signal text-ink lg:col-span-3"
                    : i === 4
                      ? "border-ink bg-ink text-paper lg:col-span-3"
                      : "border-ink/10 lg:col-span-1",
                  i < 3 && "lg:col-span-1",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    /* §OWNER DECISION 2026-11-28 — see `Eyebrow` above. The first three cards have
                       NO background of their own, so their number sits on this section's LIGHT
                       fill (`bg-paper`) and the brand orange reaches only 2.87:1 there; the fourth
                       card is `bg-ink` (7.31:1, unchanged) and the third is `bg-signal`, which
                       needs dark ink. Only the light-surface step changes. */
                    i === 3 ? "text-ink/60" : i === 4 ? "text-signal" : "text-accent-700",
                  )}
                >
                  0{i + 1}
                </span>
                <div className="mt-8">
                  <h3 className="text-lg font-semibold leading-snug tracking-tight">{r.title}</h3>
                  <p
                    className={cn(
                      "mt-2 text-sm leading-relaxed",
                      i === 3 ? "text-ink/75" : i === 4 ? "text-paper/60" : "text-ink/60",
                    )}
                  >
                    {r.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHO WE WORK WITH */}
      <section id="who-we-work-with" className="border-b border-paper/10">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow index="05" dark>
                Who we work with
              </Eyebrow>
              <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
                International brands across ten UK categories.
              </h2>
            </div>
            <ul className="space-y-3 self-end lg:col-span-6 lg:col-start-7">
              {AUDIENCES.map((a) => (
                <li
                  key={a}
                  className="flex items-center justify-between border-b border-paper/10 pb-3 text-paper/75"
                >
                  {a}
                  <ArrowUpRight className="h-4 w-4 text-signal" />
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-paper/10 bg-paper/10 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((c, i) => (
              <div
                key={c.name}
                className="group flex aspect-[4/3] flex-col justify-between bg-ink p-5 transition-colors hover:bg-signal hover:text-ink"
              >
                <div className="flex items-center justify-between">
                  <c.icon className="h-5 w-5 text-signal group-hover:text-ink" />
                  <span className="font-mono text-[10px] text-paper/35 group-hover:text-ink/60">
                    CAT-{String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <span className="text-[15px] font-medium leading-tight">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
        {/*
          §STEP A — THE PARTNER MARKS STRIP (owner instruction, 2026-12-12).

          WHAT IT IS. A WHITE, FULL-WIDTH strip at the foot of the "Who we work with" section (05)
          carrying the two OFFICIAL Amazon marks — the Amazon Freight badge and the Amazon Vendor
          Central logo — reproduced from `PARTNER_MARKS`, the section's single data owner, so the
          strip cannot say anything that list does not. Every other item in this section (the
          audiences list and the ten category cards) is UNCHANGED: the strip is an addition below
          the existing content and the rest of the section's layout is untouched.

          WHY IT IS WHITE AND FULL WIDTH. The section sits on Design E's dark canvas; the owner asked
          for a white strip, full width of the section, so the two marks (both drawn for light
          backgrounds) appear on the fill they were designed for. It breaks OUT of the `max-w-7xl`
          column deliberately, which is what makes it full-bleed.

          NO CLAIM IS ADDED. The Freight badge already reads "we work with amazon freight", so it
          carries no caption; the words certified / partner / authorised are never added, and the
          credit limit and every commercial detail are never shown here.
          `scripts/validate-partner-marks.mjs` fails if a caption or a claim appears.
        */}
        <div data-testid="partner-marks" className="w-full bg-white">
          <ul className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-16 gap-y-8 px-6 py-10 md:py-12">
            {PARTNER_MARKS.map((mark) => (
              <li key={mark.id} className="flex items-center justify-center">
                {/* Never upscaled: `width`/`height` are the supplied file's OWN pixels, and the
                    display height stays far below them at every breakpoint. */}
                <img
                  src={mark.src}
                  alt={mark.alt}
                  width={mark.width}
                  height={mark.height}
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-auto max-w-[220px] object-contain md:h-14 md:max-w-[280px]"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="relative overflow-hidden bg-signal text-ink">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-ink/60">
            Commercial partnerships
          </p>
          <h2 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.02] tracking-[-0.035em] md:text-6xl lg:text-7xl">
            {content.finalCta.heading}
          </h2>
          <div className="relative mt-12 h-10 max-w-3xl" aria-hidden="true">
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dotted border-ink/40" />
            <span className="absolute top-1/2 flex -translate-y-1/2 animate-route-dot items-center justify-center">
              <span className="h-3.5 w-3.5 rounded-full bg-ink" />
            </span>
            <span className="absolute left-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-ink bg-signal" />
            <span className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-ink" />
          </div>
          <div className="mt-2 flex max-w-3xl justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-ink/70">
            <span>Your brand</span>
            <span>UK shelf</span>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-4">
            <button
              onClick={onOpenPortal}
              className="inline-flex items-center gap-2 rounded-md bg-ink px-7 py-4 font-semibold text-paper transition-opacity hover:opacity-90"
            >
              {content.finalCta.buttonLabel} <ArrowRight className="h-4 w-4" />
            </button>
            <span className="font-mono text-sm text-ink/70">
              For brands, commercial partners and investors.
            </span>
          </div>
        </div>
      </section>

      {/* §OWNER DECISION 2026-11-27 — DESIGN E'S OWN FOOTER BAND IS DELETED.
          MEASURED DEFECT THIS CLOSES. `Home.tsx` renders the canonical
          `<PublicFooter>` once, for every public page — and Design E carried its
          own `<footer>` as well, brought across with the Concept 3 HTML. The front
          page therefore rendered TWO footers: 34 lines of the concept's own columns,
          its own hardcoded "© 2026 Mercenta Partners Ltd", and "Privacy / Terms /
          Cookies" as plain text that is NOT a link (see the list items below — they
          were `<li>{x}</li>`, so a visitor who needs those pages found text that did
          nothing) — stacked on top of the real footer, which reads its columns from
          `positioning.ts`, publishes the company number, registered office,
          jurisdiction and contact, and whose legal links work.

          IT WAS ALREADY BREAKING THE PRODUCT'S OWN TESTS. With two `<footer>`
          elements on the homepage, `page.locator('footer')` resolves to two nodes and
          `e2e/public-chrome.spec.ts` failed in strict mode on two tests ("the homepage
          renders with no uncaught error and shows the footer"; "answering the notice
          STICKS across a reload, and the footer can re-open it"). The validator corpus
          does not run the e2e specs, so nothing had reported it since this design
          became the default.

          NOTHING UNIQUE IS LOST. The closing call to action above this point is
          Design E's own and stays. `scripts/validate-public-chrome.mjs` now fails if
          any public page renders more than one header or footer, so it cannot return.

          The band the owner liked is not lost either: the REAL footer is now black in
          both appearances (`--mr-band-*` in `src/config/themes.ts`), which is where
          that look belongs — one black band, with working links and the full company
          disclosure. */}

    </div>
  );
}
