# STRICT COST, MODEL & MEMORY BANK RULES

1. **Read `PROJECT_MAP.md` First (Zero Folder Scans):** At the start of every new task, read `PROJECT_MAP.md` first. Never list directories recursively or read unrelated files to locate code.
2. **Auto-Update `PROJECT_MAP.md` After Every Task:** Before finishing any task, update `PROJECT_MAP.md` (strictly under 80 lines) with: (a) key file paths & 1-line purpose, (b) what was just completed, and (c) exact next step.
3. **Strict Cost Ceiling:** Never configure, recommend, or switch to any model more expensive than `deepseek/deepseek-v4.1-flash`. Default all execution/Act steps to `:free` OpenRouter models (`openrouter/free`, `qwen/qwen3-coder:free`, `z-ai/glm-5.3:free`) or models strictly cheaper than DeepSeek V4.1 Flash.
4. **Surgical Diffs Only:** Always use `replace_in_file` with minimal search/replace blocks. Never use `write_to_file` to rewrite an existing file unless creating a brand-new file or changing >70% of its lines.
5. **Hard Stop on Loops:** If any terminal command, linter, or build fails twice with the same error, STOP immediately, print a 2-line error summary, and wait for user instructions. Never retry automatically.
6. **Zero Conversational Filler:** Keep all messages, plans, and summaries under 4 short bullet points. Never repeat the user's prompt.
7. **Single-Pass Batching:** Combine related shell commands into one execution and group related edits to the same file into a single tool call.