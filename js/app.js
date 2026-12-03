import { esc, icon, LOGO, setupHeader, toast } from './ui.js?v=202612031130';
import { parseICS, groupByCourse, daysBetween, fmtDate, classify } from './ics.js?v=202612031130';
import { extractText, markParts, ACCEPT } from './files.js?v=202612031130';
import * as api from './api.js?v=202612031130';
import { settings } from './api.js?v=202612031130';
import { track, demoLink, invite } from './track.js?v=202612031130';
import { DEMO_CODE, DEMO_TITLE, DEMO_TODAY, DEMO_META, DEMO_SYLLABUS, DEMO_FILES, DEMO_SYLLABI } from './demo-data.js?v=202612031130';

const $app = document.getElementById('app');
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
const XP = { item: 10, retry: 5, boss: 20, explain: 30, clear: 20 };

// ---------------- State ----------------
// "Today" for planning: the date set in Settings (kept across resets), else the real date.
// Demo mode keeps its own fixed date in S.today.
function savedToday() {
  const v = localStorage.getItem('lumo.today');
  if (/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return v;
  const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const blank = () => ({
  view: 'landing', today: savedToday(), syllabi: {}, icsText: '', icsName: '', sampleCourses: null,
  courses: [], manual: [], minutes: 20, materials: {}, interests: [], tone: 'Hype', formats: ['Read', 'Hands-on'],
  courseTitles: {}, lessons: {}, xp: 0, cleared: {}, cards: [], recentAngles: [], flags: [], selectedCourse: null, selectedNode: null,
});
let S = load();
let T = {}; // transient (not saved): drill-down, pipeline, lesson play state

function load() {
  try {
    const s = { ...blank(), ...JSON.parse(localStorage.getItem('lumo.state') || '{}') };
    if (Array.isArray(s.syllabi)) s.syllabi = {}; // old shape: one unsorted list
    return s;
  } catch { return blank(); }
}
function save() {
  try { localStorage.setItem('lumo.state', JSON.stringify(S)); }
  catch { toast('Browser storage is full: progress will reset on reload. Remove some large files.'); }
}
function go(view, extra = {}) { if (view !== S.view) track('view', { view, node: S.activeNode || '' }); Object.assign(S, extra, { view }); save(); render(); window.scrollTo(0, 0); }
const today = () => { const [y, m, d] = (S.demo ? S.today : localStorage.getItem('lumo.today') || S.today).split('-').map(Number); return new Date(y, m - 1, d, 9, 0); };
const events = () => (S.icsText ? parseICS(S.icsText) : []);
function courseList() {
  // Canvas feeds hold years of history: keep the courses with items within about a semester of
  // "today" (Settings), so a past semester works by setting the date inside it.
  const t = today(), lo = addDays(t, -150), hi = addDays(t, 240);
  const groups = groupByCourse(events().filter((e) => e.date >= addDays(lo, -90) && e.date <= addDays(hi, 60)))
    .filter((g) => g.events.some((e) => e.date >= lo && e.date <= hi));
  // Classes added by hand on the calendar step have no Canvas items: their syllabus dates them.
  for (const code of S.manual || []) if (!groups.some((g) => sameCourse(g.code, code))) groups.push({ code, events: [], manual: true });
  return groups.map((g) => {
    const meta = S.courses.find((c) => sameCourse(c.code, g.code)) || (S.sampleCourses || {})[g.code] || {};
    const fromSyllabus = (S.syllabi[g.code] || []).length > 0;
    const plan = syllabusPlan(g.events, meta);
    // Canvas items that are work time or presentations get no lesson, syllabus or not.
    const asMarker = (e) => (e.type === 'lesson' && (WORK.test(e.title) || PRESENT.test(e.title)) ? { type: 'marker', kind: PRESENT.test(e.title) ? 'presentation' : 'work' } : {});
    const evs = g.events.map((e) => ({ ...e, ...asMarker(e), ...(plan.byEvent.get(e.uid) || {}) }));
    const extras = plan.extras.concat(reviewNodes([...evs, ...plan.extras]));
    const upcoming = evs.filter((e) => e.date >= startOfDay(today()));
    // A class added by hand has no calendar items, so its next item comes from the syllabus.
    const next = evs.length ? upcoming[0] : extras.filter((e) => e.date >= startOfDay(today())).sort((a, b) => a.date - b.date)[0];
    return { code: g.code, title: (S.courseTitles || {})[g.code] || meta.title || '', topics: sessionsOf(meta), assessments: meta.assessments || [], hasSyllabus: fromSyllabus,
      events: evs, extras, upcoming, next, manual: !!g.manual };
  }).sort((a, b) => (a.next?.date || 9e15) - (b.next?.date || 9e15));
}
const norm = (c) => String(c || '').replace(/\s+/g, '').toUpperCase();
// Match "TECHIE 5310", "TECHIE5310", "TECHIE 5310 / 5795" or a bare "5310" to the same course.
function sameCourse(a, b) {
  const A = norm(a), B = norm(b);
  if (!A || !B) return false;
  if (A === B || A.includes(B) || B.includes(A)) return true;
  const na = A.match(/\d{4}/g) || [], nb = B.match(/\d{4}/g) || [];
  return na.some((x) => nb.includes(x));
}
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// ---------------- Syllabus + calendar ----------------
// Canvas sets the dates. The syllabus adds what each class covers, what each graded item
// is worth, and graded items Canvas doesn't list. When the two disagree, Canvas wins and
// the conflict is shown on the node.
const SYLLABUS_V = 4; // bump when readSyllabus returns new fields, so syllabi are read again
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function calendarRange(c) { const ds = c.events.map((e) => e.date); return ds.length ? { from: isoDay(ds[0]), to: isoDay(ds[ds.length - 1]) } : { today: isoDay(today()) }; }
const mondayOf = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function parseDay(v) { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59) : null; }
const weekNum = (v) => { const m = String(v || '').match(/\d+/); return m ? +m[0] : null; };
// A syllabus item's date: its own date if given, else the Monday of its week, counting
// week 1 as the week of the first class (syllabus start date, else the first Canvas event).
function whenOf(item, anchor) {
  const d = parseDay(item.date); if (d) return { date: d, exact: true };
  const w = weekNum(item.week); if (w == null || w < 1 || w > 30) return null;
  const x = new Date(anchor); x.setDate(x.getDate() + 7 * (w - 1)); return { date: x, exact: false };
}
const sameWeek = (a, b) => +mondayOf(a) === +mondayOf(b);
const overlap = (a, b) => { const kb = new Set(keywords(b)); return keywords(a).filter((k) => kb.has(k)).length; };
const NOT_A_CHECKPOINT = /participation|attendance|engagement/i;
// One entry per class meeting. Syllabi read before format 3 stored weekly "topics" instead.
function sessionsOf(meta) {
  if (meta.sessions?.length) return meta.sessions;
  return (meta.topics || []).map((t) => ({ week: t.week, date: t.date, title: t.title, topics: [], prep: [], page: t.page }));
}
const TBA = /^(tba|tbd|to be (announced|determined))\.?$/i;
function sessionTitle(s) {
  const t = String(s.title || '').trim();
  if (t && !TBA.test(t)) return t;
  const first = (s.topics || []).find(Boolean);
  return first ? `${s.session ? `Session ${s.session}: ` : ''}${first}` : '';
}
// A Canvas item that is the class itself (not an assignment due that day).
const CLASSLIKE = /\b(session|class|lecture|seminar|discussion|module)\b|\bweek\s*\d/i;
const classInfo = (s, title) => ({ session: true, kind: 'class', sessionNo: s.session ? String(s.session) : '', sessionTitle: title,
  case: s.case || '', industry: s.industry || '', topics: (s.topics || []).filter(Boolean), prep: (s.prep || []).filter(Boolean), topicPages: s.page ? [s.page] : [] });

// What a schedule row is. The syllabus read says so; older reads fall back to the title.
const NO_CLASS = /\bno class\b|\bholiday\b|\bbreak\b|\brecess\b|thanksgiving|\bcancell?ed\b|no meeting|reading (day|period)/i;
const WORK = /\bwork (day|session|time)\b|studio time|\blab time\b|open studio|maker day|build day|hackathon/i;
const PRESENT = /\bcrits?\b|critique|demo day|presentations?\b|\bpitch(es)?\b|showcase/i;
const IN_CLASS_EXAM = /\bexam\b|\bmidterm\b|\bquiz\b/i;
function kindOf(s, title) {
  const k = String(s.kind || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (['teaching', 'work', 'presentation', 'exam', 'no_class'].includes(k)) return k;
  const t = `${title} ${s.case || ''}`;
  return NO_CLASS.test(t) ? 'no_class' : IN_CLASS_EXAM.test(title) ? 'exam' : WORK.test(t) ? 'work' : PRESENT.test(t) ? 'presentation' : 'teaching';
}
const DAY_IX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const meetingDays = (meta) => [...new Set((meta.meeting_days || []).map((d) => DAY_IX[String(d).toLowerCase().slice(0, 3)]).filter((d) => d != null))].sort();
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Dates for every schedule row. Exact dates are kept. A row with only a week goes on that
// week's k-th meeting day (Monday if the meeting days are unknown). Rows with neither are
// spread in order across the course's class days. Everything not exact is marked approx.
function placeSessions(sessions, meta, anchor, endDate) {
  const days = meetingDays(meta);
  const slotOf = (week, k) => { const mon = addDays(anchor, 7 * (week - 1)); return days.length ? addDays(mon, (days[Math.min(k, days.length - 1)] + 6) % 7) : mon; };
  const perWeek = new Map(); const out = [];
  const undated = sessions.filter((s) => !parseDay(s.date) && weekNum(s.week) == null);
  let slots = [];
  if (undated.length) {
    for (let w = 1; slotOf(w, 0) <= endDate && w <= 30; w++) for (let k = 0; k < Math.max(1, days.length); k++) { const d = slotOf(w, k); if (d <= endDate) slots.push(d); }
    if (!slots.length) slots = [anchor];
  }
  let u = 0, prev = null;
  for (const s of sessions) {
    const d = parseDay(s.date);
    if (d) { out.push({ date: d, exact: true }); prev = d; continue; }
    const w = weekNum(s.week);
    if (w != null && w >= 1 && w <= 30) {
      const k = perWeek.get(w) || 0; perWeek.set(w, k + 1);
      const x = slotOf(w, k); out.push({ date: x, exact: false, week: true }); prev = x; continue;
    }
    if (sessions.length === undated.length) { const x = slots[Math.floor((u++ * slots.length) / undated.length)]; out.push({ date: x, exact: false }); prev = x; continue; }
    out.push(prev ? { date: prev, exact: false } : null);
  }
  return out;
}

function syllabusPlan(events, meta) {
  const byEvent = new Map(); const extras = [];
  const sessions = sessionsOf(meta);
  if (!sessions.length && !meta.assessments?.length) return { byEvent, extras };
  // Week 1 is the week of the first class: the syllabus start date, else its first dated
  // session, else the first Canvas item that looks like a class, else the first Canvas item.
  const firstDated = sessions.map((x) => parseDay(x.date)).filter(Boolean).sort((a, b) => a - b)[0];
  const firstClass = events.find((e) => e.type === 'lesson' && CLASSLIKE.test(e.title))?.date;
  const anchor = mondayOf(parseDay(meta.start_date) || firstDated || firstClass || events[0]?.date || today());
  const endDate = events.length ? events[events.length - 1].date : addDays(anchor, 7 * 14);
  const put = (uid, o) => byEvent.set(uid, { ...(byEvent.get(uid) || {}), ...o });
  const lessons = events.filter((x) => x.type === 'lesson');
  const placed = placeSessions(sessions, meta, anchor, endDate);

  // Teaching sessions: a dated one that Canvas also lists (same day, same subject or a
  // class-like title) merges into that Canvas item; otherwise it becomes its own prep node.
  // One with only a week attaches to that week's Canvas classes (not assignments), if any.
  // Work sessions and presentations become plain markers (no lesson); a Canvas item for the
  // same class turns into that marker. No-class rows and in-class exams are dropped (exams
  // come from the graded items).
  const ss = sessions.map((s, i) => ({ s, i, title: sessionTitle(s), when: placed[i] })).filter((x) => x.title && x.when);
  const weekOnly = new Map();
  for (const x of ss) {
    const kind = kindOf(x.s, x.title);
    if (kind === 'no_class' || kind === 'exam') continue;
    const label = [x.title, x.s.case, ...(x.s.topics || [])].join(' ');
    const sameDay = (ev) => isoDay(ev.date) === isoDay(x.when.date) && !byEvent.get(ev.uid)?.session;
    if (kind !== 'teaching') {
      const marker = { ...classInfo(x.s, x.title), type: 'marker', kind };
      // A graded Canvas item for the same thing (e.g. Demo Day) already stands for it.
      if (x.when.exact && events.some((ev) => ev.type !== 'lesson' && isoDay(ev.date) === isoDay(x.when.date) && overlap(label, ev.title) > 0)) continue;
      const e = x.when.exact && lessons.find((ev) => sameDay(ev) && (overlap(label, ev.title) > 0 || WORK.test(ev.title) || PRESENT.test(ev.title) || CLASSLIKE.test(ev.title)));
      if (e) put(e.uid, marker);
      else extras.push({ uid: `syl:${x.s.session ? 's' + x.s.session : x.title}:${isoDay(x.when.date)}`, title: x.title, date: new Date(new Date(x.when.date).setHours(8, 0, 0, 0)), ...marker, fromSyllabus: true, approx: !x.when.exact });
      continue;
    }
    if (x.when.exact) {
      const e = lessons.find((ev) => sameDay(ev) && (overlap(label, ev.title) > 0 || CLASSLIKE.test(ev.title)));
      if (e) { put(e.uid, classInfo(x.s, x.title)); continue; }
    } else if (x.when.week) {
      const inWeek = lessons.filter((ev) => sameWeek(ev.date, x.when.date) && CLASSLIKE.test(ev.title) && !byEvent.get(ev.uid)?.session);
      if (inWeek.length) { const k = +mondayOf(x.when.date); (weekOnly.get(k) || weekOnly.set(k, { evs: inWeek, xs: [] }).get(k)).xs.push(x); continue; }
    }
    const d = new Date(x.when.date); d.setHours(8, 0, 0, 0);
    extras.push({ uid: `syl:${x.s.session ? 's' + x.s.session : x.title}:${isoDay(d)}`, title: x.title, date: d, type: 'lesson', ...classInfo(x.s, x.title), fromSyllabus: true, approx: !x.when.exact });
  }
  for (const { evs, xs } of weekOnly.values()) {
    for (const e of evs) {
      const pick = xs.map((x) => [x, overlap(x.title, e.title)]).filter(([, o]) => o > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x)[0];
      const chosen = pick ? [pick] : xs;
      put(e.uid, { topics: chosen.map((x) => x.title), topicPages: chosen.map((x) => x.s.page).filter(Boolean), topicWeek: weekNum(chosen[0].s.week) });
    }
  }

  // Graded items -> the matching Canvas event (weight, date conflicts), or a new checkpoint.
  for (const a of meta.assessments || []) {
    if (!a.name || NOT_A_CHECKPOINT.test(a.name) || a.type === 'participation') continue;
    const when = whenOf(a, anchor);
    // An undated item that names several Canvas items ("Milestone reviews: 50%") is a share
    // of the grade spread across them, so each shows "part of 50%".
    if (!when) {
      const all = events.filter((e) => e.type !== 'marker' && overlap(a.name, e.title) > 0 && !byEvent.get(e.uid)?.weight);
      if (all.length > 1) { for (const e of all) put(e.uid, { weight: a.weight ? `part of ${a.weight}` : '', sylPage: a.page || '' }); continue; }
    }
    let best = null, score = 0;
    for (const e of events) {
      const days = when ? Math.abs(daysBetween(when.date, e.date)) : 0;
      if (when && days > (when.exact ? 3 : 7)) continue;
      const sc = overlap(a.name, e.title) + (e.type !== 'lesson' && classify(a.name) === e.type && days <= 1 ? 1 : 0);
      if (sc > score) { best = e; score = sc; }
    }
    if (best) {
      const o = { weight: a.weight || '', sylPage: a.page || '' };
      if (when?.exact && isoDay(when.date) !== isoDay(best.date)) o.conflict = `The syllabus says ${fmtDate(when.date)}; Canvas says ${fmtDate(best.date)}. Showing the Canvas date.`;
      put(best.uid, o);
    } else if (when) {
      const type = (a.type ? a.type === 'exam' : classify(a.name) === 'exam') ? 'exam' : 'checkpoint';
      extras.push({ uid: `syl:${a.name}:${isoDay(when.date)}`, title: a.name, date: when.date, type, weight: a.weight || '', sylPage: a.page || '', fromSyllabus: true, approx: !when.exact });
    }
  }

  // When the syllabus lists the classes, the lessons come from it. Any other Canvas item is a
  // deliverable: a checkpoint if it carries a weight, otherwise a "due" marker with no lesson.
  if (ss.some((x) => kindOf(x.s, x.title) === 'teaching')) {
    for (const e of lessons) {
      const o = byEvent.get(e.uid) || {};
      if (o.session || WORK.test(e.title) || PRESENT.test(e.title)) continue;
      put(e.uid, o.weight ? { type: 'checkpoint' } : { type: 'marker', kind: 'due' });
    }
  }
  return { byEvent, extras };
}

// Review nodes: retrieval practice on class sessions already taught. Before each graded
// checkpoint: an exam reviews every session since the last exam, anything else the sessions
// since the last review. In a long stretch with no checkpoint, a review after every 4
// sessions (skipped when a graded checkpoint is less than a week away, since its review
// will cover them). Only courses with syllabus sessions get them.
const GRADED = /exam|midterm|final|quiz|test\b/i;
const NOT_STUDIED_FOR = /peer review|survey|feedback|course evaluation|attendance|participation/i;
const shortName = (t) => String(t).split(/[:(]/)[0].trim() || t;
function reviewNodes(items) {
  const all = [...items].sort((a, b) => a.date - b.date);
  if (!all.some((x) => x.session)) return [];
  const graded = (x) => x.type !== 'lesson' && x.type !== 'marker' && !NOT_STUDIED_FOR.test(x.title) && (x.weight || GRADED.test(x.title));
  const out = []; let pending = []; let sinceExam = [];
  const label = (xs) => { const ns = xs.map((x) => x.sessionNo).filter(Boolean); return ns.length === xs.length ? `sessions ${ns[0]}${ns.length > 1 ? '–' + ns[ns.length - 1] : ''}` : `${xs.length} class${xs.length === 1 ? '' : 'es'}`; };
  const add = (date, title, xs, forTitle) => out.push({ uid: `review:${xs[0].uid}..${xs[xs.length - 1].uid}`, title, date, type: 'lesson', kind: 'review', fromSyllabus: true,
    forTitle: forTitle || '', covers: xs.map((x) => ({ id: x.uid, title: x.title, sessionNo: x.sessionNo || '' })), topics: xs.map((x) => x.title) });
  for (const x of all) {
    if (x.type === 'lesson' && x.session) {
      pending.push(x); sinceExam.push(x);
      const soon = all.find((y) => graded(y) && y.date > x.date && (y.date - x.date) < 7 * 864e5);
      if (pending.length >= 4 && !soon) { const d = new Date(x.date); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0); add(d, `Review: ${label(pending)}`, pending); pending = []; }
    } else if (graded(x)) {
      const isExam = x.type === 'exam';
      const xs = isExam ? sinceExam : pending;
      if (xs.length) {
        const d = new Date(x.date); d.setDate(d.getDate() - 1); d.setHours(18, 0, 0, 0);
        if (d <= xs[xs.length - 1].date) d.setTime(x.date.getTime() - 3600000);
        add(d, /review/i.test(x.title) ? `Get ready: ${shortName(x.title)}` : `Review for ${shortName(x.title)}`, xs, x.title);
      }
      pending = []; if (isExam) sinceExam = [];
    }
  }
  return out;
}

// ---------------- Render ----------------
function render() {
  const v = VIEWS[S.view] || VIEWS.landing;
  $app.innerHTML = v();
  if (T.afterRender) { const f = T.afterRender; T.afterRender = null; f(); }
}

const VIEWS = {
  landing() {
    return `<div style="min-height:100vh;display:flex;flex-direction:column">
    <header class="topbar" style="position:static;background:none;border:0">${LOGO}
      <div class="row"><button class="btn sec" data-act="settings">${icon('gear', 16)}Settings</button>
      ${S.courses.length || S.icsText ? `<button class="btn sec" data-act="go" data-to="tree">Continue my semester</button>` : ''}
      <button class="btn pri" data-act="start">Get started</button></div></header>
    <main class="main" style="padding-top:40px">
      <section class="row" style="gap:48px;align-items:center">
        <div class="col" style="flex:1 1 440px;gap:22px">
          <span class="tag">For undergrad and grad students</span>
          <h1 style="font-size:58px;line-height:1.02">Every lecture,<br>levelled up in<br><span style="color:#5B8CFF">your world.</span></h1>
          <p class="mut" style="font-size:18px;max-width:520px">Drop in your Canvas calendar and syllabi. Lumo turns each lecture into a skill path set in the real world of what you love: same concepts, same answers, a world you want to spend time in.</p>
          <div class="row"><button class="btn pri" data-act="start" style="min-height:56px;padding:0 28px;font-size:16px">Start with your semester ${icon('arrow')}</button>
          <button class="btn sec" data-act="demo" style="min-height:56px">Try demo mode</button></div>
          <p class="mut" style="font-size:13px">${settings.key ? 'API key saved in this browser.' : api.PROXY ? 'Live mode is ready, no key needed. Want a quick look instead? Try demo mode.' : 'Live mode needs an Anthropic API key (Settings). Demo mode runs without one.'}</p>
        </div>
        <div class="col" style="flex:1 1 380px">
          ${[['cal', 'Bring your semester', 'Your Canvas calendar and syllabi become skill trees with real deadlines.'],
            ['game', 'Tell us what you love', 'Type anything. Lumo helps you get specific, branch by branch.'],
            ['search', 'Grounded in the real world', 'The agent researches your interest and cites its sources. Course facts stay locked to your reading.'],
            ['tree', 'Clear the skill path', 'Hook, three concepts, a boss. One sitting, done.']].map(([i, t, d]) =>
            `<div class="c2 pad-s row" style="gap:14px;flex-wrap:nowrap"><div class="ibox">${icon(i, 22, '#5B8CFF')}</div><div><strong>${t}</strong><p class="mut" style="font-size:14px">${d}</p></div></div>`).join('')}
        </div>
      </section>
    </main></div>`;
  },

  syllabi() {
    const cl = courseList();
    if (!cl.length) return `${setupHeader(2)}<main class="main narrow"><h1>Add your courses first</h1><p class="mut">Add your Canvas calendar, or your classes and their syllabi, so Lumo knows which courses you're taking.</p><button class="btn pri" data-act="go" data-to="canvas" style="align-self:flex-start">Go to Canvas step</button></main>`;
    const done = cl.filter((c) => (S.syllabi[c.code] || []).length).length;
    return `${setupHeader(2)}<main class="main narrow">
      <div class="col"><span class="tag">Step 2 of 5</span><h1>Add a syllabus for each course</h1>
      <p class="mut" style="font-size:16px">${cl.some((c) => c.manual) ? `You have ${cl.length} course${cl.length === 1 ? '' : 's'}.` : `We found ${cl.length} course${cl.length === 1 ? '' : 's'} in your calendar.`} Drop each syllabus on its course. Lumo pulls the course name, weekly topics and grading weights. Skip any you don't have.</p></div>
      <section class="card" aria-label="Syllabus per course"><div class="row pad-s" style="justify-content:space-between"><strong>${done} of ${cl.length} courses have a syllabus</strong><span class="mut" style="font-size:13px">PDF, Word, PowerPoint, Excel or text · read in your browser</span></div>
      <ul class="list">${cl.map((c) => {
        const files = S.syllabi[c.code] || [];
        return `<li data-drop="sylfile" data-code="${esc(c.code)}" style="align-items:center">
          <div class="ibox" style="width:40px;height:40px;${files.length ? 'background:#13351F' : ''}">${files.length ? icon('check', 18, '#3BE08A', 3) : icon('file', 18, '#7FA6FF')}</div>
          <div style="flex:1 1 260px"><strong>${esc(c.code)}</strong> <span class="mut" style="font-size:13px">${c.events.length} deadlines${c.next ? ' · next ' + fmtDate(c.next.date) : ''}</span>
            <div class="row" style="margin-top:6px">${files.map((f, i) => `<span class="chip sm static">${icon('file', 13, '#7FA6FF')}${esc(f.name)}<button class="btn sm" style="min-height:24px;padding:0 4px" data-act="rmSyl" data-code="${esc(c.code)}" data-i="${i}" aria-label="Remove ${esc(f.name)}">${icon('x', 12)}</button></span>`).join('') || '<span class="mut" style="font-size:13px">Drop the syllabus here, or choose a file</span>'}</div></div>
          <label class="btn ${files.length ? 'sec' : 'pri'} sm">${icon('upload', 14)}${files.length ? 'Replace' : 'Add syllabus'}<input type="file" class="sr" accept="${ACCEPT}" data-in="sylfile" data-code="${esc(c.code)}"></label></li>`;
      }).join('')}</ul></section>
      </main>${footer('canvas', 'reading', done ? 'Continue' : 'Continue without syllabi')}`;
  },

  canvas() {
    const ev = events();
    const cl = courseList();
    const manual = cl.filter((c) => c.manual);
    const ready = ev.length || manual.some((c) => (S.syllabi[c.code] || []).length);
    return `${setupHeader(1)}<main class="main narrow">
      <div class="col"><span class="tag">Step 1 of 5</span><h1>Start with your Canvas calendar</h1><p class="mut" style="font-size:16px">Lumo finds every course and real due date in it. No calendar? Add your classes and their syllabi below instead.</p></div>
      ${dropzone('ics', 'Drop your Canvas .ics file', 'In Canvas: Calendar › Calendar Feed › download the file', false, '.ics')}
      <div class="row"><button class="btn sec" data-act="sampleIcs">${icon('cal', 16)}Use the sample Fall 2026 calendar</button>
      <span class="mut" style="font-size:13px">Feed links can't be fetched from a static page, so upload the file.</span></div>
      ${ev.length ? `<section class="card pad glowcard col"><div class="row" style="justify-content:space-between"><div class="row"><span class="dot done">${icon('check', 14, '#3BE08A', 3)}</span><strong class="d" style="font-size:20px">${ev.length} deadlines found</strong></div><span class="mut">${fmtDate(ev[0].date)} to ${fmtDate(ev[ev.length - 1].date)} · ${cl.length} courses</span></div>
        <div class="row">${cl.map((c) => `<span class="chip static">${esc(c.code)} <span class="mut">${c.events.length}</span></span>`).join('')}</div>
        <p class="mut" style="font-size:13px">${icon('shield', 14, '#7FA6FF')} Read in your browser. Lumo uses titles and dates only.</p></section>` : ''}
      <section class="card" aria-label="Add classes without a calendar">
        <div class="col pad-s" style="gap:4px"><strong>${ev.length ? 'Add a class that isn’t in your calendar' : 'No calendar? Add your classes'}</strong>
          <span class="mut" style="font-size:13px">Type the course code, then add its syllabus. Lumo dates each class from the syllabus schedule.</span></div>
        ${manual.length ? `<ul class="list">${manual.map((c) => { const files = S.syllabi[c.code] || []; return `<li data-drop="sylfile" data-code="${esc(c.code)}">
          <div class="ibox" style="width:40px;height:40px;${files.length ? 'background:#13351F' : ''}">${files.length ? icon('check', 18, '#3BE08A', 3) : icon('file', 18, '#7FA6FF')}</div>
          <div style="flex:1 1 220px;min-width:0"><strong>${esc(c.code)}</strong><div class="mut" style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${files.length ? esc(files[0].name) : 'Add the syllabus for this class'}</div></div>
          <label class="btn ${files.length ? 'sec' : 'pri'} sm">${icon('upload', 14)}${files.length ? 'Replace' : 'Add syllabus'}<input type="file" class="sr" accept="${ACCEPT}" data-in="sylfile" data-code="${esc(c.code)}"></label>
          <button class="btn sec sm iconbtn" data-act="rmCourse" data-code="${esc(c.code)}" aria-label="Remove ${esc(c.code)}">${icon('x', 14)}</button></li>`; }).join('')}</ul>` : ''}
        <form class="row pad-s" data-form="course" style="border-top:1px solid #1D2A52"><label class="sr" for="mcode">Course code</label>
          <input id="mcode" class="field" style="flex:1 1 220px;min-height:42px" placeholder="Course code, e.g. NBAY 5975" autocomplete="off">
          <button class="btn sec sm" type="submit">${icon('plus', 14)}Add class</button></form></section>
      </main>${footer('landing', ev.length ? 'syllabi' : 'reading', 'Continue', !ready)}`;
  },

  reading() {
    const p = T.semester || {};
    if (!p.started) T.afterRender = runSemester;
    const steps = [['Read your Canvas deadlines', p.ics, p.nIcs], ['Read each course syllabus', p.syl, p.nSyl], ['Built a skill tree per course', p.tree]];
    return `${setupHeader(2)}<main class="main narrow">
      <div class="row" style="gap:16px;flex-wrap:nowrap"><div class="orb">${icon('spark', 26, '#fff')}</div><div class="col" style="gap:4px"><h1>Growing your skill trees</h1><p class="mut">Watch it work.</p></div></div>
      ${progressList(steps)}
      ${p.error ? `<div class="note">${icon('alert', 18, '#FFB547')}<span>${esc(p.error)}</span></div>` : ''}
      <div class="card pad-s log" id="log">${esc((p.log || []).join('\n'))}</div>
      </main>${footer(events().length ? 'syllabi' : 'canvas', 'confirm', 'Review my semester', !p.done)}`;
  },

  confirm() {
    const cl = courseList();
    return `${setupHeader(3)}<main class="main">
      <div class="col"><span class="tag">Step 3 of 5</span><h1>Your semester, as a map</h1><p class="mut">Today in this demo: ${fmtDate(today())}. Course names come from your syllabi; edit any that are missing or wrong.</p></div>
      <div class="grid2">${cl.map((c) => `<div class="c2 pad-s col" style="gap:6px"><div class="row" style="justify-content:space-between"><strong>${esc(c.code)}</strong>
          ${c.hasSyllabus ? `<span class="ok" style="font-size:12px;font-weight:700">${icon('check', 13)} Syllabus</span>` : `<button class="chip sm" data-act="go" data-to="syllabi" style="color:#FFB547;border-color:#6B4E1A">${icon('upload', 13, '#FFB547')}No syllabus · add</button>`}</div>
        <label class="sr" for="ct-${esc(c.code)}">Course name for ${esc(c.code)}</label>
        <input id="ct-${esc(c.code)}" class="field" style="min-height:38px;font-size:14px" data-in="ctitle" data-code="${esc(c.code)}" value="${esc(c.title)}" placeholder="Add the course name">
        <span class="mut" style="font-size:13px">${c.manual ? 'Added by hand' : `${c.events.length} deadlines`}${c.topics.length ? ` · ${c.topics.length} classes from syllabus` : ''}</span>
        ${c.next ? `<span style="font-size:13px;font-weight:600;color:#FFB547">Next: ${esc(c.next.title)} · ${fmtDate(c.next.date)}</span>` : '<span class="mut" style="font-size:13px">Nothing upcoming</span>'}</div>`).join('')}</div>
      <section class="card pad col"><strong>Time you can give most days</strong>
        <div class="row" role="radiogroup" aria-label="Minutes per day">${[10, 20, 30].map((m) => `<button class="chip ${S.minutes === m ? 'sel' : ''}" role="radio" aria-checked="${S.minutes === m}" data-act="minutes" data-m="${m}">${m} min</button>`).join('')}</div>
        <p class="mut" style="font-size:13px">Change it any day. Lumo never asks how long a task will take.</p></section>
      </main>${footer('canvas', 'materials', 'Looks right')}`;
  },

  materials() {
    const cl = courseList();
    return `${setupHeader(4)}<main class="main narrow">
      <div class="row" style="justify-content:space-between;align-items:flex-end"><div class="col" style="max-width:620px"><span class="tag">Step 4 of 5 · optional</span><h1>Got lecture notes or course docs?</h1>
      <p class="mut" style="font-size:16px">Lessons are built from these. Lumo works out which lessons each file covers, and which pages go with each when one file spans several classes. Check it, or tick "whole course" for things like a handbook. You can also add notes from any lesson later.</p></div><button class="btn sec" data-act="go" data-to="interests">Skip for now</button></div>
      <section class="card"><ul class="list">${cl.map((c) => {
        const files = S.materials[c.code] || [];
        return `<li><div style="flex:1 1 260px;min-width:0"><strong>${esc(c.code)}</strong> <span class="mut" style="font-size:13px">${esc(c.title)}</span>
          <div class="col" style="margin-top:8px;gap:8px;min-width:0">${files.map((f, i) => `<div class="row" style="flex-wrap:nowrap;gap:8px;min-width:0"><span class="chip sm static" style="flex:0 1 auto;max-width:40%;min-width:0;flex-wrap:nowrap" title="${esc(f.name)}">${icon('file', 13, '#7FA6FF')}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${esc(f.name)}</span></span>
            ${coversPicker(c.code, f, i)}
            <button class="btn sec sm" style="flex:none" data-act="rmMat" data-code="${esc(c.code)}" data-i="${i}" aria-label="Remove ${esc(f.name)}">${icon('x', 12)}</button></div>`).join('') || '<span class="mut" style="font-size:13px">No files yet</span>'}</div></div>
          <label class="btn sec sm">${icon('plus', 14)}Add<input type="file" class="sr" multiple accept="${ACCEPT}" data-in="matfile" data-code="${esc(c.code)}"></label>
          <button class="btn sec sm" data-act="pasteMat" data-code="${esc(c.code)}">Paste text</button></li>`;
      }).join('')}</ul></section>
      <p class="mut" style="font-size:14px;display:flex;gap:10px">${icon('alert', 18, '#FFB547')}Lessons without material still show on your skill tree. Starting one asks for a file first, because lessons from the syllabus alone can be inaccurate.</p>
      </main>${footer('confirm', 'interests', 'Continue')}`;
  },

  interests() {
    const d = T.drill || { path: [], levels: [] };
    return `${setupHeader(5)}<main class="main">
      <div class="row" style="justify-content:space-between;align-items:flex-end;gap:20px">
        <div class="col"><span class="tag">Step 5 of 5</span><h1>What are you into?</h1><p class="mut" style="font-size:16px">Type anything. Each pick branches into something more specific. Stop when it feels like you. Up to 3.</p></div>
        <form class="row" style="flex:0 1 440px;flex-wrap:nowrap" data-form="interest"><label class="sr" for="int">Interest</label><input id="int" class="field" placeholder="e.g. gaming, basketball, baking" autocomplete="off" ${S.interests.length >= 3 ? 'disabled' : ''}><button class="btn pri" ${S.interests.length >= 3 ? 'disabled' : ''}>${icon('plus')}Add</button></form>
      </div>
      ${d.path.length ? `<section class="card pad" aria-label="Interest tree"><div class="row" style="align-items:stretch;flex-wrap:nowrap;overflow-x:auto;gap:10px">
        ${d.path.map((p, i) => `${i ? `<div style="padding-top:34px;color:#5B8CFF" aria-hidden="true">${icon('arrow', 20)}</div>` : ''}<div class="col" style="flex:0 0 160px;gap:10px"><span class="tag grey">${esc(d.labels?.[i] || (i ? 'Level ' + (i + 1) : 'You typed'))}</span>
          ${(d.options?.[i] || [p]).map((o) => `<button class="chip ${o === p ? (i === d.path.length - 1 ? 'goldsel' : 'sel') : ''}" data-act="pick" data-level="${i}" data-opt="${esc(o)}">${esc(o)}</button>`).join('')}</div>`).join('')}
        ${d.loading ? `<div style="padding-top:34px"><span class="spin"></span></div>` : d.next ? `<div style="padding-top:34px;color:#5B8CFF" aria-hidden="true">${icon('arrow', 20)}</div><div class="col" style="flex:0 0 170px;gap:10px"><span class="tag">${esc(d.next.label)}</span>${d.next.options.map((o) => `<button class="chip" data-act="pick" data-level="${d.path.length}" data-opt="${esc(o)}">${esc(o)}</button>`).join('')}
          <form data-form="other" class="row" style="flex-wrap:nowrap"><label class="sr" for="oth">Something else</label><input id="oth" class="field" style="min-height:38px;font-size:13px" placeholder="Something else…"></form></div>` : ''}
        </div>${d.declined ? `<p class="warn" style="margin-top:10px">${esc(d.declined)}</p>` : ''}
        <div class="row" style="margin-top:16px"><button class="btn pri" data-act="saveInterest">Done: ${esc(d.path[d.path.length - 1])}</button><button class="btn sec" data-act="clearDrill">Start over</button></div></section>` : ''}
      <div class="row" style="align-items:stretch">
        <section class="card pad col" style="flex:1 1 420px"><div class="row" style="justify-content:space-between"><strong>Your interests</strong><span class="mut">${S.interests.length} of 3</span></div>
          ${S.interests.map((p, i) => `<div class="c2 pad-s row" style="justify-content:space-between"><span style="font-weight:600">${p.map(esc).join(' › ')}</span><button class="btn sec sm" data-act="rmInterest" data-i="${i}" aria-label="Remove">${icon('x', 14)}</button></div>`).join('') || '<p class="mut">None yet</p>'}</section>
        <section class="card pad col" style="flex:1 1 300px"><strong>Tone</strong><div class="row">${['Hype', 'Chill', 'Witty'].map((t) => `<button class="chip ${S.tone === t ? 'sel' : ''}" data-act="tone" data-t="${t}">${t}</button>`).join('')}</div>
          <strong>Format mix</strong><div class="row">${['Read', 'Listen', 'Hands-on'].map((t) => `<button class="chip ${S.formats.includes(t) ? 'sel' : ''}" data-act="fmt" data-t="${t}">${t}</button>`).join('')}</div></section>
      </div></main>${footer('materials', 'tree', 'Open my skill trees', !S.interests.length)}`;
  },

  tree() { return appShell(treeView()); },
  insights() { return appShell(insightsView()); },
  building() { return buildingView(); },
  concept() { return conceptView(); },
  lesson() { return lessonView(); },
  complete() { return appShell(completeView()); },
  swap() { return appShell(swapView()); },
};

// ---------------- Shared pieces ----------------
function dropzone(kind, title, sub, multiple, accept = ACCEPT) {
  return `<label class="drop" data-drop="${kind}"><div class="ibox blue" style="width:56px;height:56px">${icon('upload', 26, '#fff')}</div>
    <div style="flex:1 1 300px"><strong style="font-size:17px">${title}</strong><p class="mut" style="font-size:14px">${sub}</p></div>
    <input type="file" class="sr" ${multiple ? 'multiple' : ''} accept="${accept}" data-in="${kind}"></label>`;
}
function footer(back, next, label, disabled = false) {
  return `<footer class="footer"><button class="btn sec" data-act="go" data-to="${back}">Back</button>
    <button class="btn pri" data-act="go" data-to="${next}" ${disabled ? 'disabled' : ''}>${label} ${icon('arrow')}</button></footer>`;
}
function progressList(steps) {
  return `<ol class="card list" style="padding:4px 0">${steps.map(([t, st, n]) => {
    const ic = st === 'done' ? icon('check', 18, '#3BE08A') : st === 'run' ? '<span class="spin"></span>' : st === 'err' ? icon('alert', 18, '#FFB547') : icon('clock', 18, '#5D6B95');
    return `<li class="${st === 'run' ? 'active' : ''}">${ic}<span style="flex:1;${st ? '' : 'color:#9AA8CF'};${st === 'run' ? 'font-weight:700' : ''}">${esc(t)}</span>${n ? `<span class="mut" style="font-size:13px">${esc(n)}</span>` : ''}</li>`;
  }).join('')}</ol>`;
}
function level() { const lvl = Math.floor(S.xp / 1000) + 1; return { lvl, pct: Math.round((S.xp % 1000) / 10) }; }
function appShell(inner) {
  const { lvl, pct } = level();
  const nextAll = courseList().filter((c) => c.next).map((c) => ({ c, e: c.next })).sort((a, b) => a.e.date - b.e.date)[0];
  return `<div class="app"><aside class="side">${LOGO}
    <div class="c2 pad-s col" style="gap:10px"><div class="row" style="flex-wrap:nowrap"><div class="dot" style="width:42px;height:42px;border:2px solid #5B8CFF;background:#1E2C5C">${icon('star', 18, '#FFC940')}</div><div><strong>You</strong><div class="goldt" style="font-size:12px;font-weight:700">Level ${lvl}</div></div></div>
      <div class="bar"><div class="fill" style="width:${pct}%;background:#FFC940;box-shadow:0 0 12px rgba(255,201,64,.7)"></div></div>
      <div class="row" style="justify-content:space-between;font-size:12px"><span class="mut">${S.xp} XP</span><span class="mut">${S.cards.length} cards</span></div></div>
    <nav class="col" style="gap:4px" aria-label="Main">
      <button class="navlink ${S.view === 'tree' ? 'on' : ''}" data-act="go" data-to="tree">${icon('tree', 18, S.view === 'tree' ? '#5B8CFF' : undefined)}Skill trees</button>
      <button class="navlink ${S.view === 'insights' ? 'on' : ''}" data-act="go" data-to="insights">${icon('chart', 18, S.view === 'insights' ? '#5B8CFF' : undefined)}Insights</button>
      <button class="navlink" data-act="go" data-to="interests">${icon('game', 18)}Interests</button>
      <button class="navlink" data-act="go" data-to="materials">${icon('file', 18)}Course materials</button>
      <button class="navlink" data-act="settings">${icon('gear', 18)}Settings</button></nav>
    ${nextAll ? `<div class="c2 pad-s col" style="margin-top:auto;gap:4px"><span class="tag">Next deadline</span><strong style="font-size:14px">${esc(nextAll.e.title)}</strong><span class="mut" style="font-size:12px">${esc(nextAll.c.code)} · ${fmtDate(nextAll.e.date)} · ${dayWord(daysBetween(today(), nextAll.e.date))}</span></div>` : ''}
    ${settings.demoMode ? '<span class="chip sm static goldchip">Demo mode</span>' : ''}
    </aside><div class="content">${inner}</div></div>`;
}
const dayWord = (n) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

// ---------------- Skill tree ----------------
function nodesFor(c, limit = 10, past = false) {
  const extra = (c.extras || []).filter((e) => past || e.date >= startOfDay(today()));
  const list = [...(past ? c.events : c.upcoming), ...extra].sort((a, b) => a.date - b.date).slice(0, limit).map((e) => ({
    kind: '', sessionNo: '', sessionTitle: '', case: '', industry: '', prep: [], covers: [], forTitle: '',
    topicPages: [], topicWeek: null, weight: '', sylPage: '', conflict: '',
    ...e, id: e.uid, code: c.code, date: e.date.toISOString(), topics: e.topics || [], session: !!e.session, fromSyllabus: !!e.fromSyllabus, approx: !!e.approx }));
  const nextLesson = list.find((n) => n.type === 'lesson' && !S.cleared[n.id]);
  return list.map((n) => ({ ...n, state: n.type === 'marker' ? 'marker' : S.cleared[n.id] ? 'done' : n.type !== 'lesson' ? 'boss' : n === nextLesson ? 'next' : 'open' }));
}
function treeView() {
  const cl = courseList();
  if (!cl.length) return `<main class="main"><h1>No calendar yet</h1><p class="mut">Add your Canvas calendar to grow your skill trees.</p><button class="btn pri" data-act="go" data-to="canvas" style="align-self:flex-start">Add calendar</button></main>`;
  if (S.selectedCourse === PLAN) return planView(cl);
  const c = cl.find((x) => x.code === S.selectedCourse) || cl[0];
  const nodes = nodesFor(c);
  const sel = nodes.find((n) => n.id === S.selectedNode) || nodes.find((n) => n.state === 'next') || nodes[0];
  const hasMatFor = (n) => settings.demoMode || materialFor(n).files.length > 0;
  const W = 620, gap = 118, xs = [310, 240, 310, 380];
  const pos = nodes.map((n, i) => ({ x: xs[i % 4], y: 60 + i * gap }));
  const H = Math.max(200, 60 + nodes.length * gap);
  const path = pos.map((p, i) => (i ? `C ${pos[i - 1].x} ${pos[i - 1].y + gap / 2} ${p.x} ${p.y - gap / 2} ${p.x} ${p.y}` : `M ${p.x} ${p.y}`)).join(' ');
  const nodeHtml = nodes.map((n, i) => {
    const p = pos[i]; const mk = n.type === 'marker'; const big = !mk && (n.state === 'next' || n.type !== 'lesson'); const sz = mk ? 54 : big ? 80 : 66;
    const need = n.type === 'lesson' && n.state !== 'done' && !settings.demoMode && !hasNotes(n) && !cachedLesson(n.id);
    const cls = mk ? 'marker' : n.state === 'done' ? 'done' : n.type !== 'lesson' ? 'boss' : n.state === 'next' ? (need ? 'next need' : 'next') : need ? 'need' : '';
    const ic = mk ? icon(n.kind === 'presentation' ? 'star' : n.kind === 'due' ? 'clock' : 'cal', 20, '#7C89B0') : n.state === 'done' ? icon('check', 26, '#3BE08A', 3) : n.type !== 'lesson' ? icon('trophy', 30, '#FFC940') : n.state === 'next' ? icon('play', 28, '#fff') : need ? icon('upload', 22, '#FFB547') : n.kind === 'review' ? icon('cards', 22, '#7FA6FF') : icon('book', 22, '#7C89B0');
    const right = p.x >= 310; const left = right ? p.x + sz / 2 + 14 : p.x - sz / 2 - 184;
    return `<button class="tnode ${cls}" style="left:${p.x - sz / 2}px;top:${p.y - sz / 2}px;width:${sz}px;height:${sz}px;${n.id === sel?.id ? 'outline:3px solid #FFC940;outline-offset:4px' : ''}" data-act="node" data-id="${esc(n.id)}" aria-label="${esc(n.title)}">${ic}</button>
      <div class="tlabel" style="left:${left}px;top:${p.y - 22}px;width:170px;${right ? '' : 'text-align:right'}"><strong style="font-size:14px">${esc(n.title)}</strong>${topicLine(n) ? `<div class="topicline">${esc(topicLine(n))}</div>` : ''}<div class="mut" style="font-size:12px">${nodeMeta(n)}</div></div>`;
  }).join('');
  return `<main class="main" style="max-width:1100px">
    ${courseTabs(cl, c.code)}
    <div class="col" style="gap:4px"><span class="tag">${esc(c.code)}${c.title ? ' · ' + esc(c.title) : ''}</span><h1>Skill tree</h1></div>
    <div class="row" style="align-items:flex-start;gap:22px">
      <section class="card" style="flex:999 1 540px;min-width:0;padding:12px;overflow-x:auto" aria-label="Skill tree">
        ${nodes.length ? `<div class="tree" style="width:${W}px;height:${H}px"><svg aria-hidden="true" width="${W}" height="${H}" style="position:absolute;inset:0"><path d="${path}" stroke="#22305C" stroke-width="4" fill="none" stroke-linecap="round"/></svg>${nodeHtml}</div>` : '<p class="mut pad">Nothing upcoming in this course.</p>'}
      </section>
      ${sel ? lessonPanel(sel) : ''}
    </div></main>`;
}
// ---- Game plan: every course in one ordered path, by when each lesson is needed.
const PLAN = '__plan__';
const PLAN_DAYS = 28, LESSON_MIN = 8;
function courseTabs(cl, current) {
  return `<div class="row" role="tablist" aria-label="Courses"><button role="tab" aria-selected="${current === PLAN}" class="chip ${current === PLAN ? 'sel' : ''}" data-act="course" data-code="${PLAN}">${icon('cal', 15)}Game plan</button>
    <span class="tabsep" aria-hidden="true"></span>${cl.map((x) => `<button role="tab" aria-selected="${x.code === current}" class="chip ${x.code === current ? 'sel' : ''}" data-act="course" data-code="${esc(x.code)}">${esc(x.code)}</button>`).join('')}</div>`;
}
function weekLabel(d) {
  const w0 = mondayOf(today()), w = mondayOf(d); const k = Math.round((w - w0) / (7 * 864e5));
  return k <= 0 ? 'This week' : k === 1 ? 'Next week' : `Week of ${fmtDate(w)}`;
}
function planView(cl) {
  const end = new Date(today().getTime() + PLAN_DAYS * 864e5);
  const all = cl.flatMap((c) => nodesFor(c, 200)).filter((n) => new Date(n.date) <= end && !(n.type === 'marker' && n.kind === 'work'))
    .sort((a, b) => new Date(a.date) - new Date(b.date) || (a.type === 'lesson' ? -1 : 1));
  const lessons = all.filter((n) => n.type === 'lesson');
  const steps = lessons.filter((n) => !S.cleared[n.id]);
  const done = lessons.length - steps.length;
  const need = (n) => !settings.demoMode && !hasNotes(n) && !cachedLesson(n.id);
  // Before each deadline: how many of that course's lessons are still to clear.
  const toClear = (m) => steps.filter((n) => n.code === m.code && new Date(n.date) <= new Date(m.date)).length;
  const cur = steps[0]; const curIx = cur ? all.indexOf(cur) : all.length;
  // The path lights up to where you are, and glows brighter the more you've cleared.
  const glow = (0.35 + 0.65 * (lessons.length ? done / lessons.length : 0)).toFixed(2);
  let k = 0, lastWeek = '';
  const rows = all.map((n, i) => {
    const wl = weekLabel(new Date(n.date));
    const head = wl !== lastWeek ? '<li class="pweek ' + (i <= curIx ? 'lit' : '') + '"><span class="prail"></span><span class="pweektag">' + esc(wl) + '</span></li>' : '';
    lastWeek = wl;
    const lit = i < curIx ? 'lit' : i === curIx ? 'half' : '';
    const when = n.approx ? approxDate(n) : fmtDate(new Date(n.date));
    const open = 'data-act="planOpen" data-code="' + esc(n.code) + '" data-id="' + esc(n.id) + '"';
    if (n.type !== 'lesson') {
      const left = toClear(n); const graded = n.type !== 'marker';
      const ic = icon(graded ? 'trophy' : n.kind === 'presentation' ? 'star' : 'clock', 18, graded ? '#FFC940' : '#9AA8CF');
      return head + '<li class="pstep mile ' + lit + ' ' + (graded ? 'graded' : '') + '"><span class="prail"></span><span class="pnode">' + ic + '</span>'
        + '<div class="pcard"><button class="planmain" ' + open + '><strong>' + esc(n.title) + '</strong><span class="mut">' + esc(n.code) + ' · ' + (graded ? 'Checkpoint' : n.kind === 'due' ? 'Due' : 'Presentation') + (n.weight ? ' · ' + esc(n.weight) : '') + ' · ' + when + '</span></button>'
        + (graded ? '<span class="pstat ' + (left ? 'warn' : 'ok') + '">' + (left ? left + ' lesson' + (left === 1 ? '' : 's') + ' to clear first' : icon('check', 14) + ' Ready') + '</span>' : '') + '</div></li>';
    }
    k++;
    const isDone = !!S.cleared[n.id]; const isCur = n === cur;
    const kind = n.kind === 'review' ? 'Review' : n.kind === 'class' ? 'Class' + (n.sessionNo ? ' ' + esc(n.sessionNo) : '') + ' prep' : 'Lesson';
    const by = n.kind === 'review' && n.forTitle ? 'before ' + esc(shortName(n.forTitle)) : 'by ' + when;
    const state = isDone ? 'done' : isCur ? 'cur' : '';
    return head + '<li class="pstep ' + state + ' ' + lit + '"><span class="prail"></span><span class="pnode">' + (isDone ? icon('check', 20, '#fff', 3) : String(k).padStart(2, '0')) + '</span>'
      + '<div class="pcard"><button class="planmain" ' + open + '>' + (isCur ? '<span class="tag">Start here</span>' : '') + '<strong>' + esc(n.title) + '</strong><span class="mut">' + esc(n.code) + ' · ' + kind + ' · ' + (isDone ? 'cleared' : 'do it ' + by) + '</span></button>'
      + (!isDone && need(n) ? '<span class="pstat warn">' + icon('upload', 14, '#FFB547') + ' Needs notes</span>' : '')
      + (isDone ? '<button class="btn sec sm" data-act="startLesson" data-id="' + esc(n.id) + '">Replay</button>'
        : '<button class="btn ' + (isCur ? 'pri' : 'sec') + ' sm" data-act="startLesson" data-id="' + esc(n.id) + '">' + icon('play', 14) + (cachedLesson(n.id)?.play ? 'Resume' : 'Start') + '</button>') + '</div></li>';
  }).join('');
  const weeks = new Set(steps.map((n) => weekLabel(new Date(n.date))));
  const perWeek = weeks.size ? Math.ceil((steps.length * LESSON_MIN) / weeks.size) : 0;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  return '<main class="main" style="max-width:1100px">' + courseTabs(cl, PLAN)
    + '<div class="row" style="justify-content:space-between;align-items:flex-end"><div class="col" style="gap:4px"><span class="tag">All courses · next ' + PLAN_DAYS / 7 + ' weeks</span><h1>Game plan</h1>'
    + '<p class="mut" style="max-width:640px">Every lesson across your courses, in the order you need them: each one before its class, reviews before the graded work they prepare you for. The path lights up as you clear it.</p></div>'
    + (lessons.length ? '<div class="col" style="gap:8px;min-width:220px"><div class="row" style="justify-content:space-between"><strong>' + done + ' of ' + lessons.length + ' cleared</strong><span class="mut" style="font-size:13px">About ' + perWeek + ' min a week</span></div><div class="pbar" style="--glow:' + glow + '"><span style="width:' + pct + '%"></span></div></div>' : '') + '</div>'
    + (rows ? '<ol class="ppath" style="--glow:' + glow + '">' + rows + '</ol>' : '<section class="card pad"><p class="mut">Nothing due in the next few weeks.</p></section>') + '</main>';
}
// ---- Insights: progress across classes, which classes need focus, and which material to revisit.
const DAY = 864e5;
const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function analyzeCourse(c) {
  const t0 = startOfDay(today()); const soon = new Date(t0.getTime() + 14 * DAY);
  const nodes = nodesFor(c, 1000, true);
  const lessons = nodes.filter((n) => n.type === 'lesson');
  const past = lessons.filter((n) => new Date(n.date) < t0);
  const dueSoon = lessons.filter((n) => new Date(n.date) >= t0 && new Date(n.date) <= soon);
  const sofar = [...past, ...dueSoon];
  const cleared = sofar.filter((n) => S.cleared[n.id]).length;
  const behind = past.filter((n) => !S.cleared[n.id] && new Date(n.date) >= new Date(t0.getTime() - 28 * DAY));
  const results = Object.entries(S.results || {}).filter(([, r]) => r.code === c.code);
  let tries = 0, first = 0;
  for (const [, r] of results) for (const st of Object.values(r.concepts)) { tries += st.tries; first += st.firstTry; }
  const acc = tries >= 3 ? first / tries : null;
  const explained = results.map(([, r]) => r.explain).filter(Boolean);
  const exCovered = explained.reduce((s, e) => s + e.covered, 0), exTotal = explained.reduce((s, e) => s + e.total, 0);
  // Next graded item and how many of the lessons leading up to it are cleared.
  const cp = nodes.find((n) => n.type !== 'lesson' && n.type !== 'marker' && new Date(n.date) >= t0);
  const lead = cp ? lessons.filter((n) => new Date(n.date) <= new Date(cp.date) && new Date(n.date) >= new Date(t0.getTime() - 28 * DAY)) : [];
  const ready = lead.filter((n) => S.cleared[n.id]).length;
  const days = cp ? daysBetween(today(), new Date(cp.date)) : null;
  const weight = cp ? +((String(cp.weight || '').match(/(\d+(?:\.\d+)?)\s*%/) || [])[1] || 0) : 0;
  // Focus score: an unprepared graded item that's close and heavy counts most, then weak answers, then missed classes.
  const gap = lead.length ? 1 - ready / lead.length : 0;
  const urgency = days == null ? 0 : days <= 7 ? 1 : days <= 14 ? 0.6 : days <= 21 ? 0.3 : 0.1;
  const score = Math.round(Math.min(100, 50 * gap * urgency * (1 + weight / 50) + (acc != null ? 30 * (1 - acc) : 0) + (exTotal ? 15 * (1 - exCovered / exTotal) : 0) + 20 * Math.min(1, behind.length / 4)));
  const reasons = [];
  if (cp && lead.length && gap > 0 && days <= 21) reasons.push(`${lead.length - ready} of ${lead.length} lessons before ${shortName(cp.title)} still to clear (${dayWord(days)}${weight ? `, ${weight}% of your grade` : ''})`);
  if (acc != null && acc < 0.75) reasons.push(`Right first time on ${pctOf(first, tries)}% of questions`);
  if (exTotal && exCovered < exTotal) reasons.push(`Explanations covered ${exCovered} of ${exTotal} core learnings`);
  if (behind.length) reasons.push(`${behind.length} recent class${behind.length === 1 ? '' : 'es'} not studied yet`);
  // Material to revisit: concepts answered wrong first time or left out of an explanation, then classes not studied.
  const weak = [];
  for (const [id, r] of results) for (const st of Object.values(r.concepts)) {
    const miss = st.tries - st.firstTry;
    if (!miss && !st.missedExplain) continue;
    weak.push({ id, lesson: r.title, name: st.name, page: st.page, w: (st.tries ? miss / st.tries : 0) + (st.missedExplain ? 0.6 : 0),
      why: [miss ? `Right first time on ${st.firstTry} of ${st.tries} question${st.tries === 1 ? '' : 's'}` : '', st.missedExplain ? 'Missing from your explanation' : ''].filter(Boolean).join(' · ') });
  }
  weak.sort((a, b) => b.w - a.w);
  const status = score >= 40 ? 'focus' : score >= 20 ? 'watch' : 'ok';
  return { c, lessons: sofar.length, cleared, behind, dueSoon: dueSoon.filter((n) => !S.cleared[n.id]), acc, tries, first, exCovered, exTotal, cp, lead: lead.length, ready, days, weight, score, status, reasons, weak };
}
const STATUS = { focus: ['Needs focus', 'warn', '#FFB547'], watch: ['Keep an eye on it', 'blue', '#7FA6FF'], ok: ['On track', 'green', '#3BE08A'] };
function insightsView() {
  const cl = courseList();
  if (!cl.length) return `<main class="main"><h1>Insights</h1><p class="mut">Add your calendar first.</p></main>`;
  const all = cl.map(analyzeCourse).sort((a, b) => b.score - a.score);
  const sel = all.find((a) => a.c.code === S.insightCourse) || all[0];
  const tot = all.reduce((s, a) => ({ l: s.l + a.lessons, c: s.c + a.cleared, t: s.t + a.tries, f: s.f + a.first }), { l: 0, c: 0, t: 0, f: 0 });
  const tile = (label, value, sub) => `<div class="c2 pad-s col" style="gap:2px;flex:1 1 160px"><span class="mut" style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${label}</span><strong class="d" style="font-size:28px">${value}</strong><span class="mut" style="font-size:12px">${sub}</span></div>`;
  const bar = (p, color) => `<div class="bar" style="height:8px"><div class="fill" style="width:${p}%;background:${color}"></div></div>`;
  const courseCard = (a) => { const [label, cls, color] = STATUS[a.status];
    return `<li class="c2 pad-s col inscourse ${a === sel ? 'on' : ''}" style="gap:8px">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="planmain" data-act="insCourse" data-code="${esc(a.c.code)}"><strong>${esc(a.c.code)}</strong><span class="mut">${esc(a.c.title || '')}</span></button><span class="tag ${cls}" style="white-space:nowrap">${label}</span></div>
      <div class="row" style="gap:10px;flex-wrap:nowrap"><div style="flex:1">${bar(pctOf(a.cleared, a.lessons), color)}</div><span class="mut" style="font-size:12px;white-space:nowrap">${a.cleared} of ${a.lessons} cleared so far</span></div>
      ${a.reasons.length ? `<ul class="insreasons">${a.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : `<span class="mut" style="font-size:13px">Nothing behind, and your answers are solid.</span>`}</li>`; };
  const s = sel;
  const row = (title, sub, why, id, btn) => `<li class="insrow"><div class="col" style="gap:2px;flex:1;min-width:0"><strong style="font-size:15px">${esc(title)}</strong><span class="mut" style="font-size:13px">${sub}</span>${why ? `<span class="warn" style="font-size:13px;font-weight:600">${esc(why)}</span>` : ''}</div><button class="btn sec sm" data-act="startLesson" data-id="${esc(id)}">${icon('play', 14)}${btn}</button></li>`;
  const weakRows = s.weak.slice(0, 8).map((w) => row(w.name, `${esc(w.lesson)}${w.page ? ' · ' + esc(w.page) : ''}`, w.why, w.id, 'Replay')).join('');
  const behindRows = s.behind.map((n) => row(n.title, `${n.kind === 'class' ? 'Class prep' : 'Lesson'} · class was ${fmtDate(new Date(n.date))}`, '', n.id, 'Start')).join('');
  const soonRows = s.dueSoon.slice(0, 5).map((n) => row(n.title, `${n.kind === 'review' ? 'Review' : n.kind === 'class' ? 'Class prep' : 'Lesson'} · do it by ${fmtDate(new Date(n.date))}${!settings.demoMode && !hasNotes(n) && !cachedLesson(n.id) ? ' · <span class="warn">needs notes</span>' : ''}`, '', n.id, 'Start')).join('');
  return `<main class="main" style="max-width:1100px">
    <div class="col" style="gap:4px"><span class="tag">All courses</span><h1>Insights</h1><p class="mut" style="max-width:680px">How you're doing in each class, which ones need focus now, and the material to go back over. Built from the lessons you've played and your calendar.</p></div>
    <div class="row" style="gap:12px">${tile('Lessons cleared', `${tot.c}<span class="mut" style="font-size:16px"> / ${tot.l}</span>`, 'lessons due by two weeks from now')}${tile('Right first time', tot.t >= 3 ? pctOf(tot.f, tot.t) + '%' : '–', tot.t ? `${tot.f} of ${tot.t} questions` : 'Play a lesson to see this')}${tile('Needs focus', all.filter((a) => a.status === 'focus').length, 'classes')}${tile('XP', S.xp, `${S.cards.length} card${S.cards.length === 1 ? '' : 's'} collected`)}</div>
    <div class="row" style="align-items:flex-start;gap:22px">
      <section class="col" style="flex:1 1 340px;gap:10px" aria-label="Where to focus"><h2>Where to focus</h2><ol class="inslist">${all.map(courseCard).join('')}</ol></section>
      <section class="card pad col" style="flex:1.4 1 420px;gap:16px" aria-label="What to revisit in ${esc(s.c.code)}">
        <div class="col" style="gap:4px"><span class="tag blue">${esc(s.c.code)}</span><h2>What to revisit</h2>
          ${s.cp ? `<span class="mut" style="font-size:14px">Next graded: <strong style="color:#EEF2FF">${esc(s.cp.title)}</strong> · ${fmtDate(new Date(s.cp.date))} · ${dayWord(s.days)} · ${s.ready} of ${s.lead} lessons ready</span>` : ''}</div>
        ${weakRows ? `<div class="col" style="gap:8px"><span class="lbl">Concepts that tripped you up</span><ul class="inslist">${weakRows}</ul></div>` : `<p class="mut" style="font-size:14px">${s.tries ? 'No weak spots in the lessons you\'ve played.' : 'Play a lesson in this class to see which concepts need more work.'}</p>`}
        ${behindRows ? `<div class="col" style="gap:8px"><span class="lbl">Classes you haven't studied yet</span><ul class="inslist">${behindRows}</ul></div>` : ''}
        ${soonRows ? `<div class="col" style="gap:8px"><span class="lbl">Coming up in the next two weeks</span><ul class="inslist">${soonRows}</ul></div>` : ''}
        <button class="btn sec sm" style="align-self:flex-start" data-act="planOpen" data-code="${esc(s.c.code)}" data-id="">Open the ${esc(s.c.code)} skill tree</button>
      </section></div></main>`;
}
// Small line under a node: checkpoint, weight, date ("week of" when the syllabus gave only a week).
function nodeMeta(n) {
  const d = new Date(n.date);
  const kind = n.type === 'marker' ? ({ presentation: 'Presentation', due: 'Due', work: 'Work session' }[n.kind] || 'In class') : n.type !== 'lesson' ? 'Checkpoint' : n.kind === 'review' ? 'Review' : n.kind === 'class' ? `Class${n.sessionNo ? ' ' + esc(n.sessionNo) : ''} prep` : '';
  return [kind, n.weight ? esc(n.weight) : '', approxDate(n)].filter(Boolean).join(' · ');
}
// Estimated dates: classes are placed on a meeting day ("Wed, Oct 21 (est.)"); graded items
// the syllabus gives only a week for are due some time that week ("Week of Mon, Nov 9").
const approxDate = (n) => { const d = new Date(n.date); return !n.approx ? fmtDate(d) : n.type === 'lesson' || n.type === 'marker' ? `${fmtDate(d)} (est.)` : 'Week of ' + fmtDate(d); };
// The short blue line under a node's title on the tree.
function topicLine(n) {
  if (n.kind === 'review') return n.covers.map((c) => c.title).join(' · ');
  if (n.kind === 'class' || n.type === 'marker') return n.case && n.case !== n.title ? n.case : (n.topics[0] || '');
  return n.topics.join(' · ');
}
function syllabusBox(n) {
  const pages = (p) => (p.length ? ` <span class="src">(syllabus ${esc(p.join(', '))})</span>` : '');
  const parts = [];
  const list = (xs) => `<ul style="margin:0;padding-left:18px;font-size:14px">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if (n.kind === 'review') {
    parts.push(`<span class="lbl">Recall and practice from</span>${list(n.covers.map((c) => (c.sessionNo && !/^session\s*\d/i.test(c.title) ? `Session ${c.sessionNo}: ` : '') + c.title))}`);
    if (n.forTitle) parts.push(`<span style="font-size:14px">${icon('trophy', 14, '#FFC940')} Gets you ready for <strong>${esc(shortName(n.forTitle))}</strong></span>`);
    parts.push(`<span class="src">Mixes questions across these classes. Nothing new.</span>`);
  } else if (n.kind === 'class' || n.type === 'marker') {
    const label = [n.sessionNo ? `Session ${esc(n.sessionNo)}` : 'Class', n.industry ? esc(n.industry) : ''].filter(Boolean).join(' · ');
    parts.push(`<span class="lbl">${label}</span>${n.title !== n.sessionTitle && n.sessionTitle ? `<strong style="font-size:14px">${esc(n.sessionTitle)}</strong>` : ''}`);
    if (n.case && n.case !== n.title) parts.push(`<span style="font-size:14px">${icon('book', 14, '#7FA6FF')} ${esc(n.case)}</span>`);
    if (n.topics.length) parts.push(`<span class="mut" style="font-size:13px;font-weight:600">In class</span>${list(n.topics)}`);
    if (n.prep.length) parts.push(`<span class="mut" style="font-size:13px;font-weight:600">${n.type === 'marker' ? 'Bring or prepare' : 'Prepare'}</span>${list(n.prep)}`);
    if (n.topicPages.length) parts.push(pages(n.topicPages));
  } else if (n.topics.length) parts.push(`<span class="lbl">${n.topics.length > 1 ? `This week in the syllabus${n.topicWeek ? ` (week ${n.topicWeek})` : ''}` : `Syllabus topic${n.topicWeek ? ` · week ${n.topicWeek}` : ''}`}</span>
    ${n.topics.map((t) => `<span style="font-size:14px">${esc(t)}</span>`).join('')}${pages(n.topicPages)}`);
  if (n.weight) parts.push(`<span style="font-size:14px">${icon('trophy', 14, '#FFC940')} Counts for <strong>${esc(n.weight)}</strong> of your grade${pages(n.sylPage ? [n.sylPage] : [])}</span>`);
  if (n.fromSyllabus && n.type !== 'lesson' && n.type !== 'marker') parts.push(`<span class="warn" style="font-size:13px">From the syllabus${n.sylPage ? ' (' + esc(n.sylPage) + ')' : ''}. It isn't in your Canvas calendar${n.approx ? ', and the syllabus gives only the week' : ''}, so confirm the date with your instructor.</span>`);
  if (n.conflict) parts.push(`<span class="warn" style="font-size:13px">${icon('alert', 14, '#FFB547')} ${esc(n.conflict)}</span>`);
  return parts.length ? `<div class="c2 pad-s col" style="gap:6px">${parts.join('')}</div>` : '';
}
function lessonPanel(n) {
  const isLesson = n.type === 'lesson';
  return `<aside class="card pad col" style="flex:1 1 280px;gap:14px" aria-label="Lesson path">
    <span class="tag blue">${n.type === 'marker' ? (n.kind === 'due' ? 'Deliverable' : 'In class') : !isLesson ? 'Checkpoint' : n.kind === 'review' ? 'Review' : n.kind === 'class' ? 'Class prep' : 'Lesson path'}</span><h2>${esc(n.title)}</h2>
    <span class="mut" style="font-size:13px">${esc(n.code)} · ${n.approx ? approxDate(n) : fmtDate(new Date(n.date), !n.fromSyllabus)} · ${dayWord(daysBetween(today(), new Date(n.date)))}</span>
    ${syllabusBox(n)}
    ${isLesson ? `<ol class="list">${[['play', 'Hook'], ['book', 'Concept 1'], ['target', 'Concept 2'], ['tree', 'Concept 3'], ['trophy', 'Boss'], ['chest', 'Reward']].map(([i, t]) => `<li style="padding:8px 0;border:0">${icon(i, 16, i === 'trophy' || i === 'chest' ? '#FFC940' : '#7FA6FF')}<span class="mut" style="font-size:14px">${t}</span></li>`).join('')}</ol>
      ${lessonFilesBox(n)}
      ${S.cleared[n.id] ? `<span class="ok" style="font-weight:700">${icon('check', 16)} Cleared</span>` : ''}
      ${cachedLesson(n.id) ? `<span class="mut" style="font-size:13px">${icon('check', 14, '#3BE08A')} Built ${esc(cachedLesson(n.id).angle.level)} · ${esc(cachedLesson(n.id).angle.lens)}. Opening it again uses no credits.</span>` : ''}
      <button class="btn pri" data-act="startLesson" data-id="${esc(n.id)}" style="min-height:54px">${icon('play')}${cachedLesson(n.id)?.play ? 'Resume' : S.cleared[n.id] ? 'Replay' : cachedLesson(n.id) ? 'Open lesson' : 'Start'}</button>
      ${cachedLesson(n.id) ? `<button class="btn sec sm" data-act="rebuild" data-id="${esc(n.id)}">Rebuild with fresh research (uses credits)</button>` : ''}`
      : n.type === 'marker' ? `<p class="mut" style="font-size:14px">${n.kind === 'due' ? 'Something to hand in, not a class' : n.kind === 'presentation' ? 'A presentation or crit' : 'A work session'}, so there's no lesson for it. It's on the tree so you can see what's coming.</p>`
      : `<p class="mut" style="font-size:14px">Clear the lessons before it to be ready. Lumo orders them for you.</p>`}
  </aside>`;
}

// Which lessons a file covers: a checklist, since one file (a slide deck, a reader) can span sessions.
function coversPicker(code, f, i) {
  const ids = nodesOf(f); const lessons = lessonsOf(code);
  const names = ids.map((id) => lessons.find((l) => l.id === id)?.title).filter(Boolean);
  const label = !ids.length ? 'the whole course' : names.length === 1 ? names[0] : `${names.length} sessions: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`;
  const key = `${code}-${i}`;
  return `<details class="covers" style="flex:1;min-width:0" ${T.matOpen === key ? 'open' : ''} data-key="${esc(key)}">
    <summary class="field" style="min-height:34px;font-size:13px;padding:6px 10px;display:flex;align-items:center;overflow:hidden" title="Covers: ${esc(label)}"><span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0">Covers: ${esc(label)}</span></summary>
    <fieldset class="col" style="gap:4px;padding:8px 10px;margin:4px 0 0;border:1px solid rgba(255,255,255,.12);border-radius:10px;max-height:240px;overflow:auto;font-size:13px">
      <legend class="sr">Which lessons ${esc(f.name)} covers</legend>
      <label class="row" style="gap:8px;flex-wrap:nowrap"><input type="checkbox" value="" ${!ids.length ? 'checked' : ''} data-in="matnode" data-code="${esc(code)}" data-i="${i}">The whole course</label>
      ${lessons.map((l) => `<label class="row" style="gap:8px;flex-wrap:nowrap"><input type="checkbox" value="${esc(l.id)}" ${ids.includes(l.id) ? 'checked' : ''} data-in="matnode" data-code="${esc(code)}" data-i="${i}"><span>${esc(l.title)} · ${fmtDate(l.date)}${f.pages?.[l.id] ? ` <span class="mut">(pp. ${esc(f.pages[l.id])})</span>` : ''}</span></label>`).join('')}
    </fieldset></details>`;
}

function lessonFilesBox(n) {
  if (settings.demoMode) return '';
  const own = filesForLesson(n); const wide = courseWideFiles(n.code);
  const ids = lessonIdsOf(n);
  const list = own.map((f) => { const pg = pagesFor(f, ids); const link = nodesOf(f).find((id) => ids.includes(id));
    return `<span class="chip sm static">${icon('file', 13, '#7FA6FF')}${esc(f.name)}${pg ? ` <span class="mut">· pp. ${esc(rangeText(pg))}</span>` : ''}<button class="btn sm" style="min-height:24px;padding:0 4px" data-act="rmMatFile" data-code="${esc(n.code)}" data-name="${esc(f.name)}" data-node="${esc(link)}" aria-label="Remove ${esc(f.name)} from this lesson">${icon('x', 12)}</button></span>`; }).join('');
  const built = (n.covers || []).filter((c) => cachedLesson(c.id)).length;
  const status = n.kind === 'review' && (own.length || built) ? `<span class="ok" style="font-size:13px;font-weight:700">${icon('check', 14)} Uses ${[own.length ? `${own.length} file${own.length === 1 ? '' : 's'}` : '', built ? `${built} lesson${built === 1 ? '' : 's'} you built` : ''].filter(Boolean).join(' and ')} from these classes</span>`
    : own.length ? `<span class="ok" style="font-size:13px;font-weight:700">${icon('check', 14)} Notes for this lesson</span>`
    : wide.length ? `<span class="mut" style="font-size:13px">No notes for this lesson. ${wide.length} course-wide file${wide.length === 1 ? '' : 's'} will be checked for this topic first.</span>`
    : `<span class="warn" style="font-size:13px;font-weight:700">${icon('upload', 14)} No notes for this lesson yet</span>`;
  return `<div class="c2 pad-s col" style="gap:8px">${status}${list ? `<div class="row">${list}</div>` : ''}
    <label class="btn sec sm" style="align-self:flex-start">${icon('plus', 14)}Add notes for this lesson<input type="file" class="sr" multiple accept="${ACCEPT}" data-in="lessonfile" data-code="${esc(n.code)}" data-node="${esc(n.id)}"></label></div>`;
}

// ---------------- Pipeline ----------------
// A fingerprint of the files a result was built from: if it matches, reuse the result.
const sigOf = (files) => (files || []).map((f) => `${f.name}:${(f.text || '').length}`).join('|');
const modeTag = () => (settings.demoMode ? 'demo' : 'live');
function lessonSig(n, syllabusOnly) { return `${modeTag()}|${syllabusOnly ? 'syllabus-only' : sigOf(materialFor(n).files)}`; }
const STOP = new Set('the and for from with into case preparation prep session discussion class module takeaways assignment quiz review part notes reading week lecture slides'.split(' '));
const keywords = (t) => String(t).toLowerCase().replace(/session\s*\d+\s*:?/g, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
function lessonsOf(code) {
  const c = courseList().find((x) => x.code === code);
  if (!c) return [];
  return [...c.events, ...c.extras].filter((e) => e.type === 'lesson' && e.kind !== 'review').sort((a, b) => a.date - b.date)
    .map((e) => ({ id: e.uid, title: e.title, date: e.date, topics: [e.case, ...(e.topics || [])].filter(Boolean) }));
}
// A file can cover several lessons: f.nodes = lesson ids ([] = whole course). Older saves used f.node.
const nodesOf = (f) => f.nodes || (f.node ? [f.node] : []);
const setNodes = (f, ids) => { f.nodes = [...new Set(ids.filter(Boolean))]; delete f.node; };
// Pages or parts of a file: [p.3] for PDFs, [part 3] for other files.
const pagesOf = (text) => text.split(/(?=\[(?:p\.|part )\d+\])/).filter((t) => t.trim());
const pageNo = (chunk) => +((chunk.match(/^\[(?:p\.|part )(\d+)\]/) || [])[1] || 0);
// "3-12, 15" -> Set {3..12, 15}
function pageSet(ranges) {
  const out = new Set();
  for (const part of String(ranges || '').split(/[,;]/)) {
    const m = part.match(/(\d+)\s*(?:[-–]\s*(\d+))?/); if (!m) continue;
    const a = +m[1], b = +(m[2] || m[1]);
    for (let i = a; i <= Math.min(b, a + 500); i++) out.add(i);
  }
  return out;
}
// Guess which lessons a file is for from its name, its opening text and the start of each page
// (no API call). [] = whole course.
function guessLessons(code, file) {
  const lessons = lessonsOf(code);
  const scoreIn = (hay) => {
    let best = null, score = 0;
    for (const l of lessons) for (const label of [l.title, ...l.topics]) {
      const ks = keywords(label); if (!ks.length) continue;
      const sc = ks.filter((k) => hay.includes(k)).length / ks.length;
      if (sc > score) { score = sc; best = l; }
    }
    return score >= 0.5 ? best.id : null;
  };
  const ids = [scoreIn(`${file.name} ${file.text.slice(0, 4000)}`.toLowerCase())];
  const pages = pagesOf(file.text);
  if (pages.length >= 4) for (const pg of pages) ids.push(scoreIn(pg.slice(0, 400).toLowerCase()));
  return [...new Set(ids.filter(Boolean))];
}
const hasNotes = (n) => filesForLesson(n).length > 0 || (n.covers || []).some((c) => cachedLesson(c.id));
const lessonIdsOf = (n) => [n.id, ...(n.covers || []).map((c) => c.id)];
const filesForLesson = (n) => { const ids = lessonIdsOf(n); return (S.materials[n.code] || []).filter((f) => nodesOf(f).some((id) => ids.includes(id))); };
const courseWideFiles = (code) => (S.materials[code] || []).filter((f) => !nodesOf(f).length);
// The pages of a file that go with these lessons, from its saved page map. Null = use the whole file
// (no map, or one of the lessons has no pages mapped).
function pagesFor(f, ids) {
  const mine = ids.filter((id) => nodesOf(f).includes(id));
  if (!mine.length || !f.pages) return null;
  const want = new Set();
  for (const id of mine) { if (!f.pages[id]) return null; for (const p of pageSet(f.pages[id])) want.add(p); }
  return want.size ? want : null;
}
const rangeText = (set) => {
  const xs = [...set].sort((a, b) => a - b); const out = [];
  for (let i = 0; i < xs.length; i++) { const a = xs[i]; while (xs[i + 1] === xs[i] + 1) i++; out.push(a === xs[i] ? `${a}` : `${a}-${xs[i]}`); }
  return out.join(', ');
};
function slicePages(f, ids) {
  const want = pagesFor(f, ids);
  if (!want) return { text: f.text, pages: '' };
  const kept = pagesOf(f.text).filter((pg) => want.has(pageNo(pg)));
  return kept.length ? { text: kept.map((pg) => pg.trim()).join('\n\n'), pages: rangeText(want) } : { text: f.text, pages: '' };
}
// One cheap fast-model call per file that may cover several sessions: which pages go with which session.
// Saved on the file, so it runs once.
const PAGEMAP_V = 1;
async function mapFile(code, f, onLog) {
  if (settings.demoMode || !settings.canCall || f.pagesV === PAGEMAP_V) return;
  const lessons = lessonsOf(code);
  if (pagesOf(f.text).length < 4 || lessons.length < 2) { f.pagesV = PAGEMAP_V; return; }
  onLog?.(`Matching ${f.name} to sessions`);
  try {
    const r = await api.mapPages({ code, file: f, lessons: lessons.map((l) => ({ id: l.id, title: l.title, date: isoDay(l.date), topics: l.topics })) });
    const known = new Set(lessons.map((l) => l.id));
    const covers = (r.covers || []).filter((c) => known.has(c.id));
    f.pagesV = PAGEMAP_V;
    if (r.whole_course && !covers.length) { f.pages = null; if (!f.userSet) setNodes(f, []); return; }
    if (!covers.length) return;
    f.pages = Object.fromEntries(covers.map((c) => [c.id, String(c.pages || '')]));
    if (!f.userSet) setNodes(f, covers.map((c) => c.id));
    else setNodes(f, nodesOf(f)); // keep the user's choice; lessons they picked without pages get the whole file
  } catch (e) { console.warn('[Lumo] page map failed', e); }
}
async function mapFiles(code, onLog) {
  let changed = false;
  for (const f of S.materials[code] || []) if (f.pagesV !== PAGEMAP_V) { await mapFile(code, f, onLog); changed = true; }
  if (changed) save();
}
const lessonTitle = (code, id) => (lessonsOf(code).find((l) => l.id === id) || {}).title || 'a lesson';
function cachedLesson(id) { const c = (S.lessons || {})[id]; return c && c.lesson && c.lecture && c.angle ? c : null; }
function currentNode() {
  for (const c of courseList()) for (const n of nodesFor(c, 1000, true)) if (n.id === T.nodeId) return n;
  return null;
}
function materialFor(n) {
  // Each file once, cut to the pages for this lesson (a review: the pages for every session it covers).
  const ids = lessonIdsOf(n);
  const own = filesForLesson(n).map((f) => { const s = slicePages(f, ids); return { ...f, text: s.text, pageRange: s.pages }; });
  const wide = courseWideFiles(n.code); const files = [...own, ...wide];
  const learned = (n.covers || []).map((c) => [c, cachedLesson(c.id)]).filter(([, l]) => l?.lecture?.locked_facts?.length)
    .map(([c, l]) => `From "${c.title}":\n${l.lecture.locked_facts.map((f) => `- ${f.text}${f.page ? ` (${f.page})` : ''}`).join('\n')}`);
  if (learned.length) files.unshift({ name: 'Course facts from lessons you already built', node: n.id, text: learned.join('\n\n') });
  return { files, lessonFiles: own.length, courseFiles: wide.length,
    text: files.map((f) => `### ${f.name} (${f.pageRange ? `pages ${f.pageRange}, the part of this file for this lesson` : nodesOf(f).length ? 'notes for this lesson' : 'course-wide file'})\n${f.text}`).join('\n\n') };
}
function startLesson(id) {
  track('lesson_open', { node: id });
  T.nodeId = id; S.activeNode = id;
  const n = currentNode();
  if (!n) return;
  const m = materialFor(n);
  const c = cachedLesson(id);
  if (!m.files.length && c?.syllabusOnly && c.sig === lessonSig(n, true)) return beginPipeline(true);
  if (!m.files.length && !settings.demoMode) return lowDataModal(n);
  beginPipeline(false);
}
function lowDataModal(n, coverage) {
  const wide = courseWideFiles(n.code);
  const bg = document.createElement('div');
  bg.className = 'modalbg';
  const why = coverage
    ? `Your ${esc(n.code)} files don't cover <strong style="color:#EEF2FF">${esc(n.title)}</strong>.${coverage.note ? ' ' + esc(coverage.note) : ''}`
    : `There are no notes for <strong style="color:#EEF2FF">${esc(n.title)}</strong> yet.`;
  bg.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="ldt">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="col" style="gap:4px"><span class="tag">${esc(n.code)} · ${esc(n.title)}</span><h2 id="ldt">Add notes for this lesson</h2></div><button class="btn sec iconbtn" data-close aria-label="Close">${icon('x')}</button></div>
    <p class="mut">${why} Add the case, slides, reading or your notes for this lesson so it matches what your professor teaches.</p>
    <label class="drop" style="min-height:90px"><div class="ibox blue">${icon('upload', 22, '#fff')}</div><div><strong>Drop notes for this lesson</strong><p class="mut" style="font-size:13px">Attached to ${esc(n.title)} only</p></div><input type="file" class="sr" multiple accept="${ACCEPT}" id="ldfile"></label>
    <div class="note">${icon('alert', 20, '#FFB547')}<span>Without material for this lesson, it can be inaccurate or miss what your class covers. It will be marked <strong>Syllabus only</strong>.</span></div>
    <div class="row" style="justify-content:space-between"><div class="row"><button class="btn sec" data-anyway>Start syllabus-only</button>${coverage && wide.length ? '<button class="btn sec" data-useanyway>Use my course files anyway</button>' : ''}</div><span class="mut" style="font-size:13px" id="ldmsg"></span></div></section>`;
  document.body.appendChild(bg);
  bg.querySelector('[data-close]').onclick = () => bg.remove();
  bg.querySelector('[data-anyway]').onclick = () => { bg.remove(); beginPipeline(true); };
  const ua = bg.querySelector('[data-useanyway]');
  if (ua) ua.onclick = () => { bg.remove(); const c = S.lessons[n.id]; if (c) c.coverageOk = true; save(); beginPipeline(false); };
  bg.querySelector('#ldfile').onchange = async (e) => {
    bg.querySelector('#ldmsg').textContent = 'Reading…';
    const ok = await addMaterials(n.code, e.target.files, n.id);
    if (ok) { bg.remove(); beginPipeline(false); } else bg.querySelector('#ldmsg').textContent = 'Could not read that file.';
  };
}
function beginPipeline(syllabusOnly, force = false) {
  const n = currentNode();
  const sig = lessonSig(n, syllabusOnly);
  S.lessons ||= {};
  let c = S.lessons[n.id];
  if (force || !c || c.sig !== sig) c = S.lessons[n.id] = { sig, syllabusOnly, steps: {}, log: [], builtAt: new Date().toISOString() };
  c.started = false; c.error = null; c.steps ||= {}; c.log = [];
  T.pipe = c; T.play = null; T.swap = null;
  if (c.lesson && c.verify) return go('concept');          // fully built before: no API calls
  if (c.lecture) c.log.push('Picking up from the last saved step');
  go('building');
}
function buildingView() {
  const p = T.pipe || {};
  const n = currentNode();
  if (!p.started) T.afterRender = runPipeline;
  const st = p.steps;
  const steps = [['Read the course material', st.read, p.nRead], ['Weighed every level of your interests', st.angle, p.nAngle], ['Researched real facts about your world', st.research, p.nResearch], ['Wrote your skill path', st.write], ['Independent check: course facts and world facts', st.verify, p.nVerify]];
  return `<header class="topbar">${LOGO}<span class="mut">${esc(n?.code || '')} · ${esc(n?.title || '')}</span></header>
  <main class="main narrow">
    <div class="row" style="gap:16px;flex-wrap:nowrap"><div class="orb">${icon('spark', 26, '#fff')}</div><div class="col" style="gap:4px"><h1>Building your skill path</h1><p class="mut">${p.syllabusOnly ? 'Syllabus only: no course material.' : 'From your course material.'} ${settings.demoMode ? 'Demo mode.' : 'Live agent.'}</p></div></div>
    ${progressList(steps)}
    ${p.error ? `<div class="note">${icon('alert', 20, '#FFB547')}<div class="col" style="gap:8px"><span>${esc(p.error)}</span><div class="row"><button class="btn sec sm" data-act="retryPipe">Try again</button><button class="btn sec sm" data-act="go" data-to="tree">Back to skill tree</button></div></div></div>` : ''}
    <section class="card pad-s"><span class="tag grey">Agent log</span><div class="log" id="log">${esc(p.log.join('\n'))}</div></section>
  </main>`;
}
function plog(msg) {
  const p = T.pipe; p.log.push(msg);
  const el = document.getElementById('log'); if (el) { el.textContent = p.log.join('\n'); el.scrollTop = el.scrollHeight; }
}
// Each step keeps its result, so "Try again" resumes from the step that failed.
async function runPipeline() {
  const p = T.pipe; p.started = true; p.error = null;
  const usageBefore = api.usage(); const t0 = Date.now();
  const n = currentNode();
  const set = (k, v) => { p.steps[k] = v; render(); };
  let mat = { text: '' };
  try {
    if (!p.syllabusOnly) { if (!p.lecture) await mapFiles(n.code, plog); mat = materialFor(n); }
    if (!p.lecture) {
      set('read', 'run');
      p.lecture = await api.readLecture({ node: n, material: mat, onLog: plog, skipCoverage: p.coverageOk });
      p.nRead = `${(p.lecture.objectives || []).length} concepts`; save();
    }
    // Course-wide files may be about a different lesson (e.g. the Dropbox case for a Rent the Runway lesson).
    if (p.coverageOk && !(p.lecture.objectives || []).length) { p.lecture = null; throw new Error('No concepts could be pulled from these files for this lesson. Add notes for this lesson, or start syllabus-only.'); }
    if (!p.syllabusOnly && !p.coverageOk && (p.lecture.covers_topic === false || !(p.lecture.objectives || []).length)) {
      const note = p.lecture.coverage_note || '';
      plog(`These files don't cover "${n.title}". ${note}`);
      p.lecture = null; p.started = false; save();
      go('tree');
      return lowDataModal(n, { note });
    }
    set('read', 'done');
    if (!p.angle) {
      set('angle', 'run'); set('research', 'run');
      p.angle = await api.chooseAngle({ node: n, lecture: p.lecture, interests: S.interests, recent: S.recentAngles.slice(-3), onLog: plog });
      p.nAngle = `${p.angle.level} · ${p.angle.lens}`; p.nResearch = `${(p.angle.fact_sheet || []).length} sourced facts`; save();
    }
    p.steps.angle = 'done'; set('research', 'done');
    if (!p.lesson) {
      set('write', 'run');
      p.lesson = await api.generateLesson({ node: n, lecture: p.lecture, angle: p.angle, tone: S.tone, onLog: plog }); save();
    }
    set('write', 'done');
  } catch (e) {
    p.error = e.message; plog('Error: ' + e.message);
    for (const k of Object.keys(p.steps)) if (p.steps[k] === 'run') p.steps[k] = 'err';
    return render();
  }
  // The independent check improves the lesson but never blocks it.
  set('verify', 'run');
  try {
    let v = await api.verifyLesson({ lecture: p.lecture, angle: p.angle, lesson: p.lesson, material: mat, onLog: plog });
    if (!v.pass && v.blocking_failures?.length) {
      plog(`Checker flagged ${v.blocking_failures.length} item(s). Fixing.`);
      try {
        const fixed = await api.generateLesson({ node: n, lecture: p.lecture, angle: p.angle, tone: S.tone, fixes: v.blocking_failures, onLog: plog });
        p.lesson = fixed;
        v = await api.verifyLesson({ lecture: p.lecture, angle: p.angle, lesson: p.lesson, material: mat, onLog: plog, recheck: true });
      } catch (e) { plog('Fix round failed: ' + e.message); }
    }
    p.verify = v; p.nVerify = v.pass ? 'passed' : `${(v.blocking_failures || []).length} open issue(s)`;
    set('verify', v.pass ? 'done' : 'err');
  } catch (e) {
    plog('Checker error: ' + e.message + ' Continuing without the independent check.');
    p.verify = { pass: false, unchecked: true, blocking_failures: [] };
    p.nVerify = 'skipped (checker error)';
    set('verify', 'err');
  }
  if (p.syllabusOnly) p.lesson.syllabus_only = true;
  const spent = usageDiff(usageBefore);
  if (spent.length) {
    const total = spent.reduce((t, [, c]) => t + c, 0);
    plog(`Cost of this build: ${money(total)} (${spent.map(([k, c]) => `${k} ${money(c)}`).join(' · ')})`);
    console.info('[Lumo usage] lesson build', Object.fromEntries(spent));
  }
  track('lesson_built', { node: n.id, seconds: Math.round((Date.now() - t0) / 1000), cost: +spent.reduce((t, [, c]) => t + c, 0).toFixed(4), steps: Object.fromEntries(spent), syllabusOnly: !!p.syllabusOnly, verified: !!p.verify?.pass });
  save();
  setTimeout(() => go('concept'), spent.length ? 2500 : 900);
}

