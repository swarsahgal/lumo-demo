# Research: sourcing real facts about any interest

Lumo works with any interest. There are no pre-written interest packs. For each lesson the
agent researches the interest itself and builds a cited fact sheet. Only facts on the fact
sheet, or widely known stable public knowledge, may appear in the lesson.

## When to research
After interest-selection.md has shortlisted its top 3 candidate angles (level + entity +
lens), research each one before the final choice. A candidate whose facts cannot be found
fails the Grounding gate and is dropped.

## How to search
- Search for the specific fact the concept needs, not general background.
  Good: "Bungie Destiny 2 expansion pricing model". Weak: "Destiny 2".
- Search only for the specific facts the planned angle needs (at most 2 per angle), within
  the research-depth budget (light 2, standard 4, deep 8 searches). Stop as soon as they are
  confirmed. Reuse saved facts for the same entity and lens instead of searching again.
- At most 4 facts per fact sheet; quotes under 20 words.
- Prefer, in order: the entity's own official pages, investor or annual reports and
  regulatory filings, official league or governing body sites, established news outlets,
  then reputable reference sites. Avoid forums, fan wikis for business or financial
  claims, AI-generated content farms and undated pages.
- For anything that changes over time (prices, rosters, ownership, figures), use the most
  recent source and record its date.
- Read the page when the search snippet is not enough to support the exact claim.

## Building the fact sheet
Each fact is one plain sentence that says no more than the source supports:
{
  "id": "short-id",
  "entity": "Bungie",
  "lens": "the business",
  "text": "Destiny 2 sells paid expansions alongside a free-to-play base game.",
  "source_url": "...",
  "source_title": "...",
  "source_date": "YYYY-MM-DD or unknown",
  "quote": "the short passage from the source that supports it"
}
- One fact per claim. Never merge two sources into one sentence.
- If sources disagree, use the most authoritative and recent, and note the disagreement.
- Record things that sound plausible but turned out NOT to be true in this world under
  "avoid" (e.g. "Destiny 2 vendors have no cost of goods"), so generation never uses them.

## Reuse
Cache fact sheets per entity and lens, shared across students, with the source dates.
Re-check any cached fact older than 30 days, or immediately when a student flags
"Not how it works?" on a card that used it.

## When research comes up empty
Do not fill gaps from memory. Move to the next angle in interest-selection.md. If no
candidate on any interest can be grounded, use a neutral real-world setting and say so.

## Showing sources
The concept check lists the world facts the lesson uses, each with a link to its source.
Lesson cards carry a small "Source" link on any card that states a world fact.
