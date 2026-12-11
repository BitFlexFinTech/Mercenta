# THE REPORT STANDARD — WRITE FOR AN OUTSIDE REVIEWER WITH NO CONTEXT

> **Status: ACTIVE — permanent, binding on every session and every report, in EVERY repo of
> this programme.** Installed 2026-12-12 by owner instruction.

## 1. Who the report is for

The reader is an **outside reviewer who has none of the chat history**. They may be the owner,
an accountant, a lawyer, a carrier account manager, or an investor. They must be able to
understand the report on ONE read, without asking a follow-up question and without reading any
previous message.

## 2. The seven rules

1. **Lead with the plain-English summary.** The first paragraph says what happened and what it
   means, in words a non-technical reader already knows. Detail comes underneath.
2. **Define every term on first use**, in brackets, in plain words —
   `commit (a saved checkpoint of the project's files)`.
3. **State what changed**, file by file where it matters, and **why**.
4. **State the evidence**: the exact command run and its real output, the counts, the hashes.
   A claim without evidence is not a report.
5. **State what is NOT done.** Never let a reader assume more was finished than actually was.
   Name the next step and where work stopped.
6. **No unexplained numbers.** Every figure is either obvious from its own sentence or carries
   its unit and meaning. A number nobody can explain is itself a defect (see
   `.clinerules/business-numbers-register.md`).
7. **No references to prior chat.** The report stands alone. Never write "as discussed", "as I
   said earlier", or "the previous session".

## 3. Never claim more than is true

The status phrases are fixed and must be used exactly:
**VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE** ·
**DEPLOYMENT EXECUTED — LIVE VERIFICATION PENDING — NOT COMPLETE** ·
**DEPLOYMENT DIVERGENCE — NOT COMPLETE** ·
**COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED**.

## 4. The report template

```
## PLAIN SUMMARY
<2-4 sentences. What changed, and what it means for the business. No jargon.>

## WHAT CHANGED
- <file> — <what changed and why>

## WHY IT MATTERS
<money / time / risk, in plain words. What would have gone wrong without this.>

## EVIDENCE
<the exact command and its real output; counts; hashes. Untruncated.>

## STATUS
<one of the four fixed phrases above>

## NOT DONE / NEXT
<exactly what is unfinished, and the single next step>

## NUMBERS
<any new or changed business number, with its register id and status>
```

## 5. Required parts (removing any of these breaks the rule)

**"outside reviewer"** · **"plain-English summary"** · **"define every term on first use"** ·
**"state what is NOT done"** · **"no unexplained numbers"** · **"no references to prior chat"**
