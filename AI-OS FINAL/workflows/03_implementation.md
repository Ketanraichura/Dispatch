# Workflow 03 — Implementation

**Input:** Completed architecture, sprint.md for current sprint
**Output:** Working features that pass verification
**Time:** Bulk of the project
**Gate:** Feature only complete when verification file fully checked

---

## How Every Sprint Runs

### Sprint Start (5 minutes)
1. Read `state.md` — understand exactly where you are
2. Read `sprint.md` — confirm this sprint's goal
3. Pick ONE feature to implement first
4. Read its `features/[name].md`
5. Read its `verification/[name].md`

Only then, start coding.

---

### How To Give The Agent Context

At the start of every Opencode session, paste this:

```
Read these files in order:
1. project.md
2. state.md
3. sprint.md
4. features/[current-feature].md
5. verification/[current-feature].md

Then tell me what the current state is and what we're building next.
Do not start coding until you've confirmed understanding.
```

---

### Feature Implementation Order
Always build in this order:

1. **Data layer first** — database tables, schema migrations
2. **API/backend second** — endpoints, business logic
3. **UI last** — connect to working backend

Rule from memory: Never build UI before backend is working. Costs double the time.

---

### When Context Compacts Mid-Feature

Don't panic. Just run:

```
Read project.md and state.md.
Tell me what we were building and where we got to.
Then continue.
```

This is why state.md exists. Keep it updated.

---

### After Each Feature Is Complete

Before moving to next feature:
1. Go through `verification/[feature].md` — check every box manually
2. Update `state.md` — move feature from "In Progress" to "Completed"
3. Update `decisions.md` if any new decisions were made
4. Update `assumptions.md` if any were validated or proved wrong

Do not skip this. This is the loop.

---

### Sprint End (10 minutes)
1. Update `state.md` fully
2. Review `assumptions.md` — any validated this sprint?
3. Check `sprint.md` — did we hit the sprint goal?
4. Create next `sprint.md`
5. Flag any blockers discovered

---

## Rules During Implementation

From `rules/engineering.md`:

- No feature is complete without verification passing
- Real integrations before Sprint 3 (never mock forever)
- Update state.md every session
- Every decision goes into decisions.md same day
- If blocked for more than 2 hours, document why in state.md and move to next task

---

## When Something Breaks

1. Add to `state.md` under "Known Issues" immediately
2. Check `~/AI-OS/memory/failure_patterns.md` — have we seen this before?
3. If it's a blocker, note estimated impact on timeline
4. Solve it or go around it — document which you chose and why in `decisions.md`

---

## Gate Check (End of Each Sprint)

- [ ] All planned features verified
- [ ] state.md is fully current
- [ ] No unchecked boxes in any verification file for completed features
- [ ] Decisions documented
- [ ] Assumptions updated
- [ ] Next sprint planned
