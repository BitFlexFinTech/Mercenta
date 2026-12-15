# WHOLE-PLATFORM E2E COVERAGE MATRIX

> **GENERATED FILE — do not edit by hand.** The ONE owner is
> `docs/scenario-catalogue.json`; regenerate this document with
> `node scripts/e2e-catalogue.mjs --doc`. The gate `scripts/validate-e2e-scenarios.mjs`
> fails if this document drifts from the owner.

**Scenarios:** 123 · **Capabilities:** 8

## The method (the axes that define the space)

A scenario is a cell in the cross-product of an object lifecycle with the axes below; only meaningful cells are listed, and the gate refuses BOTH an orphan test (a spec no scenario names) and a missing one (a scenario whose spec does not exist).

- **object** — PO-line · PO · shipment · ASN · document · invoice · payment · deduction · return · case · compliance_doc · contract · onboarding · payout
- **actor** — brand_user · brand_admin · mercenta_admin · super_admin · channel · carrier · system · public_visitor
- **trigger** — channel_event · brand_action · admin_action · time_deadline · provider_event · system_sweep
- **outcome** — success · refusal · exception · timeout · override
- **data_condition** — complete · incomplete · unknown · conflicting · duplicate
- **tenancy** — own_tenant · cross_tenant_refused
- **provider_mode** — simulation · live · degraded · unknown_refused
- **time** — before_window · at_boundary · past_window

## Coverage by capability

| Capability | Scenarios |
|---|---|
| brands_marketing | 5 |
| commerce_logistics | 26 |
| finance | 7 |
| founder | 5 |
| integrations | 3 |
| onboarding_acquisition | 10 |
| operations | 9 |
| platform | 58 |

## Scenarios

