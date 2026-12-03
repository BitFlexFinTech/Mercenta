import { ShieldCheck, Scale, Package, Tag, Layers } from "lucide-react";

/**
 * §CORPORATE SITE (2026-12-03) — the 1P vs 3P comparison matrix.
 * Written strictly within the retail channel terms of service: Mercenta is an
 * independent company, never Amazon or an Amazon subsidiary, and no row promises
 * guaranteed Buy Box ownership or guaranteed deal approvals — channel outcomes
 * are potential, never guaranteed. Ported verbatim from the corporate upgrade.
 */
const ROWS = [
  {
    icon: Package,
    label: "Inventory ownership",
    one: "Mercenta purchases your goods wholesale against channel purchase orders. Stock is bought, not consigned — cash releases at settlement.",
    three: "Brand-owned inventory held on consignment in third-party fulfilment centres. Stock, storage and cash stay with the brand.",
  },
  {
    icon: ShieldCheck,
    label: "Retail trust signal",
    one: "Products are sold wholesale into the channel and fulfil from channel inventory, carrying the Dispatched from and sold by Amazon signal at the listing.",
    three: "Listings are fulfilled by the marketplace but the selling relationship stays third-party; the trust signal and eligibility vary by listing and account.",
  },
  {
    icon: Layers,
    label: "Merchandising access",
    one: "A+ Content, Amazon Vine, Subscribe and Save, Amazon Business B2B pricing and the seasonal merchandising calendar are operated on your behalf.",
    three: "Agencies manage listings and advertising, but merchandising programmes, Vine and B2B pricing depend on the account relationship and eligibility.",
  },
  {
    icon: Scale,
    label: "Fee structure",
    one: "One transparent wholesale margin agreed up front. The channel pays Mercenta; Mercenta pays the brand. No stacked retainers or ad-spend percentages.",
    three: "Stacked agency retainers plus percentage-of-ad-spend fees, storage and fulfilment fees, and per-listing fees across multiple providers.",
  },
  {
    icon: Tag,
    label: "Operational overhead",
    one: "Mercenta carries the retail operation: purchase orders, replenishment, SSCC labelling, inbound, documentation, reporting and settlement.",
    three: "The brand coordinates listing health, stock planning, inbound prep, advertising spend and reporting across a patchwork of tools and vendors.",
  },
];

export function OnePvsThreeP() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-ds-label uppercase tracking-[0.22em] text-[var(--mr-accent)]">
          Wholesale infrastructure vs marketplace agencies
        </p>
        <h2 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.02em] text-[var(--mr-text-strong)] md:text-4xl">
          1P wholesale distribution vs 3P marketplace agencies
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--mr-text-muted)]">
          How Mercenta buys, carries and fulfils your products against channel
          purchase orders — compared with the traditional third-party agency and
          FBA-management model.
        </p>

        <div className="mt-10 overflow-hidden border border-hairline">
          <div className="grid grid-cols-1 md:grid-cols-[0.8fr_1fr_1fr] bg-[var(--mr-bg)]">
            <div className="hidden md:block p-5"></div>
            <div className="border-t border-hairline p-5 md:border-t-0 md:border-l">
              <p className="font-display text-lg font-bold text-[var(--mr-accent)]">
                Mercenta 1P wholesale infrastructure
              </p>
            </div>
            <div className="border-t border-hairline p-5 md:border-t-0 md:border-l">
              <p className="font-display text-lg font-bold text-[var(--mr-text-strong)]">
                Traditional 3P agencies / FBA management
              </p>
            </div>
          </div>
          {ROWS.map((row, i) => (
            <div
              key={row.label}
              className="grid grid-cols-1 md:grid-cols-[0.8fr_1fr_1fr]"
              style={{ backgroundColor: i % 2 === 0 ? "var(--mr-bg)" : "var(--mr-surface)" }}
            >
              <div className="flex items-center gap-3 p-5">
                <row.icon className="h-5 w-5 shrink-0 text-[var(--mr-accent)]" />
                <p className="font-mono text-ds-label uppercase tracking-[0.14em] text-[var(--mr-text-strong)]">
                  {row.label}
                </p>
              </div>
              <div className="border-t border-hairline p-5 text-sm leading-relaxed text-[var(--mr-text-muted)] md:border-t-0 md:border-l">
                {row.one}
              </div>
              <div className="border-t border-hairline p-5 text-sm leading-relaxed text-[var(--mr-text-muted)] md:border-t-0 md:border-l">
                {row.three}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 max-w-4xl text-ds-micro leading-relaxed text-[var(--mr-text-muted)]">
          Mercenta Partners Ltd is an independent company and is not Amazon, nor
          an Amazon subsidiary. Retail outcomes shown here are potential, not
          assured: no listing is ever promised a position or a trust signal, and
          no deal or merchandising approval is ever promised.
        </p>
      </div>
    </section>
  );
}