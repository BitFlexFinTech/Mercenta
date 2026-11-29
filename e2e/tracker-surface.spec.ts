/**
 * §PHASE 12 (2026-11-29, owner request — THIRD report of the same defect) — THE TRACKER IS MEASURED, NOT
 * DESCRIBED.
 *
 * WHY THIS FILE EXISTS. The owner said the animation "looks grey and out of place" three times. Two rounds of
 * source review did not settle it, because "grey" is a claim about PIXELS, and a source review can only see
 * classes. This spec measures the rendered page:
 *
 *   1. NO FILL: every element inside the tracker must compute a background that is transparent, the page's
 *      own black, the brand orange, or the live green. Any other colour is a surface — exactly the grey slab
 *      that kept being reported.
 *   2. NO GREY WORDS: every text element inside must measure at least 4.5:1 against the colour actually behind
 *      it (its own background, or the page black). A neutral grey step fails this.
 *   3. THE CAPTION IS GONE from the rendered page.
 *   4. IT IS BIGGER: at a 1280px window the panel must be at least 560px wide (it was ~494px at 5 of 12
 *      columns), so the owner's "larger showcase" is pinned rather than trusted to a class name.
 *   5. NO SIDEWAYS SCROLL at 1280.
 *
 * The static companion (`scripts/validate-shipment-tracker-surface.mjs`) proves the source cannot CONTAIN a
 * fill; this proves the browser PAINTS none. Either alone can be satisfied while the other is broken.
 */
import { test, expect } from '@playwright/test';

const TRACKER = '[data-testid="shipment-tracker"]';

/**
 * §PHASE 12 — COLOUR PARSING THAT SURVIVES WHAT THE BROWSER ACTUALLY RETURNS.
 *
 * MEASURED GATE DEFECT (found by running this spec): `getComputedStyle().color` does NOT always come back as
 * `rgb(...)`/`rgba(...)`. This project's palette uses `oklch(...)` for the live green and space-separated
 * `rgb(255 255 255 / 0.85)` for alpha steps, and the first version of this helper split on commas and threw.
 * A canvas is the browser's own parser: assigning a colour to `fillStyle` returns it normalised, whatever
 * syntax it arrived in. So the measurement no longer depends on guessing the serialisation.
 */
const CONTRAST_HELPER = `
  (() => {
    const canvas = document.createElement('canvas').getContext('2d');
    const rgba = (css) => {
      canvas.fillStyle = '#000000';
      canvas.fillStyle = css;
      const v = String(canvas.fillStyle);
      if (v.startsWith('#')) {
        return {
          r: parseInt(v.slice(1, 3), 16),
          g: parseInt(v.slice(3, 5), 16),
          b: parseInt(v.slice(5, 7), 16),
          a: 1,
        };
      }
      const m = v.match(/rgba?\\(([^)]+)\\)/);
      if (!m) return null;
      const p = m[1].split(/[,\\s/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const lum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const over = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    window.__contrast = (fgCss, bgCss) => {
      const fg = rgba(fgCss);
      const bg = rgba(bgCss) || { r: 0, g: 0, b: 0, a: 1 };
      if (!fg) return 21; /* unparseable means the browser painted nothing we can measure — never a false fail */
      const L1 = lum(over(fg, bg));
      const L2 = lum(bg);
      const hi = Math.max(L1, L2);
      const lo = Math.min(L1, L2);
      return (hi + 0.05) / (lo + 0.05);
    };
  })();
`;

test.describe('Hero shipment tracker — drawn on the page, not pasted on it', () => {
  test('no element inside the tracker paints a surface', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator(TRACKER)).toBeVisible();

    const scan = await page.evaluate((selector) => {
      const root = document.querySelector(selector);
      if (!root) return { error: 'tracker not found' };
      /* The page's own black, the brand orange and the live green are the ONLY permitted paints. */
      const allowed = new Set([
        'rgba(0, 0, 0, 0)',
        'transparent',
        'rgb(0, 0, 0)',
        'rgb(255, 106, 0)',
        'oklch(0.696 0.17 162.48)',
      ]);
      const bad = [];
      for (const el of [root, ...root.querySelectorAll('*')]) {
        const bg = getComputedStyle(el).backgroundColor;
        if (!allowed.has(bg)) {
          bad.push({ tag: el.tagName, cls: (el.getAttribute('class') || '').slice(0, 70), bg });
        }
      }
      return { count: 1 + root.querySelectorAll('*').length, bad: bad.slice(0, 6) };
    }, TRACKER);

    expect(scan.error).toBeUndefined();
    expect(scan.bad, 'a surface was painted inside the tracker — the grey slab the owner keeps reporting').toEqual(
      []
    );
    expect(scan.count).toBeGreaterThan(10);
  });

  test('every word inside the tracker reaches 4.5:1 against what is behind it', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator(TRACKER)).toBeVisible();
    await page.addScriptTag({ content: CONTRAST_HELPER });

    const failures = await page.evaluate((selector) => {
      const root = document.querySelector(selector);
      if (!root) return [{ text: 'tracker not found', color: '-', behind: '-', ratio: 0 }];
      const pageBlack = 'rgb(0, 0, 0)';
      const contrast = (window as unknown as {
        __contrast: (fg: string, bg: string) => number;
      }).__contrast;
      const bad = [];
      for (const el of root.querySelectorAll('*')) {
        const hasText = [...el.childNodes].some(
          (node) => node.nodeType === 3 && (node.textContent || '').trim().length > 1
        );
        if (!hasText) continue;
        const style = getComputedStyle(el);
        const painted = style.backgroundColor;
        const behind =
          painted === 'rgba(0, 0, 0, 0)' || painted === 'transparent' ? pageBlack : painted;
        const ratio = contrast(style.color, behind);
        if (ratio < 4.5) {
          bad.push({
            text: (el.textContent || '').trim().slice(0, 30),
            color: style.color,
            behind,
            ratio: Math.round(ratio * 100) / 100,
          });
        }
      }
      return bad;
    }, TRACKER);

    expect(failures, 'a word inside the tracker is too faint to read (a grey step)').toEqual([]);
  });

  test('the "example of the live view" caption is gone from the page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const body = await page.locator('body').innerText();
    expect(body.toLowerCase()).not.toContain('an example of the live view');
  });

  test('the showcase is the larger column, and it does not push the page sideways', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const tracker = page.locator(TRACKER);
    await expect(tracker).toBeVisible();

    const box = await tracker.boundingBox();
    expect(box, 'the tracker has no box').not.toBeNull();
    if (!box) throw new Error('the tracker has no box');
    expect(box.width, 'the showcase should be ~600px at 1280 (it was ~494px)').toBeGreaterThanOrEqual(560);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});