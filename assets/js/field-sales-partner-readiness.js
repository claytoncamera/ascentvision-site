// Field sales partner readiness scorecard. Runs in the browser: the answers chosen are not stored or sent anywhere,
// and there is no form to submit. The page prints a worked example as plain HTML, so it reads the same without this
// script; the script only recomputes the result as the answers change.
//
// Scoring, as the page states it:
//   each of 8 questions is at level 0, 1, 2 or 3, and the score is the sum (0 to 24)
//   the score never decides the result, because a high sum can hide one open item that stops everything:
//   any question marked `stops` at 0 or 1        Hold the launch
//   else any other question at 0 or 1            Close the gaps, then confirm the date
//   else any question at 2                       Confirm the date, finish the list
//   else (all 8 at 3)                            Ready for the first streets
// The questions are in the order to close them. Open items are listed: `stops` at 0 or 1, then the rest at 0 or 1, then 2s.

export const QUESTIONS = [
  {
    id: 'footprint',
    label: 'Addresses that can order',
    prompt: 'What do you hold for the first streets?',
    owner: 'Network',
    stops: true,
    why: 'If the order system rejects the address, there is no sale to install, however well the visit went.',
    levels: [
      'No list. You know the town but not the addresses.',
      'A map, a build phase or a list of streets.',
      'A file with a row for each home, units included. Nobody has checked it against the live order system.',
      'A file the live order system accepts today, checked with addresses from every street.',
    ],
  },
  {
    id: 'brand',
    label: 'Permits and door rules',
    prompt: 'What could a rep show a resident or a city official who asked?',
    owner: 'Legal',
    stops: true,
    why: 'Where a town, county or state requires a permit, knocking without one breaks its rules, and you cannot plan around a rule nobody has looked up.',
    levels: [
      'Nobody has checked whether the towns, the county or the state require a permit.',
      'Some towns are checked, or brand guidelines exist, but nothing covers conduct at the door.',
      'Every town, the county and the state are checked, and the door rules are approved. Some permits or badges are still to be issued.',
      'Every permit and badge that a town, county or state requires is issued. The door rules cover No Soliciting signs, and complaints go to a named person.',
    ],
  },
  {
    id: 'install',
    label: 'Install capacity',
    prompt: 'How many new homes can crews connect here each week?',
    owner: 'Installs',
    stops: true,
    why: 'Every order beyond what crews can install adds to the wait of the homes already in line.',
    levels: [
      'Nobody can give a number.',
      'There is a general number, but the crews are shared with repairs or other towns, or are already full with orders you have.',
      'A weekly number is set aside for this market. The current wait from order to install is not known.',
      'A weekly number is open for new orders, the current wait is known and is one you would tell a household at the door, and someone can slow the sales team when it grows.',
    ],
  },
  {
    id: 'offer',
    label: 'Offer and its wording',
    prompt: 'Could a rep read out the full price today?',
    owner: 'Marketing, with legal',
    stops: true,
    why: 'A rep who has to guess at a price or a term will tell a household something you may not honor.',
    levels: [
      'Plans or prices are still being decided.',
      'Prices are decided, but nothing is written for a rep to use.',
      'A sheet is written. It still needs approval, or nobody has compared it with the broadband label and the order screen.',
      'The approved sheet gives the price, the later price, the fees and the term. It matches the label and the order screen.',
    ],
  },
  {
    id: 'handoff',
    label: 'Order to install handoff',
    prompt: 'What happens right after a household says yes?',
    owner: 'Installs',
    stops: true,
    why: 'An order that waits in an inbox has no install date, and you may not find out until the household calls.',
    levels: [
      'There is no agreed way for a field order to reach your system.',
      'Orders would arrive by email, text or spreadsheet for someone to type in.',
      'An order desk or the reps can enter orders in the live system. No test order has been followed to a booked install.',
      'A test order reached a booked install date, and a named person clears rejected orders every day.',
    ],
  },
  {
    id: 'territory',
    label: 'Territories',
    prompt: 'Would a rep know where to start and which homes to pass?',
    owner: 'Field sales',
    stops: false,
    levels: [
      'No area is chosen beyond the name of the town.',
      'Neighborhoods are chosen, but there are no street lists.',
      'Street lists exist. Current customers, open orders and homes that asked for no visits are not marked.',
      'Each street list marks current customers, open orders, homes that asked for no visits, and any building where the owner has not agreed to visits.',
    ],
  },
  {
    id: 'reporting',
    label: 'Weekly report',
    prompt: 'Could you tell after two weeks whether it is working?',
    owner: 'Field sales',
    stops: false,
    levels: [
      'No report has been agreed.',
      'The report would count orders and nothing after them.',
      'Orders, installs and cancellations are agreed, but not what each word means or whose system is right.',
      'The day, the definitions and the reader are agreed, and the totals can be checked against your own order system.',
    ],
  },
  {
    id: 'timeline',
    label: 'Start window',
    prompt: 'How was the start date chosen?',
    owner: 'Launch lead',
    stops: false,
    levels: [
      'There is no date, or nobody can say where it came from.',
      'A target month, with no dates for permits, training or address tests.',
      'A start week, with the dates for permits, training and address tests on a calendar. Nobody is named to move it.',
      'A start week, the dates behind it, and one person who can move it if something slips.',
    ],
  },
];