function conceptView() {
  const p = T.pipe; const n = currentNode(); const L = p.lecture; const A = p.angle;
  return `<header class="topbar">${LOGO}<span class="mut">${esc(n.code)} · ${esc(n.title)}</span></header>
  <main class="main">
    <div class="col"><span class="tag">Your skill path</span><h1>Here's what we pulled</h1><p class="mut">The lesson teaches only these. Remove anything wrong.</p></div>
    <div class="row" style="align-items:flex-start;gap:22px">
      <div class="col" style="flex:999 1 520px;min-width:0">
        ${L.objectives.map((o, i) => `<div class="c2 pad-s row" style="flex-wrap:nowrap"><span class="dot" style="width:40px;height:40px;border:2px solid #5B8CFF;background:#16224A">${icon(['book', 'target', 'tree'][i % 3], 18, '#7FA6FF')}</span><div style="flex:1"><strong>${esc(o.text)}</strong><div class="src">${p.syllabusOnly ? 'Syllabus only' : 'Source · ' + esc(o.page || '')}</div></div>
          ${L.objectives.length > 1 ? `<button class="btn sec iconbtn" data-act="rmObj" data-i="${i}" aria-label="Remove concept">${icon('x', 16)}</button>` : ''}</div>`).join('')}
        ${p.syllabusOnly ? `<div class="note">${icon('alert', 18, '#FFB547')}<span>Syllabus only: this lesson can be inaccurate or miss what your class covers.</span></div>` : ''}
      </div>
      <aside class="card pad col" style="flex:1 1 340px" aria-label="Your world">
        <span class="tag blue">Angle</span><strong style="font-size:17px">${esc(A.level)} · ${esc(A.lens)}</strong><p class="mut" style="font-size:14px">${esc(A.why)}</p>
        <strong style="font-size:14px;margin-top:6px">World facts this lesson uses</strong>
        ${(A.fact_sheet || []).map((f) => `<div style="font-size:13px;display:flex;gap:8px">${icon('check', 15, '#3BE08A')}<span>${esc(f.text)} ${f.source_url ? `<a href="${esc(f.source_url)}" target="_blank" rel="noopener">${esc(f.source_title || 'Source')}</a>` : `<span class="src">${esc(f.source_title || '')}</span>`}</span></div>`).join('') || '<span class="mut">None</span>'}
        ${A.candidates?.length ? `<details><summary class="mut" style="font-size:13px">Angles the agent weighed</summary><ul style="font-size:13px;padding-left:18px">${A.candidates.map((c) => `<li>${esc(c.level)} · ${esc(c.lens)} (${esc(c.entity)}): fit ${c.fit}, grounding ${c.grounding}${c.kept ? ' ✓' : ''}${c.note ? ' — ' + esc(c.note) : ''}</li>`).join('')}</ul></details>` : ''}
        ${p.verify?.unchecked ? `<div class="note" style="font-size:13px">${icon('alert', 16, '#FFB547')}<span>The independent check couldn't run this time, so this lesson hasn't been double-checked. Use "Original wording" if anything looks off.</span></div>` : p.verify && !p.verify.pass ? `<div class="note" style="font-size:13px">${icon('alert', 16, '#FFB547')}<span>The checker still flagged: ${esc((p.verify.blocking_failures || []).map((f) => f.claim || f.card).join('; '))}</span></div>` : ''}
      </aside>
    </div></main>
  <footer class="footer"><div class="row"><span class="mut">${L.objectives.length} concepts · boss · about 8 minutes</span><button class="btn sec sm" data-act="rebuild" data-id="${esc(n.id)}">Rebuild (uses credits)</button></div>
    <div class="row">${p.play ? `<button class="btn sec" data-act="play">Start over</button><button class="btn pri" data-act="resume">${icon('play')}Resume where you left off</button>` : `<button class="btn pri" data-act="play">${icon('play')}Start lesson</button>`}</div></footer>`;
}

