# WHERE TO CONTINUE — read this first (new chat)

**Type `continue` and read this file before anything else.** This workspace opens the HOMEPAGE folder,
but the current work is on the PLATFORM. The plan and the live state are in ONE place:

```
/Users/tadii/Desktop/mercenta-frontend-v1/PROJECT_STATUS.md
```

Open that file and read its `## CURRENT RESUME STATE` block and its `## THE PLAN — 10 STAGES` section.

- **NEXT TASK:** Stage 0 — connect Supabase as the platform's single back-end (**no VPS**).
- **Second repo in play:** this folder (`/Users/tadii/Desktop/1. Mercenta`) holds the public homepage
  (mercenta.co.uk). Its branch is `main`, last verified commit `21c508e`.
- **Do not remove Palletline.** The owner may set the account up this week; it stays exactly as it is.
- **The address decides the data mode:** `demo.mercenta.co.uk` = demo/sample data ·
  `app.mercenta.co.uk` = live data only · `mercenta.co.uk` + `www` = the public homepage.
- **Owed rule text — DONE (this commit).** §13 "RULE MAINTENANCE" is now written in
  `.clinerules/operating-model.md` in THIS folder, together with decisions 1–5 (2026-12-06) and the
  credential locations (names only). The rule says: a change is not finished until the Cline rules
  that describe it are updated in the SAME commit. A new gate,
  `scripts/validate-rules-structure.mjs`, runs automatically inside `scripts/validate-all.sh` and was
  proved able to fail. A pre-existing defect was also fixed at source: the §11.4 sentence had been
  split by §12 being inserted mid-paragraph.
- Credential locations, the host throttle workaround and the deploy/repair commands are all in the
  platform's `PROJECT_STATUS.md` — read them there, never from chat.
