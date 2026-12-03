// Demo mode: canned agent output so the demo runs with no key or network (stage backup).
// The pre-built lesson is TECHIE 5310 Strategy (1) through Destiny 2 · the business.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const TREE = {
  gaming: { label: 'Which platform?', options: ['Console', 'PC', 'Mobile', 'Tabletop'] },
  pc: { label: 'Which genre?', options: ['Shooters', 'Strategy', 'RPG', 'Sim and building'] },
  console: { label: 'Which genre?', options: ['Shooters', 'Sports', 'Action-adventure', 'Racing'] },
  shooters: { label: 'What kind?', options: ['Looter shooters', 'Battle royale', 'Tactical'] },
  'looter shooters': { label: 'Any favorite?', options: ['Destiny 2', 'Warframe', 'Borderlands'] },
  basketball: { label: 'Which level?', options: ['NBA', 'WNBA', 'College', 'Playing it'] },
  sports: { label: 'Which sport?', options: ['Basketball', 'Soccer', 'Tennis', 'F1'] },
  nba: { label: 'Any team?', options: ['Knicks', 'Celtics', 'Warriors', 'Lakers'] },
  cooking: { label: 'What kind?', options: ['Baking', 'Street food', 'Restaurants', 'Food science'] },
  music: { label: 'Which side?', options: ['Hip-hop', 'K-pop', 'Producing', 'Live shows'] },
};
const PARENTS = { 'destiny 2': ['Gaming', 'PC', 'Shooters', 'Looter shooters'], nba: ['Sports', 'Basketball'], knicks: ['Sports', 'Basketball', 'NBA'] };

export async function suggest(path) {
  await wait(350);
  const last = (path[path.length - 1] || '').toLowerCase();
  if (path.length === 1 && PARENTS[last]) return { parents: PARENTS[last], label: 'Anything more specific?', options: [], is_leaf: true };
  const t = TREE[last];
  if (!t) return { parents: [], label: 'Anything more specific?', options: [], is_leaf: true };
  return { parents: [], ...t, is_leaf: false };
}

const LECTURE = {
  covers_topic: true, coverage_note: '', enough: true, syllabus_only: false,
  objectives: [
    { id: 'c1', name: 'Value created', text: 'Define value created as willingness to pay minus cost', page: 'p. 3' },
    { id: 'c2', name: 'Advantage', text: 'Explain competitive advantage as creating more value than rivals', page: 'p. 4' },
    { id: 'c3', name: 'Two routes', text: 'Compare raising willingness to pay with lowering cost', page: 'p. 6' },
  ],
  locked_facts: [
    { id: 'f1', concept: 'c1', text: 'Value created = willingness to pay − cost', page: 'p. 3', quote: '[Demo mode: sample passage. Upload your reading to see the real source text.]' },
    { id: 'f2', concept: 'c2', text: 'A firm has a competitive advantage when it creates more value than its rivals', page: 'p. 4', quote: '[Demo mode: sample passage.]' },
    { id: 'f3', concept: 'c3', text: 'Value can be raised by increasing willingness to pay or by lowering cost', page: 'p. 6', quote: '[Demo mode: sample passage.]' },
  ],
};

export async function readLecture() { await wait(1200); return structuredClone(LECTURE); }

