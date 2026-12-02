# Interest selection: picking the angle for a lesson

For each lesson, choose the single best angle: one level of one interest path, one real
entity at that level (a studio, team, company, person, event), and one lens.

## 1. List candidates
For every interest path the student has, take every level, broad to specific:
  Gaming › PC › Shooters › Looter shooters › Destiny 2
Pair each level with each lens in lenses.md. Add related real entities at each level
(e.g. for Looter shooters: Bungie, Digital Extremes, Gearbox). Only name entities you
are sure exist; research.md confirms them.

## 2. Shortlist, research, then score (1 to 5 each)
Score Fit, Specificity and Variety first and shortlist the top 3. Research those 3
(research.md), then score Grounding from the fact sheet.
- Fit: a true, direct connection exists between the concept and this angle. The concept
  must be the point of the scene, not decoration.
- Grounding: research.md found sourced facts for what the scene needs.
- Specificity: more specific levels score higher (Destiny 2 > Looter shooters > Gaming).
- Variety: lower the score if this level and lens were used in the last 3 lessons.
Fit and Grounding are gates: any candidate scoring below 3 on either is out.

## 3. Choose, in this order of preference
1. The student's most specific level, with a grounded fact.
   "Bungie sells paid expansions for Destiny 2."
2. Another real entity at the same or the next level up in the same path, with a grounded
   fact. Use this when the student's pick lacks public facts the concept needs (e.g. a
   publicly listed publisher for real revenue figures).
3. The student's pick, framed as a clear hypothetical: "a studio like Bungie would…".
   Use only when the story fits but the specific fact cannot be sourced.
4. A broader level of the same path (Looter shooters, then Gaming).
5. The same steps on the student's other interests.
6. A neutral real-world setting, if nothing above fits honestly.
Never force a weak connection to stay specific. An honest broader angle beats a false
specific one.

## 4. Keep the student's world in view
- When you swap to another entity (step 2), keep the student's pick as the hook where it
  fits, and bring in the other entity for the part that needs hard facts.
- Stay inside the student's path. Another looter-shooter studio still feels like their
  world; an unrelated company does not.
- Say why in one line when you swap or step up, e.g. "Bungie doesn't publish this, so
  here's how a studio that does handles it."

## 5. Output
Return JSON:
{
  "interest_path": [...],
  "level": "Destiny 2",
  "entity": "Bungie",
  "lens": "the business",
  "hook_entity": "Destiny 2",
  "facts_used": ["fact ids from the fact sheet"],
  "why": "one sentence the student can read",
  "scores": {"fit": 5, "grounding": 4, "specificity": 5, "variety": 4},
  "fallback_used": 1
}
