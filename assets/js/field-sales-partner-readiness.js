// Field sales partner readiness scorecard. Runs in the browser: the answers chosen are not stored or sent anywhere,
// and there is no form to submit. The page prints a worked example as plain HTML, so it reads the same without this
// script; the script only recomputes the summary as the answers change.
//
// Scoring, as the page states it:
//   each of 8 questions scores 0, 1, 2 or 3
//   total = sum of the 8 scores (0 to 24)
//   0-9   Prepare first
//   10-17 Close the remaining gaps
//   18-24 Ready to launch

export const QUESTIONS = [
  {
    id: 'footprint',
    label: 'Active or upcoming serviceable footprint',
    prompt: 'How ready is the list of addresses that can get service?',
    gap: 'Lock the serviceable addresses, or the streets that will be ready, before a team is staffed.',
  },
  {
    id: 'install',
    label: 'Installation capacity',
    prompt: 'Can installs keep up if orders start coming in?',
    gap: 'Match install capacity to the order pace you expect, so new customers are not left waiting.',
  },
  {
    id: 'territory',
    label: 'Territory mapping',
    prompt: 'Are the streets or neighborhoods a team would work already mapped?',
    gap: 'Map the first territories so a team knows which doors to knock and which to skip.',
  },
  {
    id: 'offer',
    label: 'Offer competitiveness',
    prompt: 'Is the approved offer clear and competitive in the target neighborhoods?',
    gap: 'Settle the approved offer and the wording reps may use before the first door.',
  },
  {
    id: 'handoff',
    label: 'Customer onboarding and install handoff',
    prompt: 'How quickly does a signed order become a scheduled install?',
    gap: 'Tighten the handoff from signed order to scheduled install so new customers hear from you fast.',
  },
  {
    id: 'brand',
    label: 'Brand representation and compliance',
    prompt: 'Are ID, clothing, scripts and door standards written down?',
    gap: 'Write the brand and door standards every rep must follow, including ID and approved wording.',
  },
  {
    id: 'reporting',
    label: 'Reporting and accountability',
    prompt: 'Do you know which orders, installs and cancellations you need reported, and how often?',
    gap: 'Name the report you need: orders, installs and cancellations, by rep, on a set schedule.',
  },
  {
    id: 'timeline',
    label: 'Market launch timeline',
    prompt: 'Is the start window for a team realistic given footprint, installs and training?',
    gap: 'Set a start window that leaves time to train the team and confirm installs can keep up.',
  },
];

export const OPTIONS = [
  { value: 0, label: 'Not in place' },
  { value: 1, label: 'Started, still unclear' },
  { value: 2, label: 'Mostly ready' },
  { value: 3, label: 'Ready' },
];

export const EXAMPLE = {
  footprint: 2,
  install: 2,
  territory: 1,
  offer: 2,
  handoff: 1,
  brand: 3,
  reporting: 2,
  timeline: 2,
};

const TIERS = [
  { max: 9, id: 'prepare', name: 'Prepare first', summary: 'Several launch pieces are still open. Close those gaps before a field sales partner starts knocking or dialing.' },
  { max: 17, id: 'gaps', name: 'Close the remaining gaps', summary: 'The market can move, but a few launch pieces still need an owner and a date before a team starts.' },
  { max: 24, id: 'ready', name: 'Ready to launch', summary: 'The core launch pieces are in place. The next step is a conversation about the market, the offer and the start window.' },
];

const num = (v) => {
  if (v === '' || v == null) return NaN;
  const n = typeof v === 'number' ? v : Number(String(v).trim());
  return Number.isInteger(n) ? n : NaN;
};
const bad = (error) => ({ ok: false, error });

export function tierFor(total) {
  return TIERS.find((t) => total <= t.max) || TIERS[TIERS.length - 1];
}

/** { footprint, install, ... } with each value 0-3 -> { ok: true, total, max, tier, gaps, actions } or { ok: false, error }. */
export function score(input = {}) {
  const values = {};
  for (const q of QUESTIONS) {
    const n = num(input[q.id]);
    if (!(n >= 0 && n <= 3)) return bad('Answer every question with Not in place, Started, Mostly ready, or Ready.');
    values[q.id] = n;
  }
  const total = QUESTIONS.reduce((sum, q) => sum + values[q.id], 0);
  const max = QUESTIONS.length * 3;
  const tier = tierFor(total);
  const gaps = QUESTIONS.filter((q) => values[q.id] <= 1).map((q) => ({ id: q.id, label: q.label, score: values[q.id], action: q.gap }));
  const actions = gaps.length
    ? gaps.map((g) => g.action)
    : ['Keep the footprint, offer, install handoff and reporting pack current, then talk through the start window with a founder.'];
  return { ok: true, values, total, max, tier, gaps, actions };
}

export function cells(r) {
  return [
    ['score', r.total + ' of ' + r.max],
    ['tier', r.tier.name],
    ['gaps', r.gaps.length ? String(r.gaps.length) : 'none'],
  ];
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const live = root.querySelector('[data-calc-live]');
  const error = root.querySelector('[data-calc-error]');
  const actionsEl = root.querySelector('[data-out="actions"]');
  let timer = 0;

  const read = () => {
    const input = {};
    for (const q of QUESTIONS) {
      const picked = fields.querySelector('[name="' + q.id + '"]:checked');
      input[q.id] = picked ? picked.value : '';
    }
    return input;
  };

  const render = (announce) => {
    const r = score(read());
    root.classList.toggle('is-invalid', !r.ok);
    clearTimeout(timer);
    if (!r.ok) {
      if (error) error.textContent = r.error;
      if (live) timer = setTimeout(() => { live.textContent = r.error; }, announce ? 0 : 700);
      return;
    }
    if (error) error.textContent = '';
    for (const [name, text] of cells(r)) {
      const el = root.querySelector('[data-out="' + name + '"]');
      if (el) el.textContent = text;
    }
    const summary = root.querySelector('[data-out="summary"]');
    if (summary) summary.textContent = r.tier.summary;
    if (actionsEl) {
      actionsEl.innerHTML = r.actions.map((a) => '<li>' + a.replace(/</g, '&lt;') + '</li>').join('');
    }
    const say = 'Score ' + r.total + ' of ' + r.max + '. ' + r.tier.name + '. ' + r.tier.summary;
    if (live) timer = setTimeout(() => { live.textContent = say; }, announce ? 0 : 700);
  };

  fields.addEventListener('change', () => render(false));
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="readiness"]').forEach(init);