// ---------------- Lesson player ----------------
function buildSequence(lesson) {
  const seq = [{ kind: 'hook' }];
  lesson.concepts.forEach((c, ci) => {
    seq.push({ kind: 'teach', ci });
    (c.practice || []).forEach((_, pi) => seq.push({ kind: 'practice', ci, pi }));
  });
  (lesson.boss?.rounds || []).forEach((_, ri) => seq.push({ kind: 'boss', ri }));
  if (lesson.boss?.explain_round?.points?.length) seq.push({ kind: 'explain' });
  return seq;
}
function startPlay(resume = false) {
  const L = T.pipe.lesson;
  const keep = new Set(T.pipe.lecture.objectives.map((o) => o.id));
  L.concepts = L.concepts.filter((c, i) => keep.has(c.id) || (!c.id && i < keep.size));
  const seq = buildSequence(L);
  const saved = resume && T.pipe.play ? T.pipe.play : null;
  T.play = { seq, i: saved ? Math.min(saved.i, seq.length - 1) : 0, sel: null, state: 'ask', hint: 0, xp: saved ? saved.xp : 0, showOrig: false };
  T.pipe.play = { i: T.play.i, xp: T.play.xp }; save();
  track('lesson_start', { node: T.nodeId || S.activeNode, steps: seq.length, resume, from: T.play.i });
  go('lesson');
}
function pathHeader(L, P) {
  const cur = P.seq[P.i] || { kind: 'done' };
  const nodes = [['play', 'Hook']].concat(L.concepts.slice(0, 3).map((c, i) => [['book', 'target', 'tree'][i], c.name || 'Concept ' + (i + 1)])).concat([['trophy', 'Boss'], ['chest', 'Reward']]);
  const at = cur.kind === 'hook' ? 0 : cur.kind === 'teach' || cur.kind === 'practice' ? 1 + cur.ci : cur.kind === 'boss' || cur.kind === 'explain' ? nodes.length - 2 : nodes.length - 1;
  const html = nodes.map(([ic, lab], i) => {
    const st = i < at ? 'done' : i === at ? 'on' : '';
    const inner = st === 'done' ? icon('check', 15, '#3BE08A', 3) : icon(ic, 15, st === 'on' ? '#fff' : '#5D6B95');
    return `${i ? `<li class="seg ${i <= at ? 'done' : ''}" aria-hidden="true"></li>` : ''}<li class="node ${st}"><span class="n ${st}">${inner}</span><span>${esc(lab)}</span></li>`;
  }).join('');
  return `<header class="topbar"><button class="btn sec iconbtn" data-act="leave" aria-label="Leave lesson">${icon('x')}</button>
    <ol class="lpath" aria-label="Lesson skill path">${html}</ol>
    <span class="chip static goldchip">${icon('bolt', 15, '#FFC940')}${P.xp} XP</span>
    <button class="chip" data-act="orig">${icon('eye', 15)}Original wording</button>
    <button class="chip" data-act="flag">${icon('alert', 15, '#FFB547')}Not how it works?</button></header>`;
}
// Teach card fields, with fallbacks for lessons built before the title/definition layout.
const hasNumber = (s) => /\d/.test(String(s || ''));
function teachFields(t, lensTag) {
  const ex = (t.example || []).map((x) => ({ ...x, hi: x.highlight ?? false, why: x.highlight_reason || '' }));
  const old = !t.definition;
  // Older lessons marked a "best" tile with no reason. Keep it only where it compares numbers.
  if (old) ex.forEach((x) => { x.hi = !!x.best && ex.filter((y) => hasNumber(y.value)).length >= 2; x.why = x.hi ? 'The stronger option' : ''; });
  return { title: t.title || '', def: t.definition || t.heading || '', why: t.why_it_matters || t.body || '',
    label: t.example_label || (lensTag ? `In ${lensTag.split('·')[0].trim()}` : 'Example'),
    layout: t.layout || (old && ex.filter((y) => hasNumber(y.value)).length >= 2 ? 'compare' : 'parts'), ex,
    illustrative: t.illustrative ?? (old ? ex.some((x) => hasNumber(x.value)) : false) };
}
function exampleBlock(f, compact) {
  if (!f.ex.length) return '';
  const badge = (x) => (x.hi && x.why ? `<span class="hibadge">${icon('check', 12, '#3BE08A', 3)}${esc(x.why)}</span>` : '');
  const value = (x) => (x.value && x.value !== x.label ? `<span class="d exval ${x.hi ? 'hi' : ''}">${esc(x.value)}</span>` : '');
  let inner;
  if (f.layout === 'steps') {
    inner = `<ol class="exsteps">${f.ex.map((x, i) => `<li class="c2 pad-s col ${x.hi ? 'hi' : ''}"><span class="mut" style="font-size:12px;font-weight:700">${i + 1}</span><strong>${esc(x.label)}</strong>${x.detail ? `<span class="mut" style="font-size:13px">${esc(x.detail)}</span>` : ''}${value(x)}${badge(x)}</li>`).join('')}</ol>`;
  } else if (f.layout === 'parts') {
    inner = `<ul class="exparts">${f.ex.map((x) => `<li class="${x.hi ? 'hi' : ''}"><strong>${esc(x.label)}</strong>${x.detail ? ` <span class="mut">${esc(x.detail)}</span>` : ''}${value(x)}${badge(x)}</li>`).join('')}</ul>`;
  } else {
    inner = `<div class="${f.layout === 'single' || f.ex.length === 1 ? 'col' : 'grid2'}" style="gap:12px">${f.ex.map((x) => `<div class="c2 pad-s col extile ${x.hi ? 'hi' : ''}" style="gap:4px"><strong style="font-size:14px">${esc(x.label)}</strong>${x.detail ? `<span class="mut" style="font-size:13px">${esc(x.detail)}</span>` : ''}${value(x)}${badge(x)}</div>`).join('')}</div>`;
  }
  return `<section class="col" style="gap:10px" aria-label="${esc(f.label)}"><span class="tag blue">${esc(f.label)}</span>${inner}${f.illustrative && !compact ? '<p class="src">Illustrative numbers, not real figures.</p>' : ''}</section>`;
}
function lessonView() {
  const L = T.pipe.lesson; const P = T.play; const cur = P.seq[P.i];
  let body = '';
  const tag = `<span class="chip sm static">${icon('chart', 13, '#7FA6FF')}${esc(L.lens_tag || '')}</span>`;
  const note = L.illustrative_note ? `<p class="src">${esc(L.illustrative_note)}</p>` : '';
  const so = L.syllabus_only ? `<span class="chip sm static" style="color:#FFB547;border-color:#6B4E1A">Syllabus only</span>` : '';
  if (cur.kind === 'hook') {
    body = `<section class="card pad col glowcard" style="max-width:760px;margin:0 auto;gap:18px"><div class="row" style="justify-content:space-between"><span class="tag">Hook</span><div class="row">${so}${tag}</div></div>
      <p class="mut" style="font-size:15px">${esc(L.hook.setting || '')}</p><p class="d" style="font-size:26px;line-height:1.3">${esc(L.hook.text)}</p><p class="d" style="font-size:22px;color:#7FA6FF">${esc(L.hook.question)}</p>
      <button class="btn pri" data-act="next" style="align-self:flex-start">Find out ${icon('arrow')}</button></section>`;
  } else if (cur.kind === 'teach') {
    const c = L.concepts[cur.ci]; const f = teachFields(c.teach, L.lens_tag);
    const title = f.title || c.name || `Concept ${cur.ci + 1}`;
    body = `<section class="card pad col glowcard" style="max-width:820px;margin:0 auto;gap:20px">
      <div class="row" style="justify-content:space-between"><span class="tag blue">Concept ${cur.ci + 1} of ${L.concepts.length}</span>${so}</div>
      <div class="col" style="gap:10px"><h1 style="font-size:30px;line-height:1.2">${esc(title)}</h1>
        <div class="defn"><p style="font-size:17px;line-height:1.5">${esc(f.def)}</p><span class="chip sm static goldchip" title="Taken from your course material and checked; the example below can't change it">${icon('lock', 13, '#FFC940')}From your notes · ${esc(c.source_page || '')}</span></div></div>
      ${exampleBlock(f)}
      ${f.why ? `<div class="col" style="gap:4px"><span class="tag grey">Why it matters</span><p style="font-size:15px">${esc(f.why)}</p></div>` : ''}
      ${P.showOrig ? `<div class="c2 pad-s"><span class="tag grey">Original wording · ${esc(c.source_page || '')}</span><p style="font-size:14px;margin-top:6px">${esc(c.original_text || '(not available)')}</p></div>` : ''}
      <div class="row"><button class="btn sec" data-act="listen">${icon('sound', 17)}Listen</button><button class="btn pri" data-act="next" style="flex:1">Got it ${icon('arrow')}</button></div></section>`;
  } else if (cur.kind === 'practice' || cur.kind === 'boss') {
    body = questionView(L, cur, P);
  } else if (cur.kind === 'explain') {
    body = explainView(L, P);
  }
  return `${pathHeader(L, P)}<main class="main narrow" style="max-width:900px${settings.demoMode ? ';padding-bottom:110px' : ''}">${body}</main>${settings.demoMode ? demoBar(P) : ''}`;
}
// ---- Demo navigation: Continue fills in the right answer (or the strong explain-it answer) and
// checks it; the next Continue moves on. Back steps to the previous card. Arrow keys work too.
function demoBar(P) {
  const cur = P.seq[P.i]; const answered = P.state === 'right' || (cur.kind === 'explain' && P.grade && (P.earned || []).length === T.pipe.lesson.boss.explain_round.points.length);
  const label = (cur.kind === 'practice' || cur.kind === 'boss' || cur.kind === 'explain') && !answered ? 'Answer it' : P.i === P.seq.length - 1 ? 'Finish' : 'Continue';
  return `<nav class="demobar" aria-label="Demo navigation"><span class="tag grey">Demo</span>
    <button class="btn sec" data-act="demoBack"><span class="flip">${icon('arrow', 16)}</span>Back</button>
    <span class="mut" style="font-size:13px">${P.i + 1} / ${P.seq.length}</span>
    <button class="btn pri" data-act="demoNext" ${P.grading ? 'disabled' : ''}>${label} ${icon('arrow')}</button></nav>`;
}
function demoNext() {
  const P = T.play; if (!P || P.grading) return;
  const L = T.pipe.lesson; const cur = P.seq[P.i];
  if (cur.kind === 'practice' || cur.kind === 'boss') {
    if (P.state === 'right') return onNext();
    P.sel = (cur.kind === 'boss' ? L.boss.rounds[cur.ri] : L.concepts[cur.ci].practice[cur.pi]).answer;
    return onCheck();
  }
  if (cur.kind === 'explain') {
    const R = L.boss.explain_round;
    if ((P.earned || []).length >= R.points.length) return onNext();
    P.text = R.model_answer; P.grade = null;
    const el = document.getElementById('explainText'); if (el) { el.readOnly = false; el.value = P.text; }
    return submitExplanation();
  }
  onNext();
}
function demoBack() {
  const P = T.play; if (!P || P.grading) return;
  stopDictation();
  if (P.i === 0) return go('concept');
  P.i--; P.sel = null; P.state = 'ask'; P.hint = 0; P.retried = false; P.showOrig = false; P.text = ''; P.grade = null; P.earned = []; P.tries = 0;
  T.pipe.play = { i: P.i, xp: P.xp }; save();
  render(); window.scrollTo(0, 0);
}
document.addEventListener('keydown', (e) => {
  if (!settings.demoMode || S.view !== 'lesson' || !T.play || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.('textarea, input, select, [contenteditable]')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); demoNext(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); demoBack(); }
});
function questionView(L, cur, P) {
  const isBoss = cur.kind === 'boss';
  const q = isBoss ? L.boss.rounds[cur.ri] : L.concepts[cur.ci].practice[cur.pi];
  const c = isBoss ? null : L.concepts[cur.ci];
  const right = P.state === 'right'; const wrong = P.state === 'wrong' || P.state === 'retry';
  const opts = q.options.map((o, i) => {
    const cls = right && i === q.answer ? 'right' : P.sel === i ? 'sel' : '';
    return `<button class="ans ${cls}" data-act="choose" data-i="${i}" ${right ? 'disabled' : ''} aria-pressed="${P.sel === i}"><span class="key">${'ABCDE'[i]}</span>${esc(o)}</button>`;
  }).join('');
  const header = isBoss
    ? `<div class="row" style="justify-content:space-between"><span class="tag">Boss · ${esc(L.boss.name)} · round ${cur.ri + 1} of ${L.boss.rounds.length}</span><div class="row" aria-label="Rival's lead">${L.boss.rounds.map((_, i) => `<span style="width:40px;height:10px;border-radius:5px;background:${i < cur.ri + (right ? 1 : 0) ? '#2A2410' : '#FFC940'}"></span>`).join('')}</div></div>${cur.ri === 0 ? `<p class="mut">${esc(L.boss.setup)}</p>` : ''}`
    : `<span class="tag blue">Concept ${cur.ci + 1} · practice</span>`;
  let fb = '';
  if (right) fb = `<div class="c2 pad-s row" style="border-color:#3BE08A;flex-wrap:nowrap">${icon('check', 20, '#3BE08A')}<div><strong class="ok">Nice. +${isBoss ? XP.boss : P.retried ? XP.retry : XP.item} XP</strong><p class="mut" style="font-size:14px">${esc(isBoss ? q.explain : q.why_right)}</p></div></div>`;
  if (wrong) {
    const rf = isBoss ? { title: 'Try it from another angle', explain: q.explain ? 'Think it through once more.' : '' } : q.reframe || {};
    const bars = (rf.bars || []).filter((b) => b.segments?.length);
    const max = Math.max(1, ...bars.map((b) => b.segments.reduce((s, x) => s + (+x.value || 0), 0)));
    fb = `<section class="reframe col" style="gap:14px;border-radius:16px" aria-live="polite">
      <div class="row" style="flex-wrap:nowrap"><div class="ibox">${icon('chart', 22, '#7FA6FF')}</div><div><h2>${esc(rf.title || 'Try it from another angle')}</h2><p class="mut" style="font-size:14px">${esc(rf.explain || (c ? teachFields(c.teach).why : ''))}</p></div></div>
      ${bars.length ? `<div class="card pad col" style="gap:12px">${bars.map((b) => `<div class="row" style="flex-wrap:nowrap"><span style="width:130px;font-size:14px;font-weight:700">${esc(b.label)}</span><div class="vbar">${b.segments.map((s) => `<div style="flex:${+s.value || 0};background:${s.kind === 'value' ? '#2F6BFF' : s.kind === 'cost' ? '#22305C' : 'transparent'};color:${s.kind === 'cost' ? '#9AA8CF' : '#fff'}">${esc(s.label)}</div>`).join('')}<div style="flex:${max - b.segments.reduce((s, x) => s + (+x.value || 0), 0)}"></div></div></div>`).join('')}</div>` : ''}
      ${!isBoss ? `<div class="row"><span class="mut" style="font-size:13px;font-weight:600">Hint ladder</span>
        <button class="chip sm ${P.hint >= 1 ? 'sel' : ''}" data-act="hint" data-h="1">1 · Picture it</button>
        <button class="chip sm ${P.hint >= 2 ? 'sel' : ''}" data-act="hint" data-h="2">2 · Worked example</button>
        <button class="chip sm ${P.hint >= 3 ? 'sel' : ''}" data-act="hint" data-h="3">${icon('book', 13)}3 · Your reading</button></div>
        ${P.hint >= 2 ? `<div class="c2 pad-s" style="font-size:14px"><span class="tag grey">Worked example</span><p>${esc(q.worked_example || '')}</p></div>` : ''}
        ${P.hint >= 3 ? `<div class="c2 pad-s" style="font-size:14px"><span class="tag grey">Your reading · ${esc(c.source_page || '')}</span><p>${esc(c.original_text || '')}</p></div>` : ''}` : ''}
    </section>`;
  }
  const action = right ? `<button class="btn pri" data-act="next" style="min-width:200px">Continue ${icon('arrow')}</button>`
    : `<button class="btn ${isBoss ? 'gold' : 'pri'}" data-act="check" style="min-width:200px" ${P.sel == null ? 'disabled' : ''}>${isBoss ? icon('bolt') + 'Strike' : P.state === 'wrong' ? 'Pick again' : 'Check'}</button>`;
  return `<section class="card pad col" style="gap:18px">${header}<h1 style="font-size:22px;line-height:1.45">${esc(q.prompt)}</h1>
    <div class="col" role="group" aria-label="Answers">${opts}</div>${L.illustrative_note && hasNumber(q.prompt) ? `<p class="src">${esc(L.illustrative_note)}</p>` : ''}
    ${fb}<div class="row" style="justify-content:flex-end">${action}</div></section>`;
}
function onCheck() {
  const P = T.play; const L = T.pipe.lesson; const cur = P.seq[P.i];
  const q = cur.kind === 'boss' ? L.boss.rounds[cur.ri] : L.concepts[cur.ci].practice[cur.pi];
  if (P.sel === q.answer) {
    const gain = cur.kind === 'boss' ? XP.boss : P.retried ? XP.retry : XP.item;
    P.xp += gain; P.state = 'right';
    recordItem(cur, !P.retried);
  } else { P.state = 'wrong'; P.retried = true; P.hint = Math.max(P.hint, 1); P.sel = null; }
  render();
}
// ---- Explain-it round: the student explains in their own words (typed or spoken), graded on 3
// core learnings with equal XP each. Missing learnings are named, never hinted at.
function explainView(L, P) {
  const R = L.boss.explain_round; const pts = R.points; const per = Math.round(XP.explain / pts.length);
  const earned = new Set(P.earned || []); const g = P.grade;
  const pips = pts.map((p) => `<span class="pip ${earned.has(p.id) ? 'on' : ''}" title="${earned.has(p.id) ? 'Covered' : 'Not covered yet'}"></span>`).join('');
  const all = earned.size === pts.length;
  const fb = g ? `<section class="col" style="gap:10px" aria-live="polite">
      ${g.summary ? `<p style="font-size:15px">${esc(g.summary)}</p>` : ''}
      ${pts.map((p) => { const r = (g.points || []).find((x) => x.id === p.id) || {}; const ok = earned.has(p.id);
        return ok ? `<div class="c2 pad-s row" style="flex-wrap:nowrap;border-color:#3BE08A;align-items:flex-start">${icon('check', 18, '#3BE08A', 3)}<div class="col" style="gap:2px"><strong class="ok" style="font-size:14px">${esc(p.learning)} · +${per} XP</strong>${r.praise ? `<span style="font-size:14px">${esc(r.praise)}</span>` : ''}</div></div>`
          : `<div class="c2 pad-s row" style="flex-wrap:nowrap;align-items:flex-start">${icon('target', 18, '#7FA6FF')}<div class="col" style="gap:2px"><strong style="font-size:14px">Not covered yet</strong><span class="mut" style="font-size:14px">${esc(r.missing || 'Your answer does not cover this core learning yet.')}</span></div></div>`; }).join('')}
      ${all && R.model_answer ? `<details class="c2 pad-s"><summary style="font-weight:700;font-size:14px">Compare with a strong answer</summary><p class="mut" style="font-size:14px;margin-top:6px">${esc(R.model_answer)}</p></details>` : ''}
    </section>` : '';
  const actions = g
    ? `${all ? '' : `<button class="btn sec" data-act="explainRevise">Revise my answer</button>`}<button class="btn ${all ? 'pri' : 'sec'}" data-act="next" style="min-width:200px">${all ? 'Continue' : 'Move on'} ${icon('arrow')}</button>`
    : `<button class="btn sec" data-act="explainSpeak" aria-pressed="${!!P.listening}">${icon('sound', 17)}${P.listening ? 'Stop speaking' : 'Say it'}</button><button class="btn gold" data-act="explainSubmit" style="min-width:200px" ${P.grading ? 'disabled' : ''}>${P.grading ? '<span class="spin"></span>Reading your answer' : icon('bolt') + 'Submit answer'}</button>`;
  return `<section class="card pad col" style="gap:18px">
    <div class="row" style="justify-content:space-between"><span class="tag">Boss · ${esc(L.boss.name)} · final round: explain it</span><div class="row" aria-label="${earned.size} of ${pts.length} core learnings covered">${pips}</div></div>
    <h1 style="font-size:22px;line-height:1.45">${esc(R.prompt)}</h1>
    <p class="mut" style="font-size:14px">No options this time. Explain it in your own words, typed or spoken. Your answer is checked for ${pts.length} core learnings from this lesson, ${per} XP each.${P.tries ? ' Points you already earned stay earned.' : ''}</p>
    <section class="c2 pad-s col" style="gap:8px" aria-label="What your answer should cover"><span class="tag blue">Make sure your answer covers</span>
      <ol class="list">${pts.map((p, i) => `<li style="padding:8px 4px;flex-wrap:nowrap;align-items:flex-start">${earned.has(p.id) ? icon('check', 18, '#3BE08A', 3) : `<span class="d" style="width:18px;text-align:center;color:#7FA6FF">${i + 1}</span>`}<span style="font-size:15px${earned.has(p.id) ? ';color:#9AA8CF' : ''}">${esc(cueFor(L, p))}</span></li>`).join('')}</ol></section>
    <label class="sr" for="explainText">Your answer</label>
    <textarea id="explainText" class="field" style="min-height:150px;font-size:16px;line-height:1.5" placeholder="Explain your thinking…" ${g ? 'readonly' : ''}>${esc(P.text || '')}</textarea>
    ${fb}<div class="row" style="justify-content:flex-end">${actions}</div></section>`;
}
// A guiding question for each core learning: it says what to address, not the answer.
// Lessons built before cues existed fall back to the concept the point belongs to.
function cueFor(L, p) {
  if (p.cue) return p.cue;
  const c = L.concepts.find((x) => x.id === p.concept);
  return c?.name ? `How does ${c.name.replace(/[.:].*$/, '')} apply here?` : 'Which idea from this lesson applies here, and how?';
}
async function submitExplanation() {
  const P = T.play; const L = T.pipe.lesson; const R = L.boss.explain_round;
  stopDictation();
  P.text = (document.getElementById('explainText')?.value || P.text || '').trim();
  if (P.text.split(/\s+/).length < 5) return toast('Write or say a few sentences first.');
  P.grading = true; render();
  try {
    const g = await api.gradeExplanation({ node: currentNode(), round: R, answer: P.text, lecture: T.pipe.lecture });
    const per = Math.round(XP.explain / R.points.length);
    const earned = new Set(P.earned || []);
    for (const r of g.points || []) if (r.covered && R.points.some((p) => p.id === r.id) && !earned.has(r.id)) { earned.add(r.id); P.xp += per; }
    P.earned = [...earned]; P.grade = g; P.tries = (P.tries || 0) + 1;
    recordExplain(R, earned);
    track('teach_back', { node: currentNode()?.id, covered: earned.size, total: R.points.length, attempt: P.tries, words: P.text.split(/\s+/).length });
    T.pipe.play = { i: P.i, xp: P.xp }; save();
  } catch (e) { toast(e.message); }
  P.grading = false; render();
}
let recog = null;
function stopDictation() { if (recog) { try { recog.stop(); } catch {} recog = null; } if (T.play) T.play.listening = false; }
function toggleDictation() {
  const P = T.play;
  if (P.listening) { stopDictation(); return render(); }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast("Speaking isn't supported in this browser. Type your answer instead.");
  P.text = document.getElementById('explainText')?.value || P.text || '';
  const base = P.text ? P.text.replace(/\s*$/, ' ') : '';
  recog = new SR(); recog.continuous = true; recog.interimResults = true; recog.lang = navigator.language || 'en-US';
  recog.onresult = (ev) => {
    let said = ''; for (let i = 0; i < ev.results.length; i++) said += ev.results[i][0].transcript;
    P.text = base + said.trim();
    const el = document.getElementById('explainText'); if (el) el.value = P.text;
  };
  recog.onerror = (ev) => { toast(ev.error === 'not-allowed' ? 'Microphone access was blocked. Type your answer instead.' : "Couldn't hear that. Try again or type it."); stopDictation(); render(); };
  recog.onend = () => { if (P.listening) { P.listening = false; recog = null; render(); } };
  try { recog.start(); P.listening = true; } catch { recog = null; }
  render();
}
function onNext() {
  const P = T.play;
  track('step_done', { node: currentNode()?.id, step: P.i + 1, of: P.seq.length, kind: P.seq[P.i]?.kind });
  stopDictation(); P.i++; P.sel = null; P.state = 'ask'; P.hint = 0; P.retried = false; P.showOrig = false; P.text = ''; P.grade = null; P.earned = []; P.tries = 0;
  if (P.i >= P.seq.length) return finishLesson();
  T.pipe.play = { i: P.i, xp: P.xp }; save();
  render(); window.scrollTo(0, 0);
}
// ---- Results, for Insights: how each concept went (first-try answers, explain-it learnings).
function resultFor() {
  const n = currentNode(); if (!n) return null;
  S.results ||= {};
  return (S.results[n.id] ||= { code: n.code, title: n.title, date: n.date, concepts: {}, boss: { right: 0, total: 0 }, explain: null });
}
function conceptStat(r, c) { return (r.concepts[c.id || c.name] ||= { name: c.name || 'Concept', page: c.source_page || '', tries: 0, firstTry: 0, missedExplain: false }); }
function recordItem(cur, firstTry) {
  const r = resultFor(); if (!r) return;
  r.at = new Date().toISOString();
  if (cur.kind === 'boss') { r.boss.total++; if (firstTry) r.boss.right++; }
  else { const st = conceptStat(r, T.pipe.lesson.concepts[cur.ci]); st.tries++; if (firstTry) st.firstTry++; }
  save();
}
function recordExplain(R, earned) {
  const r = resultFor(); if (!r) return;
  const L = T.pipe.lesson;
  r.explain = { covered: earned.size, total: R.points.length, missing: R.points.filter((p) => !earned.has(p.id)).map((p) => p.learning) };
  for (const p of R.points) { const c = L.concepts.find((x) => x.id === p.concept); if (c) conceptStat(r, c).missedExplain = !earned.has(p.id); }
  r.at = new Date().toISOString(); save();
}
function finishLesson() {
  const P = T.play; const L = T.pipe.lesson; const n = currentNode();
  P.xp += XP.clear; S.xp += P.xp; S.cleared[n.id] = true; T.pipe.play = null;
  S.cards.push({ name: L.reward.card_name, code: n.code, lesson: n.title });
  S.recentAngles.push({ level: T.pipe.angle.level, lens: T.pipe.angle.lens });
  save(); track('lesson_complete', { node: n.id, xp: P.xp }); go('complete');
}

