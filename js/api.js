// Claude API client and the Lumo lesson pipeline.
// Calls go straight from the browser with the student's own key (demo only).
import * as mock from './mock.js?v=202612022252';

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
  // light: 2 searches, standard: 4, deep: 8 (+ checker spot-checks)
  get depth() { return store('lumo.depth') || 'standard'; },
  set depth(v) { store('lumo.depth', v); },
};
export const DEPTH = { light: { searches: 2, verifySearch: 0 }, standard: { searches: 4, verifySearch: 0 }, deep: { searches: 8, verifySearch: 3 } };
const depth = () => DEPTH[settings.depth] || DEPTH.standard;

// Running usage counter for this browser, so spend is visible in Settings.
export function usage() { try { return JSON.parse(store('lumo.usage') || '{}'); } catch { return {}; } }
export function resetUsage() { store('lumo.usage', null); }
function addUsage(u) {
  if (!u) return;
  const t = usage();
  t.input = (t.input || 0) + (u.input_tokens || 0);
  t.cacheRead = (t.cacheRead || 0) + (u.cache_read_input_tokens || 0);
  t.cacheWrite = (t.cacheWrite || 0) + (u.cache_creation_input_tokens || 0);
  t.output = (t.output || 0) + (u.output_tokens || 0);
  t.searches = (t.searches || 0) + (u.server_tool_use?.web_search_requests || 0);
  t.calls = (t.calls || 0) + 1;
  store('lumo.usage', JSON.stringify(t));
}

// Sourced facts are cached per entity + lens and reused by later lessons (30 days).
const FACT_TTL = 30 * 86400000;
function factCache() { try { return JSON.parse(store('lumo.facts') || '{}'); } catch { return {}; } }
const factKey = (entity, lens) => `${String(entity).toLowerCase()}|${String(lens).toLowerCase()}`;
function cachedFacts(entity, lens) {
  const e = factCache()[factKey(entity, lens)];
  return e && Date.now() - e.at < FACT_TTL ? e : null;
}
function saveFacts(entity, lens, facts, avoid) {
  const c = factCache();
  c[factKey(entity, lens)] = { at: Date.now(), facts, avoid };
  try { store('lumo.facts', JSON.stringify(c)); } catch {}
}
export function clearFactCache() { store('lumo.facts', null); }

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

async function callClaude({ system, user, model, maxTokens = 4096, webSearch = 0, onLog }) {
  if (!settings.key) throw new Error('Add your Anthropic API key in Settings first.');
  const tools = webSearch ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: webSearch }] : undefined;
  let messages = [{ role: 'user', content: user }];
  const allContent = [];
  let stop = '';
  for (let turn = 0; turn < 4; turn++) {
    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': settings.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      // The rules are the same across calls, so cache them: repeat reads cost a fraction of normal input.
      body: JSON.stringify({ model: model || settings.model, max_tokens: maxTokens, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages, tools }),
    });
    if (!res.ok) {
      let msg = `API error ${res.status}`;
      try { const j = await res.json(); msg += ': ' + (j.error?.message || JSON.stringify(j)); } catch {}
      throw new Error(msg);
    }
    const data = await res.json();
    addUsage(data.usage);
    stop = data.stop_reason;
    for (const b of data.content) {
      allContent.push(b);
      if (b.type === 'server_tool_use' && b.name === 'web_search' && onLog) onLog(`Searching: ${b.input?.query || ''}`);
    }
    if (data.stop_reason === 'pause_turn') {
      messages = [{ role: 'user', content: user }, { role: 'assistant', content: data.content }];
      continue;
    }
    break;
  }
  const text = allContent.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const citations = [];
  for (const b of allContent) {
    if (b.type === 'text' && b.citations) for (const c of b.citations) if (c.url) citations.push({ url: c.url, title: c.title });
  }
  return { text, citations, stop };
}

