// Claude API client and the Lumo lesson pipeline.
// Calls go straight from the browser with the student's own key (demo only).
import * as mock from './mock.js?v=202612030818';

const API = 'https://api.anthropic.com/v1/messages';
const ruleCache = {};

export const settings = {
  get key() { return store('lumo.key') || ''; },
  set key(v) { store('lumo.key', v); },
  get model() { return store('lumo.model') || 'claude-sonnet-5-5'; },
  set model(v) { store('lumo.model', v); },
  get fastModel() { return store('lumo.fastModel') || 'claude-haiku-5-5'; },
  set fastModel(v) { store('lumo.fastModel', v); },
  get demoMode() { return store('lumo.demo') === '1'; },
  set demoMode(v) { store('lumo.demo', v ? '1' : '0'); },
};

function store(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null || v === '') localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch { return null; }
}

async function rules(...names) {
  const parts = [];
  for (const n of names) {
    if (!ruleCache[n]) {
      const r = await fetch(`rules/${n}.md`);
      ruleCache[n] = r.ok ? await r.text() : '';
    }
    parts.push(ruleCache[n]);
  }
  return parts.join('\n\n---\n\n');
}

// ---------- Usage per pipeline step ----------
// Prices in $ per million tokens (input, output, cache read, cache write). Web search is $10 per 1,000.
// Search results come back as input tokens, so they show up under the step's input cost too.
// The models Settings offers. Haiku 5.5's price is for prompts up to 100K tokens ($0.50 / $2.50 above that).
export const MODELS = [
  { id: 'claude-fable-5-2', name: 'Fable 5.2', note: 'most capable', price: [8, 40, 0.20, 10] },
  { id: 'claude-opus-5-5', name: 'Opus 5.5', note: 'latest Opus', price: [4, 20, 0.20, 5] },
  { id: 'claude-opus-5', name: 'Opus 5', note: '', price: [5, 25, 0.50, 6.25] },
  { id: 'claude-opus-4-8', name: 'Opus 4.8', note: '', price: [5, 25, 0.50, 6.25] },
  { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', note: 'default main', price: [2, 10, 0.10, 2.5] },
  { id: 'claude-sonnet-5', name: 'Sonnet 5', note: '', price: [2, 10, 0.20, 2.5] },
  { id: 'claude-sonnet-4-6', name: 'Sonnet 4.6', note: '', price: [3, 15, 0.30, 3.75] },
  { id: 'claude-haiku-5-5', name: 'Haiku 5.5', note: 'default fast', price: [0.10, 0.50, 0.01, 0.125] },
  { id: 'claude-haiku-4-5', name: 'Haiku 4.5', note: '', price: [1, 5, 0.10, 1.25] },
];
const PRICES = Object.fromEntries(MODELS.map((m) => [m.id, m.price]));
const SEARCH_PRICE = 0.01;

export function usage() { try { return JSON.parse(store('lumo.usage') || '{}'); } catch { return {}; } }
export function resetUsage() { store('lumo.usage', null); }

function recordUsage(step, model, u) {
  if (!u) return;
  const p = PRICES[model] || PRICES['claude-sonnet-5-5'];
  const row = {
    calls: 1,
    input: u.input_tokens || 0,
    output: u.output_tokens || 0,
    cacheRead: u.cache_read_input_tokens || 0,
    cacheWrite: u.cache_creation_input_tokens || 0,
    searches: u.server_tool_use?.web_search_requests || 0,
  };
  row.cost = (row.input * p[0] + row.output * p[1] + row.cacheRead * p[2] + row.cacheWrite * p[3]) / 1e6 + row.searches * SEARCH_PRICE;
  const all = usage();
  all.since ||= new Date().toISOString();
  all.steps ||= {};
  const t = (all.steps[step] ||= { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, searches: 0, cost: 0 });
  for (const k of Object.keys(row)) t[k] += row[k];
  store('lumo.usage', JSON.stringify(all));
  console.info(`[Lumo usage] ${step} · ${model} · ${row.input} in · ${row.output} out · ${row.searches} searches · $${row.cost.toFixed(4)}`);
}

async function callClaude({ system, user, model, maxTokens = 4096, webSearch = 0, onLog, step = 'Other' }) {
  if (!settings.key) throw new Error('Add your Anthropic API key in Settings first.');
  const tools = webSearch ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: webSearch }] : undefined;
  let messages = [{ role: 'user', content: user }];
  const allContent = [];
  const useModel = model || settings.model;
  let stopReason = '';
  for (let turn = 0; turn < 4; turn++) {
    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': settings.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: useModel, max_tokens: maxTokens, system, messages, tools }),
    });
    if (!res.ok) {
      let msg = `API error ${res.status}`;
      try { const j = await res.json(); msg += ': ' + (j.error?.message || JSON.stringify(j)); } catch {}
      throw new Error(msg);
    }
    const data = await res.json();
    recordUsage(step, useModel, data.usage);
    for (const b of data.content) {
      allContent.push(b);
      if (b.type === 'server_tool_use' && b.name === 'web_search' && onLog) onLog(`Searching: ${b.input?.query || ''}`);
    }
    stopReason = data.stop_reason;
    if (data.stop_reason === 'pause_turn') {
      // The server paused a long search turn: send back everything so far and let it continue.
      messages = [{ role: 'user', content: user }, { role: 'assistant', content: [...allContent] }];
      continue;
    }
    break;
  }
  const text = allContent.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const citations = [];
  for (const b of allContent) {
    if (b.type === 'text' && b.citations) for (const c of b.citations) if (c.url) citations.push({ url: c.url, title: c.title });
  }
  return { text, citations, stopReason };
}

