---
name: debugging
description: Efficient root-cause debugging — read the actual error, isolate the component, focused fix, targeted verification, record verified solutions. Use when something fails.
---
# Debugging
1. Read the actual error (log file section, not whole log). 2. Identify affected component/file.
3. Inspect only relevant code. 4. State a plausible root cause. 5. Make one focused fix. 6. Run a targeted check.
- No random trial-and-error; never repeat a failed fix. After 2–3 failed attempts, reassess assumptions.
- Add a regression test when practical.
- Record non-obvious verified fixes below (one line each) or in `docs/DECISIONS.md`.

## Verified solutions
(none yet)