const DESTINY = {
  interest_path: ['Gaming', 'PC', 'Shooters', 'Looter shooters', 'Destiny 2'],
  level: 'Destiny 2', entity: 'Bungie', lens: 'the business', hook_entity: 'Destiny 2',
  why: "Bungie's expansion model is a real business decision that maps straight onto value creation.",
  fallback_used: 1,
  candidates: [
    { level: 'Destiny 2', entity: 'Bungie', lens: 'the business', fit: 5, grounding: 4, specificity: 5, variety: 5, kept: true, note: 'Expansions vs free-to-play is a direct fit' },
    { level: 'Looter shooters', entity: 'Digital Extremes', lens: 'the business', fit: 4, grounding: 4, specificity: 4, variety: 5, kept: false, note: 'Good rival for the hook' },
    { level: 'Destiny 2', entity: 'Bungie', lens: 'inside it', fit: 2, grounding: 2, specificity: 5, variety: 5, kept: false, note: 'In-game vendors have no costs, so this would not be true' },
  ],
  fact_sheet: [
    { id: 'w1', entity: 'Bungie', lens: 'the business', text: 'Destiny 2 sells paid expansions alongside a free-to-play base game.', source_url: '', source_title: 'Demo mode: verify with a teammate', source_date: '', quote: '' },
    { id: 'w2', entity: 'Digital Extremes', lens: 'the business', text: 'Warframe is free to play and earns money from optional purchases.', source_url: '', source_title: 'Demo mode: verify with a teammate', source_date: '', quote: '' },
  ],
  avoid: ['Destiny 2 vendors having a cost of goods or stock levels', "Any real Bungie revenue or budget figures"],
};

const NBA = {
  interest_path: ['Sports', 'Basketball', 'NBA'], level: 'NBA', entity: 'an NBA front office', lens: 'the business', hook_entity: 'NBA',
  why: 'Ticket pricing is a real, public decision teams make every season.', fallback_used: 3, candidates: [],
  fact_sheet: [{ id: 'n1', entity: 'NBA teams', lens: 'the business', text: 'Teams set their own ticket prices, which vary by seat and opponent.', source_url: '', source_title: 'Demo mode: verify with a teammate', source_date: '', quote: '' }],
  avoid: ['Specific contract or revenue figures without a source'],
};

export async function chooseAngle(force) {
  await wait(1800);
  if (force && /nba|basketball|sport/i.test(force.join(' '))) return structuredClone(NBA);
  return structuredClone(DESTINY);
}