function completeView() {
  const L = T.pipe.lesson; const P = T.play; const n = currentNode();
  const c = courseList().find((x) => x.code === n.code);
  const nodes = c ? nodesFor(c) : [];
  const cp = nodes.find((x) => x.type !== 'lesson' && x.type !== 'marker');
  const before = cp ? nodes.filter((x) => x.type === 'lesson' && new Date(x.date) <= new Date(cp.date)) : [];
  const ready = before.filter((x) => S.cleared[x.id]).length;
  return `<main class="main">
    <section class="row" style="gap:22px"><div class="dot done" style="width:88px;height:88px;border-width:3px;box-shadow:0 0 40px rgba(59,224,138,.45)">${icon('check', 40, '#3BE08A', 3)}</div>
      <div class="col" style="gap:6px"><span class="tag green">Skill path cleared</span><h1>${esc(n.title)}</h1><span class="mut">${L.concepts.length} concepts · boss defeated</span></div>
      <div class="xpburst" style="margin-left:auto">${icon('bolt', 26, '#FFC940')}<span class="d goldt" style="font-size:30px">+${P.xp} XP</span></div></section>
    <div class="row" style="align-items:stretch;gap:18px">
      <section class="card pad col" style="flex:1 1 260px"><span class="tag blue">You can now</span>${L.reward.you_can_now.map((y) => `<div style="display:flex;gap:10px;font-size:14px">${icon('check', 16, '#3BE08A')}${esc(y)}</div>`).join('')}</section>
      <section class="col" style="flex:0 1 200px;align-items:center;gap:10px" aria-label="New card"><div class="lcard"><div><div class="dot" style="width:72px;height:72px;background:#16224A;border:0;box-shadow:0 0 30px rgba(47,107,255,.5)">${icon('chart', 34, '#FFC940')}</div><strong class="d" style="font-size:17px">${esc(L.reward.card_name)}</strong><span class="mut" style="font-size:11px;font-weight:700;letter-spacing:.1em">${esc(n.code)} · #${S.cards.length}</span></div></div><span class="goldt" style="font-size:13px;font-weight:700">New card collected</span></section>
      <section class="card pad col" style="flex:1 1 260px">${cp ? `<span class="tag" style="color:#FFB547">${esc(cp.title)} · ${fmtDate(new Date(cp.date))}</span>
        <div class="row" style="gap:6px;flex-wrap:nowrap">${before.map((x) => `<div style="flex:1;height:10px;border-radius:5px;background:${S.cleared[x.id] ? '#3BE08A' : '#22305C'}"></div>`).join('')}</div>
        <span>${ready} of ${before.length} nodes ready · ${dayWord(daysBetween(today(), new Date(cp.date)))}</span>` : '<span class="mut">No checkpoint coming up in this course.</span>'}</section>
    </div>
    <div class="row" style="justify-content:flex-end"><button class="btn sec" data-act="go" data-to="tree">Back to skill tree</button><button class="btn pri" data-act="go" data-to="swap">See it in another world ${icon('arrow')}</button></div>
  </main>`;
}

