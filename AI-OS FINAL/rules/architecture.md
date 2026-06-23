# Architecture Rules

> Rules about how to design systems before building them.

---

## Rule 1: One new technology per project max
Don't change both the domain and the tech stack in the same project.
From: Core OS principle
Why: Two unknowns multiply the risk. Learn one thing at a time.

## Rule 2: Design for the data first
Before any other architecture decision, answer: what data do I need and where does it live?
From: Core OS principle
Why: Everything else — UI, APIs, flows — depends on the data model.

## Rule 3: Every external API gets a fallback plan
For every external API in apis.md, document: what happens if this is down or the data is missing?
From: Core OS principle
Why: "OpenFoodFacts doesn't have Indian products" is not a bug you discover in Sprint 3.

## Rule 4: Draw the system before building it
architecture/system.md must show end-to-end flow before Sprint 1 starts.
From: Core OS principle
Why: Arrows in a diagram are places things can break. Better to find them in a diagram than in production.

---

*Add new rules here after each project postmortem.*