export function parseJSON(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  let s = fence ? fence[1] : text;
  const ai = s.indexOf('['), oi = s.indexOf('{');
  if (ai >= 0 && (oi < 0 || ai < oi)) {           // a bare list: wrap it so callers always get an object
    const raw = s.slice(ai, s.lastIndexOf(']') + 1);
    try { return { items: JSON.parse(raw) }; } catch { /* fall through to object parsing */ }
  }
  const a = s.indexOf('{'); const b = s.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('The agent did not return JSON. Try again.');
  const raw = s.slice(a, b + 1);
  try { return JSON.parse(raw); }
  catch { return JSON.parse(raw.replace(/[\u201C\u201D]/g, '"').replace(/,\s*([}\]])/g, '$1')); }
}

const JSON_ONLY = '\n\nReply with ONLY the JSON object. No prose before or after it, no markdown headings.';

// Ask for JSON. If the reply isn't valid JSON (or was cut off), repair it with one small call
// on the fast model rather than re-running the whole step: never repeat web searches.
async function ask(step, opts) {
  const first = await callClaude({ ...opts, user: opts.user + JSON_ONLY });
  try { return withCites(parseJSON(first.text), first.citations); } catch { console.warn(`[Lumo] ${step}: reply not valid JSON${first.stop === 'max_tokens' ? ' (cut off)' : ''}. Repairing.`, first.text); }
  if (first.text.includes('{')) {
    try {
      const fixed = await callClaude({
        system: 'You repair malformed or cut-off JSON. Output only valid JSON.',
        user: `Return this as valid JSON only. Keep every complete item exactly as written; drop any item that was cut off mid-way and close all brackets.\n\n${first.text.slice(first.text.indexOf('{'))}`,
        model: settings.fastModel, maxTokens: Math.min(16000, Math.max(2000, Math.ceil(first.text.length / 2.5))),
      });
      return withCites(parseJSON(fixed.text), first.citations);
    } catch (e) { console.warn(`[Lumo] ${step}: repair failed`, e); }
  }
  if (opts.webSearch) throw new Error(`${step}: the agent's reply wasn't in the expected format. Try again.`);
  const second = await callClaude({ ...opts, user: opts.user + JSON_ONLY + '\nStart your reply with { and end it with }.', model: opts.model && opts.model !== settings.model ? settings.model : opts.model, maxTokens: Math.max(opts.maxTokens || 0, 2000) });
  try { return withCites(parseJSON(second.text), second.citations); }
  catch { throw new Error(`${step}: the agent's reply wasn't in the expected format. Try again.`); }
}
function withCites(json, citations) { if (citations?.length && !json._citations) json._citations = citations; return json; }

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

// ---------- Syllabi (one per course, course already known from Canvas) ----------
export async function readSyllabus(code, files) {
  const system = await rules('00-core', 'semester-intake');
  const docs = files.map((s) => `### ${s.name}\n${s.text.slice(0, 80000)}`).join('\n\n');
  const user = `This is the syllabus for the Canvas course ${code}.
${docs}
Return JSON only:
{"title": "the course title as the syllabus states it", "topics": [{"week": "1", "title": "topic", "page": "p. 2"}], "assessments": [{"name": "", "date": "", "weight": "", "page": ""}]}
Use only what the syllabus says. Leave unknown fields empty.`;
  return ask(`Reading the ${code} syllabus`, { system, user, maxTokens: 6000 });
}

