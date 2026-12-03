// Demo mode: NBAY 5975 Advanced Strategic Analysis, preloaded.
// The syllabus, course files and one pre-made lesson per class session, set in the business of
// gaming. Course concepts follow the course decks (cited by slide); gaming facts come from the
// Business of Gaming cases (cited by case and page). Case and slide text is paraphrased, not
// copied, because this site is public.

export const DEMO_CODE = 'NBAY 5975';
export const DEMO_TITLE = 'Advanced Strategic Analysis';
export const DEMO_TODAY = '2026-08-19';
// Gaming paths the pre-made lessons are set in (shown on the angle).
const DEMO_INTERESTS = [['Gaming', 'Consoles', 'Nintendo'], ['Gaming', 'Battle royale', 'Fortnite'], ['Gaming', 'Platforms', 'Roblox']];

// The agent's research library: the Business of Gaming cases and articles.
export const LIBRARY = [
  'Nintendo Switch case (INSEAD)', 'Epic Games case (2019)', 'Epic: Nineteen Eighty-Fortnite case', 'Xbox Game Pass case (Kellogg)',
  'Othellonia case', 'Take-Two Interactive case', 'Esports case (INSEAD)', 'Niantic and Pokémon GO case (Ivey)',
  'Roblox virtual commerce case', 'Microsoft–Activision case (Ivey)', 'HBR article on gaming business models', 'HBR article on games as platforms',
];

// ---------------- Syllabus ----------------
const S = (session, date, title, o = {}) => ({ session, date, week: '', title, kind: 'teaching', case: '', industry: '', topics: [], prep: [], page: 'p. 3', ...o });
export const DEMO_META = {
  title: DEMO_TITLE, start_date: '2026-08-24', meeting_days: ['Mon', 'Wed'],
  sessions: [
    S(1, '2026-08-24', 'Introduction: Tesla Motors and the PVA', { case: 'HBS Case: Tesla Motors', industry: 'Electric vehicles', topics: ['Strategy description and identification', 'Ex ante strategy evaluation'], prep: ['Tesla Motors case', 'Magretta ch. 3–4'] }),
    S(2, '2026-08-26', 'Generalizing the learning: Tesla and airlines', { industry: 'Airlines', topics: ['The PVA as a general tool', 'Limits to straddling'], prep: ['Magretta ch. 5–6'] }),
    S(3, '2026-08-28', 'Five Forces: Crown Cork & Seal industry analysis', { case: 'HBS Case: Crown Cork & Seal (1989)', industry: 'Metal containers', topics: ['Five Forces', 'Industry rivalry', 'Commodities and specialties'], prep: ['Crown Cork & Seal case', 'Magretta ch. 1–2'] }),
    S(4, '2026-08-31', 'Six Questions: Crown Cork & Seal strategy evaluation', { case: 'HBS Case: Crown Cork & Seal (1989)', industry: 'Metal containers', topics: ['Strategy evaluation', 'Complementarity', 'Protection from imitation'], prep: ['Magretta ch. 3–6'] }),
    S(5, '2026-09-02', 'What did Columbus really discover?', { case: 'Interactive discussion', topics: ['The Columbus principle', 'The three strategic problems'] }),
    S(6, '2026-09-09', 'Moving beyond the Five Forces: Uber', { case: 'Live case: Uber', industry: 'Ride sharing', topics: ['The value stick', 'Value creation and capture'], prep: ['Better Simpler Strategy ch. 1–3'], page: 'p. 4' }),
    S(7, '2026-09-14', 'How do we create value? Hinge vs Bumble vs Tinder', { case: 'Live case: dating apps; Covid vaccines', industry: 'Dating apps', topics: ['Willingness to pay and its drivers', 'Need criticality', 'Product-need fit'], page: 'p. 4' }),
    S(8, '2026-09-16', 'Best friends forever? Intel and complements', { case: 'Live case: Intel', industry: 'Semiconductors', topics: ['Complements', 'Ensuring complement availability'], prep: ['Better Simpler Strategy ch. 4–7'], page: 'p. 4' }),
    S(9, '2026-09-21', 'TBA', { page: 'p. 4' }),
    S(10, '2026-09-23', 'Disney ate my lunch: vertical competition', { case: 'Live case: movie theaters and film production', industry: 'Film', topics: ['Added value', 'Bargaining power', 'Hold-up'], page: 'p. 4' }),
    S(11, '2026-09-28', 'How do we capture value? Horizontal competition', { case: 'Interactive lecture', topics: ['Pathway 1: avoid rivalry', 'Competitive advantage and the efficiency frontier'], page: 'p. 4' }),
    S(12, '2026-09-30', 'Coors beer: economies of scale and MES', { case: 'Live case: Coors', industry: 'Beer', topics: ['Economies of scale', 'Minimum efficient scale'], page: 'p. 4' }),
    S(13, '2026-10-05', 'Airborne Express: competitive advantage', { case: 'HBS Case: Airborne Express', industry: 'Express mail and logistics', topics: ['Sources of competitive advantage', 'Preemption'], prep: ['Airborne Express case'], page: 'p. 4' }),
    S(14, '2026-10-07', 'Course review', { topics: ['Review of the course frameworks'], page: 'p. 4' }),
  ],
  assessments: [
    { name: 'Class participation', type: 'participation', date: '', week: '', weight: '20%', page: 'p. 2' },
    { name: 'Midterm group assignment', type: 'assignment', date: '2026-09-27', week: '', weight: '40%', page: 'p. 2' },
    { name: 'Final exam (individual, in person)', type: 'exam', date: '', week: '8', weight: '40%', page: 'p. 2' },
  ],
};
export const DEMO_SYLLABUS = {
  name: 'NBA5795-2026-August2026-3.pdf',
  text: `[p.1] NBAY 5795 Advanced Strategic Analysis, Fall 2026. Three questions every company faces: how to create value, and how to capture it against horizontal and vertical competitors.
[p.2] Grading: class participation 20% (includes the Airborne Express mini-assignment), midterm group assignment 40%, individual in-person final exam 40%.
[p.3] Sessions 1-5: Tesla Motors and the PVA; generalizing to airlines; Crown Cork & Seal (Five Forces, then the Six Questions); What did Columbus really discover?
[p.4] Sessions 6-14: Uber and the value stick; dating apps and creating value; Intel and complements; vertical competition (movie theaters); horizontal competition; Coors; Airborne Express; review.`,
};
// Every course's syllabus, attached on the syllabus step, with what the reading step pulls
// from it: the course name and graded items (Advanced Strategic Analysis also gets its sessions).
const A = (name, weight, page, type = '') => ({ name, type, date: '', week: '', weight, page });
const syl = (name, summary) => ({ name, text: `[p.1] ${summary}` });
export const DEMO_SYLLABI = {
  'NBAY 5975': { file: DEMO_SYLLABUS, meta: DEMO_META },
  'NBAY 6080': { file: syl('Syllabus for NBAY 6080 Building Entrepreneurial Ventures (2026FA).pdf', 'Building Entrepreneurial Ventures. Grading: class participation 50%, case notes and reflection 20%, final business plan 30%.'),
    meta: { title: 'Building Entrepreneurial Ventures', assessments: [A('Class participation', '50%', 'p. 2', 'participation'), A('Case notes and reflection', '20%', 'p. 2'), A('Final business plan', '30%', 'p. 2')] } },
  'TECHIE 5310': { file: syl('Syllabus for TECHIE 5310 Business Fundamentals (2026FA).pdf', 'Business Fundamentals. Grading: attendance 10%, class participation 40%, five quizzes 20%, module takeaways 30%.'),
    meta: { title: 'Business Fundamentals', assessments: [A('Punctual attendance', '10%', 'p. 3', 'participation'), A('Class participation', '40%', 'p. 4', 'participation'), A('Quiz (five, multiple choice)', '20%', 'p. 4'), A('Module takeaways', '30%', 'p. 4')] } },
  'TECH 5900': { file: syl('Syllabus for TECH 5900 Product Studio (2026FA).pdf', 'Product Studio. Grading: milestones 37.5%, maker days 37.5%, attendance and engagement 25%.'),
    meta: { title: 'Product Studio', assessments: [A('Milestone reviews', '37.5%', 'p. 5'), A('Maker Day', '37.5%', 'p. 5'), A('Attendance and engagement', '25%', 'p. 6', 'participation')] } },
  'NBAY 6170': { file: syl('Syllabus for NBAY 6170 Designing & Building AI Solutions (2026FA).pdf', 'Designing and Building AI Solutions. Grading: participation 30%, individual homework 20%, capstone term project 50%.'),
    meta: { title: 'Designing and Building AI Solutions', assessments: [A('Class participation', '30%', 'p. 14', 'participation'), A('Individual homework', '20%', 'p. 14'), A('Capstone term project', '50%', 'p. 14')] } },
  'DESIGN 8131': { file: syl('Syllabus for DESIGN 8131 Specialization Project I (2026FA).pdf', 'Specialization Project I. Weekly studio work toward a design manifesto.'),
    meta: { title: 'Specialization Project I', assessments: [] } },
};

// Course files, attached to the sessions they cover. Short outlines only.
export const DEMO_FILES = [
  { name: 'NBAY5795Intro23.pdf', sessions: [1, 5], text: '[p.4] General learning principles: the Columbus principle and the Lego principle.\n[p.7] The three strategic problems: create value, protect it from horizontal competitors, protect it from vertical competitors.' },
  { name: 'Tesla-Exam-Version.pptx', sessions: [1, 2], text: '[part 10] Four stages: description, sense-making, pattern recognition, rule formulation, then evaluation.\n[part 11] The PVA model: product-market domain, value proposition, activity set.\n[part 15] Ask why of each choice, including negative choices.\n[part 18] Internal consistency.\n[part 20] External consistency.\n[part 21] Flexibility.' },
  { name: 'CCS-ExamVersion.pptx', sessions: [3, 4], text: '[part 4] Structural analysis: the Five Forces.\n[part 11] Industry structure summary.\n[part 17] Protection from imitation: complexity, preemption, execution.\n[part 18] Complexity.\n[part 19] Complementarity and the flip test.\n[part 27] Commoditization and specialization.' },
  { name: 'ValueStick-Exam version.pptx', sessions: [6], text: '[part 15] WTP, WTS, price and cost: value creation and value capture.\n[part 16] Value created = WTP minus WTS.' },
  { name: 'Create Value Exam Version.pptx', sessions: [7], text: '[part 9] WTP fundamentals and added value.\n[part 10] WTP drivers: need criticality, product-need fit.\n[part 14] Influencing perceived need criticality: need bundling.\n[part 15] Preference structure and the bliss frontier.' },
  { name: 'Complement StrategyExam Version.pptx', sessions: [8], text: '[part 5] Identifying complements; their types and power.\n[part 10] Ensuring availability: market failure.\n[part 14] Coordination problems.' },
  { name: 'VertComp26MasterEXAMVERSION.pptx', sessions: [10], text: '[part 1] Added value and value capture.\n[part 10] Drivers of bargaining power.\n[part 21] Switching costs and the integration principle.\n[part 25] Transaction cost economics: asset specificity and hold-up.' },
  { name: 'ManageHCEXAMVERSION.pptx', sessions: [11, 12, 13], text: '[part 3] Pathway 1: reduce competitive intensity.\n[part 6] Pathway 2: the five drivers of competitive advantage.\n[part 12] Competitive advantage and the efficiency frontier.\n[part 19] Economies of scale and MES.\n[part 25] Scale versus experience.\n[part 32] Preemptive investments.' },
];

