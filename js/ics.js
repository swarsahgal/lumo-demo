// Minimal iCalendar parser for Canvas calendar feeds.
export function parseICS(text) {
  const unfolded = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const events = [];
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  for (const b of blocks) {
    const body = b.split('END:VEVENT')[0];
    const get = (key) => {
      const m = body.match(new RegExp('^' + key + '(;[^:\\n]*)?:(.*)$', 'm'));
      return m ? { params: m[1] || '', value: m[2].trim() } : null;
    };
    const s = get('SUMMARY');
    const d = get('DTSTART');
    if (!s || !d) continue;
    const summary = unescape(s.value);
    const allDay = /VALUE=DATE/.test(d.params) || /^\d{8}$/.test(d.value);
    const date = parseDate(d.value, allDay);
    if (!date) continue;
    const code = (summary.match(/\[([^\]]+)\]\s*$/) || [])[1] || 'OTHER';
    const title = summary.replace(/\s*\[[^\]]+\]\s*$/, '').trim();
    const uid = (get('UID') || {}).value || title + date.toISOString();
    events.push({ uid, title, code: prettyCode(code), rawCode: code, date, allDay, type: classify(title) });
  }
  return events
    .filter((e) => !/^(roll call|tbd)\b/i.test(e.title))
    .sort((a, b) => a.date - b.date);
}

function unescape(v) { return v.replace(/\\n/g, ' ').replace(/\\([,;\\])/g, '$1'); }

function parseDate(v, allDay) {
  if (allDay) {
    const m = v.match(/^(\d{4})(\d{2})(\d{2})/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], 23, 59);
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)/);
  if (!m) return null;
  return m[7]
    ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]))
    : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

function prettyCode(c) {
  const base = c.replace(/-.*$/, '');
  const m = base.match(/^([A-Z]+)(\d+)$/);
  return m ? m[1] + ' ' + m[2] : base;
}

export function classify(title) {
  if (/midterm|final exam|\bexam\b/i.test(title)) return 'exam';
  if (/quiz|milestone|review|demo day|final scoring/i.test(title)) return 'checkpoint';
  return 'lesson';
}

export function groupByCourse(events) {
  const map = new Map();
  for (const e of events) {
    if (!map.has(e.code)) map.set(e.code, { code: e.code, events: [] });
    map.get(e.code).events.push(e);
  }
  return [...map.values()];
}

export function daysBetween(a, b) {
  const da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const db = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db - da) / 86400000);
}

export function fmtDate(d, withTime = false) {
  const opt = { weekday: 'short', month: 'short', day: 'numeric' };
  if (withTime) Object.assign(opt, { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleString('en-US', opt);
}
