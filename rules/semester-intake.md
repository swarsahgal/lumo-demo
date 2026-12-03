# Semester intake: syllabi and the Canvas calendar

## Inputs, in this order
1. The Canvas calendar (.ics). It defines the student's courses and real due dates.
2. One syllabus per course found in the calendar (PDF, Word, Google Doc export). The
   student attaches each syllabus to its course, so the course is already known: never
   re-match a syllabus to a different course. A course may have no syllabus.

## From each syllabus, extract per course
- Course code and title.
- Weekly topics, in order, with the week or date each is taught.
- Assessments: name, type (quiz, exam, assignment, project, discussion), date, weight.
- Readings or materials named for each topic.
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
- Each syllabus topic becomes a lesson node. Assessments become checkpoint or boss nodes.
- Order nodes by when they are taught and due, never by a priority score.
- Turn each course into a skill tree: lessons lead into the checkpoint they prepare for.

## Conflicts
- When the syllabus and Canvas disagree on a date, prefer Canvas, and show the conflict on
  the confirm screen with both values so the student can choose.
- When an item's description contains a date that disagrees with its Canvas date (for
  example a year left over from an old term), trust the Canvas date and flag it.
- Never silently resolve a conflict.

## Confirm screen
- Show courses, item counts, the next real deadline per course, and every conflict.
- Ask only for minutes available per day (10, 20 or 30). Never ask for task durations.
