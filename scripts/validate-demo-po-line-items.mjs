// §UI-PHASE CLICK-THROUGH FINDING (2026-12-07) — EVERY DEMO PO MUST CARRY ITS LINES.
//
// WHY THIS EXISTS
// ---------------
// The first Playwright click-through against the DEPLOYED bundle found the whole
// console dying at the app-root error boundary with:
//
//   TypeError: Cannot read properties of undefined (reading 'some')
//     at poAcknowledgementRecorded (src/lib/commerce/poAcknowledgementWindow.ts:121)
//
// That function reads `po.lineItems.some(...)`. A purchase order with NO `lineItems`
// array therefore crashes every screen that renders it — and because the demo PO set
// is a UNION built in two different places, one of them can silently omit the field
// while the other sets it. `PurchaseOrder.lineItems` being optional in the type means
// the compiler cannot catch it.
//
// This gate EXECUTES the real demo data and fails if any PO lacks a lineItems ARRAY.
import { createServer } from 'vite';

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 800)}`);
  }
};

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
try {
  const mod = await server.ssrLoadModule('/src/data/demoData.ts');
  const pos = mod.DEMO_PURCHASE_ORDERS;

  test('the demo PO set loads and is non-empty', Array.isArray(pos) && pos.length > 0, String(pos?.length));

  const missing = (pos ?? [])
    .filter((po) => !Array.isArray(po?.lineItems))
    .map((po) => `${po?.poNumber ?? po?.id ?? '?'}(${typeof po?.lineItems})`);

  test(
    'EVERY demo purchase order carries a lineItems ARRAY (a missing one crashes the console)',
    missing.length === 0,
    missing.join(', ')
  );

  const empty = (pos ?? []).filter((po) => Array.isArray(po?.lineItems) && po.lineItems.length === 0);
  test(
    'no demo purchase order carries an EMPTY lineItems array (an order with no lines is not a demo)',
    empty.length === 0,
    empty.map((po) => po?.poNumber ?? po?.id).join(', ')
  );

  /* The crash path itself: the real function must not throw on the real data. */
  const ack = await server.ssrLoadModule('/src/lib/commerce/poAcknowledgementWindow.ts');
  let threw = null;
  try {
    for (const po of pos ?? []) ack.poAcknowledgementRecorded(po);
  } catch (err) {
    threw = err instanceof Error ? err.message : String(err);
  }
  test(
    'poAcknowledgementRecorded does NOT throw on ANY real demo purchase order',
    threw === null,
    threw ?? ''
  );
} finally {
  await server.close();
}

console.log(
  failures === 0 ? 'DEMO_PO_LINE_ITEMS_PASS' : `DEMO_PO_LINE_ITEMS_FAIL (${failures} of ${checks})`
);
process.exit(failures === 0 ? 0 : 1);
