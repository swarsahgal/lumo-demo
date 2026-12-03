// Google Apps Script for the Lumo experiment log.
// 1. Make a Google Sheet with a tab named "events".
// 2. Extensions › Apps Script, paste this file, save.
// 3. Deploy › New deployment › Web app · Execute as: Me · Who has access: Anyone.
// 4. Copy the /exec URL into ENDPOINT in js/track.js.
// When you paste a newer copy of this file, also choose Deploy › Manage deployments ›
// Edit › Version: New version, so the web app keeps the same URL.
//
// To read the results: reload the sheet, then choose Lumo › Build summary. It writes a
// "summary" tab: one row per participant, then the headline numbers against the thresholds.

// Thresholds, fixed before the first participant. Change them only before you start.
const THRESHOLDS = { finish: 0.7, secondLesson: 0.4, teachBack: 2.0 };
// Participant IDs left out of the summary (your own tests).
const EXCLUDE = ['P00', 'SETUP-TEST', 'TEST01', 'T1'];

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const { t, pid, arm, sid, event, ...rest } = d;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('events');
  if (sheet.getLastRow() === 0) sheet.appendRow(['received', 'client_time', 'pid', 'arm', 'session', 'event', 'details']);
  sheet.appendRow([new Date(), t, pid, arm, sid, event, JSON.stringify(rest)]);
  return ContentService.createTextOutput('ok');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Lumo').addItem('Build summary', 'summarize').addToUi();
}

function summarize() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rows = ss.getSheetByName('events').getDataRange().getValues().slice(1)
    .filter(function (r) { return r[2] && EXCLUDE.indexOf(String(r[2])) < 0; })
    .map(function (r) { return { t: new Date(r[1] || r[0]), pid: String(r[2]), arm: r[3], sid: String(r[4]), event: r[5], d: r[6] ? JSON.parse(r[6]) : {} }; })
    .sort(function (a, b) { return a.t - b.t; });

  const P = {};
  rows.forEach(function (r) {
    if (!P[r.pid]) P[r.pid] = { pid: r.pid, arm: r.arm, sids: {}, starts: 0, completes: 0, second: false,
      maxStep: 0, of: 0, teachFirst: null, teachBest: 0, teachTotal: 0, builds: [], costs: [],
      leftDuringBuild: 0, view: {}, startAt: null, lessonMins: [], firstT: r.t, lastT: r.t };
    const p = P[r.pid]; p.lastT = r.t;
    p.sids[r.sid] = p.sids[r.sid] || { starts: 0 };
    if (r.event === 'view') p.view[r.sid] = r.d.view;
    if (r.event === 'page_hidden' && p.view[r.sid] === 'building') p.leftDuringBuild++;
    if (r.event === 'lesson_built' && r.d.cost > 0) { p.builds.push(r.d.seconds); p.costs.push(r.d.cost); }
    if (r.event === 'lesson_start' && !r.d.resume) {
      p.starts++; p.startAt = r.t;
      if (++p.sids[r.sid].starts >= 2) p.second = true;
    }
    if (r.event === 'step_done' && r.d.step > p.maxStep) { p.maxStep = r.d.step; p.of = r.d.of; }
    if (r.event === 'teach_back') {
      if (p.teachFirst === null) { p.teachFirst = r.d.covered; p.teachTotal = r.d.total; }
      p.teachBest = Math.max(p.teachBest, r.d.covered);
    }
    if (r.event === 'lesson_complete') {
      p.completes++;
      if (p.startAt) p.lessonMins.push((r.t - p.startAt) / 60000);
    }
  });

  const avg = function (a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : ''; };
  const round = function (x, n) { return x === '' ? '' : Math.round(x * Math.pow(10, n)) / Math.pow(10, n); };
  const people = Object.keys(P).sort().map(function (k) { return P[k]; });

  const out = [['Participant', 'Arm', 'Visits', 'Lessons started', 'Lessons finished', 'Finished first lesson',
    '2nd lesson same sitting', 'Furthest step (if unfinished)', 'Teach-back, first try', 'Teach-back, best',
    'Avg build (s)', 'Avg cost per build ($)', 'Left tab during a build', 'Minutes per finished lesson']];
  people.forEach(function (p) {
    out.push([p.pid, p.arm, Object.keys(p.sids).length, p.starts, p.completes, p.completes > 0 ? 'yes' : 'no',
      p.second ? 'yes' : 'no', p.completes > 0 ? '' : (p.of ? p.maxStep + ' of ' + p.of : 'none'),
      p.teachFirst === null ? '' : p.teachFirst + ' / ' + p.teachTotal, p.teachFirst === null ? '' : p.teachBest + ' / ' + p.teachTotal,
      round(avg(p.builds), 0), round(avg(p.costs), 2), p.leftDuringBuild, round(avg(p.lessonMins), 1)]);
  });

  const started = people.filter(function (p) { return p.starts > 0; });
  const n = started.length;
  const finished = started.filter(function (p) { return p.completes > 0; }).length;
  const second = started.filter(function (p) { return p.second; }).length;
  const teach = people.filter(function (p) { return p.teachFirst !== null; }).map(function (p) { return p.teachFirst; });
  const allBuilds = [].concat.apply([], people.map(function (p) { return p.builds; }));
  const allCosts = [].concat.apply([], people.map(function (p) { return p.costs; }));
  const leftBuild = people.filter(function (p) { return p.leftDuringBuild > 0; }).length;
  const pct = function (a, b) { return b ? Math.round(100 * a / b) + '%' : ''; };
  const verdict = function (ok, has) { return has ? (ok ? 'PASS' : 'FAIL') : 'no data'; };

  out.push([], ['Headline', 'Result', 'Threshold', 'Verdict']);
  out.push(['Participants who started a lesson', n, '', '']);
  out.push(['Finished their first lesson', finished + ' of ' + n + ' (' + pct(finished, n) + ')', '≥ ' + THRESHOLDS.finish * 100 + '%', verdict(n && finished / n >= THRESHOLDS.finish, n)]);
  out.push(['Started a 2nd lesson in the same sitting', second + ' of ' + n + ' (' + pct(second, n) + ')', '≥ ' + THRESHOLDS.secondLesson * 100 + '%', verdict(n && second / n >= THRESHOLDS.secondLesson, n)]);
  out.push(['Teach-back, first try (avg of 3)', round(avg(teach), 2) + ' (n = ' + teach.length + ')', '≥ ' + THRESHOLDS.teachBack, verdict(avg(teach) >= THRESHOLDS.teachBack, teach.length)]);
  out.push(['Lesson build time (avg)', allBuilds.length ? round(avg(allBuilds) / 60, 1) + ' min (n = ' + allBuilds.length + ')' : '', '', '']);
  out.push(['Cost per lesson build (avg)', allCosts.length ? '$' + round(avg(allCosts), 2) + ' (n = ' + allCosts.length + ')' : '', '', '']);
  out.push(['Left the tab during a build', leftBuild + ' of ' + people.length, '', '']);

  let sheet = ss.getSheetByName('summary');
  if (!sheet) sheet = ss.insertSheet('summary'); else sheet.clear();
  const width = out[0].length;
  sheet.getRange(1, 1, out.length, width).setValues(out.map(function (r) { while (r.length < width) r.push(''); return r; }));
  sheet.getRange(1, 1, 1, width).setFontWeight('bold');
  sheet.getRange(people.length + 3, 1, 1, 4).setFontWeight('bold');
  sheet.autoResizeColumns(1, width);
}
