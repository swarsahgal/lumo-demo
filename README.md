# Lumo demo

Lumo turns a student's real course material into short, game-like skill paths set in the
real world of what they love. Same concepts, same answers, a context they want to spend
time in. Built for Cornell Tech Product Studio (TECH 5900) Demo Day.

**Live demo:** https://swarsahgal.github.io/lumo-demo/

## How it works

1. **Semester:** upload syllabi (PDF, Word, text) and your Canvas calendar `.ics`. Every
   course becomes a skill tree ordered by real due dates.
2. **Materials:** add lecture slides, readings or notes per course (optional; lessons
   without material are marked "Syllabus only" with an accuracy disclaimer).
3. **Interests:** type anything; the agent suggests more specific branches each pick
   (gaming › PC › shooters › looter shooters › Destiny 2). Up to 3.
4. **Lesson pipeline** (live agent, Claude API):
   - read the material → lock the course facts with source pages
   - weigh every level of every interest × lens (how it's made, the business, the
     numbers, the people) → research the top angles with web search → choose one
   - write the skill path: hook → 3 concepts → practice → boss → reward
   - independent check of course facts and world facts, with one automatic fix round
5. **Play:** wrong answers get a reframe from another angle and a hint ladder that ends at
   the source passage. Interest swap rebuilds a card in another world with the same
   locked facts.

The agent's rules live in [`rules/`](rules/) as plain markdown and are loaded into each
pipeline step at runtime. Edit them to change the agent's behaviour, no code changes.

## Running it

- **Live mode:** open the page, go to Settings, paste an Anthropic API key, Test key.
  The key is stored only in your browser and sent only to `api.anthropic.com`.
  Web search must be enabled for your organization in the Claude Console.
- **Demo mode:** "Try demo mode" on the landing page. Uses the sample Fall 2026 calendar
  and a pre-built TECHIE 5310 Strategy lesson (Destiny 2 · the business). No key and no
  network calls to Claude: use it as the stage backup.
- **Demo "today":** Settings › Demo "today" (defaults to Aug 19, 2026).

Run locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Security note

This is a demo: the API key lives in the browser. Use a key with a low spending limit,
don't share the page with your key saved, and remove it on shared machines
(Settings › Remove key). For a public launch, move the Claude calls behind a small
server or serverless function that holds the key.

## Files

```
index.html          app shell
css/styles.css      design system (navy + electric blue, gold for rewards)
js/app.js           views, state, lesson player
js/api.js           Claude API client and lesson pipeline
js/ics.js           Canvas calendar parser
js/files.js         PDF / Word / text extraction in the browser
js/mock.js          demo-mode data
rules/*.md          agent rules loaded at runtime
data/               sample calendar (titles and dates only) and course names
```