// ---------------- Lesson builders ----------------
// The correct option is written first; place it at a position set by the option text so it
// isn't always A (stable across reloads).
function place(opts) { const k = [...opts.join('')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7) % opts.length; const o = opts.slice(1); o.splice(k, 0, opts[0]); return { options: o, answer: k }; }
const tile = (label, detail = '', value = '', why = '') => ({ label, detail, value, highlight: !!why, highlight_reason: why });
const item = (prompt, opts, why_right, misconception, explain, worked_example, bars = []) =>
  ({ prompt, ...place(opts), why_right, misconception, reframe: { title: 'Try it from another angle', explain, bars }, worked_example });
const concept = (name, page, definition, ex, why, practice) => ({ name, page, definition, ex, why, practice });
const ex = (label, layout, tiles, illustrative = false) => ({ label, layout, tiles, illustrative });

// Explain-it cues: one guiding question per core learning. They point the student at what
// to address without naming the answer, so the answer still has to come from them.
const CUES = {
  'Describe the strategy with the PVA': 'How would you lay out what the Switch strategy actually is, piece by piece?',
  'Ask why of every choice, including negative choices': "What would you ask about each of Nintendo's choices, including what it chose not to do?",
  'Move from pattern to rule before judging': 'What ties the choices together, and what should come before you judge them?',
  'External consistency: fit with buyers and the environment': 'Did each console fit the buyers and the world around it?',
  'Internal consistency: choices reinforce each other': "Did each console's own choices work with each other?",
  'A new line needs high overlap and low conflict': 'What would you check before adding a new business line next to the old one?',
  'Assess the industry with the Five Forces': 'How would you judge whether this is a good industry to be in?',
  'High fixed costs intensify rivalry': 'What do rising game budgets do to how publishers compete?',
  'Escape by specializing, not commoditizing': 'How can a publisher avoid competing on price alone?',
  "Complementary choices increase each other's value": "How do the Wii's choices affect each other's value?",
  'Complexity makes copying hard': 'Why would copying just one piece of the strategy fail?',
  'Preemption and execution also block imitation': 'What else keeps rivals out, and where does that protection stop?',
  'Columbus: understand the drivers, then reverse-engineer': 'Where should a strategist start before trying to change an outcome?',
  'Three problems: create value, protect it horizontally and vertically': 'Besides making something valuable, what else does a firm have to solve?',
  'Frameworks carry across settings': 'Do these tools only work for games?',
  'Value created is WTP − WTS': 'How would you measure the value a game store helps create?',
  'Price and cost divide the value': "What does the store's cut do to that value?",
  'Value grows only by raising WTP or lowering WTS': "When would Epic's move actually create new value?",
  'WTP comes from added value over the next best option': 'What is the player comparing the bag against?',
  'More critical needs mean higher WTP': 'Which player need does the bag serve, and how important is it?',
  'Improve fit on the dimensions that matter': 'Where would you improve the product to raise what players will pay?',
  'A complement makes your product more valuable': "How does Call of Duty relate to the PlayStation's value?",
  'Power comes from being enabling, generic and concentrated': 'What gives that game its power over the console maker?',
  'Fix missing complements: subsidize, share or own them': 'What can a platform do so it never depends on one key game?',
  'Capture is limited by added value': 'What lets Apple take that large a cut?',
  'Shift the drivers of bargaining power': 'Which levers could Epic pull to change the balance of power?',
  'Specific investments invite hold-up': "What risk comes from building around Apple's tools?",
  'Pathway 1 avoids rivalry': 'How can a firm deal with rivals without fighting them head on?',
  'Both can sit on the efficiency frontier': 'What does an advantage mean, and can two firms have one at once?',
  'Advantage comes from the five drivers': 'Where does that kind of advantage come from?',
  'Fixed costs spread over volume': 'How does selling huge numbers of copies change what a big game costs?',
  'Rising MES means fewer firms fit': 'What happens to the number of publishers as budgets rise?',
  'Experience is cumulative and harder to copy than scale': "What can money buy quickly, and what can't it?",
  'Preemption: commit early with specialized investment': 'How could moving first or committing early help?',
  'X-efficiency: run the same activities better': 'How could you win doing the same things your rivals do?',
  'Scope: share assets across different products': 'How could assets you already have serve more than one product?',
};

function build(n, s) {
  const level = s.angle.level;
  const concepts = s.concepts.map((c, i) => ({
    id: `c${i + 1}`, name: c.name, source_page: c.page,
    original_text: `Paraphrased for the demo from ${c.page}: ${c.definition}`,
    teach: { title: c.name, definition: c.definition, example_label: c.ex.label, layout: c.ex.layout, example: c.ex.tiles, illustrative: c.ex.illustrative, why_it_matters: c.why },
    practice: [c.practice],
  }));
  const points = s.explain.points.map(([learning, look_for, keys, say], i) => ({ id: `k${i + 1}`, concept: `c${i + 1}`, learning, look_for, keys, say, cue: CUES[learning] || '' }));
  const lesson = {
    title: s.title, lens_tag: `${level} · the business`,
    illustrative_note: s.concepts.some((c) => c.ex.illustrative) ? `Some examples use illustrative numbers, marked on the card.` : '',
    hook: { setting: s.hook[0], text: s.hook[1], question: s.hook[2] },
    concepts,
    boss: { name: s.boss.name, setup: s.boss.setup,
      rounds: s.boss.rounds.map(([prompt, opts, explain]) => ({ prompt, ...place(opts), explain })),
      explain_round: { prompt: s.explain.prompt, points, model_answer: points.map((p) => p.say).join(' ') } },
    reward: { card_name: s.card, you_can_now: s.can },
  };
  const lecture = {
    covers_topic: true, coverage_note: '', enough: true, syllabus_only: false,
    objectives: concepts.map((c, i) => ({ id: c.id, name: c.name, text: s.can[i], page: c.source_page })),
    locked_facts: concepts.map((c, i) => ({ id: `f${i + 1}`, concept: c.id, text: c.teach.definition, page: c.source_page, quote: c.original_text })),
  };
  const angle = {
    interest_path: s.angle.path, level, entity: s.angle.entity, lens: 'the business', hook_entity: level, why: s.angle.why, fallback_used: 1,
    candidates: [{ level, entity: s.angle.entity, lens: 'the business', fit: 5, grounding: 5, specificity: 5, variety: 4, kept: true, note: s.angle.note || 'Best fit for these concepts' }]
      .concat((s.angle.others || []).map(([lv, en, note]) => ({ level: lv, entity: en, lens: 'the business', fit: 3, grounding: 4, specificity: 4, variety: 3, kept: false, note }))),
    fact_sheet: s.angle.facts.map(([text, source], i) => ({ id: `w${i + 1}`, entity: s.angle.entity, lens: 'the business', text, source_url: '', source_title: source, source_date: '', quote: '' })),
    avoid: s.angle.avoid || [],
  };
  return { session: n, guide: s.guide, reads: s.reads, lecture, angle, lesson };
}

// ---------------- The lessons, one per session ----------------
const NIN = 'Nintendo Switch case (INSEAD)';
const EPIC19 = 'Epic Games case (2019)';
const EPIC22 = 'Epic: Nineteen Eighty-Fortnite case';
const TT = 'Take-Two Interactive case';
const GP = 'Xbox Game Pass case (Kellogg)';
const MSA = 'Microsoft–Activision case (Ivey)';
const RBX = 'Roblox virtual commerce case';
const NIA = 'Niantic and Pokémon GO case (Ivey)';

