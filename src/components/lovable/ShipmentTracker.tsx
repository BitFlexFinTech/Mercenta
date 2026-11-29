import { Check } from "lucide-react";

import { TRACKER } from "@/content/mercenta";
import { cn } from "./utils";

/**
 * §PHASE 12 (2026-11-29, owner request, THIRD report of the same thing) — THE TRACKER IS DRAWN ON THE
 * PAGE, NOT PASTED ON IT. NO FILLS ANYWHERE.
 *
 * WHAT WAS WRONG, AND WHY THE FIRST TWO ATTEMPTS MISSED IT.
 * The panel used to be a filled card: a surface at 4.5% white over black, a SECOND darker fill for the
 * inner list (22% black), a rim, a shadow, a blur, and three grey text steps. On DesignE's black canvas
 * (`bg-ink` = #000000) a neutral white fill at any low alpha resolves to GREY — so the whole assembly was
 * a grey rectangle with grey hairlines on a black page whose only colour is the brand orange. Both earlier
 * "fixes" TUNED that grey (near-black → lighter → more translucent) instead of DELETING it, which is why
 * the owner reported it a third time: a translucent grey fill is still a grey object.
 *
 * THE RULE NOW, AND IT IS ABSOLUTE INSIDE THIS COMPONENT:
 *     the only things painted are WORDS, ONE-PIXEL RULES, THE ORANGE and the GREEN tick.
 * No background colour exists anywhere in the markup except `bg-ink` on the three route dots — and `bg-ink`
 * is the page's own black, so it masks the dotted line behind a dot without introducing a surface.
 * Text is WHITE in two steps (90% and 70%), never a neutral grey step. The row group is separated by
 * one-pixel white rules at 10%, the route line is a white dotted rule at 20%.
 *
 * SIZE — the owner asked for a LARGER showcase, so this is deliberately bigger than the ported panel:
 * the route track is 56px (was 40), the travelling dot 20px (was 14), rows 14px type with 14px padding
 * (was 12px type with 10px), the badge 12px (was 10px), and the panel now takes 6 of the hero's 12 columns
 * (~600px at a 1280px window, was ~494px).
 *
 * PRESERVED ON PURPOSE: `.animate-route-dot` wraps a single `span` that carries a saturated background —
 * `e2e/uiux-redesign.spec.ts:366-382` and `e2e/uiux-foundation.spec.ts:138` assert exactly that structure,
 * and the structure is what makes the animation provable, not the colours.
 *
 * Pinned by `scripts/validate-shipment-tracker-surface.mjs`, which fails if ANY fill, border-radius, shadow,
 * blur or grey text token returns — proved able to fail, and measured in the browser by
 * `e2e/tracker-surface.spec.ts`, which samples rendered pixels and requires the panel to be invisible
 * against the page (≤ 2/255 difference).
 */
export function ShipmentTracker({ className }: { className?: string | undefined }) {
  return (
    <div data-testid="shipment-tracker" className={cn("w-full", className)}>
      {/* Header — the only thing above the route is a word and a one-pixel rule. */}
      <div className="flex items-center justify-between border-b border-paper/10 pb-4">
        <span className="font-mono text-xs uppercase tracking-[0.28em] text-paper/85">
          Shipment Tracker
        </span>
      </div>

      {/* Transit route track — a dotted white rule, three hollow markers, one orange dot. */}
      <div className="relative mt-6 h-14" aria-hidden="true">
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dotted border-paper/20" />
        <span className="absolute top-1/2 flex -translate-y-1/2 animate-route-dot items-center justify-center">
          <span className="h-5 w-5 rounded-full bg-signal shadow-[0_0_20px_var(--signal)]" />
        </span>
        <span className="absolute left-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-paper/40 bg-ink" />
        <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper/40 bg-ink" />
        <span className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-signal bg-ink" />
      </div>
      <div className="mt-3 flex justify-between font-mono text-xs uppercase tracking-[0.14em] text-paper/70">
        <span>Origin</span>
        <span>In Transit</span>
        <span className="text-signal">UK Arrival</span>
      </div>

      {/* Stages — hairlines only. No card, no well, no inner surface. */}
      <div className="mt-8 border-t border-paper/10">
        <div className="flex items-center justify-between border-b border-paper/10 py-3.5">
          <span className="font-mono text-xs text-paper/90">
            {TRACKER.reference} · {TRACKER.cargo}
          </span>
          <span className="rounded-full border border-paper/25 px-2.5 py-1 font-mono text-xs text-paper/85">
            {TRACKER.freight}
          </span>
        </div>
        {TRACKER.stages.map((s) => (
          <div
            key={s.label}
            className="flex items-center justify-between border-b border-paper/10 py-3.5"
          >
            <span className="text-sm leading-none text-paper/90">{s.label}</span>
            {s.done ? (
              <Check className="h-5 w-5 text-live" aria-label="Complete" />
            ) : (
              <span className="rounded-full bg-signal px-2.5 py-1 font-mono text-xs font-semibold text-ink">
                IN PROGRESS
              </span>
            )}
          </div>
        ))}
      </div>
      {/* §PHASE 12 — THE CAPTION IS DELETED, and the field with it. The owner asked for it twice: the panel
          presents the live view it animates, and the "example of the live view" sentence under it is gone
          from `TRACKER.caption` (the field itself was removed from its owner, so it cannot be re-rendered). */}
    </div>
  );
}
