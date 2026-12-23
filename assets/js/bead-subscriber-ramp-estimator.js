// Fiber passings and subscriber ramp planner. Runs in the browser: the numbers typed are not stored or sent anywhere,
// and there is no form to submit. The page prints a worked example as plain HTML, so it reads the same without this
// script; the script only recomputes the results as the numbers change.
//
// The formulas, month by month, as the page states them in words:
//   homes visited        = the smaller of homes not yet visited and (passings released x monthly visit share / 100)
//   conversations        = homes visited x answer share / 100          (nobody home = a visit, not a conversation)
//   orders               = conversations x order rate / 100
//   orders that complete = orders x completion rate / 100              (the rest are cancelled that month and never wait)
//   installs finished    = the smaller of (waiting last month + orders that complete) and the crew limit
//   waiting for a crew   = waiting last month + orders that complete - installs finished
//   active subscribers   = installs finished so far
//   reps needed          = homes visited in a full month / (homes a rep visits in a day x working days), rounded up
// So at the end of every month: orders so far = installs so far + cancelled so far + waiting for a crew.

const BLANK = (v) => v == null || String(v).trim() === '';
const num = (v) => {
  const n = BLANK(v) ? NaN : Number(String(v).replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
const bad = (field, error) => ({ ok: false, field, error });
const fmt = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const plural = (n, one) => fmt(n) + ' ' + one + (fmt(n) === '1' ? '' : 's');
// Repeated subtraction can leave a sliver such as 0.0000000001 of a home: treat it as none.
const tidy = (n) => (n < 1e-6 ? 0 : n);
const roundUp = (n) => Math.ceil(Number(n.toFixed(6)));
const roundDown = (n) => Math.floor(Number(n.toFixed(6)));

export const EXAMPLE = { passings: 4000, coverage: 25, answerRate: 50, orderRate: 20, installRate: 80, crewLimit: 60, months: 6, homesPerDay: 40, workDays: 20 };
export const COLUMNS = ['Month', 'Visited', 'Conversations', 'Orders', 'Installed', 'Waiting', 'Active', 'Not visited'];

/** The EXAMPLE fields -> { ok: true, ramp, ... } or { ok: false, field, error }. crewLimit, homesPerDay and workDays may be blank. */
export function plan(input = {}) {
  const passings = num(input.passings);
  const coverage = num(input.coverage);
  const answerRate = num(input.answerRate);
  const orderRate = num(input.orderRate);
  const installRate = num(input.installRate);
  const months = num(input.months);
  const crewLimit = BLANK(input.crewLimit) ? null : num(input.crewLimit);
  const homesPerDay = BLANK(input.homesPerDay) ? null : num(input.homesPerDay);
  const workDays = BLANK(input.workDays) ? null : num(input.workDays);
  if (!(passings >= 1) || !Number.isInteger(passings)) return bad('passings', 'Enter the passings released as a whole number of at least 1.');
  if (!(coverage > 0 && coverage <= 100)) return bad('coverage', 'Enter the share of homes visited each month as a percent above 0 and up to 100.');
  if (!(answerRate >= 0 && answerRate <= 100)) return bad('answerRate', 'Enter the share of visits that become a conversation as a percent, 0 to 100.');
  if (!(orderRate >= 0 && orderRate <= 100)) return bad('orderRate', 'Enter the share of conversations that become an order as a percent, 0 to 100.');
  if (!(installRate >= 0 && installRate <= 100)) return bad('installRate', 'Enter the share of orders that end in a finished install as a percent, 0 to 100.');
  if (crewLimit !== null && (!(crewLimit >= 1) || !Number.isInteger(crewLimit))) return bad('crewLimit', 'Enter the most installs crews can finish in a month as a whole number of at least 1, or leave it blank for no limit.');
  if (!(months >= 1) || !Number.isInteger(months) || months > 24) return bad('months', 'Enter the months to plan as a whole number, 1 to 24.');
  if (homesPerDay !== null && !(homesPerDay > 0)) return bad('homesPerDay', 'Enter the homes one rep visits in a working day as a number above 0, or leave it blank.');
  if (workDays !== null && !(workDays > 0 && workDays <= 31)) return bad('workDays', 'Enter the working days in a month as a number above 0 and up to 31, or leave it blank.');

  const homesPerMonth = (passings * coverage) / 100;
  // The share of visited homes that end as a finished install.
  const yieldRate = (answerRate * orderRate * installRate) / 1e6;
  let notVisited = passings;
  let waiting = 0;
  let active = 0;
  const ramp = [];
  for (let month = 1; month <= months; month++) {
    const visited = Math.min(notVisited, homesPerMonth);
    notVisited = tidy(notVisited - visited);
    const conversations = (visited * answerRate) / 100;
    const orders = (conversations * orderRate) / 100;
    const completing = (orders * installRate) / 100;
    const ready = waiting + completing;
    const installs = crewLimit === null ? ready : Math.min(ready, crewLimit);
    waiting = tidy(ready - installs);
    active += installs;
    ramp.push({ month, visited, conversations, orders, cancelled: orders - completing, installs, waiting, active, notVisited });
  }
  const last = ramp[ramp.length - 1];
  // The pace is the same every month until the homes run out, so if orders outrun crews they do it from month 1.
  const shortMonths = crewLimit === null ? 0 : ramp.filter((r) => tidy(r.orders - r.cancelled - crewLimit) > 0).length;
  const peak = ramp.reduce((a, r) => (r.waiting > a.waiting ? r : a), ramp[0]);
  const cleared = shortMonths ? ramp.find((r) => r.month > peak.month && r.waiting === 0) || null : null;
  const people = homesPerDay === null && workDays === null ? 'blank' : homesPerDay === null || workDays === null ? 'half' : 'ok';
  const r = {
    ok: true, passings, coverage, answerRate, orderRate, installRate, crewLimit, months, homesPerDay, workDays, people,
    ramp,
    first: ramp[0],
    last,
    homesPerMonth,
    monthsToVisit: roundUp(100 / coverage),
    noAnswer: tidy(ramp.reduce((sum, x) => sum + x.visited - x.conversations, 0)),
    shortMonths,
    peak,
    cleared,
    // How to stop the line forming: the most homes a month crews can keep up with, or the installs a month the pace needs.
    keepUpHomes: shortMonths ? roundDown(crewLimit / yieldRate) : null,
    keepUpInstalls: shortMonths ? roundUp(homesPerMonth * yieldRate) : null,
    reps: people === 'ok' ? roundUp(homesPerMonth / (homesPerDay * workDays)) : null,
  };
  r.notes = scenarioNotes(r);
  return r;
}

function scenarioNotes(r) {
  const notes = [];
  const pace = 'The team visits ' + plural(r.homesPerMonth, 'home') + ' a month';
  if (r.monthsToVisit <= r.months) notes.push(pace + ' and finishes the first visits in month ' + r.monthsToVisit + '.');
  else notes.push(pace + '. At that pace the first visits take ' + r.monthsToVisit + ' months, so ' + plural(r.last.notVisited, 'home') + ' will not have been visited when this plan ends.');
  if (r.crewLimit === null) {
    notes.push('No crew limit is entered, so every order that will complete is installed in the month it is taken. Enter the limit before you rely on the dates.');
  } else if (!r.shortMonths) {
    notes.push('Crews keep up in every month. The busiest month has ' + plural(r.first.installs, 'install') + ' and crews can finish ' + fmt(r.crewLimit) + '.');
  } else {
    notes.push('Orders outrun crews in ' + (r.shortMonths > 1 ? 'months 1 to ' + r.shortMonths : 'month 1') + '. The line is longest at the end of month ' + r.peak.month + ': ' + plural(r.peak.waiting, 'order') + ', or ' + plural(r.peak.waiting / r.crewLimit, 'month') + ' of crew work.');
    notes.push('To stop the line forming, visit no more than ' + plural(r.keepUpHomes, 'home') + ' a month (' + Math.floor((r.keepUpHomes / r.passings) * 10000) / 100 + ' percent of this phase), by slowing the team or releasing streets later. Or add crews until they can finish ' + plural(r.keepUpInstalls, 'install') + ' a month.');
    if (r.cleared) notes.push('Crews clear the line in month ' + r.cleared.month + '.');
    else notes.push(plural(r.last.waiting, 'order') + ' will still be waiting when this plan ends.' + (r.months < 24 ? ' Add months to see when the line clears.' : ''));
  }
  if (r.noAnswer > 0) notes.push('The rep gets no conversation at ' + plural(r.noAnswer, 'home') + ', and this plan does not go back to them.');
  if (r.people === 'half') notes.push('Fill in both people fields to see the reps needed.');
  return notes;
}

const NO_LIMIT = 'No crew limit entered';
export function cells(r) {
  return [
    ['active-end', fmt(r.last.active)],
    ['short-months', r.crewLimit === null ? NO_LIMIT : r.shortMonths > 1 ? '1 to ' + r.shortMonths : r.shortMonths ? '1 only' : 'None'],
    ['waiting-peak', r.crewLimit === null ? NO_LIMIT : r.shortMonths ? fmt(r.peak.waiting) + ' (end of month ' + r.peak.month + ')' : '0'],
    ['line-clears', r.crewLimit === null ? NO_LIMIT : r.cleared ? 'Month ' + r.cleared.month : r.shortMonths ? 'Not in this plan' : 'No line forms'],
    ['months-to-visit', fmt(r.monthsToVisit)],
    ['not-visited', fmt(r.last.notVisited)],
    ['no-answer', fmt(r.noAnswer)],
    ['reps', r.people === 'ok' ? fmt(r.reps) : r.people === 'half' ? 'Fill in both people fields' : 'Not worked out'],
  ];
}

const rowValues = (row) => [row.month, row.visited, row.conversations, row.orders, row.installs, row.waiting, row.active, row.notVisited];
export const rampRows = (r) => r.ramp.map((row) => rowValues(row).map(fmt));

/** The monthly table as tab-separated text, ready to paste into a spreadsheet: no thousands commas. */
export const tableText = (r) => [COLUMNS, ...r.ramp.map((row) => rowValues(row).map((n) => String(Number(n.toFixed(1)))))].map((row) => row.join('\t')).join('\n');

export const announce = (r) =>
  'Active subscribers at the end: ' + fmt(r.last.active) + '. ' +
  (r.crewLimit === null ? 'No crew limit entered.' : r.shortMonths ? 'Most orders waiting for a crew: ' + fmt(r.peak.waiting) + ', at the end of month ' + r.peak.month + '.' : 'Crews keep up in every month.') +
  ' Homes not yet visited at the end: ' + fmt(r.last.notVisited) + '.';

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const set = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
  const el = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
  const live = root.querySelector('[data-calc-live]');
  const notesEl = root.querySelector('[data-out="notes"]');
  const rampEl = root.querySelector('[data-out="ramp"]');
  const copyBtn = root.querySelector('[data-copy-table]');
  let timer = 0;
  let current = null;

  const say = (text, delay) => { clearTimeout(timer); if (live) timer = setTimeout(() => { live.textContent = text; }, delay); };
  // A number box holding text reports an empty value: pass the text on as an error, not as a blank.
  const read = () => Object.fromEntries([...fields.querySelectorAll('input')].map((i) => [i.name, i.validity && i.validity.badInput ? 'not a number' : i.value]));

  const render = (now) => {
    const r = plan(read());
    root.classList.toggle('is-invalid', !r.ok);
    for (const i of fields.querySelectorAll('input')) i.setAttribute('aria-invalid', String(!r.ok && i.name === r.field));
    set('[data-calc-error]', r.ok ? '' : r.error);
    if (copyBtn) copyBtn.disabled = !r.ok;
    set('[data-copy-status]', '');
    if (!r.ok) return say(r.error, now ? 0 : 700);
    current = r;
    for (const [name, text] of cells(r)) set('[data-out="' + name + '"]', text);
    if (notesEl) notesEl.replaceChildren(...r.notes.map((n) => el('li', n)));
    if (rampEl) {
      rampEl.replaceChildren(...rampRows(r).map((row) => {
        const tr = document.createElement('tr');
        tr.append(...row.map((text, i) => el(i ? 'td' : 'th', text)));
        tr.firstChild.setAttribute('scope', 'row');
        return tr;
      }));
    }
    say(announce(r), now ? 0 : 700);
  };

  fields.addEventListener('input', () => render(false));
  fields.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); render(true); } });
  if (copyBtn && navigator.clipboard && navigator.clipboard.writeText) {
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', async () => {
      let done = 'Table copied. Paste it into a spreadsheet.';
      try { await navigator.clipboard.writeText(tableText(current)); } catch { done = 'The browser blocked copying. Select the table and copy it instead.'; }
      set('[data-copy-status]', done);
    });
  }
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="ramp"]').forEach(init);
