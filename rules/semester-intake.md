# Semester intake: syllabi and the Canvas calendar

## Inputs, in this order
1. The Canvas calendar (.ics). It defines the student's courses and real due dates.
2. One syllabus per course found in the calendar (PDF, Word, Google Doc export). The
   student attaches each syllabus to its course, so the course is already known: never
   re-match a syllabus to a different course. A course may have no syllabus.

## From each syllabus, extract per course
- Course code and title, and the date of the first class if stated.
- The class schedule, one entry per class session, in order. Most syllabi have a session
  table or a week-by-week list; read every row. For each session: its number, date (or
  week), title, the case or lecture it is built on, the industry or setting, the topics or
  questions it covers, and the required preparation (readings, cases, chapters).
  A session marked TBA still gets an entry if it lists topics.
- Assessments: name, type (quiz, exam, assignment, project, presentation, participation),
  date or week, weight.
Record the page each item came from. If a field is not in the syllabus, leave it empty;
never fill it with a guess.

## From the Canvas calendar
- Each event's title, course code (in square brackets in the title), start or due time.
- Convert times from UTC to the student's time zone before showing them.
- An all-day item is due by the end of that day in the student's time zone.
- Ignore: placeholder or "TBD" events with no date, attendance records, items from past
  terms, and duplicate section copies of the same event.
- Group events by the course code in square brackets. Courses with no syllabus still
  count; show them under their course code and let the student type the course name.

## Building the semester
The tree follows the class, not just the deadlines. It has three kinds of node:
- Class prep (lesson): one per class session, dated on the class day, so the student
  arrives having worked through that session's case and topics. A Canvas event for the
  same class (same day, same subject) is the same node, not a second one. Canvas items
  that are not classes (assignments due) stay their own nodes.
- Review (lesson): retrieval practice on sessions already taught. One before each graded
  checkpoint, covering the sessions since the previous checkpoint, and one after every 4
  sessions in a long stretch with no checkpoint. Reviews add no new material.
- Checkpoint: each graded item (exam, quiz, assignment, project), with its weight. Items in
  the syllabus but not in Canvas are included and marked as syllabus-only.
Order nodes by when they are taught and due, never by a priority score. Lessons lead into
the checkpoint they prepare for.

## Conflicts
- When the syllabus and Canvas disagree on a date, prefer Canvas, and show the conflict on
  the confirm screen with both values so the student can choose.
- When an item's description contains a date that disagrees with its Canvas date (for
  example a year left over from an old term), trust the Canvas date and flag it.
- Never silently resolve a conflict.

## Confirm screen
- Show courses, item counts, the next real deadline per course, and every conflict.
- Ask only for minutes available per day (10, 20 or 30). Never ask for task durations.
