# Prompt: Discovery

> Paste this into Opencode at the start of any new project.
> Replace [IDEA] with your actual idea.
> The agent generates the full project skeleton.

---

```
You are a senior software engineer helping me plan a new project.

My project idea: [IDEA]

My constraints:
- Solo developer
- 1-7 days to build
- Stack: [YOUR STACK]

Your job is to run the discovery workflow and generate the complete project skeleton.

Read ~/AI-OS/workflows/01_discovery.md for the full process.
Read ~/AI-OS/rules/engineering.md and ~/AI-OS/rules/architecture.md before generating anything.
Read ~/AI-OS/memory/failure_patterns.md and apply any relevant patterns.

Generate these files for the project:

1. project.md — use ~/AI-OS/templates/project.template.md
2. state.md — use ~/AI-OS/templates/state.template.md  
3. assumptions.md — use ~/AI-OS/templates/assumptions.template.md
   (Find at least 5 real assumptions. The dangerous ones go in red flags.)
4. decisions.md — use ~/AI-OS/templates/decision.template.md
   (Document the stack decision and any early architectural choices)
5. architecture/system.md — end-to-end flow diagram in text
6. architecture/database.md — all tables, columns, relationships
7. architecture/apis.md — all external APIs with rate limits and fallbacks
8. features/[name].md — one file per core feature using ~/AI-OS/templates/feature.template.md
9. verification/[name].md — one file per feature using ~/AI-OS/templates/verification.template.md
10. sprint.md for Sprint 1 only

After generating all files:
- List the 3 biggest risks in this project
- List which assumptions are most dangerous
- Confirm the gate check in workflows/01_discovery.md passes

Do not start coding. Discovery only.
```