// ---------------- Interest swap ----------------
function swapView() {
  const L = T.pipe?.lesson; if (!L) return '<main class="main"><p>Finish a lesson first.</p></main>';
  const c = L.concepts[0]; const s = T.swap || {};
  const others = otherInterests();
  const card = (title, tagc, t, lensTag, glow) => { const f = teachFields(t, lensTag);
    return `<section class="card pad col ${glow ? 'glowcard' : ''}" style="gap:12px"><span class="tag ${tagc}">${esc(title)}</span><strong style="font-size:16px">${esc(f.def)}</strong>
    ${exampleBlock(f, true)}${f.why ? `<p class="mut" style="font-size:14px">${esc(f.why)}</p>` : ''}</section>`; };
  return `<main class="main">
    <div class="row" style="justify-content:space-between;align-items:flex-end"><div class="col"><span class="tag">Same concept, different world</span><h1>${esc(c.name || 'Concept 1')}, three ways</h1></div>
    <form class="row" data-form="swap" style="flex-wrap:nowrap">${others.map((p, i) => `<button type="button" class="chip" data-act="swapTo" data-i="${i}">${esc(p[p.length - 1])}</button>`).join('')}
      <label class="sr" for="swapin">Any interest</label><input id="swapin" class="field" style="min-height:38px;width:180px" placeholder="Any world…"><button class="btn sec sm">Swap</button></form></div>
    <div class="grid3">
      ${card('Original · ' + (c.source_page || ''), 'grey', { definition: T.pipe.lecture.locked_facts.find((f) => f.concept === c.id)?.text || teachFields(c.teach).def, example: [], why_it_matters: c.original_text || '' })}
      ${card(L.lens_tag, 'blue', c.teach, L.lens_tag)}
      ${s.loading ? `<section class="card pad col" style="align-items:center;justify-content:center"><span class="spin"></span><span class="mut">${esc(s.log || 'Researching…')}</span></section>`
        : s.card ? card(s.card.lens_tag + ' · new', '', s.card, s.card.lens_tag, true)
        : `<section class="card pad col" style="justify-content:center"><p class="mut">Pick another interest to rebuild this card in that world, with the same locked facts.</p></section>`}
    </div>
    ${s.error ? `<div class="note">${icon('alert', 18, '#FFB547')}${esc(s.error)}</div>` : ''}
    ${s.card ? `<section class="card pad-s row">${icon('lock', 18, '#FFC940')}<strong>Locked course facts are identical in all three</strong>${(s.angle?.fact_sheet || []).map((f) => `<span class="src">${f.source_url ? `<a href="${esc(f.source_url)}" target="_blank" rel="noopener">${esc(f.source_title || 'source')}</a>` : esc(f.source_title || '')}</span>`).join(' ')}</section>` : ''}
    <div class="row" style="justify-content:flex-end"><button class="btn pri" data-act="go" data-to="tree">Back to skill tree</button></div></main>`;
}
function otherInterests() {
  const used = String((T.pipe?.angle?.interest_path || []).slice(-1)[0] || '').toLowerCase();
  return S.interests.filter((p) => !p.map((x) => x.toLowerCase()).includes(used));
}
async function runSwap(path) {
  const key = path.join('›').toLowerCase();
  T.pipe.swaps ||= {};
  if (T.pipe.swaps[key]) { T.swap = T.pipe.swaps[key]; return render(); }
  T.swap = { loading: true, log: 'Weighing ' + path.join(' › ') };
  render();
  try {
    const r = await api.swapTeachCard({ node: currentNode(), lecture: T.pipe.lecture, interestPath: path, recent: S.recentAngles.slice(-3), onLog: (m) => { T.swap.log = m; const el = document.querySelector('.spin + .mut'); if (el) el.textContent = m; } });
    T.swap = { card: r.card, angle: r.angle };
    T.pipe.swaps[key] = T.swap; save();
  } catch (e) { T.swap = { error: e.message }; }
  render();
}

