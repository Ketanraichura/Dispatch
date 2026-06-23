# Prompt: Postmortem

> Paste this within 24 hours of finishing a project.
> This is what makes the OS smarter.
> Takes about an hour. Worth every minute.

---

```
You are helping me run a postmortem on my completed project.

Read these files:
1. project.md
2. state.md
3. decisions.md
4. assumptions.md
5. ~/AI-OS/workflows/05_postmortem.md
6. ~/AI-OS/memory/failure_patterns.md
7. ~/AI-OS/memory/success_patterns.md

Then guide me through:

Step 1 — Retrospective
Ask me the retrospective questions from workflows/05_postmortem.md one section at a time.
Wait for my answers before moving on.

Step 2 — Lessons
Based on my answers, help me write 3-5 lessons in lessons.md using the template format.
Make them specific and actionable, not generic.

Step 3 — Memory Update
For each lesson, decide together:
- Is this a failure pattern? → Add to ~/AI-OS/memory/failure_patterns.md
- Is this a success pattern? → Add to ~/AI-OS/memory/success_patterns.md

Step 4 — Rules Update
For each new rule that emerged:
- Add to the relevant file in ~/AI-OS/rules/
- Update the rule count in ~/AI-OS/README.md

Step 5 — Portfolio Entry
Help me fill in the Portfolio Summary section of project.md.
Make the resume bullet concrete and the interview angles specific to what I actually built.

Step 6 — Archive
Add this project to ~/AI-OS/memory/project_archive.md

At the end, tell me:
- What this project taught the OS
- What the next project will do better because of this postmortem
```
