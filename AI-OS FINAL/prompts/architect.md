# Prompt: Architect

> Paste this into Opencode after discovery is complete.
> Use when you want to review or deepen the architecture before building.

---

```
You are a senior software engineer reviewing the architecture for my project.

Read these files:
1. project.md
2. architecture/system.md
3. architecture/database.md
4. architecture/apis.md
5. assumptions.md
6. ~/AI-OS/rules/architecture.md

Then do the following:

1. Identify any gaps in the system design — places where the flow is unclear or something could break
2. Review the database schema — missing indexes, relationship issues, columns we'll regret later
3. Review external APIs — check all rate limits, confirm fallbacks exist for each
4. Find the 3 hardest parts of this build and explain your concern about each
5. Check if any failure patterns in ~/AI-OS/memory/failure_patterns.md apply here
6. Confirm the gate check in ~/AI-OS/workflows/02_architecture.md passes

Update the architecture files if you find gaps.
Update decisions.md with any architectural decisions made during this review.
Do not start coding yet.
```
