# Verification Rules

> Rules about how to confirm things actually work.

---

## Rule 1: Every feature has a verification file
No exceptions. If there is no verification/[feature].md, the feature doesn't exist yet.
From: Core OS principle
Why: A feature without acceptance criteria is just code. You don't know if it's done.

## Rule 2: Check on real device, not just browser devtools
Mobile check means test on a real phone or a real device emulator at 390px.
From: Core OS principle
Why: Devtools mobile view lies. Real touch interaction is different.

## Rule 3: Test with empty state
Always verify what happens when the user has no data yet. Empty states break silently.
From: Core OS principle
Why: You test with your own account full of data. Users start with nothing.

## Rule 4: Test with bad network
Before calling any project done, throttle network to Slow 3G and check critical flows.
From: Core OS principle
Why: Loading states and error states only get tested when you slow things down.

## Rule 5: Console must be clean
Zero errors. Zero warnings that indicate real problems. Zero failed network requests.
From: Core OS principle
Why: Console errors in a demo kill credibility instantly.

---

*Add new rules here after each project postmortem.*