const SPECS = {
  1: {
    guide: '01 Strategy & PVA through Nintendo',
    title: 'Strategy and the PVA, through Nintendo', card: 'The Five Questions', reads: ['Tesla deck, slides 10-15', 'Course intro deck, p. 4'],
    angle: { path: DEMO_INTERESTS[0], level: 'Nintendo', entity: 'Nintendo',
      why: "The Switch is a clear set of choices, including what Nintendo left out, so the PVA maps straight onto it.",
      others: [['Fortnite', 'Epic Games', 'Strong, but fits value capture lessons better'], ['Roblox', 'Roblox', 'Better for the value stick later']],
      facts: [['Nintendo removed the web browser and the Netflix app from the Switch.', `${NIN}, p. 13`], ['Analysts described the Wii as not a substitute for other consoles.', `${NIN}, p. 8`], ['Nintendo studied casual players, including card players in retirement homes, when designing the Wii.', `${NIN}, p. 6`]],
      avoid: ['Specific Switch sales or profit figures'] },
    hook: ["You're on Nintendo's strategy team.", 'Sony and Microsoft race on chips and graphics. Nintendo ships a console with weaker graphics, no web browser and no Netflix.', 'Is that a strategy, or a list of missing features?'],
    concepts: [
      concept('The PVA', 'Tesla deck, slide 11', 'A strategy is described by its PVA: the product-market domain (what, who, where), the value proposition (why they buy, why we make money) and the activity set (how).',
        ex('In the Nintendo Switch', 'parts', [tile('What', 'A hybrid console: home and handheld'), tile('Who', 'Casual and lapsed players, families'), tile('Why buy', 'Play anytime, anywhere, with anyone'), tile('How', 'A curated library and modest graphics')]),
        "Answering all five questions, plus how, turns 'Nintendo is fun' into a strategy you can test.",
        item('Which of these is NOT one of the PVA Five Questions?', ['When will it launch?', 'Who is the buyer?', 'Why will we make money?', 'Where do we sell?'],
          'The Five Questions are what, who, where, why buy and why make money, plus how. Timing is not one of them.', 'Treating any planning question as part of the PVA.',
          'Sort each question into the three boxes: domain (what, who, where), value proposition (the two whys), activity set (how). A launch date fits none of them.',
          'For Game Pass: what = a game subscription; who = Xbox and PC players; why buy = a big catalog for one fee; why make money = recurring fees; how = first-party games on day one.')),
      concept('Negative choices', 'Tesla deck, slide 15', 'To make sense of a strategy, ask why of each choice, including the negative choices: what the firm chose not to do.',
        ex('In the Nintendo Switch', 'parts', [tile('No web browser', 'Removed from the Switch'), tile('No Netflix app', 'Also removed'), tile('Modest graphics', 'Below Sony and Microsoft')]),
        'What a firm leaves out shows who it is really building for.',
        item('Nintendo removed the web browser and Netflix from the Switch. In a PVA analysis, what are these?', ['Negative choices that need a why, like any other choice', 'Mistakes to ignore, since only what a firm does counts', 'Cost cuts that belong only under How'],
          'Things a firm chooses not to do are choices too, and asking why reveals the buyer it serves.', 'Ignoring what a firm leaves out.',
          'Ask why for every choice on the list, including the missing ones. A missing feature often tells you more about the target buyer than a feature that is there.',
          "Why no Netflix? Because the Switch is built for playing games with others, not for being a family's media box.")),
      concept('The four stages', 'Tesla deck, slide 10', 'Understanding a strategy runs in four stages: description, sense-making, pattern recognition, then rule formulation, and only then evaluation.',
        ex('In the Nintendo Switch', 'steps', [tile('Description', 'Fill in the PVA'), tile('Sense-making', 'Ask why: why weaker graphics?'), tile('Pattern', 'Every choice serves players outside the core-gamer market'), tile('Rule', 'When rivals race on specs, redefine the buyer')]),
        'The rule is the part you can carry to the next company you analyse.',
        item('You notice that every Switch choice serves people outside the core-gamer market. Which stage is that?', ['Pattern recognition', 'Description', 'Sense-making', 'Rule formulation'],
          'Seeing the logic that connects the choices is pattern recognition. Turning it into a general lesson is the rule.', 'Mixing up the pattern (the logic linking choices) with the rule (the general lesson).',
          'Description lists the choices, sense-making explains each one, the pattern links them, and the rule generalises the pattern.',
          "Pattern: all of Tesla's early choices serve wealthy buyers who want a total experience. Rule: start where buyers pay for experience, not economics.")),
    ],
    boss: { name: 'The Spec Sheet Showdown', setup: 'A board member wants the next Nintendo console to match PlayStation on graphics.', rounds: [
      ["The board member says: 'Our graphics are weaker, so our strategy is weaker.' What's the best PVA reply?", ['Graphics sit under How: ask whether they serve our Who and our Why buy', 'Agree: specs decide every console war', 'Graphics are a negative choice, so they do not matter', 'Change the Where instead'], 'Each choice is judged by how it serves the buyer and the value proposition, not on its own.'],
      ['Which statement is a rule, not a pattern?', ['When incumbents race on specs, win by redefining the buyer', 'Every Switch choice serves non-core gamers', 'The Switch removed Netflix', 'Nintendo sells a hybrid console'], 'A rule is a general lesson you can apply elsewhere; the others describe Nintendo.'],
    ] },
    explain: { prompt: "The board member still isn't convinced. In your own words, explain how you would analyse the Switch strategy before deciding whether weaker graphics are a mistake.", points: [
      ['Describe the strategy with the PVA', 'lays out what, who, where, why buy or why make money, and how', ['who', 'what', 'how', 'pva', 'buyer', 'value proposition'], 'First I would describe the Switch with the PVA: what it sells, who the buyer is, why they buy, why Nintendo makes money and how it delivers.'],
      ['Ask why of every choice, including negative choices', 'asks why of each choice, including what Nintendo chose not to do', ['why', 'negative', 'not do', 'left out', 'removed', 'browser', 'netflix'], 'Then I would ask why of each choice, including the negative ones like removing the browser and Netflix.'],
      ['Move from pattern to rule before judging', 'finds the logic connecting the choices and states a general rule before evaluating', ['pattern', 'rule', 'logic', 'evaluat'], 'The pattern is that every choice serves players outside the core-gamer market, and the rule is to redefine the buyer when rivals race on specs. Only then would I evaluate the graphics.'],
    ] },
    can: ['Describe a strategy with the PVA Five Questions', 'Make sense of a strategy by asking why, including negative choices', 'Move from description to pattern to rule'],
  },

  2: {
    guide: '01 Strategy & PVA through Nintendo (evaluate on the three criteria; Lego principle: Take-Two)',
    title: 'Evaluating a strategy: the Wii and the Wii U', card: 'The Consistency Check', reads: ['Tesla deck, slides 18-21', 'Course intro deck, p. 4'],
    angle: { path: DEMO_INTERESTS[0], level: 'Nintendo', entity: 'Nintendo',
      why: 'The Wii and the Wii U are one company, one Mario, and opposite results: a clean test of consistency.',
      others: [['Take-Two', 'Take-Two', 'Used for the limits to straddling'], ['Fortnite', 'Epic Games', 'Less of a before-and-after story']],
      facts: [['The Wii U sold 13.5 million units.', `${NIN}, p. 10`], ['A Wii game cost about $5 million to develop.', `${NIN}, p. 7`], ['Analysts described the Wii as not a substitute for other consoles.', `${NIN}, p. 8`], ['Take-Two wound down its Private Division label in 2024.', `${TT}, p. 7`]] },
    hook: ['Nintendo, a few years after the Wii.', 'The Wii was a hit with people who had never owned a console. Its follow-up, the Wii U, sold 13.5 million units.', 'Same company, same Mario. Why did one strategy work and the other fail?'],
    concepts: [
      concept('External consistency', 'Tesla deck, slide 20', 'External consistency asks whether a strategy fits its environment: the buyers, rivals and trends it faces.',
        ex('In two Nintendo consoles', 'compare', [tile('Wii', 'Built for people kept out by complex controllers', '', 'Fits its environment'), tile('Wii U', 'Fought smartphones with tablet hardware', '13.5M sold')]),
        'A strategy can be well built and still fail if the world around it has moved.',
        item('The Wii U answered the smartphone threat with tablet-style hardware. Which test does it fail most clearly?', ['External consistency', 'Internal consistency', 'The Five Questions'],
          'It did not fit the environment: phones already did casual, portable play better.', 'Treating any failure as a problem inside the strategy.',
          'Look outward first: buyers, rivals and trends. Then look inward at how the choices fit each other.',
          'Tesla at launch: wealthy buyers who wanted a total experience, while charging networks were thin. The strategy fit that world.')),
      concept('Internal consistency', 'Tesla deck, slide 18', 'Internal consistency asks whether the choices reinforce each other.',
        ex('In the Wii', 'steps', [tile('Motion controller', 'Easy to learn'), tile('Casual buyers', 'New to consoles'), tile('Modest graphics', 'Cheap games to make', '~$5M a game'), tile('Big, cheap library', 'More reasons to buy')]),
        'When choices reinforce each other, the whole is worth more than the parts and is harder to copy.',
        item('Which pair of Wii choices reinforce each other?', ['Casual buyers and modest graphics', 'Casual buyers and hardcore-only games', 'Motion control and complex button layouts'],
          'Casual buyers were happy with modest graphics, and modest graphics kept games cheap to make.', 'Judging each choice on its own instead of in pairs.',
          'Check pairs of choices: does having one make the other work better?',
          'Easy controls and first-time players reinforce each other; easy controls and expert-only games pull apart.')),
      concept('Limits to straddling', 'Session 2 (airlines); intro deck, p. 4', 'Running a second business inside the first works only when the two activity sets overlap a lot and conflict little.',
        ex('In Take-Two', 'compare', [tile('Rockstar and 2K', 'Big-budget franchises the company is built around', '', 'Activities fit'), tile('Private Division', 'Indie publishing under a big publisher', 'Wound down 2024')]),
        "That's why airlines' low-cost spin-offs and Take-Two's indie label struggled: the parent's way of working got in the way.",
        item("Take-Two's indie label had creators keeping their IP and produced modest hits under a big publisher's overhead. What's the lesson?", ["A second line fails when its activities conflict with the parent's", 'Indie games can never make money', 'Big publishers should only make sequels'],
          'The two activity sets conflicted, so the parent could not run the new line well.', 'Blaming the market instead of the fit between activity sets.',
          'Compare the two activity sets: how much do they share, and where do they clash?',
          "An airline's low-cost unit shares planes but clashes on service, pricing and crews, so the straddle fails.")),
    ],
    boss: { name: 'The Sequel Problem', setup: "You're pitching Nintendo's next console after the Wii U.", rounds: [
      ['Smartphones now offer free, casual games anywhere. Which plan restores external consistency?', ["A hybrid you can play at home or on the go, built around Nintendo's own games", 'A bigger tablet controller', 'Match PlayStation on graphics', 'Cut the price of the Wii U'], 'It answers how players now play instead of fighting phones on hardware.'],
      ['Your team also wants a separate indie publishing arm. What should you check first?', ['How much its activities overlap and conflict with the console business', 'Whether indie games are popular', 'Whether rivals have one', 'Whether it has a strong name'], 'A straddle works only with high overlap and low conflict.'],
    ] },
    explain: { prompt: "The CEO asks: 'The Wii and the Wii U both had Mario. Why did one work?' Explain in your own words how you would evaluate each, and what it means for adding new business lines.", points: [
      ['External consistency: fit with buyers and the environment', 'judges the fit between the strategy and the buyers, rivals or trends around it', ['environment', 'external', 'smartphone', 'phone', 'trend', 'world'], 'The Wii passed external consistency because it fit an environment where complex controllers kept most people out; the Wii U failed it by fighting smartphones on hardware.'],
      ['Internal consistency: choices reinforce each other', "checks whether the strategy's choices support each other", ['internal', 'reinforce', 'fit together', 'each other', 'consistent', 'support'], "The Wii was also internally consistent: motion control, casual buyers and cheap games reinforce each other."],
      ['A new line needs high overlap and low conflict', 'says a second business works only if its activities overlap with and do not conflict with the first', ['overlap', 'conflict', 'activit', 'straddl', 'business line'], "Before adding a business line, I'd check how much its activities overlap with ours and how much they conflict, like Take-Two's indie label that was wound down."],
    ] },
    can: ['Test a strategy for external consistency', 'Test a strategy for internal consistency', 'Explain the limits to straddling two activity sets'],
  },

  3: {
    guide: '02 Industry analysis through AAA publishing',
    title: 'Industry analysis through AAA publishing', card: 'The Specialty Escape', reads: ['CCS deck, slides 4-11 and 27'],
    angle: { path: DEMO_INTERESTS[1], level: 'Battle royale', entity: 'Epic Games and Take-Two',
      why: 'Battle royale went from new to everywhere in two years: a live example of rivalry and commoditization.',
      others: [['Nintendo', 'Nintendo', 'Used for the specialty side'], ['Roblox', 'Roblox', 'Fewer rivalry facts in the cases']],
      facts: [["Netflix wrote that it competes with, and loses to, Fortnite more than HBO.", `${EPIC19}, p. 7`], ["Take-Two grew from an $850 million market cap in 2007 to close to $40 billion.", `${TT}, p. 4`], ['A franchise game with a $100 million budget five years ago might now cost closer to $200 million.', `${TT}, p. 3`], ['Spending on games grew to around $200 billion in 2020, then leveled off.', `${TT}, p. 3`], ["Bluehole's PUBG popularized battle royale in March 2017.", `${EPIC19}, p. 6`], ['EA launched Apex Legends, a free battle royale, in February 2019.', `${EPIC19}, p. 8`]] },
    hook: ['Take-Two, publisher of GTA.', "Netflix says it competes with, and loses to, Fortnite more than HBO. Budgets keep doubling and spending has leveled off. Yet Take-Two grew from an $850 million company in 2007 to close to $40 billion.", 'How do you win in a bad industry?'],
    concepts: [
      concept('The Five Forces', 'CCS deck, slide 4', 'How attractive an industry is depends on five forces: rivalry, supplier power, buyer power, the threat of substitutes and barriers to entry.',
        ex('In games', 'parts', [tile('Rivalry', 'New games every week'), tile('Substitutes', 'Streaming competes for the same hours', '', 'This example'), tile('Supplier power', 'Engines, talent, platforms'), tile('Buyer power', 'Players with endless choice'), tile('Barriers to entry', 'Huge budgets for AAA games')]),
        'Each force limits how much of the value an industry creates its firms get to keep.',
        item('Netflix says it competes with Fortnite more than with HBO. From Netflix\'s side, which force is Fortnite?', ['A substitute', 'A supplier', 'A barrier to entry'],
          'Fortnite meets the same need, filling free time, from a different industry: a substitute.', 'Thinking only firms in your own industry can hurt you.',
          'A substitute is a different product that meets the same need. Ask what else the buyer could do with that hour.',
          'For a cinema, a streaming service is a substitute: a different industry meeting the same need for a night of entertainment.')),
      concept('Fixed costs and rivalry', 'CCS deck, slide 11; ManageHC, slide 3', 'High fixed costs intensify rivalry: once the money is spent, every extra sale helps, so firms fight for volume.',
        ex('In AAA publishing', 'steps', [tile('Budgets double', 'Same franchise, five years apart', '$100M → $200M'), tile('Extra copies are nearly free', 'The cost is already sunk'), tile('Pressure for volume', 'Sales, subscriptions, safe sequels')]),
        'Big sunk budgets push publishers toward discounts and sequels they know will sell.',
        item('Why do large development budgets make rivalry fiercer among existing publishers?', ['Once the money is spent, every extra sale helps, so firms fight on price and volume', 'Every firm spends a lot, so they all calm down', 'They raise what players will pay'],
          'Sunk fixed costs make volume valuable, which drives price cuts and copycat launches.', 'Seeing fixed costs only as a barrier to entry.',
          'Fixed costs can keep newcomers out and still make insiders fight harder. Ask what each firm wants once the money is gone.',
          'Two airlines with planes already bought will cut fares to fill seats, because an empty seat earns nothing.')),
      concept('Commodity or specialty', 'CCS deck, slide 27', 'Firms commoditize a category by making its attributes measurable and competing on price; they make it a specialty by adding new or intangible attributes and playing down price.',
        ex('In games', 'compare', [tile('Battle royale mode', 'PUBG, then Fortnite, then Apex in under two years', 'Commodity'), tile('Wii and Switch', 'Motion control, couch play: hard to compare', 'Specialty', 'Escapes the price fight')]),
        'Commodities compete on price; specialties let a firm step out of the price fight.',
        item("A console's box advertised its processing power in bits. That's a move toward…", ['Commoditizing: a measurable attribute buyers can compare', 'Specializing: an intangible attribute', 'Neither'],
          'A measurable spec invites side-by-side comparison, which pushes competition toward price.', 'Thinking any marketing claim makes a product special.',
          'Ask whether the attribute can be measured and compared. If yes, it pulls toward commodity; if it is intangible, toward specialty.',
          "'Fun with your family' cannot be put on a spec sheet, so it pulls toward specialty.")),
    ],
    boss: { name: 'The Battle Royale Rush', setup: "You run strategy at a AAA publisher. Every rival just added a battle royale mode.", rounds: [
      ['Battle royale went from new to everywhere in about two years. What does that do to rivalry?', ['Raises it: the mode became a commodity anyone can add', 'Lowers it: players love the mode', 'No effect: modes are not products', 'It only raises supplier power'], 'Once anyone can copy it, the mode stops setting anyone apart.'],
      ['Which move makes your next game more of a specialty?', ['Add intangible, hard-to-compare attributes like a world and story players love', 'Advertise frame rates and resolution', 'Price it below rivals', 'Copy the newest mode faster'], 'Intangible attributes are hard to compare, which takes price out of the centre.'],
    ] },
    explain: { prompt: "Your CFO asks: 'Netflix calls us a threat and budgets keep rising. Is this a good industry, and how do we win in it?' Answer in your own words.", points: [
      ['Assess the industry with the Five Forces', 'uses the forces, such as rivalry and substitutes, to judge the industry', ['force', 'substitut', 'rival', 'supplier', 'buyer', 'entry'], 'Using the Five Forces, rivalry is intense with new games every week, and streaming services are substitutes for the same hours.'],
      ['High fixed costs intensify rivalry', 'explains that big sunk budgets push firms to fight for volume', ['fixed', 'budget', 'sunk', 'volume', 'discount'], 'Budgets that double to $200 million are fixed costs, so once they are sunk every publisher fights for volume and discounts.'],
      ['Escape by specializing, not commoditizing', 'says to win by adding new or intangible attributes instead of competing on measurable ones and price', ['specialt', 'commodit', 'intangible', 'attribute', 'price'], 'Battle royale shows how fast a mode becomes a commodity, so we should specialize with intangible attributes that are hard to compare and keep price out of the centre.'],
    ] },
    can: ['Assess an industry with the Five Forces', 'Explain how fixed costs intensify rivalry', 'Tell commodities from specialties and how firms move between them'],
  },

  4: {
    guide: '03 Consistency, complementarity & imitation',
    title: 'Complementarity and imitation', card: 'The Flip Test', reads: ['CCS deck, slides 17-19'],
    angle: { path: DEMO_INTERESTS[0], level: 'Nintendo', entity: 'Nintendo, Epic and Niantic',
      why: 'Nobody copied the Wii, but phones still beat it: the exact trade-off this session is about.',
      others: [['Fortnite', 'Epic Games', 'Used for the second flip test'], ['Pokémon GO', 'Niantic', 'Used for complexity']],
      facts: [['Analysts described the Wii as not a substitute for other consoles.', `${NIN}, p. 8`], ["Niantic built Pokémon GO on technology from its earlier game, Ingress.", `${NIA}, p. 3`], ['City Spirits Go copied Pokémon GO in China.', `${NIA}, p. 9`], ["Rockstar's GTA games score 97 to 99 on Metacritic.", `${TT}, p. 10`]] },
    hook: ['Nintendo, after the Wii.', 'Sony and Microsoft never copied the Wii. Smartphones made it obsolete anyway.', 'How can a strategy be impossible to copy and still lose?'],
    concepts: [
      concept('Complementarity', 'CCS deck, slide 19', 'Two choices are complementary if the presence of one increases the value created by the other. Test it by flipping one to its opposite.',
        ex('The flip test on the Wii', 'compare', [tile('Modest graphics + casual buyers', 'Cheap games, a big library', '', 'Creates value together'), tile('Modest graphics + hardcore buyers', 'Players reject it')]),
        'Flip one choice and the value disappears: proof the pairing matters.',
        item('Fortnite pairs free-to-play with cosmetic-only purchases. Flip it to free-to-play with pay-to-win. What does the flip test tell you?', ['The original pair is complementary: the flip destroys value', 'The choices are independent', 'Pay-to-win raises the value created'],
          'Cosmetic-only purchases keep a free game fair, which is what keeps its huge audience playing.', "Assuming any two choices can be swapped without cost.",
          'Write both choices with an adjective, flip one, and ask whether the other still creates as much value.',
          'National advertising + stores everywhere: flip to stores in one city, and the national ads are wasted.')),
      concept('Complexity', 'CCS deck, slide 18', 'A complex strategy has many interdependent parts, so a rival has to copy most of them or end up worse than the original.',
        ex('In mobile games', 'compare', [tile('A battle royale mode', 'One visible feature', 'Easy to copy'), tile("Niantic's map and server stack", 'Built up over Ingress', 'Hard to copy', 'Many linked parts')]),
        'Copying the visible piece without the rest usually gives a worse result than the original.',
        item("City Spirits Go copied Pokémon GO in China. Why might it still fall short?", ["Pokémon GO's value rests on many linked parts, like map data and servers, that a copy lacks", 'Copies are always illegal', 'Players never try copies'],
          'The look is easy to copy; the interdependent system behind it is not.', 'Thinking a strategy is only what you can see.',
          'List the parts a copy would need. If they depend on each other, copying a few does not work.',
          'A rival can copy a store layout in a week, but not the supply chain, training and culture that make it run.')),
      concept('Barriers to imitation', 'CCS deck, slide 17', 'Rivals are kept from imitating by complexity, preemption (moving early to block a resource or sink a cost) and execution (doing it well, not just knowing what to do).',
        ex('In games', 'parts', [tile('Complexity', "Niantic's linked tech stack"), tile('Preemption', 'Owning Mario and Pokémon'), tile('Execution', 'GTA scores 97 to 99', '97-99')]),
        "Knowing what GTA is doesn't let anyone ship one: execution is a barrier on its own.",
        item('Everyone knows what makes GTA great, yet no rival ships one like it. Which barrier is that?', ['Execution', 'Preemption', 'Complexity'],
          "Knowing what needs to be done is different from doing it well. That's execution.", 'Assuming visible success is easy to copy.',
          'Ask what is stopping the copy: a blocked resource (preemption), too many linked parts (complexity) or the skill to do it (execution).',
          "Crown Cork & Seal's rivals knew its strategy; they could not match its skill in metal forming.")),
    ],
    boss: { name: 'The Copycat Wave', setup: 'You advise Nintendo as phones fill up with casual games.', rounds: [
      ["Sony and Microsoft never copied the Wii's system. Why?", ['Its choices were complementary and complex: copying one piece would not work', 'They did not notice it', 'Patents blocked every part', 'Casual players are worth nothing'], 'A tight system has to be copied whole, which is hard.'],
      ['What is the trade-off of such a tight system?', ['Harder to imitate, but more exposed to substitution', 'Easier to imitate and to adapt', 'No trade-off', 'Cheaper to change'], 'The tighter the system, the harder it is to copy and to change.'],
    ] },
    explain: { prompt: "A new board member asks: 'If nobody could copy the Wii, why worry about anyone copying the Switch?' Explain in your own words what protects a strategy from imitation, and where that protection ends.", points: [
      ['Complementary choices increase each other\'s value', 'explains that the choices raise each other\'s value, for example with a flip test', ['complement', 'reinforc', 'together', 'flip', 'increase'], "The Wii's choices were complementary: modest graphics made casual-friendly games cheap, and each choice increased the value of the others."],
      ['Complexity makes copying hard', 'says many interdependent parts must all be copied', ['complex', 'interdependent', 'linked', 'many parts', 'copy every', 'copy all'], 'That made the system complex, with many linked parts, so a rival copying one piece would do worse.'],
      ['Preemption and execution also block imitation', 'names preemption or execution as barriers', ['preempt', 'execution', 'execut', 'mario', 'pokémon', 'pokemon'], "Nintendo also has preemption through IP like Mario and Pokémon, and execution that is hard to match. The limit is substitution: a tight system is hard to copy but hard to adapt."],
    ] },
    can: ['Test two choices for complementarity with the flip test', 'Explain why complexity protects a strategy', 'Name the three barriers to imitation'],
  },

  5: {
    guide: '01 Blue ocean = PVA + specializing the category (Nintendo)',
    title: 'The Columbus principle, through Nintendo', card: 'Change the World', reads: ['Course intro deck, pp. 4-8'],
    angle: { path: DEMO_INTERESTS[0], level: 'Nintendo', entity: 'Nintendo',
      why: "Nintendo didn't like the console arms race, so it changed the factors behind it.",
      others: [['Fortnite', 'Epic Games', 'Used for the vertical problem']],
      facts: [['Analysts concluded that Nintendo was mostly competing against itself.', `${NIN}, p. 15`], ['Steam takes 30% of game sales.', `${EPIC19}, p. 1`], ['Analysts described the Wii as not a substitute for other consoles.', `${NIN}, p. 8`]] },
    hook: ['The console business, early 2000s.', 'Sony and Microsoft had spent years racing on chips and graphics. Nintendo did not like that world.', 'So what did it do about it?'],
    concepts: [
      concept('The Columbus principle', 'Course intro deck, p. 4', 'The Columbus principle: understand the factors that drive an outcome, then reverse-engineer the outcome you want.',
        ex('In the console race', 'steps', [tile('The outcome', 'A spec race, consoles sold at a loss'), tile('What drives it', 'Measurable specs, the same core buyers'), tile('Reverse it', 'New buyers, attributes that are hard to measure')]),
        'If you know what causes a bad outcome, you can change the cause instead of living with it.',
        item('Which is the Columbus principle at work?', ['Nintendo saw specs drove the price war, so it competed on attributes that are hard to measure', "Nintendo matched Sony's graphics to stay in the race", 'Nintendo waited for the price war to end'],
          'It worked out the cause of the outcome and changed it.', 'Reacting to an outcome instead of its causes.',
          'Name the outcome, list what drives it, then ask which driver you can change.',
          'Crowded taxi ranks on rainy nights come from fixed fleets and fixed prices. Change both and you get Uber.')),
      concept('The three problems', 'Course intro deck, p. 7', 'Every strategist faces three problems: create value, protect it from horizontal competitors, and protect it from vertical competitors.',
        ex('In games', 'parts', [tile('Create value', 'Make games players want'), tile('Horizontal', 'Rival publishers and consoles'), tile('Vertical', 'Stores and platforms taking a cut', '30%')]),
        'A firm can solve one problem and still lose the money to someone in another.',
        item('Epic builds a hit, then a store takes 30% of every purchase. Which problem is Epic facing?', ['Protecting value from a vertical competitor', 'Protecting value from a horizontal competitor', 'Creating value'],
          'The store sits in the value chain, so it competes with Epic for the value Epic created.', 'Thinking rivals are only firms that sell the same thing.',
          'Horizontal competitors sell what you sell. Vertical competitors are your suppliers, buyers and channels.',
          'A film studio fights other studios horizontally, and cinemas vertically over the ticket split.')),
      concept('The Lego principle', 'Course intro deck, p. 4', 'The Lego principle: the frameworks of the class are introduced in one setting but work in many others.',
        ex('In this course', 'steps', [tile('PVA', 'Taught on Tesla, used on Nintendo'), tile('Five Forces', 'Taught on cans, used on AAA games'), tile('Value stick', 'Taught on Uber, used on game stores')]),
        "That's why a games company is a fair place to practise a framework built on cars or cans.",
        item('You learned the PVA on Tesla. Can you use it to describe Roblox?', ['Yes: the frameworks carry across settings', 'No: it only works for car makers', 'Only if Roblox makes hardware'],
          'The frameworks are general tools; the setting is just where they were introduced.', 'Thinking a framework belongs to its first example.',
          'Ask what the framework needs as inputs. If the new firm has them, the framework applies.',
          "The PVA needs what, who, where, two whys and how. Roblox has all of them, so the PVA works.")),
    ],
    boss: { name: 'The Spec Race', setup: "You're Nintendo, facing two richer rivals racing on hardware.", rounds: [
      ['Using the Columbus principle, what is your first step?', ['Work out what is driving the spec race and its losses', 'Raise prices', "Copy the leader's chip", 'Wait for rivals to tire'], 'Understand the causes before you try to change the outcome.'],
      ["Later, phones offer casual players free games anywhere. Which problem does that hit most directly?", ["Creating value: phones lower what players will pay for Nintendo's offer", 'Vertical competition with suppliers', 'None of the three', 'Vertical competition with app stores'], 'A strong substitute lowers willingness to pay, which is the create-value problem.'],
    ] },
    explain: { prompt: "A classmate says strategy is just 'make better games than everyone else'. Using Nintendo, explain in your own words why that misses how strategists think.", points: [
      ['Columbus: understand the drivers, then reverse-engineer', 'says to find what drives an outcome and change those drivers', ['driver', 'drives', 'cause', 'reverse', 'factors', 'change the'], 'Strategists start with the Columbus principle: understand what drives an outcome, like the spec race, then reverse-engineer the outcome you want, as Nintendo did by changing the buyer.'],
      ['Three problems: create value, protect it horizontally and vertically', 'names creating value and protecting it from horizontal and vertical competitors', ['create value', 'horizontal', 'vertical', 'protect', 'capture'], "'Better games' only covers creating value; you also have to protect that value from horizontal rivals and from vertical players like app stores."],
      ['Frameworks carry across settings', 'says the same tools apply outside the setting they were taught in', ['framework', 'carry', 'other setting', 'any industry', 'apply'], 'And the frameworks carry across settings, so the same tools apply to games as to cars.'],
    ] },
    can: ['Apply the Columbus principle to reverse-engineer an outcome', 'Name the three strategic problems', 'Use a framework outside the setting it was taught in'],
  },

  6: {
    guide: '04 The value stick through Roblox, Steam & Game Pass',
    title: 'The value stick, through game stores', card: 'The Value Stick', reads: ['Value Stick deck, slides 15-16', 'Value Stick deck, Uber slides'],
    angle: { path: DEMO_INTERESTS[2], level: 'Game stores', entity: 'Steam, Epic and Game Pass',
      why: 'Steam vs the Epic Store is the Uber story in games: a platform in the middle deciding who keeps the value.',
      others: [['Roblox', 'Roblox', 'Used for the boss'], ['Nintendo', 'Nintendo', 'Weaker fit for value capture']],
      facts: [['Steam takes 30% of sales; the Epic Games Store launched leaving developers 88%.', `${EPIC19}, p. 1`], ["Epic's store takes 12%.", `${EPIC22}, p. 3`], ['Games that join Game Pass see about 8.3 times more players; indie launches about 15 times.', `${GP}, p. 3`], ['A Gucci bag sold on Roblox for 475 Robux and resold for 350,000 Robux.', `${RBX}, p. 8`]] },
    hook: ['PC gaming, 2018.', 'Steam takes 30% of every sale. Epic opens a store that leaves developers 88%.', 'Did Epic just create value, or only move it?'],
    concepts: [
      concept('Value created', 'Value Stick deck, slide 16', 'Value created is willingness to pay minus willingness to sell: VC = WTP − WTS.',
        ex('In one game sale', 'compare', [tile("Player's WTP", 'The most they would pay', '60'), tile("Developer's WTS", 'The least they would accept', '20'), tile('Value created', 'WTP − WTS', '40', 'The size of the pie')], true),
        'Only moving WTP up or WTS down makes the pie bigger.',
        item('A player would pay up to 60 for a game. The developer would accept 20 to make it available. How much value is created?', ['40', '60', '80'],
          'Value created is WTP − WTS = 60 − 20 = 40.', 'Using the price paid instead of WTP and WTS.',
          'Value created ignores the price. Take the top of the stick (WTP) minus the bottom (WTS).',
          'A fan would pay 30 for a skin; the artist would make it for 5. The value created is 25, whatever the price.',
          [{ label: 'This sale', segments: [{ label: 'WTS 20', value: 20, kind: 'cost' }, { label: 'Value created 40', value: 40, kind: 'value' }] }])),
      concept('Price divides the pie', 'Value Stick deck, slide 15', "Price and cost don't create value, they divide it: the buyer keeps WTP − price, the firm keeps price − cost, and the supplier keeps cost − WTS.",
        ex('In a game store', 'steps', [tile('Player keeps', 'WTP − price'), tile('Store keeps', 'Price − its payout to the developer'), tile('Developer keeps', 'Payout − WTS')]),
        "A lower store cut moves value to developers; on its own it doesn't add any.",
        item("Epic's store takes 12% instead of Steam's 30%. On its own, what does that change?", ['Who captures the value, not how much is created', 'How much value is created', "Players' willingness to pay"],
          'A cut is a price between store and developer: it moves the split.', 'Confusing a lower price with more value.',
          'Ask whether WTP or WTS moved. If only the price moved, the pie is the same size, just cut differently.',
          'If a ticket app drops its fee from 10 to 5, fans and venues split the same value differently.')),
      concept('Four levers', 'Value Stick deck, Uber slides', 'A firm can raise WTP, lower WTS, raise its price or lower its cost. The first two create value; the last two decide who keeps it.',
        ex('In Xbox Game Pass', 'parts', [tile('Raise WTP', 'A big catalog, first-party games on day one'), tile('Lower WTS', 'Publishers get far more players', '8.3×', 'This example'), tile('Raise price', 'Higher tiers'), tile('Lower cost', 'Rewards that cut churn')]),
        'Only the first two levers make the pie bigger.',
        item('Game Pass brings publishers about 8.3 times more players, so they accept less per player. Which lever is that?', ['Lowering WTS', 'Raising WTP', 'Raising price'],
          "Publishers will take less to be included, which lowers their willingness to sell.", 'Treating every lever as a price change.',
          "Ask whose number moved: the buyer's (WTP), the supplier's (WTS) or the firm's own price or cost.",
          "Uber drivers will work for less per ride when they get steady rides: Uber lowered drivers' WTS.")),
    ],
    boss: { name: 'The Store War', setup: 'You advise Epic as it launches its store against Steam.', rounds: [
      ['Epic leaves developers 88%. When does that create value, not just move it?', ['When developers use the money to make more or better games, raising WTP', 'Always, because developers earn more', 'Never', 'Only if Steam matches it'], 'A new split creates value only if it moves WTP up or WTS down.'],
      ['A virtual Gucci bag on Roblox resold for far more than its first price. What rose?', ["Players' WTP for a status item", 'The cost to make it', "Roblox's WTS"], 'Status raised what players would pay; the cost of the item did not change.'],
    ] },
    explain: { prompt: "Steam's team says: 'Epic's 12% cut is just a price war.' In your own words, explain where value is created and captured in a game store, and what Epic's move really does.", points: [
      ['Value created is WTP − WTS', "defines value created from players' willingness to pay and developers' willingness to sell", ['wtp', 'wts', 'willingness', 'minus', 'value created'], "Value is created as players' willingness to pay minus developers' willingness to sell: WTP minus WTS."],
      ['Price and cost divide the value', 'says the store cut divides value rather than creating it', ['divide', 'split', 'capture', 'shift', 'moves'], "The store's cut is a price, so it doesn't create value, it divides it: Epic's 12% shifts more of the pie to developers."],
      ['Value grows only by raising WTP or lowering WTS', 'says the move creates value only if it raises WTP or lowers WTS', ['better games', 'more or better', 'wtp up', 'lowers wts', 'lower wts', 'lever'], "Epic only creates new value if that pushes WTP up, with developers making more or better games, or lowers WTS."],
    ] },
    can: ['Calculate value created as WTP − WTS', 'Separate value creation from value capture', 'Use the four levers on a platform business'],
  },

  7: {
    guide: '05 Creating value: WTP through games',
    title: 'Creating value: what players will pay for', card: 'The Bliss Frontier', reads: ['Create Value deck, slides 9-15'],
    angle: { path: DEMO_INTERESTS[2], level: 'Roblox', entity: 'Roblox and Nintendo',
      why: "People spend real money on a virtual bag with no gameplay use: the clearest puzzle about willingness to pay.",
      others: [['Fortnite', 'Epic Games', 'Used for need bundling'], ['Nintendo', 'Nintendo', 'Used for product-need fit']],
      facts: [["Roblox's leadership calls it the last bastion of free play for kids.", `${RBX}, p. 4`], ['Smartphones offered free, casual games anywhere, and the DS and Wii lost their appeal.', `${NIN}`], ['A Gucci bag sold on Roblox for 475 Robux (about $6) and resold for 350,000 Robux (about $4,115).', `${RBX}, p. 8`], ['About 10 million people attended the Marshmello concert in Fortnite.', `${EPIC19}, p. 14`], ['Nintendo studied card players in retirement homes when designing the Wii.', `${NIN}, p. 6`]] },
    hook: ['Inside Roblox.', 'A virtual Gucci bag sold for about $6, then resold for about $4,115. It does nothing in any game.', 'What makes players willing to pay for that?'],
    concepts: [
      concept('WTP and added value', 'Create Value deck, slide 9', 'WTP depends on added value: how much better off the buyer is with the product than with the next best alternative.',
        ex("In Nintendo's handhelds", 'compare', [tile('Before smartphones', 'The DS was the easy, casual way to play on the go', '', 'High added value'), tile('After smartphones', 'Free, casual games on a phone became the next best option', 'WTP collapsed')]),
        'When the next best option gets better, WTP falls even if your product has not changed.',
        item("Which best describes a player's WTP for a game?", ['The most they would pay rather than go without, compared with their next best option', 'The price on the store page', 'What the game cost to make'],
          'WTP is set by the buyer, against their alternatives, not by the price tag.', 'Confusing WTP with the price paid.',
          'Ask: what would this player do without it, and how much worse off would they be?',
          "If a player's next best option is a free game they enjoy almost as much, their WTP for yours is low.")),
      concept('Need criticality', 'Create Value deck, slides 10 and 14', 'WTP is higher when a product meets a more critical need, and firms can raise how critical a need feels, for example by bundling it with another need.',
        ex('In games', 'parts', [tile('Vertical bundling', 'Roblox: from a game to where kids socialize'), tile('Horizontal bundling', 'Fortnite: a game and a concert venue', '~10M at one show', 'This example')]),
        'Tie a game to a need people already care about, and WTP rises with it.',
        item('Pokémon GO tied play to exercise and community. That is an example of…', ['Need bundling to raise need criticality', 'Lowering cost', 'Raising WTS'],
          'Linking play to bigger needs makes the product feel more important.', 'Thinking WTP only comes from features.',
          'Ask which bigger need the product is attached to, and whether that makes it feel more essential.',
          'A fitness tracker bundled with a social leaderboard meets the need to belong as well as to exercise.')),
      concept('Product-need fit', 'Create Value deck, slides 10 and 15', "Product-need fit: WTP rises as features bring the product closer to the buyer's ideal on the dimensions that matter (the bliss frontier).",
        ex('In consoles', 'compare', [tile('More graphics', 'A dimension casual players were already happy with'), tile('Easy to start, deeper with skill', "Nintendo's design for casual players", '', 'Closer to their ideal')]),
        "Past the 'good enough' level, more of a feature adds cost but no WTP.",
        item('Casual players were already happy with modest graphics. What does spending more on graphics do for them?', ['Adds cost without adding WTP', 'Raises WTP a lot', 'Lowers WTP'],
          'Once a dimension is good enough for a buyer, more of it adds little value for them.', 'Assuming more of any feature always raises WTP.',
          'For each dimension, find the minimum and the ideal level for this buyer. Spend where the product falls short.',
          "A phone camera that's already sharp enough for a casual user won't raise their WTP with more megapixels.")),
    ],
    boss: { name: 'The Free Play Quest', setup: "You're designing Roblox's next big feature.", rounds: [
      ['Which feature most raises need criticality?', ['Ways to hang out with friends, tying play to socializing', 'Higher-resolution textures', 'A higher price', 'Longer loading screens'], 'Tying play to the need to socialize makes Roblox more essential.'],
      ["Kids say Roblox's graphics are good enough. Where should the budget go?", ['Dimensions where Roblox is still below their ideal, like social features', 'Even better graphics', 'Cut every feature', 'Raise the price'], "Spend where the product is furthest from the buyer's ideal."],
    ] },
    explain: { prompt: 'Your producer asks why players spend real money on a virtual bag with no gameplay use. In your own words, explain what drives willingness to pay, and how you would raise it.', points: [
      ['WTP comes from added value over the next best option', 'compares the product with the next best alternative', ['next best', 'alternative', 'better off', 'added value', 'without'], "A player's WTP comes from added value: how much better off they are with the item than with their next best alternative."],
      ['More critical needs mean higher WTP', 'links WTP to how critical the need is, such as status or socializing', ['need', 'critical', 'bundl', 'social', 'status'], 'The bag meets a social need for status, and Roblox bundles play with hanging out, which makes the need more critical.'],
      ['Improve fit on the dimensions that matter', "says to improve the product where it falls short of the buyer's ideal, not where it is already good enough", ['fit', 'dimension', 'good enough', 'ideal', 'bliss'], 'To raise WTP further, improve product-need fit on the dimensions that matter, like social features, rather than graphics that are already good enough.'],
    ] },
    can: ['Explain WTP as added value over the next best option', 'Raise WTP through need criticality and need bundling', 'Use product-need fit to decide where to invest'],
  },

  8: {
    guide: '06 Complements: gaming is built on them',
    title: 'Complements: gaming is built on them', card: 'The Complement Play', reads: ['Complement Strategy deck, slides 5-14'],
    angle: { path: DEMO_INTERESTS[1], level: 'Call of Duty and Unreal', entity: 'Activision, Sony and Epic',
      why: "Microsoft buying the maker of Call of Duty is the Intel story in reverse: a key complement changing hands.",
      others: [['Nintendo', 'Nintendo', 'Fewer complement facts'], ['Pokémon GO', 'Niantic', 'Used as a side example']],
      facts: [["Sony was Activision's largest customer, about 17% of its revenue in 2020.", `${MSA}, p. 1`], ['Microsoft had about $130 billion in cash.', `${MSA}, p. 2`], ['Unreal Engine is free until a game earns $1 million.', `${EPIC22}, p. 2`], ['Epic charges a 5% royalty on Unreal games after that.', `${EPIC19}, p. 6`]] },
    hook: ['The day the deal is announced.', "Microsoft agrees to buy Activision, maker of Call of Duty. Sony was Activision's largest customer.", 'Why would Sony care who owns a game company?'],
    concepts: [
      concept('Complements', 'Complement Strategy deck, slide 5', 'A complement is a product the buyer uses with yours, outside your value chain, that makes yours more valuable.',
        ex('Around the PlayStation', 'compare', [tile('Call of Duty', 'Players buy it and play it on the console', '', 'A complement'), tile('A console chip', 'Sony builds it into the console', 'An input')]),
        "If the customer bundles it with yours, it's a complement; if you build it in, it's an input.",
        item('Fortnite players buy iPhones partly to play it. To Apple, Fortnite is…', ['A complement', 'A supplier', 'A substitute'],
          "Players use Fortnite with the iPhone, and it makes the iPhone more valuable.", 'Calling anything in the ecosystem a supplier.',
          'Ask who puts the two together. The customer: complement. You: input.',
          "Intel and Microsoft don't buy from each other, but buyers use their products together: complementors.")),
      concept('Power of complements', 'Complement Strategy deck, slide 5', 'A complement holds the most power when it is enabling (needed to use your product), generic and concentrated in few hands.',
        ex('In games', 'parts', [tile('Enabling vs enhancing', 'Games for a console vs a collectible figure'), tile('Generic vs specific', 'Broadband vs a console controller'), tile('Concentrated vs fragmented', "One phone maker's app store vs thousands of streamers")]),
        "That's why an app store holds power over every mobile game: it's enabling, generic and run by one company.",
        item('Which complement has the least power over Nintendo?', ['An Amiibo figure: enhancing and specific to Nintendo', 'Broadband: enabling and generic', "A phone maker's app store for a mobile game"],
          'Enhancing, specific and private complements have little power.', 'Assuming every complement has power.',
          'Score it on three scales: enabling or enhancing, generic or specific, concentrated or fragmented.',
          'A charging network is enabling and concentrated for electric cars, so its owner has real power.')),
      concept('Fixing missing complements', 'Complement Strategy deck, slide 10', 'When a complement is missing because of market failure, such as high fixed costs, a firm can subsidize or share that cost.',
        ex('In game engines', 'steps', [tile('Engines are a big fixed cost', 'For any studio'), tile('Unreal is free', 'Until a game earns $1M', '$1M'), tile('Then a royalty', 'On revenue after that', '5%'), tile('More games get built', 'Which Epic needs')]),
        "Like Intel giving away designs, Epic grows the market its store and royalties depend on.",
        item('Why does Epic make Unreal free until a game earns $1 million?', ['To remove a big fixed cost so more games get made', 'Because engines are cheap to build', 'To stop developers from earning money'],
          'Removing the fixed cost fixes a market failure and grows the supply of games.', 'Seeing a giveaway as lost money only.',
          'Ask why the complement is scarce. If a fixed cost blocks it, subsidizing that cost brings it into being.',
          'Intel developed motherboard and bus technology and gave it away, so cheaper PCs got built.')),
    ],
    boss: { name: 'The Acquisition', setup: "You're on Sony's strategy team the morning the deal is announced.", rounds: [
      ["Sony was Activision's largest customer. What changed for Sony?", ['A key complement is now owned by its rival', 'It lost a supplier of chips', 'Nothing: games are substitutes', 'It gained a complement'], "Call of Duty makes the PlayStation more valuable, and now Xbox's owner controls it."],
      ['Call of Duty had been on every platform. In complement terms, it was…', ['Public: shared across platforms', 'Private: an exclusive', 'Enhancing only', 'Specific to Xbox'], 'A multi-platform game is a public complement.'],
    ] },
    explain: { prompt: "Sony's CEO asks: 'Should we worry, and what can we do about it?' Explain in your own words, using what complements are and where their power comes from.", points: [
      ['A complement makes your product more valuable', 'explains that players use it with the console and it raises the console\'s value', ['complement', 'more valuable', 'with the console', 'use it with', 'together'], 'Call of Duty is a complement: players use it with the PlayStation, so it makes the console more valuable.'],
      ['Power comes from being enabling, generic and concentrated', 'explains the complement\'s power through being enabling, generic or concentrated', ['enabling', 'generic', 'concentrated', 'power', 'must-have'], "Its power comes from being close to enabling for many players and concentrated in one publisher, which is now our rival's."],
      ['Fix missing complements: subsidize, share or own them', 'proposes subsidizing, funding or making its own complements', ['subsid', 'fund', 'exclusive', 'our own', 'fixed cost'], 'We should make sure we are not short of key games: fund or subsidize studios and build our own exclusives, the way Epic removes a fixed cost with a free Unreal.'],
    ] },
    can: ['Tell a complement from an input', 'Judge how much power a complement holds', 'Fix a missing complement caused by market failure'],
  },

  10: {
    guide: '07 Vertical competition: Epic vs Apple',
    title: 'Vertical competition: Epic vs Apple', card: 'Who Misses Me?', reads: ['VertComp deck, slides 1-25'],
    angle: { path: DEMO_INTERESTS[1], level: 'Fortnite', entity: 'Epic Games and Apple',
      why: "Epic's fight with Apple over the 30% cut is vertical competition played out in court.",
      others: [['Call of Duty', 'Activision', 'Used in the complements lesson'], ['Steam', 'Valve', 'Used for the boss']],
      facts: [['Visa and Mastercard process transactions for about 3%.', `${EPIC22}, p. 7`], ["Apple's anti-steering rule stopped apps pointing players to cheaper payment options.", `${EPIC22}, p. 9`], ["The court found Apple's share was over 55% but said success is not illegal.", `${EPIC22}, p. 15`], ['Fortnite earned more than $40 million on iOS in December 2018.', `${EPIC22}, p. 3`]] },
    hook: ['Epic Games, before the lawsuit.', "Card networks process a payment for about 3%. Apple takes 30% of every Fortnite purchase on iPhone, and its rules stop Epic from pointing players anywhere cheaper.", 'Who really holds the power here?'],
    concepts: [
      concept('Added value', 'VertComp deck, slide 1', 'A player\'s added value is the total value with them minus the total value without them, and no one captures more than their added value.',
        ex('Epic and Apple', 'compare', [tile('Apple to a mobile game', 'The only way to reach iPhone players', '', 'High added value'), tile('One game to Apple', 'One app among millions')]),
        "Ask 'who will miss me when I'm gone, and how much?' before any negotiation.",
        item('Why can Apple take 30% when card networks charge about 3%?', ["Apple's added value to iOS games is far higher: it's the only way to reach those players", 'Apple works ten times harder', 'Payments cost Apple more'],
          'The cut tracks added value, not the cost of processing a payment.', 'Thinking prices follow costs.',
          'Remove each player and ask how much value disappears. That is the most it can capture.',
          'A cinema chain with the only screens in town has high added value to a film studio there.')),
      concept('Bargaining power', 'VertComp deck, slides 10 and 21', 'Bargaining power comes from drivers such as relative numbers, switching costs and a credible threat to integrate.',
        ex('Epic vs the stores', 'parts', [tile('Numbers', 'One iOS store, millions of developers'), tile('Switching costs', 'Players locked into iOS'), tile('Integration', 'Epic built its own PC store', '12% cut', 'This example')]),
        'To gain power, change a driver: band together, cut switching costs or credibly do it yourself.',
        item('Epic built its own PC store with a 12% cut. Which driver does that use against Steam?', ['A credible integration threat and a new alternative', 'Higher switching costs for players', 'Fewer developers'],
          'By doing distribution itself, Epic gave developers somewhere else to go.', 'Thinking only size gives bargaining power.',
          "List the drivers, then ask which one a move changes.",
          'A studio that can build its own engine bargains harder with engine makers.')),
      concept('Hold-up', 'VertComp deck, slide 25', 'When one side has made investments specific to a relationship, the other side can hold it up; firms protect themselves by integrating or by not depending on one partner.',
        ex('Epic, Unreal and Apple', 'steps', [tile('Studios build on Unreal', 'A specific investment'), tile("Unreal relies on Apple's tools", 'For iOS games'), tile('Apple threatens Epic\'s accounts', 'During the dispute'), tile('Every Unreal studio is exposed', 'Hold-up')]),
        'The more specific your assets, the weaker you are when the other side threatens to walk.',
        item("Why was Apple's threat to Epic's developer accounts so dangerous?", ["Studios had invested in an engine that relied on Apple's tools: a specific asset open to hold-up", 'Unreal is cheap to replace', 'Apple owns Unreal'],
          'Specific investments lose value outside the relationship, which gives the other side leverage.', 'Ignoring sunk, relationship-specific investments.',
          'Ask what each side loses if the relationship ends. The side with more specific assets can be held up.',
          'A supplier that builds a plant next to one buyer can be squeezed by that buyer.')),
    ],
    boss: { name: 'The App Store Showdown', setup: "You're Epic's strategy lead in the fight with Apple.", rounds: [
      ["The court found Apple had over 55% share and still said success is not illegal. Where does Apple's bargaining power come from?", ['Its added value to developers, not its share alone', 'Its market share alone', 'Its legal team', 'Its prices'], 'Power follows added value: how much developers would lose without Apple.'],
      ["Which move improves Epic's bargaining position most?", ['Make players and developers less dependent on any one store', 'Build more games only for iOS', "Raise Fortnite's price", "Accept all of Apple's terms"], 'Cutting dependence raises your alternatives and lowers hold-up risk.'],
    ] },
    explain: { prompt: "Tim Sweeney asks you for a briefing: 'Why can Apple take 30%, and how do we change that?' Answer in your own words.", points: [
      ['Capture is limited by added value', "explains Apple's cut through its added value to developers", ['added value', 'miss', 'without', 'only way', 'reach'], "Apple's cut reflects its added value: it's the only way to reach iOS players, so games would miss Apple far more than Apple would miss any one game."],
      ['Shift the drivers of bargaining power', 'proposes changing numbers, switching costs or integration', ['bargaining', 'numbers', 'switching', 'integrat', 'own store', 'alternative'], 'To change that, we shift the bargaining drivers: build our own store as an alternative, lower switching costs and band developers together.'],
      ['Specific investments invite hold-up', 'warns that relationship-specific investments leave Epic open to hold-up', ['hold', 'specific', 'depend', 'lock', 'invest'], "And we should limit how much depends on Apple, because specific investments like Unreal's reliance on Apple's tools leave us open to hold-up."],
    ] },
    can: ['Use added value to predict who captures value', 'Change the drivers of bargaining power', 'Spot hold-up risk from specific investments'],
  },

  11: {
    guide: '08 Horizontal competition (Pathways 1 and 2)',
    title: 'Horizontal competition: the console war', card: 'The Efficiency Frontier', reads: ['ManageHC deck, slides 3-14'],
    angle: { path: DEMO_INTERESTS[0], level: 'Consoles', entity: 'Nintendo, Sony and Microsoft',
      why: 'Sony and Nintendo both win, with different buyers: the efficiency frontier in one picture.',
      others: [['Call of Duty', 'Activision', 'Used for consolidation'], ['GTA', 'Take-Two', 'Saved for scale']],
      facts: [['The Wii U sold 13.5 million units.', `${NIN}, p. 10`], ['Analysts concluded that Nintendo was mostly competing against itself.', `${NIN}, p. 15`], ['Rivals will not want to launch near GTA VI, which will suck up a lot of the air in the market.', `${TT}, p. 12`], ['Microsoft had about $130 billion in cash when it bid for Activision.', `${MSA}, p. 2`], ['GTA V sold about 215 million copies.', `${TT}, p. 5`]] },
    hook: ['The console war.', "PlayStation keeps winning core gamers. Nintendo's Switch wins casual players and families.", 'Can two rivals both have a competitive advantage?'],
    concepts: [
      concept('Pathway 1: avoid rivalry', 'ManageHC deck, slide 3', 'Pathway 1 reduces rivalry by acting on its causes: consolidate the industry, or compete on attributes that are hard to measure.',
        ex('In games', 'parts', [tile('Consolidate', 'Microsoft–Activision, Take-Two–Zynga'), tile('Leave the commodity fight', "Nintendo's casual-player consoles"), tile('Pick your timing', "Rivals avoid launching near GTA VI")]),
        'If the industry structure causes the fight, change the structure.',
        item('Microsoft buying Activision reduces the number of big publishers. Which pathway is that?', ['Pathway 1: reduce rivalry by consolidating', 'Pathway 2: build a cost advantage', 'Neither'],
          'Fewer, bigger firms is one way to act on the cause of rivalry.', 'Thinking every deal is about cost advantage.',
          'Pathway 1 changes the industry. Pathway 2 changes your position within it.',
          'Hospital mergers cut the number of rivals in a region: Pathway 1.')),
      concept('The efficiency frontier', 'ManageHC deck, slide 12', 'Competitive advantage means creating a bigger gap between WTP and cost than rivals for some set of buyers: sitting on the efficiency frontier.',
        ex('In two Nintendo consoles', 'compare', [tile('Wii', 'Most value for its cost, for casual players', '', 'On the frontier'), tile('Wii U', 'Cost more, delivered no more value', 'Inside it')]),
        'More than one firm can be on the frontier at once if they serve different buyers.',
        item('Sony serves core gamers and Nintendo casual players, and each delivers the most value for its cost to its buyers. Who has the advantage?', ['Both, for different buyers', 'Only Sony', 'Only Nintendo'],
          'Advantage is defined for a set of buyers, so two firms can both be on the frontier.', 'Thinking only one firm can win a market.',
          'Plot each firm by cost and WTP for its buyers. Everyone on the outer edge has an advantage.',
          'A luxury car maker and a budget car maker can both be on the frontier, serving different buyers.')),
      concept('Pathway 2: five drivers', 'ManageHC deck, slide 6', 'Pathway 2 builds advantage through five drivers: economies of scale, economies of scope, accumulated investment, preemptive investment and X-efficiency.',
        ex('In games', 'parts', [tile('Scale', 'GTA V: 215M copies'), tile('Scope', 'One data center for cloud and game streaming', '', 'This example'), tile('Accumulated investment', "Niantic's tech from Ingress"), tile('Preemption', 'Owning Mario and Pokémon'), tile('X-efficiency', 'Running studios better')]),
        "These are the levers a firm controls even when its industry is tough.",
        item("Microsoft's data centers run both business cloud services and game streaming. Which driver is that?", ['Economies of scope', 'Economies of scale', 'X-efficiency'],
          'Two different products sharing one asset is scope; scale is more of the same product.', 'Calling any big shared asset scale.',
          'Scale: TC(2x) < 2·TC(x). Scope: TC(X and Y) < TC(X) + TC(Y).',
          'One factory making both trucks and buses at lower total cost: scope.')),
    ],
    boss: { name: 'The Console War', setup: "You're Nintendo's strategy lead after the Wii U.", rounds: [
      ['The Wii U cost more than the Wii without delivering more value. Where does it sit?', ['Inside the efficiency frontier: no advantage', 'On the frontier', 'Beyond the frontier', 'It depends only on price'], 'More cost for the same value moves a product inside the frontier.'],
      ['Which move put Nintendo back on the frontier?', ['The Switch: more value for casual players at a cost Nintendo could support', 'A bigger Wii U tablet', 'Matching PlayStation graphics', 'Cutting the game library'], 'It raised WTP for its chosen buyers without matching rivals on cost.'],
    ] },
    explain: { prompt: "A journalist asks: 'Sony and Nintendo can't both be winning, right?' Explain in your own words how firms deal with rivals, and how both can hold an advantage.", points: [
      ['Pathway 1 avoids rivalry', 'mentions reducing rivalry by consolidating or leaving the commodity fight', ['avoid', 'consolidat', 'acqui', 'pathway 1', 'blue ocean', 'reduce rivalry'], "Firms can avoid rivalry, Pathway 1, by consolidating, like Microsoft acquiring Activision, or by leaving the commodity fight, like Nintendo's blue ocean."],
      ['Both can sit on the efficiency frontier', 'explains advantage as a bigger WTP − cost gap for some buyers, so two firms can both have one', ['frontier', 'wtp', 'different buyers', 'both', 'gap'], 'Or they build an advantage: a bigger gap between WTP and cost than rivals for some buyers. Sony and Nintendo can both be on the frontier because they serve different buyers.'],
      ['Advantage comes from the five drivers', 'names drivers like scale, scope, accumulated investment, preemption or X-efficiency', ['scale', 'scope', 'preempt', 'accumulated', 'efficien'], 'That advantage comes from drivers like scale, scope, accumulated investment, preemption and X-efficiency.'],
    ] },
    can: ['Use Pathway 1 to reduce rivalry', 'Explain competitive advantage with the efficiency frontier', 'Name the five drivers of competitive advantage'],
  },

  12: {
    guide: '08 Horizontal competition (scale, MES, scale vs experience)',
    title: 'Economies of scale, through GTA', card: 'Minimum Efficient Scale', reads: ['ManageHC deck, slides 19-25'],
    angle: { path: DEMO_INTERESTS[1], level: 'Grand Theft Auto', entity: 'Take-Two and Rockstar',
      why: 'A game that costs hundreds of millions and still prints money is the Coors scale story in games.',
      others: [['Fortnite', 'Epic Games', 'Free-to-play muddies per-copy costs'], ['Call of Duty', 'Activision', 'Used for X-efficiency']],
      facts: [['GTA V sold about 215 million copies.', `${TT}, p. 5`], ['Budgets above $250 million are now common for big games.', `${TT}, p. 3`], ['Analysts see a widening gap between the haves and the have-nots among publishers.', `${TT}, p. 3`], ["Zynga's Gibeau: a team moving to a new genre might as well light its money on fire for a cycle or two.", `${TT}, p. 10`], ["Take-Two's CEO describes the goal as more hits and fewer flops.", `${TT}, p. 4`], ["Take-Two's CEO said the math might support a $150 price for GTA VI, but players would revolt.", `${TT}, p. 11`]] },
    hook: ['Rockstar Games.', 'GTA V has sold about 215 million copies. Budgets above $250 million are now common for big games.', 'How can something that expensive be one of the most profitable products ever made?'],
    concepts: [
      concept('Economies of scale', 'ManageHC deck, slide 20', 'Economies of scale: unit costs fall as volume grows, TC(2x) < 2·TC(x), often because fixed costs are spread over more units.',
        ex('In a big game', 'compare', [tile('$300M budget, 5M copies', 'Development cost per copy', '$60'), tile('$300M budget, 100M copies', 'Development cost per copy', '$3', 'Lower unit cost')], true),
        'In big games almost all the cost is fixed, so volume decides who makes money.',
        item("A $200M game sells 10M copies. Ignoring other costs, what is the development cost per copy?", ['$20', '$2', '$200'],
          '$200M ÷ 10M copies = $20 a copy.', 'Forgetting to divide the fixed cost by volume.',
          'Fixed cost per unit = fixed cost ÷ units. More units, smaller share each.',
          'A $50M stadium used for 100 events costs $500K per event; for 1,000 events, $50K.',
          [{ label: '10M copies', segments: [{ label: '$20 each', value: 20, kind: 'cost' }] }, { label: '100M copies', segments: [{ label: '$2', value: 2, kind: 'cost' }, { label: '', value: 18, kind: 'neutral' }] }])),
      concept('Minimum efficient scale', 'ManageHC deck, slide 19', 'Minimum efficient scale (MES) is the volume where unit costs stop falling much; market size divided by MES suggests how many firms an industry can support.',
        ex('In AAA publishing', 'steps', [tile('Budgets rise', 'Each big game costs more'), tile('MES rises', 'More copies needed to break even'), tile('Fewer publishers fit', 'A widening gap between haves and have-nots')]),
        'Rising AAA budgets predict consolidation, while cheap mobile games can support thousands of studios.',
        item('If AAA budgets keep rising, what does MES logic predict?', ['Fewer AAA publishers', 'More AAA publishers', 'No change'],
          'Higher MES means the market fits fewer efficient-size firms.', 'Thinking bigger budgets bring in more firms.',
          'Number of firms ≈ market size ÷ MES. If MES rises and the market does not, the number falls.',
          'If a brewery must sell 10M barrels to be efficient and the market is 50M, about five breweries fit.')),
      concept('Scale vs experience', 'ManageHC deck, slide 25', 'Scale is a per-period advantage any entrant at the right size can match; experience is cumulative and, if it stays inside the firm, gives an edge even over an entrant at the same scale.',
        ex('Zynga vs a rich newcomer', 'compare', [tile('Scale', 'A newcomer matches it by spending the same budget'), tile('Experience', "Years of tested playbooks: a team new to a genre 'might as well light your money on fire'", '', 'Harder to match')]),
        "That's why money alone rarely beats a studio that has been learning for years.",
        item("A rich newcomer matches Zynga's mobile marketing budget. Which advantage can it NOT match right away?", ["Zynga's accumulated experience", "Zynga's scale", 'Neither'],
          'Scale can be bought in one period; experience builds up over many.', 'Treating scale and experience as the same thing.',
          'Ask whether the edge comes from size this year (scale) or from everything learned so far (experience).',
          'A new airline can buy as many planes as a rival, but not its decades of route and crew know-how.')),
    ],
    boss: { name: 'The Billion-Dollar Bet', setup: "You're on Take-Two's planning team for the next GTA.", rounds: [
      ["Most of a big game's cost is fixed. What makes it profitable?", ['Selling enough copies to spread the fixed cost', 'Raising the price to $150', 'Cutting the marketing', 'Making it shorter'], 'Volume spreads the fixed cost until each copy costs little.'],
      ["Take-Two's CEO said the math might support $150, but players would revolt. Why keep the price lower?", ['Players anchor on a usual price, and volume spreads the fixed cost', 'The game is cheap to make', 'Rivals set the price', 'Platforms forbid it'], 'With high fixed costs, more copies at a familiar price beats fewer at a high one.'],
    ] },
    explain: { prompt: "A new investor asks: 'Why do only a few publishers make games like GTA, and why can't a rich newcomer just do the same?' Explain in your own words.", points: [
      ['Fixed costs spread over volume', 'explains that spreading a big fixed cost over many copies lowers the cost per copy', ['fixed', 'spread', 'per copy', 'volume', 'scale'], "Big games are almost all fixed cost, so economies of scale come from spreading that cost over huge volume: GTA V's 215 million copies make the cost per copy small."],
      ['Rising MES means fewer firms fit', 'links rising minimum efficient scale to fewer publishers', ['mes', 'minimum efficient', 'few', 'number of firms', 'consolidat'], 'As budgets rise, minimum efficient scale rises too, so the market supports only a few publishers.'],
      ['Experience is cumulative and harder to copy than scale', 'says scale can be bought but experience builds over time', ['experience', 'cumulative', 'learning', 'years', 'know-how'], "A rich newcomer can match the scale with money, but not the experience: like Zynga's playbooks, that's cumulative learning built over years."],
    ] },
    can: ['Explain economies of scale through fixed-cost spreading', 'Use MES to predict how many firms an industry supports', 'Tell scale advantages from experience advantages'],
  },

  13: {
    guide: '08 Horizontal competition (preemption, X-efficiency, scope)',
    title: 'Competitive advantage beyond size', card: 'The Launch Window', reads: ['ManageHC deck, slides 6 and 32', 'Syllabus: Airborne Express'],
    angle: { path: DEMO_INTERESTS[1], level: 'GTA VI', entity: 'Take-Two, Activision and Microsoft',
      why: "Like Airborne Express against bigger rivals, game publishers win on more than size: timing, organization and shared assets.",
      others: [['Nintendo', 'Nintendo', 'Covered in earlier sessions'], ['Roblox', 'Roblox', 'Fewer advantage facts in the case']],
      facts: [['Rivals will not want to launch near GTA VI, which will suck up a lot of the air in the market.', `${TT}, p. 12`], ['Kotick organized Call of Duty so three games were in development at a time, bringing a new release every year.', `${MSA}, p. 5`], ['GTA V sold about 215 million copies.', `${TT}, p. 5`], ['Epic charges a 5% royalty on Unreal games, which are used well beyond games.', `${EPIC19}, p. 6`]] },
    hook: ['Take-Two, before GTA VI.', "Take-Two's team says rivals won't want to launch anywhere near GTA VI: it 'will suck up a lot of the air in the market'.", "Why does one firm's spending change everyone else's plans?"],
    concepts: [
      concept('Preemptive investment', 'ManageHC deck, slide 32', "Preemptive investment: moving early to block a key resource, or sinking a large cost that changes rivals' incentives to enter.",
        ex('In GTA VI', 'steps', [tile('Sink a huge, game-specific budget', 'It cannot be redeployed'), tile('The launch becomes certain', 'No turning back'), tile('Rivals avoid that window', "'GTA VI will suck up a lot of the air'")]),
        'The threat works only if the assets are specialized: money that could be spent elsewhere scares no one.',
        item('Why does a sunk, game-specific budget scare rivals more than cash in the bank?', ["It can't be redeployed, so the launch is certain", 'Cash is worth less', "Rivals can't see cash"],
          'A sunk, specialized investment is a credible commitment.', 'Thinking any big number deters rivals.',
          'Ask whether the firm could back out. If it can, the threat is not credible.',
          'A chip maker that has already built a specialized plant will produce, so rivals hold off on building one.')),
      concept('X-efficiency', 'ManageHC deck, slide 6', 'X-efficiency: running the same activities better than rivals, an advantage that comes from organization rather than size.',
        ex('In Call of Duty', 'single', [tile('Three games in development at a time', 'So a new Call of Duty ships every year')]),
        'How a firm is organized can be as hard to copy as its size.',
        item('Activision kept three Call of Duty games in development at a time so one ships every year. Which source of advantage is that?', ['X-efficiency', 'Economies of scale', 'Preemption'],
          'It is about running the work better, not doing more of it.', 'Calling every advantage scale.',
          'Ask whether the edge comes from size, sharing, timing or simply doing the same work better.',
          'An airline that turns planes around faster at the gate gets more flights from the same fleet.')),
      concept('Economies of scope', 'ManageHC deck, slide 6', 'Economies of scope: producing two products together costs less than producing them apart, TC(X and Y) < TC(X) + TC(Y).',
        ex('Scope vs scale', 'compare', [tile('Cloud services + game streaming', 'Share one set of data centers', '', 'Scope'), tile('GTA V selling more copies', 'More of the same product', 'Scale')]),
        'Scope is different products sharing an asset; scale is more of the same product.',
        item('Unreal Engine is used for games, film and cars. What does that give Epic?', ['Economies of scope', 'Economies of scale only', 'Preemption'],
          'One engine serving several different products is scope.', 'Mixing up scope with scale.',
          'Different products sharing one asset: scope. More units of one product: scale.',
          'A delivery network that carries both letters and parcels shares trucks and routes: scope.')),
    ],
    boss: { name: 'The Launch Window', setup: 'You run a rival publisher. GTA VI lands next fall.', rounds: [
      ['GTA VI has a sunk, game-specific budget behind it. Your best move?', ['Shift your launch away from that window', 'Launch the same week', 'Cut your budget to zero', 'Ignore it'], 'A credible, sunk commitment makes it rational to avoid the head-on clash.'],
      ['Microsoft runs business cloud and game streaming on the same data centers. Its advantage there is…', ['Scope', 'Scale', 'X-efficiency', 'Experience'], 'Two different products share one asset.'],
    ] },
    explain: { prompt: "Your board asks: 'We're not the biggest publisher. Where could our competitive advantage come from?' Explain in your own words, with examples.", points: [
      ['Preemption: commit early with specialized investment', 'explains preemption as moving early or sinking a specific cost that deters rivals', ['preempt', 'sunk', 'move early', 'commit', 'block'], 'Preemption: move early or sink a specific investment that commits us, so rivals avoid our space.'],
      ['X-efficiency: run the same activities better', 'describes doing the same work better than rivals', ['x-efficien', 'better than', 'organiz', 'run our'], 'X-efficiency: run our studios better than rivals, like Activision keeping three Call of Duty games in development so one ships every year.'],
      ['Scope: share assets across different products', 'explains sharing an asset across different products', ['scope', 'share', 'different products', 'data center'], 'And economies of scope: share assets across different products, like Microsoft running cloud and game streaming on the same data centers.'],
    ] },
    can: ['Explain how a credible preemptive investment deters rivals', 'Recognize X-efficiency as a source of advantage', 'Tell economies of scope from economies of scale'],
  },
};