// ---------- Lesson pipeline ----------
export async function readLecture({ node, material, onLog, skipCoverage }) {
  if (settings.demoMode) return mock.readLecture(node);
  const system = await rules('00-core', 'course-materials', 'fidelity');
  onLog?.('Reading the material');
  const user = `Lesson node: "${node.title}" in ${node.code}.
Course material (page markers like [p.3] show source pages):
${material.text ? material.text.slice(0, 80000) : '(no material provided: Syllabus only mode, use only the node title and keep concepts general)'}
${material.text && !skipCoverage ? `First judge whether this material actually covers THIS lesson's topic ("${node.title}"). Material about a different case, company, reading or week does not count, even from the same course. If it does not cover the topic, set covers_topic to false, explain in coverage_note what the files cover instead (one sentence), and return empty objectives and locked_facts.` : ''}
Return JSON only:
{"covers_topic": true, "coverage_note": "", "enough": true, "syllabus_only": ${material.text ? 'false' : 'true'},
 "objectives": [{"id": "c1", "name": "2-3 word name", "text": "objective in the course's own terms", "page": "p. 3"}],
 "locked_facts": [{"id": "f1", "concept": "c1", "text": "definition / formula / term / answer", "page": "p. 3", "quote": "short supporting passage from the material, max 40 words"}]}
Exactly 3 objectives if the material supports 3, otherwise fewer.`;
  return ask('Reading the lecture', { system, user, maxTokens: 4000 });
}

// Two cheap steps instead of one big one:
// 1. plan: pick the best angles from the student's interests with no searching, and say exactly which facts each needs.
// 2. research: search only for those facts (or reuse cached ones), with a small fixed search budget.
export async function chooseAngle({ node, lecture, interests, recent = [], forceInterest, onLog }) {
  if (settings.demoMode) return mock.chooseAngle(forceInterest);
  const pool = forceInterest ? [forceInterest] : interests;
  onLog?.('Weighing every level of your interests');
  const plan = await ask('Planning the angle', {
    system: await rules('00-core', 'interest-selection', 'lenses', 'safety'),
    user: `Lesson: "${node.title}" (${node.code}).
Concepts: ${JSON.stringify((lecture.objectives || []).map((o) => o.text))}
Student interest paths (broad to specific): ${JSON.stringify(pool)}
Angles used in recent lessons (avoid repeating): ${JSON.stringify(recent)}
Do NOT search. Using what you reliably know, score candidates across every level of every path and every lens, and return the best 2.
For each, list at most 2 specific facts the scenes would need confirmed by a source, as short search queries.
Return JSON: {"candidates": [{"interest_path": [], "level": "", "entity": "", "lens": "", "hook_entity": "", "why": "one sentence for the student", "fit": 0, "specificity": 0, "variety": 0, "fact_needs": ["short search query"]}], "also_considered": [{"level": "", "lens": "", "note": "why not"}]}`,
    maxTokens: 2000,   // main model: the quick model was unreliable at this structured plan
  });
  const LENSES = ['the business', "how it's made", 'the numbers', 'the people', 'inside it'];
  const flatPath = (pool[0] || []);
  // Fill in anything the plan left out so research always has a clear target.
  // Accept whatever shape the plan came back in: a named list, any list of objects, or a single angle.
  let list = plan.candidates || plan.angles || plan.top_candidates || plan.best || plan.items
    || Object.values(plan).find((v) => Array.isArray(v) && v.length && typeof v[0] === 'object')
    || (plan.entity || plan.level ? [plan] : []);
  if (!Array.isArray(list) || !list.length) {
    onLog?.(`Planning reply was unclear (${Object.keys(plan).join(', ') || 'empty'}); using your most specific interests`);
    console.warn('[Lumo] plan reply', plan);
    list = pool.map((p) => ({ level: p[p.length - 1], entity: p[p.length - 1], interest_path: p }));
  }
  const cands = list.slice(0, 2).map((c) => {
    const lens = LENSES.find((l) => String(c.lens || c.lens_name || '').toLowerCase().includes(l.split(' ').pop())) || 'the business';
    const level = c.level || c.interest || flatPath[flatPath.length - 1] || 'your interest';
    const entity = c.entity || c.company || level;
    const needs = (Array.isArray(c.fact_needs) && c.fact_needs.length ? c.fact_needs : [`${entity} ${lens === 'the business' ? 'business model' : lens} ${node.title}`]).slice(0, 2);
    return { ...c, lens, level, entity, fact_needs: needs, hook_entity: c.hook_entity || level, interest_path: c.interest_path || flatPath, why: c.why || `${level} through ${lens}.` };
  });
  if (!cands.length) throw new Error('Planning the angle: no candidate angles came back. Try again.');
  for (const c of cands) {
    const cached = cachedFacts(c.entity, c.lens);
    let sheet;
    if (cached && cached.facts?.length >= 2) {
      onLog?.(`Reusing saved facts about ${c.entity} (${c.lens}), no new searches`);
      sheet = { fact_sheet: cached.facts, avoid: cached.avoid || [], grounded: true };
    } else {
      onLog?.(`Researching ${c.entity} · ${c.lens}`);
      try { sheet = await ask('Researching', {
        system: await rules('00-core', 'research', 'fidelity'),
        user: `Confirm these facts about ${c.entity} for a lesson on "${node.title}" (${c.lens} lens): ${JSON.stringify(c.fact_needs || [])}.
Search only for these. Stop as soon as they are confirmed. Prefer official sources, filings and established news.
Return JSON: {"grounded": true, "fact_sheet": [{"id": "w1", "entity": "", "lens": "", "text": "one sentence the source supports", "source_url": "", "source_title": "", "source_date": "", "quote": "max 20 words"}], "avoid": ["plausible things that turned out NOT to be true"]}
At most 4 facts. Set grounded to false if the key facts could not be confirmed.`,
        maxTokens: 2500, webSearch: depth().searches, onLog,
      }); } catch (e) { onLog?.(`Research reply for ${c.entity} was unusable: ${e.message}`); sheet = { grounded: false, fact_sheet: [] }; }
      // Keep any fact that came back with a source, even if the agent wasn't confident about all of them.
      sheet.fact_sheet = (sheet.fact_sheet || []).filter((f) => f && f.text && (f.source_url || f.source_title));
      if (sheet.fact_sheet.length) { sheet.grounded = true; saveFacts(c.entity, c.lens, sheet.fact_sheet, sheet.avoid); }
    }
    if (sheet.grounded !== false && sheet.fact_sheet?.length) {
      return {
        interest_path: c.interest_path || [], level: c.level, entity: c.entity, lens: c.lens, hook_entity: c.hook_entity || c.level, why: c.why,
        fallback_used: cands.indexOf(c) + 1,
        candidates: cands.map((x) => ({ level: x.level, entity: x.entity, lens: x.lens, fit: x.fit, grounding: x === c ? 5 : null, specificity: x.specificity, variety: x.variety, kept: x === c, note: '' }))
          .concat((plan.also_considered || []).map((x) => ({ ...x, kept: false }))),
        fact_sheet: sheet.fact_sheet, avoid: sheet.avoid || [],
      };
    }
    onLog?.(`Couldn't confirm facts for ${c.entity}; trying the next angle`);
  }
  // Last resort (interest-selection rule 3): keep the student's world, but frame every scene as a
  // clearly labelled hypothetical and state no specific facts about it.
  const c = cands[0];
  onLog?.(`No sourced facts found; framing ${c.entity} scenes as clearly labelled hypotheticals`);
  return {
    interest_path: c.interest_path || [], level: c.level, entity: c.entity, lens: c.lens, hook_entity: c.hook_entity, why: c.why,
    fallback_used: 3, ungrounded: true,
    candidates: cands.map((x) => ({ level: x.level, entity: x.entity, lens: x.lens, fit: x.fit, grounding: 0, specificity: x.specificity, variety: x.variety, kept: x === c, note: x === c ? 'no sources found: hypothetical framing' : '' })),
    fact_sheet: [], avoid: ['Any specific figure, date, price, decision or quote about ' + c.entity],
  };
}

