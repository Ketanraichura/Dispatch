# Workflow 04 — Verification

**Input:** Completed features
**Output:** Confirmed working project, ready to ship or demo
**Time:** Half a day for a 7-day project
**Gate:** Nothing ships with unchecked verification boxes

---

## What This Workflow Does

Forces a complete pass through the whole project before you call it done.

Most "finished" projects are 80% finished. This workflow finds the 20%.

---

## Step 1 — Feature Verification Pass

For every feature in the project:

Open `verification/[feature].md`

Check every single box. Manually. Don't trust that it worked earlier.

If a box fails:
- Fix it
- Note what broke in `lessons.md`
- Recheck from the top of that verification file

---

## Step 2 — Integration Verification

These are the checks that cross features. Run them all.

### Auth
- [ ] User can sign up
- [ ] User can log in
- [ ] User can log out
- [ ] Protected routes reject unauthenticated users
- [ ] Session persists on refresh

### Data Persistence
- [ ] Data saves correctly to database
- [ ] Data loads correctly on fresh page load
- [ ] Data persists after logout and login
- [ ] Deleting data works

### API Reliability
- [ ] All external API calls work with real credentials
- [ ] Error states shown when API fails
- [ ] No hardcoded test data remaining

### Mobile
- [ ] All screens work on 390px width (iPhone)
- [ ] Touch targets are big enough
- [ ] No horizontal scroll

---

## Step 3 — Edge Case Pass

Run through the whole app as a hostile user:

- Try to break it with empty inputs
- Try to submit forms twice quickly
- Try to access pages while logged out
- Try on slow network (throttle in devtools)
- Try with no data (fresh account)

Add any failures to `lessons.md`.

---

## Step 4 — Console Clean

Open browser devtools.

- [ ] Zero errors in console
- [ ] Zero warnings that indicate real problems
- [ ] No failed network requests

---

## Step 5 — Demo Readiness

If this project is for a portfolio or interview:

- [ ] Can you demo it start to finish in under 3 minutes?
- [ ] Does the happy path work perfectly?
- [ ] Is there a test account ready with realistic data?
- [ ] Do you know what to say when it does something unexpected?

---

## Gate Check

Before calling project complete:

- [ ] Every verification file fully checked
- [ ] Integration verification passed
- [ ] Edge case pass done
- [ ] Console clean
- [ ] state.md shows all features as Completed
- [ ] No items in Blocked

If all pass → move to Postmortem Workflow.