// Made up. 3 + 3 + 3 + 3 + 1 + 3 + 1 + 2 = 19: a high score with one open item that stops the launch.
export const EXAMPLE = {
  footprint: 3,
  brand: 3,
  install: 3,
  offer: 3,
  handoff: 1,
  territory: 3,
  reporting: 1,
  timeline: 2,
};

export const KINDS = {
  stop: 'stops the launch',
  gap: 'close before you confirm the date',
  finish: 'finish before the first knock',
};

const num = (v) => {
  if (v === '' || v == null) return NaN;
  const n = typeof v === 'number' ? v : Number(String(v).trim());
  return Number.isInteger(n) ? n : NaN;
};
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// Two of the names contain "and", so semicolons keep a list of them readable.
const list = (items) => items.join('; ');
export const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function resultFor({ stops, gaps, finish }) {
  const names = (rows) => list(rows.map((s) => lower(s.label)));
  if (stops.length === 1) {
    return { id: 'hold', name: 'Hold the launch', summary: 'One answer holds this launch, whatever the score says. ' + stops[0].label + ': level ' + stops[0].level + ' of 3. ' + stops[0].why };
  }
  if (stops.length) {
    return { id: 'hold', name: 'Hold the launch', summary: stops.length + ' answers hold this launch, whatever the score says: ' + names(stops) + '. Start with ' + lower(stops[0].label) + '. ' + stops[0].why };
  }
  if (gaps.length) {
    return { id: 'gaps', name: 'Close the gaps, then confirm the date', summary: 'Nothing here stops a launch on its own. Before you promise anyone a date, raise ' + (gaps.length === 1 ? 'this answer' : 'these answers') + ' to level 2 or 3: ' + names(gaps) + '.' };
  }
  if (finish.length) {
    return { id: 'date', name: 'Confirm the date, finish the list', summary: 'Every answer is at level 2 or 3. Confirm the start week, and finish ' + (finish.length === 1 ? 'this' : 'these') + ' before the first knock: ' + names(finish) + '.' };
  }
  return { id: 'ready', name: 'Ready for the first streets', summary: 'Every answer is at level 3. Open a few streets, then score the next group before you add it.' };
}

/** { footprint, brand, ... } with each value 0-3 -> { ok: true, total, max, stops, gaps, finish, steps, result, text } or { ok: false, error, missing }. */
export function score(input = {}) {
  const values = {};
  const missing = [];
  QUESTIONS.forEach((q, i) => {
    const n = num(input[q.id]);
    if (n >= 0 && n <= 3) values[q.id] = n;
    else missing.push(i + 1 + '. ' + q.label);
  });
  if (missing.length) {
    const error =
      missing.length === QUESTIONS.length
        ? 'Pick one level for each of the ' + QUESTIONS.length + ' questions to see a result.'
        : 'Answered ' + (QUESTIONS.length - missing.length) + ' of ' + QUESTIONS.length + '. Pick a level for: ' + missing.join('; ') + '.';
    return { ok: false, error, missing };
  }
  const total = QUESTIONS.reduce((sum, q) => sum + values[q.id], 0);
  const max = QUESTIONS.length * 3;
  const rows = (kind, keep) =>
    QUESTIONS.filter((q) => keep(q, values[q.id])).map((q) => ({
      id: q.id, label: q.label, owner: q.owner, why: q.why || '', kind, level: values[q.id], now: q.levels[values[q.id]], done: q.levels[3],
    }));
  const stops = rows('stop', (q, v) => q.stops && v <= 1);
  const gaps = rows('gap', (q, v) => !q.stops && v <= 1);
  const finish = rows('finish', (q, v) => v === 2);
  const steps = [...stops, ...gaps, ...finish];
  const result = resultFor({ stops, gaps, finish });
  const text = [
    'Field sales readiness scorecard',
    ...(QUESTIONS.every((q) => values[q.id] === EXAMPLE[q.id]) ? ['These answers match the made-up example on the page.'] : []),
    'Result: ' + result.name,
    result.summary,
    'Score: ' + total + ' of ' + max + ' (for comparing this market with itself later)',
    ...(steps.length ? ['', 'Close in this order:'] : []),
    ...steps.map((s, i) => i + 1 + '. ' + s.label + ', level ' + s.level + ' of 3 (' + KINDS[s.kind] + '). Owner: ' + s.owner + '. Done when: ' + s.done),
  ].join('\n');
  return { ok: true, values, total, max, stops, gaps, finish, steps, result, text };
}