// ---------------- Semester run ----------------
async function runSemester() {
  const p = T.semester = { started: true, log: [], syl: null, ics: 'run', tree: null };
  const log = (m) => { p.log.push(m); const el = document.getElementById('log'); if (el) el.textContent = p.log.join('\n'); };
  const ev = events();
  const cl = courseList();
  log(ev.length ? `Parsed ${ev.length} calendar items across ${cl.length} courses` : `No calendar: ${cl.length} course${cl.length === 1 ? '' : 's'} added by hand, dated from their syllabi`);
  p.ics = 'done'; p.nIcs = ev.length ? `${ev.length} deadlines` : 'skipped'; render();
  const withSyl = cl.filter((c) => (S.syllabi[c.code] || []).length);
  if (S.demo && settings.demoMode) {
    // Demo: Advanced Strategic Analysis is read in full (pre-read for the demo); other courses get their names only.
    p.syl = 'run'; render();
    const titles = await fetch('data/sample-courses.json').then((r) => r.json()).catch(() => ({}));
    const pause = () => new Promise((r) => setTimeout(r, 500));
    let ok = 0;
    for (const c of withSyl.filter((x) => !sameCourse(x.code, DEMO_CODE))) {
      await pause();
      const d = demoSyllabus(c.code);
      if (d) {
        S.courses = S.courses.filter((x) => !sameCourse(x.code, c.code)).concat([{ code: c.code, sig: sigOf(S.syllabi[c.code]), v: SYLLABUS_V, ...structuredClone(d.meta) }]);
        (S.courseTitles ||= {})[c.code] ||= d.meta.title;
        log(`Read the ${c.code} syllabus: ${d.meta.title} · ${d.meta.assessments.length ? `${d.meta.assessments.length} graded items` : 'no grade weights listed'}`);
      } else {
        const t = (titles[c.code] || {}).title; if (t) (S.courseTitles ||= {})[c.code] ||= t;
        log(`Read the ${c.code} syllabus: ${t || 'course name not found'} (demo mode reads the course name only)`);
      }
      ok++; p.nSyl = `${ok} of ${withSyl.length}`; render();
    }
    await pause();
    const d = applyDemoCourse();
    if (d) {
      log(`Read the ${d.code} syllabus${d.preloaded ? ' (preloaded for the demo)' : ''}: ${d.meta.title} · ${sessionsOf(d.meta).length} sessions · ${(d.meta.assessments || []).length} graded items`);
      log(`${d.code}: attached ${DEMO_FILES.length} course files to the sessions they cover`);
    } else log(`${DEMO_CODE} isn't in this calendar, so the demo lessons won't appear. Upload the demo calendar.`);
    p.nSyl = `${withSyl.length + (d && d.preloaded ? 1 : 0)} read`;
    p.syl = 'done'; save();
  }
  else if (!withSyl.length) { p.syl = 'done'; p.nSyl = 'none added'; log('No syllabi: using the calendar alone'); }
  else if (settings.demoMode) {
    p.syl = 'err';
    p.error = 'Demo mode is on, so the agent did not read your syllabi. Turn demo mode off in Settings (with your API key added), then go Back and Continue to read them.';
    log('Demo mode: syllabi skipped');
  } else {
    p.syl = 'run'; render();
    let ok = 0; const failed = [];
    for (const c of withSyl) {
      try {
        const sig = sigOf(S.syllabi[c.code]);
        const prev = S.courses.find((x) => x.code === c.code);
        // A course with no calendar takes its year from "today", so a new year means a new read.
        const yr = c.events.length ? '' : isoDay(today()).slice(0, 4);
        if (prev && prev.sig === sig && prev.v === SYLLABUS_V && (prev.yr ?? yr) === yr) { log(`${c.code}: already read (${prev.title || 'no title'}), no new credits used`); ok++; p.nSyl = `${ok} of ${withSyl.length}`; continue; }
        log(`Reading the ${c.code} syllabus`);
        const r = await api.readSyllabus(c.code, S.syllabi[c.code], calendarRange(c));
        S.courses = S.courses.filter((x) => x.code !== c.code).concat([{ code: c.code, sig, v: SYLLABUS_V, yr, ...r }]);
        save();
        if (r.title && !(S.courseTitles || {})[c.code]) (S.courseTitles ||= {})[c.code] = r.title;
        log(`  ${c.code}: ${r.title || 'no title found'} · ${(r.topics || []).length} topics · ${(r.assessments || []).length} graded items`);
        ok++; p.nSyl = `${ok} of ${withSyl.length}`; render();
      } catch (e) { failed.push(c.code); log(`  ${c.code}: ${e.message}`); }
    }
    p.syl = failed.length ? 'err' : 'done';
    if (failed.length) p.error = `Couldn't read the syllabus for ${failed.join(', ')}. You can add those course names by hand on the next screen.`;
  }
  p.tree = 'done'; p.done = true; log('Skill trees ready'); save(); render();
}

