# SMALL ITEMS FINDINGS — WhatsApp preview, the two prospects, and the free-model AI audit

> **For an outside reader.** Plain words; every term explained on first use. Findings marked
> **VERIFIED** (a real request or read this session, 2026-12-12) · **ASSUMPTION** · **RECOMMENDATION**.

## 1. WhatsApp preview — diagnosed (VERIFIED)

**The symptom:** pasting `mercenta.co.uk` into WhatsApp shows no preview card.

**The cause — measured.** The page's preview image is set to the **site's touch icon**:
```
<meta property="og:image" content="https://mercenta.co.uk/apple-touch-icon.png" />
<meta property="og:image:width"  content="180" />
<meta property="og:image:height" content="180" />
```
That image is **180×180 pixels** — an app icon, not a preview picture. But the page tells WhatsApp to
use a **large-image card** (`twitter:card: summary_large_image`). A large-image card needs a **wide**
picture (the industry standard is **1200×630**; the minimum is about 300×200). A 180×180 square is
rejected, so **no preview is drawn.** The other tags are present and correct: `og:title`, `og:url`,
`og:locale`, `og:site_name`, `og:description`, `twitter:title`, `twitter:description`.

**The fix (RECOMMENDATION):**
1. Add a **1200×630** Open Graph image (PNG or JPG, under ~300 KB) to `public/imagery/` and point
   `og:image`/`twitter:image` at it, with `og:image:width=1200` and `og:image:height=630`.
2. Keep the absolute URL (`https://mercenta.co.uk/...`) — WhatsApp cannot fetch a relative path.
3. Add `og:image:alt` describing the picture.
4. **Re-scrape after the change:** WhatsApp/Facebook **cache** previews, so a changed image may not
   appear until the URL is re-fetched (Facebook's Sharing Debugger forces this).
**Effect:** the link becomes a proper card. **Risk:** none (a static asset + meta tags).

## 2. The two prospects — verified, labelled "prospect"

**Neither was contacted. No email was sent. No relationship is claimed.**

| Brand | Country (VERIFIED) | Evidence | Notes |
|---|---|---|---|
| **Unipredo / "Predo"** | **Türkiye (Turkey)** — **CONFIRMED** | its own site: *"Predo Sağlık Ürünleri A.Ş. … 2013 yılında Gaziantep 2. Organize Sanayi Bölgesi'nde kurulmuştur"*; address *Başpınar / Şehitkamil / GAZİANTEP – TÜRKİYE*; phone `+90 342 337 35 36` | a baby/skin/hygiene manufacturer (nappies, wipes, feminine & adult care, detergents). Products plausibly fit the approved categories **Health and Personal Care** or **Baby** — to be confirmed, not assumed |
| **Magic Spoon** | **United States** — **CONFIRMED** | its own site: "© 2026 Magic Spoon", "AVAILABLE NATIONWIDE", US Terms/Store Locator | a high-protein cereal brand sold **direct-to-consumer in the US**. Cereal fits the approved category **Grocery**. The Amazon.co.uk listing the owner supplied is sold by a **third-party seller (TreatSpree)**, not by Magic Spoon itself |

**Could not be confirmed:** Magic Spoon's **legal entity** (e.g. "Magic Spoon, Inc.") and exact
headquarters address are **not stated** on the public homepage read this session — **not confirmed**,
rather than guessed. Unipredo's legal entity is stated (Predo Sağlık Ürünleri A.Ş.).

**RECOMMENDATION:** hold both as **prospects** under Core. They are for testing onboarding, brand
intelligence, storefront demos and the free AI **after** the onboarding journey passes with the test
brands. Use only public information and assets; send nothing.

## 3. Free-model AI — audit (VERIFIED, no provider call made)

**What exists today.** One registry (`server/aiRegistry.ts`) holds the model allowlist and a per-feature
setting, editable by a Super Admin. **Verified:**
- the demo allowlist is built by a **positive `:free` filter** (`endsWith(':free') || === 'openrouter/free'`),
  so a paid model id cannot be reached from demo;
- a paid "ceiling" id exists (`OPENROUTER_MAX_PAID_MODEL = 'deepseek/deepseek-v4.1-flash'`) that stays in
  **live** only;
- a rate-limit note is recorded (`:free` endpoints: ~20 requests/min, 50/day, rising to 1,000/day with
  $10+ lifetime credit);
- a gate, `validate-demo-free-models`, **FAILS** if the demo list ever names a non-`:free` id.
- Four named AI features are declared (ids `discovery`, `research`, `compliance`, `outreach`).

**Proposed feature-to-model map (RECOMMENDATION — for the owner's approval; nothing built):** one
Super-Admin-editable owner maps each of the four features to a default `:free` model, e.g.
`discovery → OpenRouter Free Auto-Router` · `research → DeepSeek R1 :free` · `compliance → DeepSeek R1 :free`
· `outreach → OpenRouter Free Auto-Router`, with a **clear message when rate-limited** ("free model busy —
try again shortly") and **no paid fallback, ever**.

**BLOCKED on the owner:** no OpenRouter call will be made until approved, and the live free-model list
must be re-checked (dated) at build time — never invented.

## 4. Honest limits

- The WhatsApp diagnosis is from the served HTML; it was **not** tested by actually pasting the link into
  WhatsApp (no WhatsApp client here) — the tag cause is conclusive but the final render is unconfirmed.
- The prospect verification used **each brand's own public site only**; no third-party registry was checked.
- The AI audit read the registry but did **not** enumerate every model id or test any model.