export function cells(r) {
  const later = r.gaps.length + r.finish.length;
  return [
    ['result', r.result.name],
    ['score', r.total + ' of ' + r.max],
    ['stops', r.stops.length ? r.stops.length + ' open' : 'none open'],
    ['later', later ? later + ' open' : 'none open'],
  ];
}

/** What the result boxes say while a question is unanswered. */
export const BLANK = [['result', 'Not scored yet'], ['score', 'Not scored yet'], ['stops', 'Not scored yet'], ['later', 'Not scored yet']];

/** The open items as list rows. The page prints this at build time and the browser runs the same function. */
export function stepsHtml(r) {
  if (!r.steps.length) return '<li>Nothing is open. Addresses, crews and permits change, so score the next group of streets before you add it.</li>';
  return r.steps
    .map((s) => '<li><strong>' + escapeHtml(s.label) + '</strong> (' + KINDS[s.kind] + '). Owner: ' + escapeHtml(s.owner) + '.<br>Now, level ' + s.level + ': ' + escapeHtml(s.now) + '<br>Done when: ' + escapeHtml(s.done) + '</li>')
    .join('');
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const live = root.querySelector('[data-calc-live]');
  const error = root.querySelector('[data-calc-error]');
  const summary = root.querySelector('[data-out="summary"]');
  const steps = root.querySelector('[data-out="steps"]');
  const text = root.querySelector('[data-out="text"]');
  const copyBtn = root.querySelector('[data-copy-summary]');
  const clearBtn = root.querySelector('[data-clear]');
  let timer = 0;

  const read = () => {
    const input = {};
    for (const q of QUESTIONS) {
      const picked = fields.querySelector('[name="' + q.id + '"]:checked');
      input[q.id] = picked ? picked.value : '';
    }
    return input;
  };
  const say = (message, wait) => {
    clearTimeout(timer);
    if (live) timer = setTimeout(() => { live.textContent = message; }, wait);
  };

  const render = () => {
    const r = score(read());
    root.classList.toggle('is-invalid', !r.ok);
    if (error) error.textContent = r.ok ? '' : r.error;
    // An unfinished scorecard shows no old result: the example's words must not sit beside someone's own answers.
    for (const [name, value] of r.ok ? cells(r) : BLANK) {
      const el = root.querySelector('[data-out="' + name + '"]');
      if (el) el.textContent = value;
    }
    if (summary) summary.textContent = r.ok ? r.result.summary : '';
    if (steps) steps.innerHTML = r.ok ? stepsHtml(r) : '';
    if (text) text.value = r.ok ? r.text : '';
    if (copyBtn) copyBtn.disabled = !r.ok;
    return r;
  };
  const change = () => {
    const r = render();
    say(r.ok ? r.result.name + '. Score ' + r.total + ' of ' + r.max + '. ' + r.result.summary : r.error, 700);
  };

  fields.addEventListener('change', change);
  if (clearBtn) {
    clearBtn.hidden = false;
    clearBtn.addEventListener('click', () => {
      for (const box of fields.querySelectorAll('input')) box.checked = false;
      change();
      const first = fields.querySelector('input');
      if (first) first.focus();
    });
  }
  if (copyBtn && text) {
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text.value);
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy the summary'; }, 2000);
        say('Summary copied.', 0);
      } catch {
        text.focus();
        text.select();
        say('The summary is selected. Copy it from the box.', 0);
      }
    });
  }
  root.classList.add('is-ready');
  render();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="readiness"]').forEach(init);