// ---------------- Files ----------------
async function addMaterials(code, files, nodeId) {
  let ok = false;
  for (const upload of files) {
    try {
      const r = await extractText(upload);
      const f = { name: r.name, text: r.text.slice(0, 200000) };
      // Added from a lesson: it's that lesson's, unless the page map finds it covers more sessions.
      setNodes(f, nodeId !== undefined ? [nodeId] : guessLessons(code, f));
      (S.materials[code] ||= []).push(f);
      if (pagesOf(f.text).length >= 4 && settings.canCall && !settings.demoMode) { toast(`${r.name}: matching pages to sessions…`); await mapFile(code, f); if (nodeId && !nodesOf(f).includes(nodeId)) setNodes(f, [nodeId, ...nodesOf(f)]); }
      const ids = nodesOf(f);
      toast(!ids.length ? `${r.name}: added for the whole course` : ids.length === 1 ? `${r.name}: attached to ${lessonTitle(code, ids[0])}` : `${r.name}: covers ${ids.length} sessions`);
      ok = true;
    } catch (e) { toast(e.message); }
  }
  save(); return ok;
}
async function handleFiles(kind, files, code, node) {
  if (kind === 'sylfile') {
    const f = files[0]; if (!f || !code) return;
    try { const r = await extractText(f); S.syllabi[code] = [{ name: r.name, text: r.text.slice(0, 150000) }]; T.semester = null; }
    catch (e) { toast(e.message); }
    save(); render();
  } else if (kind === 'ics') {
    const f = files[0]; if (!f) return;
    S.icsText = await f.text(); S.icsName = f.name; S.sampleCourses = null; T.semester = null;
    if (!parseICS(S.icsText).length) toast('No events found in that file.');
    attachDemoSyllabi();
    save(); render();
  } else if (kind === 'matfile') {
    toast('Reading…'); await addMaterials(code, files); render();
  } else if (kind === 'lessonfile') {
    toast('Reading…'); await addMaterials(code, files, node); render();
  }
}

// ---------------- Usage ----------------
const money = (x) => '$' + (x < 0.1 ? x.toFixed(3) : x.toFixed(2));
const ktok = (x) => (x >= 1000 ? Math.round(x / 1000) + 'k' : String(x));
function usageTable() {
  const u = api.usage(); const rows = Object.entries(u.steps || {}).sort((a, b) => b[1].cost - a[1].cost);
  if (!rows.length) return `<p class="mut" style="font-size:13px">No API calls recorded in this browser yet. Build a lesson, then check back here.</p>`;
  const total = rows.reduce((t, [, r]) => t + r.cost, 0);
  const tr = rows.map(([k, r]) => `<tr><td>${esc(k)}</td><td>${r.calls}</td><td>${ktok(r.input + r.cacheRead + r.cacheWrite)}</td><td>${ktok(r.output)}</td><td>${r.searches}</td><td><strong>${money(r.cost)}</strong></td><td>${Math.round((r.cost / (total || 1)) * 100)}%</td></tr>`).join('');
  return `<div style="overflow-x:auto"><table class="usage"><thead><tr><th>Step</th><th>Calls</th><th>Input</th><th>Output</th><th>Searches</th><th>Est. cost</th><th>Share</th></tr></thead>
    <tbody>${tr}</tbody><tfoot><tr><td>Total</td><td colspan="4"></td><td><strong>${money(total)}</strong></td><td></td></tr></tfoot></table></div>
    <p class="src">Since ${esc(new Date(u.since).toLocaleString())} · estimated from token counts at list prices; the Claude Console is the bill. Input includes web search results.</p>`;
}
function usageDiff(before) {
  const a = before.steps || {}; const b = api.usage().steps || {};
  return Object.entries(b).map(([k, r]) => [k, r.cost - (a[k]?.cost || 0)]).filter(([, c]) => c > 0.00001).sort((x, y) => y[1] - x[1]);
}