const LESSON_SCHEMA = `{
 "title": "", "lens_tag": "<level> · <lens>", "illustrative_note": "e.g. Illustrative numbers, not Bungie's real figures. Empty if none",
 "hook": {"text": "the real puzzle in 1-2 sentences", "question": "ends with a question", "setting": "one short line placing the student in the scene"},
 "concepts": [{"id": "c1", "name": "", "source_page": "p. 3", "original_text": "the exact source passage",
   "teach": {"heading": "the locked fact in plain words", "body": "1-2 sentences linking the example back to the concept",
     "example": [{"label": "", "detail": "", "value": "", "best": true}]},
   "practice": [{"prompt": "", "options": ["", "", ""], "answer": 0, "why_right": "",
     "misconception": "the likely wrong idea behind the tempting wrong option",
     "reframe": {"title": "Try it from another angle", "explain": "", "bars": [{"label": "", "segments": [{"label": "", "value": 0, "kind": "cost|value|neutral"}]}]},
     "worked_example": "a similar item solved step by step"}]}],
 "boss": {"name": "", "setup": "", "rounds": [{"prompt": "", "options": ["", "", "", ""], "answer": 0, "explain": ""}]},
 "reward": {"card_name": "", "you_can_now": ["", "", ""]}
}`;

export async function generateLesson({ node, lecture, angle, tone, fixes, onLog }) {
  if (settings.demoMode) return mock.lesson(angle);
  const system = await rules('00-core', 'fidelity', 'lenses', 'lesson-format', 'feedback');
  onLog?.(fixes ? 'Rewriting the cards that failed the check' : 'Writing your skill path');
  const user = `Lesson node: "${node.title}" (${node.code}). Tone: ${tone || 'hype'}.
Locked course facts (never change their meaning): ${JSON.stringify(lecture)}
Chosen angle: ${JSON.stringify({ level: angle.level, entity: angle.entity, lens: angle.lens, hook_entity: angle.hook_entity })}
Fact sheet (the ONLY specific world facts you may state): ${JSON.stringify(angle.fact_sheet)}
Avoid list: ${JSON.stringify(angle.avoid)}
${angle.ungrounded ? `No facts about ${angle.entity} could be sourced. Frame every scene as a clearly labelled hypothetical ("Imagine a studio like ${angle.entity}…"), state no specific facts about it, and use illustrative numbers labelled as such.` : ''}
${fixes ? 'The checker failed these items; fix them and keep everything else: ' + JSON.stringify(fixes) : ''}
One concept entry per objective, 1-2 practice items each, a boss with 2-3 rounds. "bars" are for a visual reframe: use them when the concept has quantities, otherwise return an empty list and put the reframe in "explain".
Return JSON only in this shape:
${LESSON_SCHEMA}`;
  return ask('Writing the lesson', { system, user, maxTokens: 12000 });
}

