# EVERY UI PHASE ENDS WITH A CLICK-THROUGH AGAINST THE DEPLOYED BUNDLE

> **Status: MANDATORY — installed 2026-12-07 by the owner's direct instruction, and it applies to
> EVERY phase and EVERY future session. It is NOT optional and it CANNOT be skipped.**
>
> **The owner's words:** *"every phase that touches UI must include a Playwright/Chromium
> click-through verification before that phase is marked complete. This is not optional and cannot be
> skipped. The click-through must confirm that the UI elements are visible, functional, and showing
> the correct state in the actually-deployed bundle — not just in source code. This rule applies to
> all future phases and all future sessions."*

## 1. The rule

**A phase that touches the UI is NOT COMPLETE until a Playwright/Chromium click-through has been run
against the DEPLOYED bundle and its result is recorded in the phase report.**

- It runs **before** the phase is marked complete — never after, never "next time".
- It runs against **the actually-deployed bundle** (the live address), **not** `npm run dev`, not a
  local build, and **not** a reading of the source.
- A phase whose report does not contain the click-through result is **PARTIAL**, whatever else is
  green.

## 2. What the click-through must prove

For every element the phase added or changed, **in the deployed bundle**:

1. **VISIBLE** — it is on the screen a user actually reaches, found by role/label, not by CSS.
2. **FUNCTIONAL** — it does what its name says when clicked (a button that renders but does nothing
   is the defect this rule exists to catch).
3. **CORRECT STATE** — the text, counts, statuses and values shown match what the system actually
   holds; an empty/loading/error state is shown honestly.
4. **REACHABLE ON THE REAL SURFACE** — proven on the surface the deployed app uses, at the real
   route, after a real sign-in.

## 3. Why this exists — the incident it was written for (2026-12-07)

During **Integrations Phase 3** the Rotate buttons were wired into
`src/components/admin/integrations/IntegrationsPanel.tsx`. Every source-level check passed: typecheck
clean, `validate:all` exit 0, the code read correctly. **The buttons were still invisible to the
user**, because the deployed app renders a DIFFERENT file (`src/next/screens/admin/…`) and the edited
panel **is not in the built bundle at all** — `grep 'Rotate All Credentials' dist/assets/` returned
**0**.

**Only opening the deployed app would have caught it.** A build succeeding, a validator passing and
a diff reading correctly are all compatible with shipping a feature nobody can see. This rule makes
that impossible to miss again.

## 4. How it is done

- **Tool:** the project's existing Playwright (`@playwright/test`, Chromium) — already installed in
  the homepage store (`playwright.config.ts`, `e2e/`).
- **Target:** the deployed address. Use a dedicated config whose `baseURL` is the live host and which
  starts **no** local web server, so the spec cannot accidentally test a local build.
- **Evidence kept:** the spec file is committed; the run's pass/fail counts and the assertion output
  are quoted in the phase report; screenshots/reports stay **untracked** (they are generated
  artefacts — see `.gitignore`).
- **Honest negatives:** if a browser cannot run in the environment, the phase is **BLOCKED** on this
  step and says so in those words. "No browser available" is never a reason to claim complete.

## 5. What it does NOT replace

This is an **additional** gate. It does not replace typecheck, the validator corpus, the deploy-size
audit, or live API verification — all of those still run, unchanged.

## 6. Required parts (removing any of these breaks the rule)

- **"Playwright/Chromium click-through"** — the named tool and browser.
- **"the actually-deployed bundle"** — the target, explicitly not source.
- **"before that phase is marked complete"** — the ordering.
- **"not optional and cannot be skipped"** — the owner's binding words.
- **"all future phases and all future sessions"** — the scope.
