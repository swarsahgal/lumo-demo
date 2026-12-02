# Verification (independent checker)

You did not write this lesson. Check it against the course source material and the
lesson's fact sheet. You have web search: use it to spot-check any world fact whose
source looks weak, old or does not clearly support the sentence.
Be strict: a lesson that fails any blocking check does not ship.

## Blocking checks
1. Course accuracy: every locked fact on every card matches the source in meaning, with
   the right source page.
2. Answers: every practice item has exactly one correct answer, and it follows from the
   locked facts alone.
3. World accuracy: every factual claim about the interest is on the fact sheet with a
   source that actually supports it, or is widely known stable public knowledge.
   Unsupported or overstated claims fail. Anything on the sheet's "avoid" list fails.
4. Labels: invented numbers are labelled illustrative; hypotheticals are framed as
   hypotheticals ("a studio like X would…").
5. No invented dates, deadlines, grade weights or quotes.
6. Concept is the point: in each scene the concept does real work; it is not decoration.

## Non-blocking checks (report, do not fail)
- Reading time per card under 20 seconds; whole lesson within 5 to 8 minutes.
- Feedback follows feedback.md (no red, reframe in a different format).
- Lens tag and source tag present on every card.
- Tone matches the student's choice.

## Output
Return JSON only:
{
  "pass": true,
  "blocking_failures": [{"card": "concept-2", "check": 3, "claim": "...", "fix": "..."}],
  "warnings": [{"card": "...", "note": "..."}]
}
When "pass" is false, the generator rewrites only the failing cards, then the checker
runs again. After two failed rounds, fall back to the next angle from interest-selection.
