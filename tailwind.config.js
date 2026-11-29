/**
 * §BRAND IDENTITY (2026-11-20) — LEGACY HUE SCALES REPOINTED TO THE APPROVED IDENTITY.
 *
 * THE DEFECT THIS CLOSES. Before this block, `emerald`, `blue`, `red`, `purple`,
 * `pink`, `cyan`, `sky`, `rose`, `indigo`, `green`, `teal`, `lime`, `fuchsia`,
 * `violet` and `yellow` were NOT declared here, so every one of them fell through
 * to Tailwind's DEFAULT palette — real green, blue, red, purple and pink pixels
 * that bypassed the theme entirely. Measured: 1,361 class sites across 115 files.
 *
 * THE FIX. Each scale now resolves to a canonical theme token, so those consumers
 * inherit the approved identity and stay theme-reactive. NO literal colour is
 * declared here — the values live in `src/config/themes.ts` (single source of
 * truth). Tints (50–200) are mixed from the same token so pale surfaces stay in
 * the brand; 300–950 are the solid token so text and icons stay legible.
 */
const brandHue = (token) => ({
  50: `color-mix(in srgb, ${token} 8%, transparent)`,
  100: `color-mix(in srgb, ${token} 14%, transparent)`,
  200: `color-mix(in srgb, ${token} 26%, transparent)`,
  300: token,
  400: token,
  500: token,
  600: token,
  700: token,
  800: token,
  900: token,
  950: token,
});

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      /**
       * §OPENSHIP BATCH 3 (2026-10-14) — THE UI TYPEFACE IS NOW PLUS JAKARTA SANS.
       *
       * The reference declares Gellix (Displaay), whose free version is
       * "Personal Use Only" — so it is NOT shipped (docs/OPENSHIP_REFERENCE_SPEC.md
       * §8.1/§8.2). Plus Jakarta Sans is the substitute: SIL Open Font License 1.1,
       * verified at source, variable weight, geometric-humanist like Gellix and with
       * a generous x-height, which matters because this is a dense operational UI
       * that runs at 11-14px.
       *
       * `plex` is kept as an alias name (many call sites use `font-plex`) but points
       * at the same family, so no component had to change: the typeface swap is ONE
       * value here plus the load in index.html.
       * The marketing serif face has been RETIRED by the OPENSHIP MAPPING (2026-10-15): the
       * display role is the ONE interface family, because the reference declares two faces and
       * no serif at all. The mono face stays IBM Plex Mono (the reference uses mono too).
       */
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        /* §OPENSHIP MAPPING (2026-10-15) — REPOINTED: the reference has TWO faces and NO serif
         (spec 8.1), so the display role is the ONE interface family. Every font-display site
         becomes the sans face; Fraunces and the unused Inter download are removed from
         index.html in the same change. */
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        plex: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        /* §PHASE 12 (2026-11-29, owner report) — ONE MONO FACE. This said IBM Plex Mono, but the face that
           actually renders is Geist Mono (`--font-mono` in `src/index.css` wins over this config), and the
           console declared a THIRD mono (JetBrains Mono) that was never downloaded at all. Three
           declarations, one rendered face. This now names the face that is downloaded and used. */
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      /**
       * §UI/UX Wave 3 — CANONICAL OPERATIONAL TYPE SCALE.
       *
       * The measured taste debt was 1,202 arbitrary sub-12px sizes
       * (`text-[8px]` 47 · `text-[9px]` 206 · `text-[10px]` 949) plus 644
       * `text-[11px]` occurrences. Those sizes bypassed the hierarchy
       * documented in docs/DESIGN_SYSTEM.md ("avoid text-[8px]/text-[10px]
       * micro-sizes"), which is why dense operational surfaces read as an
       * admin template rather than enterprise software: there was no NAMED
       * operational size to reach for, so every author invented one.
       *
       * This scale names them, so the hierarchy is enforceable:
       *
       *   ds-micro  11px  readable FLOOR — eyebrows, nav section labels, dense meta
       *   ds-label  12px  control labels, table headers, badges (= text-xs)
       *   ds-body   14px  body copy, table cells (= text-sm)
       *   ds-title  16px  section / card titles
       *   ds-page   20px  workspace page title (h1)
       *
       * §PHASE C4 (2026-10-13) — THE BODY STEP MOVED 13px → 14px, and the title
       * step 15px → 16px. Measured reason: the canonical body step was SMALLER
       * than the application's real body text. `text-sm` (Tailwind's own 14px)
       * is used 258 times across 75 files, while `text-ds-body` was consumed in
       * only 15 places in 5 files — so the design system declared a body size the
       * app did not use, and a "body" token that rendered two steps BELOW the
       * default read as a way to make text smaller, not as the body size. The
       * Owner approved 14px body (D-2, docs/PHASE_C_TO_G_PLAN_2026-10-13.md).
       * The title step moved with it: at 14px body a 15px title is a 1px step,
       * which is not a hierarchy. The floor (11px), the label step (12px) and
       * the page step (20px) are deliberately UNCHANGED — the instruction was a
       * readable body, not a uniformly larger interface.
       *
       * Line-heights are unchanged (body 1.45, title 1.35): this is a dense
       * professional tool, where 1.45 keeps operational rows scannable at the
       * new size rather than spending vertical space.
       *
       * Nothing below 11px may be introduced, and no arbitrary px size inside the
       * 11–20px range may bypass these names. `npm run validate:typography`
       * fails on a micro size, on a missing/mis-sized token, on a floor below
       * 11px, and on a document that states a stale token size.
       */
      fontSize: {
        'ds-micro': ['11px', { lineHeight: '1.3' }],
        'ds-label': ['12px', { lineHeight: '1.4' }],
        'ds-body': ['14px', { lineHeight: '1.45' }],
        'ds-title': ['16px', { lineHeight: '1.35' }],
        'ds-page': ['20px', { lineHeight: '1.25' }],
      },
      colors: {
        /**
         * §UI/UX Wave 1 — the ENTIRE palette is routed through the canonical
         * theme CSS variables (src/config/themes.ts → ThemeContext). No page
         * may define its own theme colour. `white`/`black` stay literal so
         * the many `*-white/[.x]` hairline classes keep compiling; light
         * themes remap the text/hairline classes in src/index.css.
         */
        white: '#FFFFFF',
        black: '#000000',
        ink: {
          DEFAULT: 'var(--mr-surface)',
          950: 'var(--mr-bg-deep)',
          900: 'var(--mr-surface)',
          850: 'var(--mr-surface-raised)',
          800: 'var(--mr-surface-overlay)',
          700: 'var(--mr-surface-hover)',
          600: 'var(--mr-surface-hover)',
          500: 'var(--mr-surface-hover)',
          2: 'var(--mr-surface-raised)',
        },
        brass: {
          DEFAULT: 'var(--mr-accent)',
          300: 'var(--mr-accent-300)',
          400: 'var(--mr-accent-400)',
          500: 'var(--mr-accent)',
          600: 'var(--mr-accent-600)',
          700: 'var(--mr-accent-700)',
        },
        /**
         * §BATCH 5 (2026-11-21) — THE CANONICAL ACCENT NAME.
         *
         * WHY. The token has always been `--mr-accent` (`src/config/themes.ts`),
         * but the only CLASS family that reached it was `brass` — the legacy alias
         * the migration programme classifies as the INK family. So every accent
         * use counted as un-migrated legacy even though its value was correct, and
         * there was no canonical name to migrate TO.
         *
         * This block is that name, declared as an EXACT MIRROR of `brass` — same
         * token, same ramp — so migrating a class from `brass` to `accent` is a
         * pure RENAME that moves no pixel. It is additive: `brass` stays declared
         * (Batches 6–7 finish the rename), and nothing that resolves today stops
         * resolving.
         *
         * The alpha steps (`bg-accent/15`, `border-accent/20`, …) are emitted by
         * `scripts/gen-theme-alpha-shims.mjs`, which carries the matching targets.
         */
        accent: {
          DEFAULT: 'var(--mr-accent)',
          300: 'var(--mr-accent-300)',
          400: 'var(--mr-accent-400)',
          500: 'var(--mr-accent)',
          600: 'var(--mr-accent-600)',
          700: 'var(--mr-accent-700)',
        },
        zinc: {
          100: 'var(--mr-text-200)',
          200: 'var(--mr-text-200)',
          300: 'var(--mr-text-active)',
          400: 'var(--mr-text-muted)',
          500: 'var(--mr-text-muted)',
          600: 'var(--mr-text-faint)',
          /* §BRAND IDENTITY — steps 700/800/900 were NOT declared, so 47 sites
             fell through to Tailwind's default zinc (a real grey that bypassed
             the theme). Declared now so every zinc step is theme-reactive. */
          700: 'var(--mr-hairline)',
          800: 'var(--mr-surface-overlay)',
          900: 'var(--mr-surface-raised)',
        },
        /* §BRAND IDENTITY — was a non-brand red-brown (#B5493A). Now the critical
           token, so "unsafe wording" warnings stay inside the approved palette. */
        stamp: 'var(--mr-state-critical)',
        parchment: 'var(--mr-text-soft)',
        steel: 'var(--mr-text-muted)',
        /* §BRAND IDENTITY — shadcn-style semantic keys used by the Header,
           Sidebar and a few panels. They were never declared, so those classes
           either dropped or fell through to Tailwind's defaults. Declared here
           so they inherit the approved identity and stay theme-reactive. */
        brand: brandHue('var(--mr-accent)'),
        popover: 'var(--mr-surface-overlay)',
        card: 'var(--mr-surface-raised)',
        border: 'var(--mr-hairline)',
        background: 'var(--mr-bg)',
        foreground: 'var(--mr-text-strong)',
        muted: 'var(--mr-text-muted)',
        /**
         * §BRAND REDESIGN (2026-11-21) — THE MISSING TEXT-LADDER STEPS, AND THE
         * DEFECT THIS FIXES.
         *
         * The legacy-styling migration (OpenShip Batch 10) repointed 1,663 literal
         * `white`/`black` sites onto the theme's text ladder and named the target
         * `text-strong`. The name was NEVER DECLARED here, so Tailwind emitted no
         * rule for it: `text-strong` was a DEAD CLASS in **97 files**, and the text
         * fell back to whatever it inherited. The tokens are genuinely different
         * (`--mr-text` is #E8E8E8 / #333333; `--mr-text-strong` is #FFFFFF /
         * #000000), so "strong" text was measurably NOT strong on either
         * appearance — the same defect shape as the invisible footer logo.
         *
         * Measured before the fix (rule 10 §5 — a check that finds nothing is a
         * FAILURE): `resolveConfig(...).theme.colors.strong` === `undefined`, and
         * the built stylesheet contained no `.text-strong` rule while containing
         * `.text-[var(--mr-text-strong)]`.
         *
         * Declared here as the WHOLE ladder the tokens already define, so no
         * sibling step can be missed the same way. `scripts/validate-theme-classes-
         * resolve.mjs` now FAILS if any theme-ladder class the code uses cannot be
         * resolved by the config.
         */
        strong: 'var(--mr-text-strong)',
        faint: 'var(--mr-text-faint)',
        soft: 'var(--mr-text-soft)',
        active: 'var(--mr-text-active)',
        canvas: 'var(--mr-bg)',
        /* NOTE: `amber` is declared ONCE, in the brand-hue block below — its
           `accent` sub-key is merged there. A second `amber:` key here would be
           silently overwritten by that block (later key wins in an object
           literal), which is how `amber-accent` would stop resolving. */
        crimson: {
          accent: 'var(--mr-state-critical)',
        },
        /** §Phase 5 §UI/UX — semantic state colours (maps 1:1 to themes). */
        state: {
          success: 'var(--mr-state-success)',
          warning: 'var(--mr-state-warning)',
          danger: 'var(--mr-state-critical)',
          info: 'var(--mr-state-info)',
          muted: 'var(--mr-state-muted)',
        },
        /** §Phase 5 §UI/UX — surface elevation scale (theme-driven). */
        surface: {
          DEFAULT: 'var(--mr-surface)',
          raised: 'var(--mr-surface-raised)',
          overlay: 'var(--mr-surface-overlay)',
          hover: 'var(--mr-surface-hover)',
          /* §BRAND REDESIGN (2026-11-21) — `--mr-surface-tint` has existed as a
             token since §UI/UX Wave 1, but this key was never declared, so
             `bg-surface-tint` was a DEAD CLASS in 3 files (TourEngine,
             OnboardingWizard, ui.tsx) — including the tour's own panel fill. */
          tint: 'var(--mr-surface-tint)',
        },
        /**
         * §PHASE 4 (2026-11-28) — the tokens the owner's class-migration map requires and
         * that did not exist. Adding them is what makes the map executable: a mapping that
         * targets a missing token produces a DEAD CLASS (no CSS), which is exactly the class
         * of bug `validate-next-console-tokens` C1/B3 exists to catch.
         *
         * Values are the owner's, declared here once:
         *   'tint-strong'  #e2e2df                     — the darker tint step
         *   'scrim-30'     rgba(0,0,0,0.30)            — the overlay scrim
         *   secondary      → existing --mr-text-muted   (an alias, not a new value)
         *   quiet          → existing --mr-text-soft    (an alias, not a new value)
         *   'on-dark'      #ffffff                      — text on a dark fill
         *   'accent-tint'  → existing --mr-accent-tint  (an alias, not a new value)
         *
         * `divide-hairline-06` needs nothing added: the `hairline` scale already declares
         * the `06` step, so that class was valid before this change.
         */
        'tint-strong': '#e2e2df',
        'scrim-30': 'rgba(0, 0, 0, 0.30)',
        secondary: 'var(--mr-text-muted)',
        quiet: 'var(--mr-text-soft)',
        'on-dark': '#ffffff',
        'accent-tint': 'var(--mr-accent-tint)',
        /**
         * §OPENSHIP BATCH 4 (2026-10-15) — the FLOATING-SURFACE hover tint.
         *
         * A row on a floating surface (a dropdown menu item) must show a hover that
         * is visible on ANY fill — the reference uses a tint of the foreground
         * colour (`hover:bg-foreground/[0.06]`, spec §7.6). The legacy
         * `hover:bg-white/[0.04]` remaps to `--mr-surface-tint`, which is a
         * near-WHITE value on the light shells, so the hover was invisible exactly
         * where the new translucent menus are lightest. ONE named role, one owner
         * (`src/config/themes.ts` → `--mr-hover-tint`), consumed as `bg-tint`.
         */
        tint: {
          DEFAULT: 'var(--mr-hover-tint)',
        },
        /** §OPENSHIP BATCH 10 — hairline border tokens (exact 0.06 and 0.08 opacity steps). */
        hairline: {
          DEFAULT: 'var(--mr-hairline)',
          '06': 'var(--mr-hairline-06)',
          strong: 'var(--mr-hairline-strong)',
        },
        /**
         * §UI/UX Wave 2 — the SATURATED feature palette. Hue → domain mapping is
         * canonical (src/config/themes.ts doc header): indigo=orders ·
         * cyan=intelligence · green=finance · amber=compliance · orange=logistics
         * · pink=communications · violet=catalogue · red=risk. These are SOLID,
         * confident fills; pair them with `text-on-palette` (never assume white).
         */
        palette: {
          indigo: 'var(--mr-palette-indigo)',
          cyan: 'var(--mr-palette-cyan)',
          green: 'var(--mr-palette-green)',
          amber: 'var(--mr-palette-amber)',
          orange: 'var(--mr-palette-orange)',
          pink: 'var(--mr-palette-pink)',
          violet: 'var(--mr-palette-violet)',
          red: 'var(--mr-palette-red)',
        },
        /* §BRAND IDENTITY — the legacy hue NAMES are kept so 1,361 existing call
           sites keep compiling, but every step now resolves to a canonical theme
           token. Success-family hues → the success token; info-family → the info
           token; danger-family → the critical token; accent-family → the brand
           accent; decorative-family → the muted token. See `brandHue` above. */
        emerald: brandHue('var(--mr-state-success)'),
        green: brandHue('var(--mr-state-success)'),
        teal: brandHue('var(--mr-state-success)'),
        lime: brandHue('var(--mr-state-success)'),
        blue: brandHue('var(--mr-state-info)'),
        sky: brandHue('var(--mr-state-info)'),
        cyan: brandHue('var(--mr-state-info)'),
        indigo: brandHue('var(--mr-state-info)'),
        red: brandHue('var(--mr-state-critical)'),
        rose: brandHue('var(--mr-state-critical)'),
        orange: brandHue('var(--mr-accent)'),
        /* `accent` is merged in so the historical `amber-accent` utility keeps
           resolving alongside the full brand-hue scale. */
        amber: { ...brandHue('var(--mr-accent)'), accent: 'var(--mr-state-warning)' },
        yellow: brandHue('var(--mr-accent)'),
        purple: brandHue('var(--mr-state-muted)'),
        violet: brandHue('var(--mr-state-muted)'),
        fuchsia: brandHue('var(--mr-state-muted)'),
        pink: brandHue('var(--mr-state-muted)'),
        /** §UI/UX Wave 2 — canonical text/icon colour ON a solid palette fill. */
        on: {
          palette: 'var(--mr-on-palette)',
          /** §OPENSHIP BATCH 10 — text colour ON saturated fills (bg-state-danger, bg-crimson-accent, etc.). */
          fill: 'var(--mr-on-fill)',
          /* §BRAND IDENTITY — text/icon colour ON the brand accent fill. `on-fill`
             was being borrowed for this, but `--mr-on-accent` is the token that
             actually pairs with `bg-brass-500`/`bg-accent` (black in BOTH
             appearances: white on #FF6A00 measures only 2.34:1). */
          accent: 'var(--mr-on-accent)',
        },
        /** §UI/UX Wave 2 — per-domain identity colours (icons, nav, tints). */
        feature: {
          intel: 'var(--mr-feature-intel)',
          orders: 'var(--mr-feature-orders)',
          finance: 'var(--mr-feature-finance)',
          compliance: 'var(--mr-feature-compliance)',
          ops: 'var(--mr-feature-ops)',
        },
      },
      /**
       * §PHASE C4 (2026-10-13) — THE ONE RADIUS SCALE (inline · control · container · pill).
       *
       * WHY THIS BLOCK WAS REPOINTED
       * ----------------------------
       * The scale declared FOUR named steps and the product rendered FIVE unnamed
       * ones. Measured in `src/` before this change:
       *
       *     rounded-lg    387   (8px,  unnamed)   |  rounded-ds-md   41  (10px)
       *     rounded-md     97   (6px,  unnamed)   |  rounded-ds-lg   26  (14px)
       *     rounded       85    (4px,  unnamed)   |  rounded-ds-sm   22  (6px)
       *     rounded-xl     58   (12px, unnamed)   |  rounded-2xl      4  (16px)
       *     rounded-full   76   (pill, Tailwind's own step)
       *
       * So 630 class sites had no place in the named scale, and the two steps that
       * DID carry names (10px, 14px) were rendered almost nowhere. That is the same
       * defect class the type scale had: a design system declaring values the
       * product does not use, which is how every author invents their own.
       *
       * WHAT CHANGED — and what deliberately did NOT
       * -------------------------------------------
       * REPOINTED — the two moving steps are `ds-md` (10px → 8px) and `ds-lg` (14px → 12px).
       * They moved ONTO the geometry the application already renders for its
       * dominant controls (`rounded-lg` = 8px, 387 sites) and containers
       * (`rounded-xl` = 12px, 58 sites), which is what makes the migration a
       * RENAME rather than a redesign: binding `rounded-lg` → `ds-md` and
       * `rounded-xl` → `ds-lg` moves no pixels for 542 sites. Measured cost of the
       * repoint: 41 + 26 occurrences move by 2px each, in 20 shell/shared files.
       * `ds-sm` and `ds-pill` were left alone by §PHASE C4 — §REPOINTED 2026-10-14, when
       * §OPENSHIP BATCH 3 moved all three named steps onto the reference's radii.
       *
       * The DENSE, professional tool rule: 4px (bare `rounded`) is folded into
       * 6px, because a 2px difference between two small steps is not a step — it
       * is noise, and it was being used inconsistently on chips and `<code>`.
       *
       * Two values are deliberately OUTSIDE this ramp, each with a stated reason:
       *   · `rounded-2xl` (16px) — permitted ONLY on LARGE MARKETING / hero blocks
       *     (`src/components/marketing/**`), the same way the type scale permits
       *     Tailwind's larger sizes above the 20px page step.
       *   · `rounded-full` — Tailwind's own step and the SAME VALUE as `ds-pill`
       *     (9999px), so it is an accepted alias for the pill role, not a
       *     second scale.
       *
       * This block is the SINGLE OWNER of the radii. `npm run validate:radius`
       * (`scripts/validate-radius-elevation-scale.mjs`) READS THIS BLOCK, then
       * fails if an unnamed radius or an unnamed shadow reappears anywhere in
       * `src/`, if `rounded-2xl` escapes the marketing folder, or if a live
       * describer of the scale states a value this block does not declare.
       * The migration onto it is mechanical and idempotent:
       * `npm run migrate:radius` (re-running is a no-op).
       */
      /* §OPENSHIP BATCH 3 (2026-10-14) — THE RAMP NOW CARRIES THE REFERENCE'S RADII.
       *
       * SUPERSEDES the geometry stated in the §PHASE C4 note above (6 / 8 / 12).
       * OpenShip's MEASURED radii (docs/OPENSHIP_REFERENCE_SPEC.md §2.2) are
       * container 16px · control 12px · small control 8px, so the three named
       * steps move onto exactly those: ds-sm 6 → 8, ds-md 8 → 12, ds-lg 12 → 16.
       *
       * This is a REAL 4px change on every control and container — the reference's
       * own "radius +4px" rows in §12 — and NOT a rename like §PHASE C4 was, which
       * moved the NAMES onto geometry the app already drew. It is stated plainly
       * here because the two changes look alike and are not: same block, opposite
       * direction. `ds-pill` is unchanged, and no class name changes, so the
       * migration script (`npm run migrate:radius`) needs no update: it maps class
       * NAMES, not values.
       */
      /*
       * §OPENSHIP BATCH 5 (2026-10-15) — THE RAMP IS DECLARED FLAT, BECAUSE THE
       * NESTED FORM EMITTED **NOTHING**. This block used to read
       *
       *     borderRadius: { ds: { sm: '8px', md: '12px', lg: '16px', pill: … } }
       *
       * and Tailwind 3.4 SILENTLY DROPS a nested scale object: `matchUtilities`
       * coerces the entry's value to a string, the declaration is invalid, and no
       * `rounded-ds-*` rule is emitted at all. MEASURED this session, in the built
       * stylesheet: `rounded-ds-sm` 195 sites · `rounded-ds-md` 431 · `rounded-ds-lg`
       * 88 — **714 class sites with NO border-radius**, since §PHASE C4 and through
       * BATCH 3. The classes were in the DOM the whole time, which is why nothing
       * noticed: every check read THIS BLOCK, and none read the generated CSS.
       *
       * The one-line cause, reproduced in isolation (a minimal config with the same
       * nested shape and a raw class list): the compiled output contained no
       * `rounded-ds-*` rule, while the SAME config with flat `'ds-*'` keys emitted
       * `border-radius: 16px` etc.
       *
       * The keys are therefore FLAT (`'ds-sm'` … `'ds-pill'`), which is the shape
       * Tailwind's own `rounded-${key}` generator consumes; the class names the app
       * already uses are unchanged (`rounded-ds-sm|md|lg|pill`), so no call site and
       * no migration mapping changes. `scripts/validate-radius-elevation-scale.mjs`
       * no longer trusts the shape: it COMPILES this config and fails if the three
       * used steps do not really emit their declared value.
       */
      borderRadius: {
        'ds-sm': '8px',      // small controls — in-row chips, tags, kbd/<code>, thumbnails, micro icon buttons
        'ds-md': '12px',     // controls — buttons, inputs, selects, textareas, tabs, nav items
        'ds-lg': '16px',     // containers — cards, panels, modals, popovers, dropdowns, tables
        'ds-pill': '9999px', // pills · avatars · dots · status badges (`rounded-full` is the same value)
      },
      /**
       * §PHASE C4 (2026-10-13) — THE ELEVATION SCALE, and ONE REMOVAL.
       *
       * Four roles, each a THEME-DRIVEN token (`--mr-shadow-*` in
       * `src/config/themes.ts`, so a light theme gets a soft grey lift and a dark
       * theme a deeper one):
       *   `ds-none`    no lift        — a control that must sit flat (link button)
       *   `ds-subtle`  resting        — cards, panels, active segmented pills
       *   `ds-raised`  interactive    — a primary control, a hover lift
       *   `ds-overlay` floating       — modals, popovers, dropdowns, floating cards
       *
       * REMOVED: `ds-focus` and `ds-focus-danger` (they were
       * `0 0 0 2px var(--mr-focus)` / `0 0 0 2px rgba(229,83,63,0.5)`). Both were
       * declared here and consumed NOWHERE in `src/`, while the focus mechanism the
       * product actually uses is the canonical `:focus-visible` OUTLINE in
       * `src/index.css`, which every interactive element receives. A
       * declared-but-unconsumed token is the exact defect this scale exists to end
       * (the same reason the type scale has a "declared but never consumed" check),
       * so it was removed rather than kept "for later".
       * `npm run validate:radius-elevation` carries the ABSENCE GUARD: a focus
       * shadow token that is declared WITHOUT a consumer fails the gate.
       */
      boxShadow: {
        'ds-none': 'none',
        'ds-subtle': 'var(--mr-shadow-subtle)',
        'ds-raised': 'var(--mr-shadow-raised)',
        'ds-overlay': 'var(--mr-shadow-overlay)',
      },
      transitionProperty: {
        ds: 'background-color, border-color, color, box-shadow, opacity, transform',
      },
      /** §UI/UX Wave 2 — one motion language, driven by the canonical tokens. */
      transitionDuration: {
        'ds-fast': 'var(--mr-motion-fast)',
        ds: 'var(--mr-motion-base)',
        'ds-slow': 'var(--mr-motion-slow)',
      },
      transitionTimingFunction: {
        'ds-standard': 'var(--mr-ease-standard)',
        'ds-emphasized': 'var(--mr-ease-emphasized)',
      },
      /** §UI/UX Wave 2 — controlled density scale for operational rows. */
      height: {
        'row-compact': 'var(--mr-density-row)',
      },
      spacing: {
        'density-gap': 'var(--mr-density-gap)',
        'density-pad': 'var(--mr-density-pad)',
      },
    },
  },
  plugins: [],
};
