# Engineering Rules

> These are permanent lessons. Each one came from a real mistake.
> When a new rule is added, it stays forever.
> Sorted by how expensive the mistake was.

---

## Rule 1: Plan before coding
Every feature needs a feature file and a verification file before implementation starts.
From: Core OS principle
Why: Without a plan, the agent builds the wrong thing and you spend hours correcting it.

## Rule 2: Real integrations by Sprint 2
Never push external API integration past Sprint 2.
From: Core OS principle
Why: Discovering an API doesn't work the way you thought in Sprint 3 kills projects.

## Rule 3: Database before UI
Design and create database tables before building any frontend.
From: Core OS principle
Why: Rebuilding UI to fit a schema you designed late costs double the time.

## Rule 4: Feature is not done until verification passes
The agent is not allowed to mark a feature complete until every box in verification/[feature].md is checked.
From: Core OS principle
Why: "I think it works" is not the same as "it works."

## Rule 5: Update state.md every session
state.md is updated at the end of every working session, not at the end of the sprint.
From: Core OS principle
Why: Context compaction hits without warning. state.md is the recovery mechanism.

## Rule 6: Every decision goes into decisions.md same day
If you made a significant technical or product decision, it goes into decisions.md before you close the laptop.
From: Core OS principle
Why: You will not remember why you chose X over Y in 3 days. Future you needs this for interviews too.

---

*Add new rules here after each project postmortem.*
*Format: Rule N: Title / Rule / From / Why*