// Escape what models commonly leave raw inside strings: line breaks, tabs, and quotes inside
// quoted text ("covers four classes ("Strategy", "Value")"). Whether a quote ends the string
// depends on where it is: a key ends before ":"; a value in an object ends before "}" or
// before ", "next_key":"; a value in a list ends before "]" or before ", <next item>".
function sanitizeJSON(raw) {
  let out = '', inStr = false, esc = false, isKey = false;
  const stack = []; let expectKey = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (!inStr) {
      if (ch === '"') { inStr = true; isKey = stack[stack.length - 1] === '{' && expectKey; }
      else if (ch === '{') { stack.push('{'); expectKey = true; }
      else if (ch === '[') { stack.push('['); expectKey = false; }
      else if (ch === '}' || ch === ']') { stack.pop(); expectKey = false; }
      else if (ch === ',') expectKey = stack[stack.length - 1] === '{';
      else if (ch === ':') expectKey = false;
      out += ch; continue;
    }
    if (esc) { out += ch; esc = false; continue; }
    if (ch === '\\') { out += ch; esc = true; continue; }
    if (ch === '"') {
      const rest = raw.slice(i + 1, i + 400);
      const ctx = stack[stack.length - 1];
      const closes = !rest.trim() ? true
        : isKey ? /^\s*:/.test(rest)
        : ctx === '{' ? /^\s*(\}|,\s*"(?:[^"\\]|\\.)*"\s*:)/.test(rest)
        : ctx === '[' ? /^\s*(\]|,\s*["{[\-\d]|,\s*(true|false|null)\b)/.test(rest)
        : /^\s*[,}\]:]/.test(rest);
      if (!closes) { out += '\\"'; continue; }
      inStr = false; out += ch; continue;
    }
    out += ch === '\n' ? '\\n' : ch === '\t' ? '\\t' : ch === '\r' ? '' : ch;
  }
  return out;
}
// Close whatever a cut-off reply left open: the string, then each { and [.
function closeJSON(s) {
  const stack = []; let inStr = false, esc = false;
  for (const ch of s) {
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true; else if (ch === '{') stack.push('}'); else if (ch === '[') stack.push(']'); else if (ch === '}' || ch === ']') stack.pop();
  }
  let out = s + (inStr ? '"' : '');
  out = out.replace(/[,:]\s*$/, '');
  return (out + stack.reverse().join('')).replace(/,\s*([}\]])/g, '$1');
}
export function parseJSON(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)(```|$)/);
  const s = (fence ? fence[1] : text).replace(/[\u201C\u201D]/g, '"');
  const a = s.indexOf('{');
  if (a < 0) throw new Error('The agent did not return JSON. Try again.');
  const b = s.lastIndexOf('}');
  if (b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch {} }
  // Repair, then if it was cut off, drop the unfinished last item and close the rest.
  let cut = sanitizeJSON(s.slice(a).replace(/\s+$/, ''));
  for (let k = 0; k < 400 && cut.length > 1; k++) {
    try { return JSON.parse(closeJSON(cut)); } catch {}
    const i = Math.max(cut.lastIndexOf(','), cut.lastIndexOf('['), cut.lastIndexOf('{'));
    if (i <= 0) break;
    cut = cut.slice(0, cut[i] === ',' ? i : i + 1);
  }
  throw new Error('The agent did not return valid JSON.');
}

const JSON_ONLY = '\n\nReply with ONLY the JSON object. No prose before or after it, no markdown headings.';

// Ask for JSON. If the reply can't be parsed even after local repair, have the fast model
// fix the JSON (cheap, no searches) before trying again. Calls that searched the web are
// never re-run just to fix formatting.
async function repairWithFastModel(step, text) {
  const { text: fixed } = await callClaude({ system: 'You repair malformed JSON. Return only the corrected JSON object with the same content. Do not add, drop or change any information. If the JSON was cut off, close it after the last complete item.',
    user: text.slice(0, 80000), model: settings.fastModel, maxTokens: 16000, step: 'JSON repair' });
  return parseJSON(fixed);
}
async function ask(step, opts) {
  opts = { step: opts.usageStep || step, ...opts };
  const attempts = [
    { ...opts, user: opts.user + JSON_ONLY },
    { ...opts, user: opts.user + JSON_ONLY + '\nYour previous reply could not be parsed as JSON. Start your reply with { and end it with }.', maxTokens: Math.max(opts.maxTokens || 0, 1500) },
  ];
  if (opts.model && opts.model !== settings.model) attempts.push({ ...attempts[1], model: settings.model });
  let lastText = '', why = '';
  for (const a of attempts) {
    const { text, citations, stopReason } = await callClaude(a);
    lastText = text;
    const keep = (json) => { if (citations.length && !json._citations) json._citations = citations; return json; };
    try { return keep(parseJSON(text)); } catch {}
    why = stopReason === 'max_tokens' ? 'the reply was cut off at its length limit' : 'the reply was not valid JSON';
    console.warn(`[Lumo] ${step}: ${why}. Reply was:`, text);
    if (text.includes('{')) {
      opts.onLog?.(`${step}: ${why}; repairing it`);
      try { return keep(await repairWithFastModel(step, text)); } catch (e) { console.warn(`[Lumo] ${step}: repair failed`, e); }
    }
    if (opts.webSearch) break; // don't repeat the searches just to fix formatting
  }
  throw new Error(`${step}: ${why || "the agent's reply wasn't in the expected format"}${lastText ? ` ("${lastText.slice(0, 80).replace(/\s+/g, ' ')}…")` : ''}. Try again.`);
}

// ---------- Interest drill-down ----------
export async function suggestInterests(path) {
  if (settings.demoMode) return mock.suggest(path);
  const system = await rules('00-core', 'interest-onboarding', 'safety');
  const user = `The student's current interest path (broad to specific): ${JSON.stringify(path)}.
Suggest the next, more specific level. If the last item is already very specific, infer its parent levels.
Return JSON only:
{"declined": false, "decline_message": "", "parents": ["broader levels to prepend if the typed item was specific, else empty"], "label": "short question for this level, e.g. which genre?", "options": ["3 to 5 real options"], "is_leaf": false}`;
  return ask('Interest suggestions', { system, user, model: settings.fastModel, maxTokens: 1000 });
}

// What the syllabus says about this lesson (matched in app.js): the class it prepares for,
// the classes a review covers, or the week's topics. Empty when the syllabus says nothing.
function syllabusNote(node) {
  const q = (xs) => xs.map((x) => `"${x}"`).join('; ');
  if (node.kind === 'review') {
    return ` This is a REVIEW lesson${node.forTitle ? ` before "${node.forTitle}"` : ''}: retrieval practice on classes already taught: ${q((node.covers || []).map((c) => c.title))}. Draw concepts from several of these classes, mix them in the practice items, and introduce nothing new.`;
  }
  if (node.kind === 'class') {
    return ` This lesson prepares the student for class${node.sessionNo ? ' session ' + node.sessionNo : ''}: "${node.sessionTitle || node.title}".`
      + (node.case ? ` Case or lecture: ${node.case}.` : '') + (node.industry ? ` Industry: ${node.industry}.` : '')
      + (node.topics?.length ? ` Topics the class covers: ${q(node.topics)}.` : '')
      + (node.prep?.length ? ` Required preparation: ${q(node.prep)}.` : '');
  }
  const t = node.topics || [];
  if (!t.length) return '';
  return t.length === 1 ? ` The syllabus topic for this class: "${t[0]}".`
    : ` The syllabus lists these topics for this week (this class covers one or more of them): ${q(t)}.`;
}

// ---------- Syllabi (one per course, course already known from Canvas) ----------
export async function readSyllabus(code, files, range) {
  const system = await rules('00-core', 'semester-intake');
  const docs = files.map((s) => `### ${s.name}\n${s.text.slice(0, 80000)}`).join('\n\n');
  const user = `This is the syllabus for the course ${code}.${range?.from ? ` The course's Canvas calendar runs from ${range.from} to ${range.to}; use those years for any dates the syllabus gives without one.` : range?.today ? ` There is no calendar for this course, so its dates come from this syllabus alone. Today is ${range.today}; for dates the syllabus gives without a year, use the year of the semester around today.` : ''}
${docs}
Return JSON only:
{"title": "the course title as the syllabus states it",
 "start_date": "YYYY-MM-DD of the first class if the syllabus states it, else empty",
 "meeting_days": ["the weekdays the class meets, e.g. Tue, Thu, if stated, else empty"],
 "sessions": [{"session": "1", "date": "YYYY-MM-DD if the syllabus gives this class's date, else empty", "week": "week number if only a week is given, else empty", "title": "session title as written",
   "kind": "teaching (new material: lecture, case, discussion) | work (studio, lab or work time) | presentation (crits, demos, pitches, presentations) | exam (an exam or quiz held in class) | no_class (holiday, break, cancelled)", "case": "case or lecture the class is built on, e.g. HBS Case: Tesla Motors, else empty", "industry": "industry or setting, else empty", "topics": ["topics or questions this class covers"], "prep": ["required preparation: readings, cases, chapters"], "page": "p. 2"}],
 "assessments": [{"name": "", "type": "quiz | exam | assignment | project | presentation | participation", "date": "YYYY-MM-DD if a specific date is given, else empty", "week": "week number if only a week is given, else empty", "weight": "share of the grade as written, e.g. 20%", "page": ""}]}
One sessions entry per class meeting, in order: read every row of the schedule table or week-by-week list, including rows that continue onto the next page, and include holidays and breaks as no_class. If the syllabus lists more than one meeting in a week, make one entry per meeting with the same week. If it only lists topics by week, make one entry per week. If topics have no date or week at all, list them in order and leave both empty. Use only what the syllabus says. Leave unknown fields empty; never guess a date.`;
  return ask(`Reading the ${code} syllabus`, { system, user, maxTokens: 12000, usageStep: 'Reading syllabi' });
}

// One file, several class sessions: which pages go with which session. Fast model, run once per file.
export async function mapPages({ code, file, lessons }) {
  const pages = file.text.split(/(?=\[(?:p\.|part )\d+\])/).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const outline = pages.map((t) => t.slice(0, 500)).join('\n');
  const list = lessons.map((l) => `- id ${l.id}: ${l.title}${l.date ? ` (${l.date})` : ''}${l.topics?.length ? ` · topics: ${l.topics.join('; ')}` : ''}`).join('\n');
  const user = `A file from ${code}, "${file.name}". The start of each page or part (markers like [p.3] or [part 3]):
${outline.slice(0, 60000)}

The class sessions of this course, from the syllabus and calendar:
${list}

Which sessions does this file cover, and which pages go with each? A session counts only if the file teaches its material (its case, topic or reading), not if it is just named in a schedule or agenda. Pages that serve several sessions (a title page, a recap) can be listed under each.
Return JSON only:
{"covers": [{"id": "session id from the list", "pages": "page numbers as ranges, e.g. 3-12, 15"}], "whole_course": false}
Set whole_course to true, with empty covers, if the file is a general course document (syllabus, full-course slide deck, handbook) rather than material for particular sessions.`;
  return ask(`Matching ${file.name} to sessions`, { system: 'You match course files to class sessions. Use only what the text shows.', user, model: settings.fastModel, maxTokens: 3000, usageStep: 'Matching notes to sessions' });
}

// ---------- Lesson pipeline ----------
// Hybrid: the fast model reads the lecture and checks the lesson; the main model chooses
// the angle and writes the lesson (what the student sees). Grading and page mapping are fast too.
export async function readLecture({ node, material, onLog, skipCoverage }) {
  if (settings.demoMode) return mock.readLecture(node, onLog);
  const system = await rules('00-core', 'course-materials', 'fidelity');
  onLog?.('Reading the material');
  const user = `Lesson node: "${node.title}" in ${node.code}.${syllabusNote(node)}
Course material (page markers like [p.3] show source pages):
${material.text ? material.text.slice(0, 120000) : '(no material provided: Syllabus only mode, use only the node title and syllabus topic and keep concepts general)'}
${material.text && !skipCoverage ? `First judge whether this material actually covers THIS lesson's topic ("${node.title}"${node.topics?.length ? `; syllabus: ${node.topics.join('; ')}` : ''}). Material about a different case, company, reading or week does not count, even from the same course. If it does not cover the topic, set covers_topic to false, explain in coverage_note what the files cover instead (one sentence), and return empty objectives and locked_facts.` : ''}
Return JSON only:
{"covers_topic": true, "coverage_note": "", "enough": true, "syllabus_only": ${material.text ? 'false' : 'true'},
 "objectives": [{"id": "c1", "name": "2-3 word name", "text": "objective in the course's own terms", "page": "p. 3"}],
 "locked_facts": [{"id": "f1", "concept": "c1", "text": "definition / formula / term / answer", "page": "p. 3", "quote": "short supporting passage from the material, max 40 words"}]}
Exactly 3 objectives if the material supports 3, otherwise fewer.`;
  return ask('Reading the lecture', { system, user, model: settings.fastModel, maxTokens: 12000, onLog });
}

export async function chooseAngle({ node, lecture, interests, recent = [], forceInterest, onLog }) {
  if (settings.demoMode) return mock.chooseAngle(forceInterest, node, onLog, interests);
  const system = await rules('00-core', 'interest-selection', 'lenses', 'research', 'fidelity', 'safety');
  onLog?.('Weighing every level of your interests');
  const pool = forceInterest ? [forceInterest] : interests;
  const user = `Lesson: "${node.title}" (${node.code}).${syllabusNote(node)}
Concepts and locked facts: ${JSON.stringify({ objectives: lecture.objectives, locked_facts: lecture.locked_facts })}
Student interest paths (broad to specific): ${JSON.stringify(pool)}
Angles used in recent lessons (avoid repeating): ${JSON.stringify(recent)}
Do this: list candidates across every level of every path and every lens, shortlist the top 3 on fit, specificity and variety, research each with web search (find the specific facts the scenes would need, cite real sources), then choose one.
Return JSON only:
{"interest_path": [], "level": "", "entity": "", "lens": "the business | how it's made | the numbers | the people | inside it", "hook_entity": "", "why": "one sentence for the student",
 "fallback_used": 1,
 "candidates": [{"level": "", "entity": "", "lens": "", "fit": 0, "grounding": 0, "specificity": 0, "variety": 0, "kept": true, "note": ""}],
 "fact_sheet": [{"id": "w1", "entity": "", "lens": "", "text": "one sentence the source supports", "source_url": "", "source_title": "", "source_date": "", "quote": ""}],
 "avoid": ["plausible things that are NOT true in this world"]}`;
  const angle = await ask('Choosing the angle', { system, user, maxTokens: 16000, webSearch: 8, onLog });
  if (!angle.level && !angle.entity) throw new Error('Choosing the angle: the reply had no angle in it. Try again.');
  return angle;
}

const LESSON_SCHEMA = `{
 "title": "", "lens_tag": "<level> · <lens>", "illustrative_note": "e.g. Illustrative numbers, not Bungie's real figures. Empty if none",
 "hook": {"text": "the real puzzle in 1-2 sentences", "question": "ends with a question", "setting": "one short line placing the student in the scene"},
 "concepts": [{"id": "c1", "name": "", "source_page": "p. 3", "original_text": "the exact source passage",
   "teach": {"title": "the concept's short name, max 6 words, e.g. Complements: the sixth force",
     "definition": "the locked fact in one plain sentence",
     "example_label": "where the example is set, e.g. In the console business",
     "layout": "compare (A vs B, one wins) | parts (the parts of a framework or list) | steps (a sequence or cause and effect) | single (one fact)",
     "example": [{"label": "", "detail": "", "value": "a real number or short figure only, else empty", "highlight": false, "highlight_reason": "why it is highlighted, e.g. Creates more value / This example. Required when highlight is true"}],
     "illustrative": false,
     "why_it_matters": "one sentence that adds something new: the consequence or takeaway, not a restatement of the example"},
   "practice": [{"prompt": "", "options": ["", "", ""], "answer": 0, "why_right": "",
     "misconception": "the likely wrong idea behind the tempting wrong option",
     "reframe": {"title": "Try it from another angle", "explain": "", "bars": [{"label": "", "segments": [{"label": "", "value": 0, "kind": "cost|value|neutral"}]}]},
     "worked_example": "a similar item solved step by step"}]}],
 "boss": {"name": "", "setup": "", "rounds": [{"prompt": "", "options": ["", "", "", ""], "answer": 0, "explain": ""}],
   "explain_round": {"prompt": "the final boss round: one open question, set in the same scenario, that the student answers in their own words (written or spoken) and that needs all 3 core learnings to answer well. The question must ask for each of the 3 parts in plain words, in the order of the points (e.g. 'Walk your classmate through what the plan is, why they made its key choices, and whether it holds up'), never a bare yes/no or 'is it good?' that only invites a verdict",
     "points": [{"id": "k1", "concept": "c1", "learning": "one core learning, in the course's terms", "look_for": "what an answer must say to count as covering it (the idea, not exact words)", "cue": "a guiding question shown to the student, max 15 words, set in the scenario: it points at what to address for this learning without stating the learning, its framework's name or the answer"}],
     "model_answer": "a strong 3-4 sentence answer covering all 3 points"}},
 "reward": {"card_name": "", "you_can_now": ["", "", ""]}
}`;

export async function generateLesson({ node, lecture, angle, tone, fixes, onLog }) {
  if (settings.demoMode) return mock.lesson(angle, node, onLog);
  const system = await rules('00-core', 'fidelity', 'lenses', 'lesson-format', 'feedback');
  onLog?.(fixes ? 'Rewriting the cards that failed the check' : 'Writing your skill path');
  const user = `Lesson node: "${node.title}" (${node.code}).${syllabusNote(node)} Tone: ${tone || 'hype'}.
Locked course facts (never change their meaning): ${JSON.stringify(lecture)}
Chosen angle: ${JSON.stringify({ level: angle.level, entity: angle.entity, lens: angle.lens, hook_entity: angle.hook_entity })}
Fact sheet (the ONLY specific world facts you may state): ${JSON.stringify(angle.fact_sheet)}
Avoid list: ${JSON.stringify(angle.avoid)}
${fixes ? 'The checker failed these items; fix them and keep everything else: ' + JSON.stringify(fixes) : ''}
One concept entry per objective, 1-2 practice items each, a boss with 2 multiple-choice rounds, then the explain_round with exactly 3 points (one per concept; if there are fewer concepts, split the main one into distinct learnings). "bars" are for a visual reframe: use them when the concept has quantities, otherwise return an empty list and put the reframe in "explain".
Return JSON only in this shape:
${LESSON_SCHEMA}`;
  return ask('Writing the lesson', { system, user, maxTokens: 16000, usageStep: fixes ? 'Writing the lesson (fix round)' : 'Writing the lesson' });
}

export async function verifyLesson({ lecture, angle, lesson, material, onLog, recheck }) {
  if (settings.demoMode) return { pass: true, blocking_failures: [], warnings: [] };
  const system = await rules('00-core', 'verification', 'fidelity');
  onLog?.('Independent check: course facts and world facts');
  const user = `Course source (excerpt): ${material.text ? material.text.slice(0, 60000) : '(syllabus only)'}
Locked facts: ${JSON.stringify(lecture.locked_facts)}
Fact sheet: ${JSON.stringify(angle.fact_sheet)}
Avoid list: ${JSON.stringify(angle.avoid)}
Lesson to check: ${JSON.stringify(lesson)}
Return JSON only: {"pass": true, "blocking_failures": [{"card": "", "check": 0, "claim": "", "fix": ""}], "warnings": [{"card": "", "note": ""}]}`;
  return ask('Checking the lesson', { system, user: user + '\nKeep each claim and fix under 25 words. If everything passes, return empty lists.', model: settings.fastModel, maxTokens: 10000, webSearch: 3, onLog, usageStep: recheck ? 'Checking the lesson (fix round)' : 'Checking the lesson' });
}

// Explain-it boss round: grade a written or spoken answer against the 3 core learnings.
export async function gradeExplanation({ node, round, answer, lecture }) {
  if (settings.demoMode) return mock.grade(round, answer);
  const system = await rules('00-core', 'feedback');
  const user = `Lesson: "${node.title}" (${node.code}). The student answered an open boss question in their own words${/\n|um\b|uh\b/i.test(answer) ? ' (it may be transcribed speech: ignore filler words and transcription slips)' : ''}.
Question: ${round.prompt}
The 3 core learnings to look for: ${JSON.stringify(round.points)}
Locked course facts: ${JSON.stringify((lecture?.locked_facts || []).map((f) => f.text))}
Student's answer: """${answer.slice(0, 4000)}"""
Judge each learning on its own: covered if the answer states the idea correctly in any words, even briefly. Not covered if it is missing, wrong, or only named without being explained.
Return JSON only:
{"points": [{"id": "k1", "covered": true, "praise": "if covered: what they got right, specific to their own words (1 sentence). Else empty", "missing": "if not covered: what the answer does not yet say, named plainly in 1 sentence. Else empty"}],
 "summary": "one warm sentence on the answer as a whole"}`;
  return ask('Grading your answer', { system, user, model: settings.fastModel, maxTokens: 2000, usageStep: 'Grading explain-it answers' });
}
export async function swapTeachCard({ node, lecture, interestPath, recent, onLog }) {
  const angle = await chooseAngle({ node, lecture, interests: [], recent, forceInterest: interestPath, onLog });
  if (settings.demoMode) return { angle, card: mock.swapCard(interestPath) };
  const system = await rules('00-core', 'fidelity', 'lenses', 'lesson-format');
  const user = `Write ONLY the first concept's teach card for "${node.title}" using this angle and fact sheet.
Concept and locked facts: ${JSON.stringify({ objective: lecture.objectives[0], facts: lecture.locked_facts.filter((f) => f.concept === lecture.objectives[0]?.id) })}
Angle: ${JSON.stringify({ level: angle.level, entity: angle.entity, lens: angle.lens })}
Fact sheet: ${JSON.stringify(angle.fact_sheet)}  Avoid: ${JSON.stringify(angle.avoid)}
Return JSON only: {"lens_tag": "", "title": "short concept name", "definition": "the locked fact in one plain sentence", "example_label": "", "layout": "compare | parts | steps | single", "example": [{"label": "", "detail": "", "value": "real number or empty", "highlight": false, "highlight_reason": ""}], "illustrative": false, "illustrative_note": "", "why_it_matters": "one new sentence, not a restatement"}`;
  const card = await ask('Interest swap', { system, user, maxTokens: 2000 });
  return { angle, card };
}

export async function testKey() {
  const { text } = await callClaude({ system: 'Reply with OK.', user: 'ping', model: settings.fastModel, maxTokens: 5, step: 'Key test' });
  return text;
}