// ---------------- Settings ----------------
function modelOptions(current) {
  const list = api.MODELS.some((m) => m.id === current) ? api.MODELS : [...api.MODELS, { id: current, name: current, note: 'custom', price: null }];
  return list.map((m) => `<option value="${esc(m.id)}" ${m.id === current ? 'selected' : ''}>${esc(m.name)}${m.price ? ` · $${m.price[0]}/$${m.price[1]}` : ` · ${esc(m.note)}`}</option>`).join('');
}
function settingsModal() {
  const bg = document.createElement('div'); bg.className = 'modalbg';
  bg.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="st">
    <div class="row" style="justify-content:space-between"><h2 id="st">Settings</h2><button class="btn sec iconbtn" data-close aria-label="Close">${icon('x')}</button></div>
    <label class="lbl" for="k">Anthropic API key${api.PROXY ? ' (optional)' : ''}</label><input id="k" class="field" type="password" autocomplete="off" placeholder="${api.PROXY ? 'Leave empty to use Lumo’s key' : 'sk-ant-…'}" value="${esc(settings.key)}">
    <p class="mut" style="font-size:13px">${api.PROXY ? 'Lumo runs live on its own key, so you can leave this empty. A key you add here is stored only in this browser and used instead.' : 'Stored only in this browser and sent only to api.anthropic.com. Use a key with a spending limit, and remove it after the demo on shared machines.'}</p>
    <div class="grid2"><div class="col" style="gap:6px"><label class="lbl" for="m1">Main model</label><select id="m1" class="field">${modelOptions(settings.model)}</select></div>
      <div class="col" style="gap:6px"><label class="lbl" for="m2">Fast model</label><select id="m2" class="field">${modelOptions(settings.fastModel)}</select></div></div>
    <p class="mut" style="font-size:13px">Prices are $ per million input / output tokens. Main model: choosing the angle, writing lessons, reading syllabi. Fast model: reading lectures, checking lessons, grading, matching files.</p>
    <div class="col" style="gap:6px"><label class="lbl" for="td">Today's date${S.demo ? ' (demo)' : ''}</label><input id="td" class="field" type="date" value="${esc(isoDay(today()))}">
      <p class="mut" style="font-size:13px">${S.demo ? 'The demo semester is planned around this date.' : 'Lumo plans everything around this date. To use a past semester’s calendar, syllabi and files, set a date inside that semester.'}</p></div>
    <label class="row" style="font-weight:600"><input type="checkbox" id="dm" ${settings.demoMode ? 'checked' : ''} style="width:20px;height:20px"> Demo mode (Advanced Strategic Analysis preloaded, pre-built gaming lessons, no API calls)</label>
    <div class="row"><button class="btn pri" data-save>Save</button><button class="btn sec" data-test>Test key</button><span id="tmsg" class="mut" style="font-size:13px"></span></div>
    <hr style="border:0;border-top:1px solid #22305C;width:100%">
    <div class="row" style="justify-content:space-between"><span class="lbl">API usage by step</span><button class="btn sec sm" data-resetusage>Reset usage</button></div>
    <div id="usagebox">${usageTable()}</div>
    <hr style="border:0;border-top:1px solid #22305C;width:100%">
    <div class="row"><button class="btn sec sm" data-reset>Reset all demo data</button><button class="btn sec sm" data-forget>Remove key</button></div>
    <p class="src">Version ${esc(VERSION)} · Reset clears your semester, syllabi, materials, interests and progress in this browser. Your key stays.</p></section>`;
  document.body.appendChild(bg);
  const q = (s) => bg.querySelector(s);
  const apply = () => { settings.key = q('#k').value.trim(); settings.model = q('#m1').value.trim(); settings.fastModel = q('#m2').value.trim(); const was = settings.demoMode; settings.demoMode = q('#dm').checked; const td = q('#td').value; if (td && td !== isoDay(today())) { if (!S.demo) localStorage.setItem('lumo.today', td); S.today = td; T.semester = null; } if (was && !settings.demoMode && S.demo) { leaveDemo(); return; } save(); };
  q('[data-close]').onclick = () => bg.remove();
  q('[data-save]').onclick = () => { apply(); bg.remove(); render(); toast('Saved'); };
  q('[data-test]').onclick = async () => { apply(); q('#tmsg').textContent = 'Testing…'; try { await api.testKey(); q('#tmsg').textContent = 'Key works.'; } catch (e) { q('#tmsg').textContent = e.message; } };
  q('[data-reset]').onclick = () => { if (confirm('Clear all semester data, interests and progress in this browser?')) { const k = settings.key; localStorage.removeItem('lumo.state'); settings.key = k; S = blank(); T = {}; bg.remove(); render(); } };
  q('[data-resetusage]').onclick = () => { api.resetUsage(); q('#usagebox').innerHTML = usageTable(); };
  q('[data-forget]').onclick = () => { settings.key = ''; q('#k').value = ''; toast('Key removed'); };
}

// ---------------- Events ----------------
$app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act; const d = b.dataset;
  if (a === 'home') return go('landing');
  if (a === 'settings') return settingsModal();
  if (a === 'start') return go('canvas');
  if (a === 'demo') return startDemo();
  if (a === 'demoNext') return demoNext();
  if (a === 'demoBack') return demoBack();
  if (a === 'go') { if (d.to === 'reading') T.semester = null; if (S.view === 'interests' && d.to === 'tree') { S.selectedCourse = PLAN; S.selectedNode = null; } return go(d.to); } // after interests, the skill trees open on Game plan
  if (a === 'rmCourse') { S.manual = (S.manual || []).filter((c) => c !== d.code); delete S.syllabi[d.code]; S.courses = S.courses.filter((x) => x.code !== d.code); T.semester = null; save(); return render(); }
  if (a === 'rmSyl') { (S.syllabi[d.code] || []).splice(+d.i, 1); S.courses = S.courses.filter((x) => x.code !== d.code); T.semester = null; save(); return render(); }
  if (a === 'sampleIcs') { await loadSample(); attachDemoSyllabi(); save(); return render(); }
  if (a === 'minutes') { S.minutes = +d.m; save(); return render(); }
  if (a === 'rmMat') { S.materials[d.code].splice(+d.i, 1); save(); return render(); }
  // Removing a file from a lesson: if it also covers other sessions, only unlink it from this one.
  if (a === 'rmMatFile') {
    const arr = S.materials[d.code] || []; const k = arr.findIndex((f) => f.name === d.name && nodesOf(f).includes(d.node));
    if (k >= 0) { const f = arr[k]; const rest = nodesOf(f).filter((id) => id !== d.node); if (rest.length) { setNodes(f, rest); f.userSet = true; } else arr.splice(k, 1); }
    save(); return render();
  }
  if (a === 'pasteMat') return pasteModal(d.code);
  if (a === 'pick') return pickInterest(+d.level, d.opt);
  if (a === 'saveInterest') { const p = T.drill.path; if (p.length && S.interests.length < 3) S.interests.push(p); T.drill = null; save(); return render(); }
  if (a === 'clearDrill') { T.drill = null; return render(); }
  if (a === 'rmInterest') { S.interests.splice(+d.i, 1); save(); return render(); }
  if (a === 'tone') { S.tone = d.t; save(); return render(); }
  if (a === 'fmt') { S.formats = S.formats.includes(d.t) ? S.formats.filter((x) => x !== d.t) : [...S.formats, d.t]; save(); return render(); }
  if (a === 'course') { S.selectedCourse = d.code; S.selectedNode = null; save(); return render(); }
  if (a === 'node') { S.selectedNode = d.id; save(); return render(); }
  if (a === 'planOpen') { S.selectedCourse = d.code; S.selectedNode = d.id || null; return go('tree'); }
  if (a === 'insCourse') { S.insightCourse = d.code; save(); return render(); }
  if (a === 'startLesson') return startLesson(d.id);
  if (a === 'retryPipe') { T.pipe.started = false; T.pipe.error = null; plog('Retrying from the step that failed'); return render(); }
  if (a === 'rmObj') { T.pipe.lecture.objectives.splice(+d.i, 1); return render(); }
  if (a === 'play') return startPlay(false);
  if (a === 'resume') return startPlay(true);
  if (a === 'rebuild') { if (!confirm('Rebuild this lesson from scratch? This runs the research again and uses API credits.')) return; T.nodeId = d.id; S.activeNode = d.id; const n = currentNode(); const c = cachedLesson(d.id); return beginPipeline(c ? c.syllabusOnly && !materialFor(n).files.length : false, true); }
  if (a === 'next') return onNext();
  if (a === 'choose') { T.play.sel = +d.i; if (T.play.state === 'wrong') T.play.state = 'retry'; return render(); }
  if (a === 'check') return onCheck();
  if (a === 'explainSubmit') return submitExplanation();
  if (a === 'explainSpeak') return toggleDictation();
  if (a === 'explainRevise') { T.play.grade = null; render(); document.getElementById('explainText')?.focus(); return; }
  if (a === 'hint') { T.play.hint = Math.max(T.play.hint, +d.h); return render(); }
  if (a === 'orig') { T.play.showOrig = !T.play.showOrig; const cur = T.play.seq[T.play.i]; if (cur.kind !== 'teach') toast('Original wording shows on teach cards.'); return render(); }
  if (a === 'flag') { S.flags.push({ at: new Date().toISOString(), node: T.nodeId, angle: T.pipe?.angle?.level, step: T.play?.i }); save(); return toast('Thanks. Lumo will re-check the facts on this card.'); }
  if (a === 'listen') { const c = T.pipe.lesson.concepts[T.play.seq[T.play.i].ci]; const f = teachFields(c.teach); try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance([f.title, f.def, f.why].filter(Boolean).join('. '))); } catch { toast('Listening is not supported in this browser.'); } return; }
  if (a === 'leave') { if (confirm('Leave the lesson? Your place in the semester is saved.')) { stopDictation(); go('tree'); } return; }
  if (a === 'swapTo') return runSwap(otherInterests()[+d.i]);
});
$app.addEventListener('input', (e) => { if (e.target.id === 'explainText' && T.play) T.play.text = e.target.value; });
$app.addEventListener('change', (e) => {
  const el = e.target; if (!el.dataset.in) return;
  if (el.dataset.in === 'ctitle') { (S.courseTitles ||= {})[el.dataset.code] = el.value.trim(); save(); return; }
  // "Covers" checkboxes: whole course clears the lessons; ticking a lesson clears whole course.
  if (el.dataset.in === 'matnode') {
    const f = (S.materials[el.dataset.code] || [])[+el.dataset.i]; if (!f) return;
    const ids = el.value ? (el.checked ? [...nodesOf(f), el.value] : nodesOf(f).filter((id) => id !== el.value)) : [];
    setNodes(f, ids); f.userSet = true; T.matOpen = `${el.dataset.code}-${el.dataset.i}`; save(); return render();
  }
  handleFiles(el.dataset.in, el.files, el.dataset.code, el.dataset.node);
});
$app.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target.dataset.form;
  if (f === 'course') {
    // "nbay5975" or "NBAY  5975" -> "NBAY 5975"
    const code = e.target.querySelector('input').value.trim().toUpperCase().replace(/\s+/g, ' ').replace(/^([A-Z]+)\s?(\d)/, '$1 $2');
    if (!code) return;
    if (courseList().some((c) => sameCourse(c.code, code))) return toast(`${code} is already in your list.`);
    (S.manual ||= []).push(code); T.semester = null; save(); render();
    document.getElementById('mcode')?.focus();
  }
  if (f === 'interest') { const v = e.target.querySelector('input').value.trim(); if (v) startDrill(v); }
  if (f === 'other') { const v = e.target.querySelector('input').value.trim(); if (v) pickInterest(T.drill.path.length, v); }
  if (f === 'swap') { const v = e.target.querySelector('input').value.trim(); if (v) runSwap([v]); }
});
for (const ev of ['dragover', 'dragleave', 'drop']) {
  $app.addEventListener(ev, (e) => {
    const z = e.target.closest('[data-drop]'); if (!z) return;
    e.preventDefault();
    z.classList.toggle('over', ev === 'dragover');
    if (ev === 'drop') handleFiles(z.dataset.drop, e.dataTransfer.files, z.dataset.code);
  });
}

async function startDrill(text) {
  T.drill = { path: [text], labels: ['You typed'], options: [[text]], loading: true };
  render(); await fetchNext();
}
async function pickInterest(levelIdx, opt) {
  const d = T.drill;
  if (levelIdx < d.path.length) { d.path = d.path.slice(0, levelIdx); d.labels = d.labels.slice(0, levelIdx + 1); d.options = d.options.slice(0, levelIdx + 1); }
  else { d.labels.push(d.next?.label || ''); d.options.push(d.next?.options || [opt]); }
  if (d.options[levelIdx] && !d.options[levelIdx].includes(opt)) d.options[levelIdx] = [...d.options[levelIdx], opt];
  d.path.push(opt); d.next = null; d.loading = true; render(); await fetchNext();
}
async function fetchNext() {
  const d = T.drill;
  d.declined = null;
  try {
    const r = await api.suggestInterests(d.path);
    if (r.declined) { d.declined = r.decline_message || 'Lumo can\'t use that one. Try another interest.'; d.path.pop(); }
    else {
      if (r.parents?.length && d.path.length === 1) { d.path = [...r.parents, ...d.path]; d.labels = [...r.parents.map(() => 'Inferred'), ...d.labels]; d.options = [...r.parents.map((p) => [p]), ...d.options]; }
      d.next = r.is_leaf || !r.options?.length ? null : { label: r.label, options: r.options };
    }
  } catch (e) { d.next = null; d.declined = 'Couldn\'t get suggestions just now. You can keep this interest as it is, or type something more specific.'; console.warn(e); }
  d.loading = false; render();
}
function pasteModal(code) {
  const bg = document.createElement('div'); bg.className = 'modalbg';
  bg.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="pt"><h2 id="pt">Paste notes for ${esc(code)}</h2>
    <label class="lbl" for="pn">Name</label><input id="pn" class="field" value="Pasted notes">
    <label class="lbl" for="px">Text</label><textarea id="px" class="field" style="min-height:220px"></textarea>
    <div class="row"><button class="btn pri" data-ok>Add</button><button class="btn sec" data-close>Cancel</button></div></section>`;
  document.body.appendChild(bg);
  bg.querySelector('[data-close]').onclick = () => bg.remove();
  bg.querySelector('[data-ok]').onclick = () => { const t = bg.querySelector('#px').value.trim(); if (t) { const f = { name: bg.querySelector('#pn').value || 'Pasted notes', text: markParts(t) }; setNodes(f, guessLessons(code, f)); (S.materials[code] ||= []).push(f); save(); } bg.remove(); render(); };
}
// Demo mode: a fresh semester with Advanced Strategic Analysis preloaded (syllabus read, course
// files attached to their sessions, gaming interests set). Your own semester is set aside and
// comes back when demo mode is turned off in Settings.
async function startDemo() {
  settings.demoMode = true;
  if (!S.demo && (S.icsText || S.courses.length || Object.keys(S.lessons || {}).length)) localStorage.setItem('lumo.livebackup', JSON.stringify(S));
  S = { ...blank(), demo: true, today: DEMO_TODAY, selectedCourse: PLAN }; // after interests, the skill trees open on Game plan
  T = {};
  save(); go('canvas');
}
// Once the calendar is in: Advanced Strategic Analysis gets its syllabus read (the one you
// uploaded, or the preloaded copy if you skipped it) and its course decks attached to the
// sessions they cover. Returns the course, or null if the calendar doesn't have it.
// Demo: every course's syllabus is preloaded on the syllabus step once the calendar is in.
const demoSyllabus = (code) => Object.entries(DEMO_SYLLABI).find(([k]) => sameCourse(k, code))?.[1] || null;
function attachDemoSyllabi() {
  if (!(S.demo && settings.demoMode)) return;
  for (const c of courseList()) { const d = demoSyllabus(c.code); if (d && !(S.syllabi[c.code] || []).length) S.syllabi[c.code] = [{ ...d.file }]; }
}
function applyDemoCourse() {
  const c0 = courseList().find((x) => sameCourse(x.code, DEMO_CODE)); if (!c0) return null;
  const code = c0.code;
  const preloaded = !(S.syllabi[code] || []).length;
  if (preloaded) S.syllabi[code] = [{ ...DEMO_SYLLABUS }];
  S.courses = S.courses.filter((x) => !sameCourse(x.code, code)).concat([{ code, sig: sigOf(S.syllabi[code]), v: SYLLABUS_V, ...structuredClone(DEMO_META) }]);
  (S.courseTitles ||= {})[code] ||= DEMO_TITLE;
  const c = courseList().find((x) => x.code === code);
  const bySession = new Map([...(c?.events || []), ...(c?.extras || [])].filter((e) => e.session && e.sessionNo).map((e) => [e.sessionNo, e.uid]));
  const have = new Set((S.materials[code] || []).map((f) => f.name));
  S.materials[code] = (S.materials[code] || []).concat(DEMO_FILES.filter((f) => !have.has(f.name))
    .map((f) => ({ name: f.name, text: f.text, nodes: f.sessions.map((n) => bySession.get(String(n))).filter(Boolean), pagesV: PAGEMAP_V })));
  return { code, preloaded, meta: S.courses[S.courses.length - 1] };
}
function leaveDemo() {
  const b = localStorage.getItem('lumo.livebackup');
  if (!S.demo) return;
  T = {};
  if (b) { try { S = { ...blank(), ...JSON.parse(b) }; } catch { S = blank(); } localStorage.removeItem('lumo.livebackup'); toast('Demo closed. Your own semester is back.'); }
  else { S = blank(); toast('Demo closed.'); }
  save();
}
async function loadSample() {
  const [ics, courses] = await Promise.all([fetch('data/sample-fall-2026.ics').then((r) => r.text()), fetch('data/sample-courses.json').then((r) => r.json())]);
  S.icsText = ics; S.icsName = 'sample-fall-2026.ics'; S.sampleCourses = courses; T.semester = null; save();
}

// Experiment invite links. The browser owner's own semester is set aside the first time a
// participant link opens, and each new participant starts clean; the API key is kept.
(function inviteLinks() {
  if (invite.fresh) {
    if (localStorage.getItem('lumo.ownstate') === null) localStorage.setItem('lumo.ownstate', localStorage.getItem('lumo.state') || '');
    S = blank(); save();
  }
  if (invite.live) settings.demoMode = false;
  if (invite.off && localStorage.getItem('lumo.ownstate') !== null) {
    const own = localStorage.getItem('lumo.ownstate'); localStorage.removeItem('lumo.ownstate');
    if (own) localStorage.setItem('lumo.state', own); else localStorage.removeItem('lumo.state');
    S = load();
  }
})();

// After a reload, reopen the lesson you were in from its saved copy (no API calls).
(function restore() {
  const lessonViews = ['building', 'concept', 'lesson', 'complete', 'swap'];
  if (!lessonViews.includes(S.view)) return;
  const id = S.activeNode; const c = id && (S.lessons || {})[id];
  T.nodeId = id;
  if (!c || !currentNode()) { S.view = 'tree'; return; }
  c.started = false; c.error = null; c.steps ||= {}; c.log = [];
  T.pipe = c;
  if (!(c.lesson && c.verify)) { S.view = 'building'; c.log.push('Picking up from the last saved step'); return; }
  if (S.view === 'lesson' && c.play) { startPlay(true); return; }
  if (S.view === 'building' || S.view === 'lesson') S.view = 'concept';
  if (S.view === 'complete') S.view = 'tree'; // the reward screen needs the finished run, which isn't saved
})();

render();
if (demoLink && !S.demo) startDemo(); // experiment invite links (?pid=…&demo=1) open straight into demo mode