| id | capability | actor | type | spec | proved by (test) |
|---|---|---|---|---|---|
| spec-access-gate | platform | mixed | happy | `e2e/access-gate.spec.ts` | — |
| spec-accessibility | platform | mixed | happy | `e2e/accessibility.spec.ts` | — |
| spec-ack-invoice-price | commerce_logistics | mixed | happy | `e2e/ack-invoice-price.spec.ts` | — |
| spec-acquisition-pipeline | onboarding_acquisition | mixed | happy | `e2e/acquisition-pipeline.spec.ts` | — |
| spec-admin-operational-surfaces | platform | mixed | happy | `e2e/admin-operational-surfaces.spec.ts` | — |
| spec-amazon-ads-dashboard | brands_marketing | mixed | happy | `e2e/amazon-ads-dashboard.spec.ts` | — |
| spec-app-shell | platform | mixed | happy | `e2e/app-shell.spec.ts` | — |
| spec-bi-intelligence-preservation | platform | mixed | happy | `e2e/bi-intelligence-preservation.spec.ts` | — |
| spec-billing | finance | mixed | happy | `e2e/billing.spec.ts` | — |
| spec-brand-advertising | platform | mixed | happy | `e2e/brand-advertising.spec.ts` | — |
| spec-brand-case-workflow | operations | mixed | happy | `e2e/brand-case-workflow.spec.ts` | — |
| spec-brand-intelligence-lifecycle | brands_marketing | mixed | happy | `e2e/brand-intelligence-lifecycle.spec.ts` | — |
| spec-brand-operational-surfaces | platform | mixed | happy | `e2e/brand-operational-surfaces.spec.ts` | — |
| spec-brand-payouts | finance | mixed | happy | `e2e/brand-payouts.spec.ts` | — |
| spec-canonical-propagation | platform | mixed | happy | `e2e/canonical-propagation.spec.ts` | — |
| spec-canonical-tables | platform | mixed | happy | `e2e/canonical-tables.spec.ts` | — |
| spec-catalog-product-management | commerce_logistics | mixed | happy | `e2e/catalog-product-management.spec.ts` | — |
| spec-categories-page | platform | mixed | happy | `e2e/categories-page.spec.ts` | — |
| spec-category-pages | platform | mixed | happy | `e2e/category-pages.spec.ts` | — |
| spec-channel-po-ingestion | commerce_logistics | mixed | happy | `e2e/channel-po-ingestion.spec.ts` | — |
| spec-command-centre | operations | mixed | happy | `e2e/command-centre.spec.ts` | — |
| spec-commerce-operational-simulation | platform | mixed | happy | `e2e/commerce-operational-simulation.spec.ts` | — |
| spec-commercial-model | onboarding_acquisition | mixed | happy | `e2e/commercial-model.spec.ts` | — |
| spec-commercial-readiness | onboarding_acquisition | mixed | happy | `e2e/commercial-readiness.spec.ts` | — |
| spec-company-control-centre | founder | mixed | happy | `e2e/company-control-centre.spec.ts` | — |
| spec-compliance-gate | commerce_logistics | mixed | happy | `e2e/compliance-gate.spec.ts` | — |
| spec-compliance-sim | commerce_logistics | mixed | happy | `e2e/compliance-sim.spec.ts` | — |
| spec-conversion-gate | onboarding_acquisition | mixed | happy | `e2e/conversion-gate.spec.ts` | — |
| spec-crm | brands_marketing | mixed | happy | `e2e/crm.spec.ts` | — |
| spec-dashboard | platform | mixed | happy | `e2e/dashboard.spec.ts` | — |
| spec-deductions | finance | mixed | happy | `e2e/deductions.spec.ts` | — |
| spec-delivery-appointment | commerce_logistics | mixed | happy | `e2e/delivery-appointment.spec.ts` | — |
| spec-deployed-amazon-freight-carrier | platform | mixed | happy | `e2e/deployed-amazon-freight-carrier.spec.ts` | — |
| spec-deployed-app-partner-login | platform | mixed | happy | `e2e/deployed-app-partner-login.spec.ts` | — |
| spec-deployed-app-r39-function-path | platform | mixed | happy | `e2e/deployed-app-r39-function-path.spec.ts` | — |
| spec-deployed-app-signin-verification | platform | mixed | happy | `e2e/deployed-app-signin-verification.spec.ts` | — |
| spec-deployed-app-test-brand | platform | mixed | happy | `e2e/deployed-app-test-brand.spec.ts` | — |
| spec-deployed-integrations-rotate | integrations | mixed | happy | `e2e/deployed-integrations-rotate.spec.ts` | — |
| spec-deployed-marketing-footer-admin-login | brands_marketing | mixed | happy | `e2e/deployed-marketing-footer-admin-login.spec.ts` | — |
| spec-deployed-marketing-site | brands_marketing | mixed | happy | `e2e/deployed-marketing-site.spec.ts` | — |
| spec-deployed-partner-login | platform | mixed | happy | `e2e/deployed-partner-login.spec.ts` | — |
| spec-deployed-partner-marks | platform | mixed | happy | `e2e/deployed-partner-marks.spec.ts` | — |
| spec-deployed-r37-accounts-access | platform | mixed | happy | `e2e/deployed-r37-accounts-access.spec.ts` | — |
| spec-deployed-r55-brand-orders | commerce_logistics | brand | happy | `e2e/deployed-r55-brand-orders.spec.ts` | — |
| spec-deployed-release-check | platform | mixed | happy | `e2e/deployed-release-check.spec.ts` | — |
| spec-deployed-workspace-shell | operations | mixed | happy | `e2e/deployed-workspace-shell.spec.ts` | — |
| spec-design-system | platform | mixed | happy | `e2e/design-system.spec.ts` | — |
| spec-deterministic-journey | platform | mixed | happy | `e2e/deterministic-journey.spec.ts` | — |
| spec-disputes | finance | mixed | happy | `e2e/disputes.spec.ts` | — |
| spec-document-verification | platform | mixed | happy | `e2e/document-verification.spec.ts` | — |
| spec-domain-acceptance | platform | mixed | happy | `e2e/domain-acceptance.spec.ts` | — |
| spec-domain-persistence | platform | mixed | happy | `e2e/domain-persistence.spec.ts` | — |
| spec-error-boundary | platform | mixed | happy | `e2e/error-boundary.spec.ts` | — |
| spec-founder-investor-centre | founder | mixed | happy | `e2e/founder-investor-centre.spec.ts` | — |
| spec-founder-operating-system | founder | mixed | happy | `e2e/founder-operating-system.spec.ts` | — |
| spec-fulfillment-tracks | commerce_logistics | mixed | happy | `e2e/fulfillment-tracks.spec.ts` | — |
| spec-funding-pipeline | founder | mixed | happy | `e2e/funding-pipeline.spec.ts` | — |
| spec-google-setup | integrations | mixed | happy | `e2e/google-setup.spec.ts` | — |
| spec-homepage-designs | platform | mixed | happy | `e2e/homepage-designs.spec.ts` | — |
| spec-homepage-editor | platform | mixed | happy | `e2e/homepage-editor.spec.ts` | — |
| spec-integration-hub | integrations | mixed | happy | `e2e/integration-hub.spec.ts` | — |
| spec-inventory | commerce_logistics | mixed | happy | `e2e/inventory.spec.ts` | — |
| spec-investor-demo | founder | mixed | happy | `e2e/investor-demo.spec.ts` | — |
| spec-invoicing | finance | mixed | happy | `e2e/invoicing.spec.ts` | — |
| spec-launch-centre | platform | mixed | happy | `e2e/launch-centre.spec.ts` | — |
| spec-legal-agreements | platform | mixed | happy | `e2e/legal-agreements.spec.ts` | — |
| spec-listing-analyzer | platform | mixed | happy | `e2e/listing-analyzer.spec.ts` | — |
| spec-local-app-r45-reload | platform | mixed | happy | `e2e/local-app-r45-reload.spec.ts` | — |
| spec-logistics-hub-map | commerce_logistics | mixed | happy | `e2e/logistics-hub-map.spec.ts` | — |
| spec-logistics-providers | commerce_logistics | mixed | happy | `e2e/logistics-providers.spec.ts` | — |
| spec-logistics-wave3 | commerce_logistics | mixed | happy | `e2e/logistics-wave3.spec.ts` | — |
| spec-mercenta-brain | operations | mixed | happy | `e2e/mercenta-brain.spec.ts` | — |
| spec-multi-tenant | platform | mixed | happy | `e2e/multi-tenant.spec.ts` | — |
| spec-next-console-smoke | platform | mixed | happy | `e2e/next-console-smoke.spec.ts` | — |
| spec-notification-deeplinks | operations | mixed | happy | `e2e/notification-deeplinks.spec.ts` | — |
| spec-notifications | operations | mixed | happy | `e2e/notifications.spec.ts` | — |
| spec-onboarding | onboarding_acquisition | mixed | happy | `e2e/onboarding.spec.ts` | — |
| spec-onboarding-handoff | onboarding_acquisition | mixed | happy | `e2e/onboarding-handoff.spec.ts` | — |
| spec-onboarding-workflow | onboarding_acquisition | mixed | happy | `e2e/onboarding-workflow.spec.ts` | — |
| spec-operating-costs | finance | mixed | happy | `e2e/operating-costs.spec.ts` | — |
| spec-opportunity-discovery | onboarding_acquisition | mixed | happy | `e2e/opportunity-discovery.spec.ts` | — |
| spec-outreach-provider-hardening | platform | mixed | happy | `e2e/outreach-provider-hardening.spec.ts` | — |
| spec-p12-channel-operations | platform | mixed | happy | `e2e/p12-channel-operations.spec.ts` | — |
| spec-pagination | platform | mixed | happy | `e2e/pagination.spec.ts` | — |
| spec-po-ack-duties | commerce_logistics | mixed | happy | `e2e/po-ack-duties.spec.ts` | — |
| spec-po-admin-ack-surface | commerce_logistics | mixed | happy | `e2e/po-admin-ack-surface.spec.ts` | — |
| spec-po-brand-ack-surface | commerce_logistics | mixed | happy | `e2e/po-brand-ack-surface.spec.ts` | — |
| spec-po-documents | commerce_logistics | mixed | happy | `e2e/po-documents.spec.ts` | — |
| spec-po-lifecycle | commerce_logistics | mixed | happy | `e2e/po-lifecycle.spec.ts` | — |
| spec-po-notification-fanout | commerce_logistics | mixed | happy | `e2e/po-notification-fanout.spec.ts` | — |
| spec-po-onbehalf | commerce_logistics | mixed | happy | `e2e/po-onbehalf.spec.ts` | — |
| spec-po-onboarding-ack-surfaces | onboarding_acquisition | mixed | happy | `e2e/po-onboarding-ack-surfaces.spec.ts` | — |
| spec-po-revision-surfaces | commerce_logistics | mixed | happy | `e2e/po-revision-surfaces.spec.ts` | — |
| spec-proxy-model | platform | mixed | happy | `e2e/proxy-model.spec.ts` | — |
| spec-public-chrome | platform | mixed | happy | `e2e/public-chrome.spec.ts` | — |
| spec-public-fixed-dark-surfaces | platform | mixed | happy | `e2e/public-fixed-dark-surfaces.spec.ts` | — |
| spec-public-infrastructure-pages | platform | mixed | happy | `e2e/public-infrastructure-pages.spec.ts` | — |
| spec-public-pages | platform | mixed | happy | `e2e/public-pages.spec.ts` | — |
| spec-rakazo | platform | mixed | happy | `e2e/rakazo.spec.ts` | — |
| spec-record-drawer | platform | mixed | happy | `e2e/record-drawer.spec.ts` | — |
| spec-redesign-surfaces | platform | mixed | happy | `e2e/redesign-surfaces.spec.ts` | — |
| spec-retired-platforms | platform | mixed | happy | `e2e/retired-platforms.spec.ts` | — |
| spec-runtime-entry | platform | mixed | happy | `e2e/runtime-entry.spec.ts` | — |
| spec-sales-estimator | platform | mixed | happy | `e2e/sales-estimator.spec.ts` | — |
| spec-seo-foundation | platform | mixed | happy | `e2e/seo-foundation.spec.ts` | — |
| spec-shipment-asn | commerce_logistics | mixed | happy | `e2e/shipment-asn.spec.ts` | — |
| spec-simulation-control | platform | mixed | happy | `e2e/simulation-control.spec.ts` | — |
| spec-state-coverage | platform | mixed | happy | `e2e/state-coverage.spec.ts` | — |
| spec-status-semantics | platform | mixed | happy | `e2e/status-semantics.spec.ts` | — |
| spec-supply-route-escalation | commerce_logistics | mixed | happy | `e2e/supply-route-escalation.spec.ts` | — |
| spec-table-migrations | platform | mixed | happy | `e2e/table-migrations.spec.ts` | — |
| spec-table-responsive | commerce_logistics | mixed | happy | `e2e/table-responsive.spec.ts` | — |
| spec-theme-visual | platform | mixed | happy | `e2e/theme-visual.spec.ts` | — |
| spec-tours | operations | mixed | happy | `e2e/tours.spec.ts` | — |
| spec-tracker-surface | commerce_logistics | mixed | happy | `e2e/tracker-surface.spec.ts` | — |
| spec-typography-consistency | commerce_logistics | mixed | happy | `e2e/typography-consistency.spec.ts` | — |
| spec-typography-scale | commerce_logistics | mixed | happy | `e2e/typography-scale.spec.ts` | — |
| spec-uiux-foundation | platform | mixed | happy | `e2e/uiux-foundation.spec.ts` | — |
| spec-uiux-redesign | platform | mixed | happy | `e2e/uiux-redesign.spec.ts` | — |
| spec-uk-market-fit | onboarding_acquisition | mixed | happy | `e2e/uk-market-fit.spec.ts` | — |
| spec-work-layer | operations | mixed | happy | `e2e/work-layer.spec.ts` | — |
| spec-workstream-b-intelligence | operations | mixed | happy | `e2e/workstream-b-intelligence.spec.ts` | — |
| spec-xero | finance | mixed | happy | `e2e/xero.spec.ts` | — |
