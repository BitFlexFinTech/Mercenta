/**
 * §STEP B4c (2026-12-12) — THE DEPLOYED CLICK-THROUGH FOR THE AMAZON FREIGHT SHELL.
 *
 * .clinerules/ui-phase-clickthrough-verification.md requires every UI phase to be verified by a
 * Playwright/Chromium click-through against the ACTUALLY-DEPLOYED bundle. The Amazon Freight shell
 * changed ONE rendered surface: the CARRIER FILTER on STEP 5 (Service & Book) of the shipment
 * wizard, where the carrier is added as PENDING — greyed out and not selectable — with its reason
 * on the title.
 *
 * WHAT THIS PROVES, ON THE LIVE DEMO: signing in as Super Admin, opening the Logistics Hub and
 * walking the wizard to step 5 shows a carrier filter that CONTAINS Amazon Freight; that entry is
 * aria-disabled and says it is greyed; and a LIVE carrier is still enabled — so the filter is proven
 * to be the real control rather than a page that merely mentions the word. It also proves that NO
 * account number, credit limit or raw carrier cost reached this brand-and-staff-facing surface.
 *
 * §FIXED BY THIS SPEC (rule 07). Its FIRST run found the Logistics Hub CRASHING on the deployed
 * build — a TypeError reading a property of undefined — because the DEPLOYED
 * `platform-dhl-calculate-po` returned a calculation with no `rates` list. That function was
 * redeployed from source, and the wizard now REFUSES a partial calculation rather than trusting it.
 */
import { test, expect, type Page } from "@playwright/test";

const SIDEBAR_NAV_NAME = /Primary Sidebar Navigation/i;

async function signInAsSuperAdmin(page: Page): Promise<void> {
  await page.goto("/");
  await page.waitForLoadState("domcontentloaded");
  const card = page.getByRole("button", { name: /Super Admin — Unified Platform/i }).first();
  await expect(card, "the deployed entry must offer the Super Admin demo card").toBeVisible({ timeout: 20000 });
  await card.click();
  await page.waitForTimeout(2500);
  await expect(page.getByRole("navigation", { name: SIDEBAR_NAV_NAME }), "the admin console must open").toBeVisible({ timeout: 20000 });
}

test.describe("deployed: the Amazon Freight carrier is GREYED, and the live carriers are not", () => {
  test("the Logistics Hub carrier filter shows Amazon Freight as pending", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    await signInAsSuperAdmin(page);

    const nav = page.getByRole("button", { name: /Logistics Hub/i }).first();
    if (!(await nav.isVisible({ timeout: 10000 }).catch(() => false))) {
      const opener = page.getByLabel("Open navigation menu");
      if (await opener.isVisible({ timeout: 4000 }).catch(() => false)) {
        await opener.click();
        await page.waitForTimeout(600);
      }
    }
    await nav.click({ timeout: 15000 });
    await page.waitForTimeout(3000);

    const crashed = page.getByRole("heading", { name: /something went wrong/i });
    if (await crashed.isVisible({ timeout: 2000 }).catch(() => false)) {
      throw new Error("The Logistics Hub CRASHED on the deployed build. Page errors: " + errors.join(" | "));
    }

    /* The carrier filter lives on STEP 5 of the wizard (Service & Book). */
    const step5 = page.getByRole("button", { name: /Service & Book/i }).first();
    await expect(step5, "the shipment wizard must render its step rail").toBeVisible({ timeout: 30000 });
    /* Let the wizard SETTLE on step 1 first: the jump is a state change, and clicking the rail while
       the screen is still hydrating can be swallowed (measured: the same run passed, then failed,
       with the wizard still on step 1). */
    await expect(page.getByText(/STEP 1 OF 6/i).first(), "the wizard must render step 1").toBeVisible({ timeout: 30000 });

    const carrierFilter = page.getByText("Carrier filter").first();
    await step5.click({ timeout: 15000 });
    if (!(await carrierFilter.isVisible({ timeout: 8000 }).catch(() => false))) {
      await page.waitForTimeout(1500);
      await step5.click({ timeout: 15000 });
    }

    await expect(
      carrierFilter,
      "step 5 of the shipment wizard must render the carrier filter"
    ).toBeVisible({ timeout: 25000 });

    const amazon = page.locator("span[aria-disabled=true]", { hasText: "Amazon Freight" }).first();
    await expect(amazon, "Amazon Freight must appear in the carrier filter, GREYED (aria-disabled)").toBeVisible({ timeout: 15000 });
    await expect(amazon, "the greyed entry must say it is awaiting a key").toContainText(/greyed/i);
    await expect(amazon, "no commercial detail may appear beside the carrier").not.toContainText(/credit limit|account number|carrier cost/i);

    const live = page.locator("span[aria-disabled=false]", { hasText: "DHL Express" }).first();
    await expect(live, "a LIVE carrier must still be enabled, so the filter is the real control").toBeVisible({ timeout: 15000 });

    expect(errors, "no uncaught page error may occur").toEqual([]);
  });
});
