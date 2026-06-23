# Workflow 02 — Architecture

**Input:** Completed discovery output
**Output:** Solid system design before any code is written
**Time:** 1-2 hours
**Gate:** No code until architecture is agreed

---

## What This Workflow Does

Forces you to think through the hard problems before you hit them at 2am in Sprint 3.

The goal is not a perfect architecture. The goal is no surprise architecture.

---

## Steps

### Step 1 — System Flow
Draw the user journey from action to result.

Example format for `architecture/system.md`:
```
User scans barcode
↓
Camera (device)
↓
Barcode detection (ML kit)
↓
Product lookup (OpenFoodFacts API)
↓
Score calculation (our logic)
↓
Save to database (Supabase)
↓
Show result (UI)
```

Every arrow is a place things can break. Think about each one.

---

### Step 2 — Database Design
In `architecture/database.md`:

- List every table
- List columns with types
- Mark primary keys and foreign keys
- Note indexes you'll need
- Document relationships

Rule from memory: Design database in discovery. Changes mid-project are expensive.

---

### Step 3 — API Audit
In `architecture/apis.md`, for each external API:

- Base URL
- Auth method
- Key endpoints you'll use
- Rate limits
- Known data gaps (e.g. "limited Indian product coverage")
- Fallback if it fails or data is missing

Rule from memory: Test real APIs in Sprint 1. Do not mock and hope.

---

### Step 4 — Identify the Hard Parts
Answer honestly:

1. What's the part of this I've never built before?
2. What's the part most likely to be slower than expected?
3. What external dependency could kill the project if it fails?
4. What assumption in assumptions.md is most dangerous?

Add these to `state.md` under "Known Issues."

---

### Step 5 — Validate Stack Choice
For each tech choice:
- Have you used it before? (yes = low risk)
- Does it solve a real constraint, or did you just pick it because it's new?
- If it fails, can you swap it out mid-project?

Rule from memory: Learn one new thing per project max. Don't change stack and domain at the same time.

---

## Gate Check

Before moving to Implementation:

- [ ] system.md has end-to-end flow drawn
- [ ] database.md has all tables defined
- [ ] apis.md has all external APIs documented with rate limits
- [ ] Hard parts identified and logged in state.md
- [ ] Stack confirmed — no "we'll figure it out" remaining
- [ ] decisions.md updated with major architecture decisions
