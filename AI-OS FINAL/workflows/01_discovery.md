# Workflow 01 — Discovery

**Input:** A project idea (one sentence is enough)
**Output:** Complete project skeleton, ready to build
**Time:** 30-60 minutes
**Gate:** Cannot move to architecture until output is complete

---

## What This Workflow Does

Takes a raw idea and turns it into a structured project with:
- Clear scope (so you don't build the wrong thing)
- Identified assumptions (so you don't die on bad guesses)
- Feature specs (so the agent knows what to build)
- Verification checklists (so nothing ships broken)

---

## Steps

### Step 1 — Clarify the Idea
Answer these before generating anything:

1. What problem does this solve?
2. Who has this problem? (be specific)
3. What's the one thing it must do to be useful?
4. What are you explicitly NOT building?
5. What's the tech stack? (don't overthink — use what you know)
6. Is this a 1-day, 3-day, or 7-day project?

---

### Step 2 — Generate Project Files
Run `prompts/discovery.md` with your answers.

Agent generates:
- `project.md` (from templates/project.template.md)
- `state.md` (from templates/state.template.md)
- `assumptions.md` (from templates/assumptions.template.md)
- `decisions.md` (from templates/decision.template.md)

---

### Step 3 — Generate Feature Specs
For each core feature:
- `features/[feature-name].md` (from templates/feature.template.md)
- `verification/[feature-name].md` (from templates/verification.template.md)

Rule: If a feature doesn't have a verification file, it doesn't exist yet.

---

### Step 4 — Generate Architecture
- `architecture/system.md` — overall flow diagram
- `architecture/database.md` — tables, relationships, indexes
- `architecture/apis.md` — external APIs, rate limits, fallbacks

---

### Step 5 — Review & Challenge Assumptions
Read `assumptions.md`.

For each assumption ask:
- What if this is wrong?
- When will we know?
- What's the fallback?

Add any missing assumptions. Mark the dangerous ones as red flags.

---

### Step 6 — Create Sprint Plan
Break the project into sprints (1-2 days each).

Rule from memory: Real integrations by Sprint 2. Never later.

Create `sprint.md` for Sprint 1 only. Future sprints get created at the start of each sprint.

---

## Gate Check

Before moving to Architecture Workflow:

- [ ] project.md complete and reviewed
- [ ] assumptions.md has at least 5 assumptions
- [ ] Every core feature has a feature file
- [ ] Every feature file has a verification file
- [ ] Architecture files exist (even if rough)
- [ ] Sprint 1 is defined

If any box is unchecked, do not proceed.

---

## Output Folder Structure

```
[project-name]/
├── project.md
├── state.md
├── sprint.md
├── decisions.md
├── assumptions.md
├── lessons.md          (empty — filled at end)
├── architecture/
│   ├── system.md
│   ├── database.md
│   └── apis.md
├── features/
│   ├── [feature-1].md
│   └── [feature-2].md
└── verification/
    ├── [feature-1].md
    └── [feature-2].md
```