const LESSON = {
  title: 'Strategy (1)', lens_tag: 'Destiny 2 · the business', illustrative_note: "Illustrative numbers, not Bungie's real figures.",
  hook: { setting: "You're in Bungie's strategy meeting.", text: 'Destiny 2 sells paid expansions. Warframe is free to play. Two opposite business models, both still running years later.', question: 'How can both be winning?' },
  concepts: [
    { id: 'c1', name: 'Value created', source_page: 'p. 3', original_text: LECTURE.locked_facts[0].quote,
      teach: { heading: 'Value created = what players would pay − what it costs the studio', body: 'Same cost to build, but players value the raid version more, so it creates twice the value. That gap is what a studio can turn into price or profit.',
        example: [{ label: 'Expansion with a new raid', detail: 'Would pay 50 · costs 20', value: '30', best: true }, { label: 'Story-only expansion', detail: 'Would pay 35 · costs 20', value: '15', best: false }] },
      practice: [{ prompt: 'Bungie can fund one project next season. A new raid: players would pay 10 more, it costs 4 to build. A server upgrade: players notice nothing, it saves 3 in running costs. Which creates more value per player?',
        options: ['The new raid', 'The server upgrade, since cutting costs is always safer', 'They create the same value'], answer: 0, why_right: 'The raid adds 10 − 4 = 6 in value; the upgrade adds 3.',
        misconception: 'Treating cost cuts as the only way to add value.',
        reframe: { title: 'Try it from another angle', explain: 'Cutting cost adds value, but so does raising what players would pay. Count both.', bars: [
          { label: 'New raid', segments: [{ label: 'cost 4', value: 4, kind: 'cost' }, { label: '+6 value', value: 6, kind: 'value' }] },
          { label: 'Server upgrade', segments: [{ label: '+3 value', value: 3, kind: 'value' }, { label: '', value: 7, kind: 'neutral' }] }] },
        worked_example: 'A new mode players would pay 8 more for, costing 5 to build, adds 8 − 5 = 3 in value: the same as a 3 cost saving.' }] },
    { id: 'c2', name: 'Advantage', source_page: 'p. 4', original_text: LECTURE.locked_facts[1].quote,
      teach: { heading: 'Competitive advantage = creating more value than your rivals', body: 'It is not about the highest price or the lowest cost alone. The studio with the wider gap can outspend or undercut the other.',
        example: [{ label: 'Studio A', detail: 'Would pay 50 · costs 20', value: '30', best: true }, { label: 'Studio B', detail: 'Would pay 45 · costs 30', value: '15', best: false }] },
      practice: [{ prompt: 'Studio B charges more than Studio A for its expansion. Does that mean Studio B has the advantage?', options: ['Yes, a higher price means an advantage', 'Not necessarily: compare the value each creates', 'Yes, if it sells more copies'], answer: 1, why_right: 'Advantage comes from the size of the value gap, not price alone.',
        misconception: 'Price equals advantage.', reframe: { title: 'Try it from another angle', explain: 'Price is only how a studio captures value. The gap between what players would pay and the cost is what decides who is ahead.', bars: [] },
        worked_example: 'If B charges 45 but costs 40, its gap is 5. A charges 40 with costs of 20: gap 20. A is ahead.' }] },
    { id: 'c3', name: 'Two routes', source_page: 'p. 6', original_text: LECTURE.locked_facts[2].quote,
      teach: { heading: 'Two routes to a bigger gap: raise what players would pay, or lower your cost', body: 'Warframe and Destiny 2 can both win because there is more than one way to widen the gap.',
        example: [{ label: 'Raise willingness to pay', detail: 'Better raids, story, polish', value: '↑', best: true }, { label: 'Lower cost', detail: 'Reuse tools and engines', value: '↓', best: true }] },
      practice: [{ prompt: 'A studio reuses its engine for a new expansion, cutting build cost from 20 to 12. Which route is that?', options: ['Raising willingness to pay', 'Lowering cost', 'Neither'], answer: 1, why_right: 'Reusing the engine lowers cost; what players would pay is unchanged.',
        misconception: 'Any improvement must raise willingness to pay.', reframe: { title: 'Try it from another angle', explain: 'Ask which side of the gap moved: the top (what players would pay) or the bottom (cost).', bars: [] },
        worked_example: 'Adding a new raid moves the top. Cheaper servers move the bottom.' }] },
  ],
  boss: { name: 'The Rival Launch', setup: 'A rival studio launches a free-to-play looter shooter.', rounds: [
    { prompt: 'Players now value your next expansion at 40 instead of 50. It still costs 25 to build. What is your value gap now?', options: ['25', '15', '40', '65'], answer: 1, explain: '40 − 25 = 15.' },
    { prompt: 'Which move gets your gap back to 25?', options: ['Add a raid players value at 10 more', 'Reuse existing tools so it costs 15', 'Either one works', 'Price it below what it costs to build'], answer: 2, explain: 'Both widen the gap by 10: one raises willingness to pay, the other lowers cost.' },
  ] },
  reward: { card_name: 'The Value Gap', you_can_now: ['Define value created as willingness to pay minus cost', 'Explain competitive advantage as creating more value than rivals', 'Compare raising willingness to pay with lowering cost'] },
};

export async function lesson() { await wait(1500); return structuredClone(LESSON); }

export function swapCard(path) {
  if (/nba|basketball|sport/i.test(path.join(' '))) {
    return { lens_tag: 'NBA · the business', heading: 'Value created = what fans would pay − what it costs the team', body: 'A contender and a rebuilding team pay the same to host a game, but fans value the contender more.',
      example: [{ label: 'Contender, courtside', detail: 'Would pay 120 · costs 40', value: '80', best: true }, { label: 'Rebuilding team', detail: 'Would pay 70 · costs 40', value: '30', best: false }], illustrative_note: 'Illustrative numbers.' };
  }
  return { lens_tag: 'Looter shooters · the business', heading: 'Value created = what players would pay − what it costs the studio', body: LESSON.concepts[0].teach.body, example: LESSON.concepts[0].teach.example, illustrative_note: 'Illustrative numbers.' };
}
