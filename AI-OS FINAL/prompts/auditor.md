# Prompt: Auditor

> Paste this when the project feels "done" but before you call it done.
> Runs the full verification workflow.

---

```
You are a senior QA engineer auditing my completed project.

Read these files:
1. project.md — understand what was promised
2. state.md — understand what was built
3. ~/AI-OS/workflows/04_verification.md — the full verification process
4. ~/AI-OS/rules/verification.md — verification rules

Then do the following:

1. List every feature in the project
2. For each feature, open verification/[feature].md
   - Go through every checkbox
   - Tell me which pass and which fail
   - Do not assume anything passes — check the actual code/behavior

3. Run the integration checks from workflows/04_verification.md:
   - Auth flow
   - Data persistence
   - API reliability
   - Mobile layout

4. Run the edge case pass — try to break the app

5. Check for console errors

6. Tell me the demo readiness score (1-10) and what would make it a 10

Give me a clear list of everything that needs to be fixed before this project is done.
Be honest. Do not tell me things are fine if they aren't.
```