const BUILT = Object.fromEntries(Object.entries(SPECS).map(([n, s]) => [n, build(+n, s)]));
export const premade = (sessionNo) => BUILT[String(sessionNo)] || null;
export const premadeSessions = () => Object.keys(BUILT).map(Number);

// Review lessons: retrieval practice across the sessions covered (all of them if none are given),
// one concept from each of up to three sessions, mixed, with no new material.
export function reviewLesson(sessionNos, title = 'Review') {
  const nos = (sessionNos?.length ? sessionNos : premadeSessions()).map(Number).filter((n) => BUILT[n]);
  if (!nos.length) return null;
  const pickN = Math.min(3, nos.length);
  const chosen = Array.from({ length: pickN }, (_, i) => BUILT[nos[Math.round((i * (nos.length - 1)) / Math.max(1, pickN - 1))]]);
  const picks = [0, 1, 2].map((i) => ({ src: chosen[i % chosen.length], ci: i }));
  const concepts = picks.map(({ src, ci }, i) => ({ ...structuredClone(src.lesson.concepts[ci]), id: `c${i + 1}` }));
  const points = picks.map(({ src, ci }, i) => ({ ...structuredClone(src.lesson.boss.explain_round.points[ci]), id: `k${i + 1}`, concept: `c${i + 1}` }));
  const rounds = chosen.slice(0, 2).map((src, i) => structuredClone(src.lesson.boss.rounds[i]));
  if (rounds.length < 2) rounds.push(structuredClone(chosen[0].lesson.boss.rounds[1]));
  const sessions = [...new Set(chosen.map((c) => c.session))].sort((a, b) => a - b);
  const lesson = {
    title, lens_tag: 'Business of gaming · the business', illustrative_note: '',
    hook: { setting: `Review of sessions ${sessions.join(', ')}.`, text: 'Three ideas from different classes, mixed together, set in the games you already know.', question: 'Can you still use them without your notes?' },
    concepts,
    boss: { name: 'Exam Mode', setup: 'Questions from different sessions, mixed the way the exam will ask them.', rounds,
      explain_round: { prompt: 'Exam practice: a classmate missed these sessions. Using the gaming examples, explain in your own words the key idea from each, and how it would change a company\'s decisions.', points, model_answer: points.map((p) => p.say).join(' ') } },
    reward: { card_name: 'Exam Ready', you_can_now: picks.map(({ src, ci }) => src.lecture.objectives[ci].text) },
  };
  const lecture = {
    covers_topic: true, coverage_note: '', enough: true, syllabus_only: false,
    objectives: concepts.map((c, i) => ({ id: c.id, name: c.name, text: lesson.reward.you_can_now[i], page: c.source_page })),
    locked_facts: concepts.map((c, i) => ({ id: `f${i + 1}`, concept: c.id, text: c.teach.definition, page: c.source_page, quote: c.original_text })),
  };
  const facts = chosen.flatMap((c) => c.angle.fact_sheet.slice(0, 2)).map((f, i) => ({ ...f, id: `w${i + 1}` }));
  const angle = { interest_path: ['Gaming'], level: 'Business of gaming', entity: [...new Set(chosen.map((c) => c.angle.entity))].join('; '), lens: 'the business', hook_entity: 'Gaming',
    why: 'A review reuses the gaming examples from each session, so you practise recall in a world you already know.', fallback_used: 1, candidates: [], fact_sheet: facts, avoid: [] };
  return { session: 0, reads: chosen.map((c) => `the locked facts from your session ${c.session} lesson (${c.reads[0]})`), lecture, angle, lesson };
}