export async function verifyLesson({ lecture, angle, lesson, material, onLog }) {
  if (settings.demoMode) return { pass: true, blocking_failures: [], warnings: [] };
  const system = await rules('00-core', 'verification', 'fidelity');
  onLog?.('Independent check: course facts and world facts');
  const user = `Course source (excerpt): ${material.text ? material.text.slice(0, 15000) : '(syllabus only)'}
Locked facts: ${JSON.stringify(lecture.locked_facts)}
Fact sheet: ${JSON.stringify(angle.fact_sheet)}
Avoid list: ${JSON.stringify(angle.avoid)}
Lesson to check: ${JSON.stringify(lesson)}
Return JSON only: {"pass": true, "blocking_failures": [{"card": "", "check": 0, "claim": "", "fix": ""}], "warnings": [{"card": "", "note": ""}]}`;
  return ask('Checking the lesson', { system, user: user + '\nKeep each claim and fix under 25 words. If everything passes, return empty lists.', maxTokens: 3000, webSearch: depth().verifySearch, onLog });
}

export async function swapTeachCard({ node, lecture, interestPath, recent, onLog }) {
  const angle = await chooseAngle({ node, lecture, interests: [], recent, forceInterest: interestPath, onLog });
  if (settings.demoMode) return { angle, card: mock.swapCard(interestPath) };
  const system = await rules('00-core', 'fidelity', 'lenses', 'lesson-format');
  const user = `Write ONLY the first concept's teach card for "${node.title}" using this angle and fact sheet.
Concept and locked facts: ${JSON.stringify({ objective: lecture.objectives[0], facts: lecture.locked_facts.filter((f) => f.concept === lecture.objectives[0]?.id) })}
Angle: ${JSON.stringify({ level: angle.level, entity: angle.entity, lens: angle.lens })}
Fact sheet: ${JSON.stringify(angle.fact_sheet)}  Avoid: ${JSON.stringify(angle.avoid)}
Return JSON only: {"lens_tag": "", "heading": "", "body": "", "example": [{"label": "", "detail": "", "value": "", "best": true}], "illustrative_note": ""}`;
  const card = await ask('Interest swap', { system, user, maxTokens: 2000 });
  return { angle, card };
}

export async function testKey() {
  const { text } = await callClaude({ system: 'Reply with OK.', user: 'ping', model: settings.fastModel, maxTokens: 5 });
  return text;
}
