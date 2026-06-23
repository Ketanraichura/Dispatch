# Workflow 05 — Postmortem

**Input:** Completed project
**Output:** Lessons in memory, portfolio entry written, OS updated
**Time:** 1-2 hours
**When:** Within 24 hours of finishing the project

---

## Why This Matters

This is what makes the OS reusable.

Without this step, every project is just a project.
With this step, every project makes the next one faster.

After 5 projects, your AI-OS will prevent most of the mistakes that slow down solo developers.

---

## Step 1 — Honest Retrospective

Answer these questions. Be brutal. No one else is reading this.

**On Scope:**
- Did you build what you planned?
- What got cut? Why?
- What got added that wasn't planned?

**On Estimates:**
- How long did you think it would take?
- How long did it actually take?
- Which parts took 3x longer than expected?

**On Assumptions:**
- Open assumptions.md
- Which ones were validated?
- Which ones were wrong?
- Did any wrong assumption cost you significant time?

**On Technical Decisions:**
- Which decision from decisions.md do you regret?
- Which decision saved you time?
- What would you choose differently?

**On The Agent:**
- What Opencode prompts worked well?
- What did you have to fix after the agent got it wrong?
- Where did context compaction hurt most?

---

## Step 2 — Fill lessons.md

For each significant failure or surprise:

```md
## Lesson: [Short Title]
What happened: [Specific, concrete description]
Why it happened: [Root cause, not surface cause]
Impact: [Time lost? Feature cut? Bug shipped?]
Future rule: [One sentence. Specific enough to be actionable.]
Interview angle: [How to talk about this in an interview]
```

Aim for 3-5 real lessons. Not "write better code." Specific things.

---

## Step 3 — Update AI-OS Memory

This is the feed-back into the OS.

### For each lesson, decide:
Is this a failure pattern that could happen in other projects?

If yes → Add to `~/AI-OS/memory/failure_patterns.md`:

```md
## Pattern: [Title]
What it is: [Description]
First seen in: [Project name]
Also seen in: [Future projects]
Prevention: [Specific rule or check]
Where the rule lives: [rules/engineering.md line X]
```

If it was a success → Add to `~/AI-OS/memory/success_patterns.md`:

```md
## Pattern: [Title]
What it is: [Description]
Why it works: [Reason]
First used in: [Project name]
Use again when: [Condition]
```

---

## Step 4 — Update Rules

For every new rule that came out of this project:

Add to the relevant file in `~/AI-OS/rules/`:
- Engineering rules → `rules/engineering.md`
- Verification rules → `rules/verification.md`
- Architecture rules → `rules/architecture.md`

Format:
```md
## Rule [N]: [Title]
Rule: [One sentence. Actionable.]
From: [Project where this was learned]
Why: [What happened without this rule]
```

Then update the rule count in `~/AI-OS/README.md`.

---

## Step 5 — Portfolio Entry

Fill in the Portfolio Summary section of `project.md`:

```md
## Portfolio Summary

Problem: [One sentence — what pain does this solve?]

Architecture: [2-3 sentences — what's interesting about how it's built?]

Hardest Challenge: [One specific technical problem you solved]

What I'd Do Differently: [Shows self-awareness — good in interviews]

Resume Bullet:
Built [X] using [tech] that [result/impact]. 
Solved [hard problem] by [approach].

Interview Questions This Prepares:
- Tell me about a time you had to handle a technical constraint
- How do you approach building something you've never built before
- Walk me through a project you're proud of
- What would you do differently if you rebuilt this?
```

---

## Step 6 — Archive The Project

Add entry to `~/AI-OS/memory/project_archive.md`:

```md
## [Project Name]
Date: [Month Year]
Duration: [X days]
Stack: [Tech used]
Status: Complete / Incomplete / Paused

One-line description:

Key lessons (links to failure_patterns.md or success_patterns.md):
-
-

Portfolio: Yes / No
```

---

## Gate Check

Before closing the project:

- [ ] lessons.md filled with real lessons
- [ ] memory/failure_patterns.md updated
- [ ] memory/success_patterns.md updated
- [ ] rules/ updated with new rules
- [ ] README.md rule count updated
- [ ] Portfolio summary in project.md complete
- [ ] Project archived in memory/project_archive.md

When all boxes are checked, the OS is smarter than before you started.
