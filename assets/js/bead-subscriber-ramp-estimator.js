// Fiber passings and subscriber ramp planner. Runs in the browser: the numbers typed are not stored or sent anywhere,
// and there is no form to submit. The page prints a worked example as plain HTML, so it reads the same without this
// script; the script only recomputes the results as the numbers change.
//
// The formulas, as the page states them in words:
//   monthly coverage cap          = passings released x door-knocking coverage cadence / 100
//   conversations in a month      = min(remaining uncovered passings, monthly coverage cap)
//   orders in a month             = conversations x conversation-to-order rate / 100
//   new active subscribers        = orders x order-to-install completion rate / 100
//   cumulative active subscribers = sum of new active subscribers through that month
//   remaining uncovered passings  = passings released - conversations so far

const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
const bad = (error) => ({ ok: false, error });
const fmt = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const pct = (n) => n.toFixed(2) + '%';

export const EXAMPLE = { passings: 2000, coverage: 25, orderRate: 20, installRate: 80, months: 6 };

/** { passings, coverage, orderRate, installRate, months } -> { ok: true, ... } or { ok: false, error }. */
export function plan(input = {}) {
  const passings = num(input.passings);
  const coverage = num(input.coverage);
  const orderRate = num(input.orderRate);
  const installRate = num(input.installRate);
  const months = num(input.months);
  if (!(passings >= 1) || !Number.isInteger(passings)) return bad('Enter passings released as a whole number of at least 1.');
  if (!(coverage > 0 && coverage <= 100)) return bad('Enter door-knocking coverage cadence as a percent greater than 0 and up to 100.');
  if (!(orderRate >= 0 && orderRate <= 100)) return bad('Enter the conversation-to-order rate as a percent, 0 to 100.');
  if (!(installRate >= 0 && installRate <= 100)) return bad('Enter the order-to-install completion rate as a percent, 0 to 100.');
  if (!(months >= 1) || !Number.isInteger(months) || months > 24) return bad('Enter the planning horizon as a whole number of months, 1 to 24.');

  const monthlyCap = (passings * coverage) / 100;
  let remaining = passings;
  let cumulative = 0;
  const ramp = [];
  for (let month = 1; month <= months; month++) {
    const conversations = Math.min(remaining, monthlyCap);
    remaining -= conversations;
    const orders = (conversations * orderRate) / 100;
    const installs = (orders * installRate) / 100;
    cumulative += installs;
    ramp.push({ month, conversations, orders, installs, cumulative, remaining });
  }
  const monthsToCover = Math.ceil(100 / coverage);
  const first = ramp[0];
  const last = ramp[ramp.length - 1];
  const notes = scenarioNotes({ passings, coverage, orderRate, installRate, months, monthlyCap, monthsToCover, first, last });
  return {
    ok: true,
    passings,
    coverage,
    orderRate,
    installRate,
    months,
    monthlyCap,
    monthsToCover,
    first,
    last,
    ramp,
    notes,
  };
}

function scenarioNotes({ passings, coverage, orderRate, installRate, months, monthlyCap, monthsToCover, first, last }) {
  const notes = [
    'These figures use only the numbers entered: ' + fmt(passings) + ' passings released, a coverage cadence of ' + pct(coverage) + ' of those passings each month, a conversation-to-order rate of ' + pct(orderRate) + ', and an order-to-install completion rate of ' + pct(installRate) + '.',
    'At that cadence, about ' + fmt(monthlyCap) + ' conversations can happen in a full coverage month. Month 1 on these inputs: ' + fmt(first.conversations) + ' conversations, ' + fmt(first.orders) + ' orders, ' + fmt(first.installs) + ' new active subscribers.',
  ];
  if (monthsToCover <= months) {
    notes.push('Released passings are fully covered after ' + monthsToCover + ' month' + (monthsToCover === 1 ? '' : 's') + ' at this cadence. Later months in the horizon add no new conversations unless more passings are released.');
  } else {
    notes.push('At this cadence, released passings are not fully covered inside the ' + months + '-month horizon. Uncovered passings remain at the end of the horizon: ' + fmt(last.remaining) + '.');
  }
  notes.push('Projected active subscribers at the end of month ' + months + ': ' + fmt(last.cumulative) + '. This is arithmetic on the inputs, not a forecast and not a promise of installs.');
  return notes;
}

export function cells(r) {
  return [
    ['month1-conversations', fmt(r.first.conversations)],
    ['month1-orders', fmt(r.first.orders)],
    ['month1-installs', fmt(r.first.installs)],
    ['months-to-cover', String(r.monthsToCover)],
    ['ending-subscribers', fmt(r.last.cumulative)],
    ['remaining-passings', fmt(r.last.remaining)],
  ];
}

export function rampRows(r) {
  return r.ramp.map((row) => [
    String(row.month),
    fmt(row.conversations),
    fmt(row.orders),
    fmt(row.installs),
    fmt(row.cumulative),
    fmt(row.remaining),
  ]);
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const field = (name) => fields.querySelector('[name="' + name + '"]');
  const set = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
  const live = root.querySelector('[data-calc-live]');
  const notesEl = root.querySelector('[data-out="notes"]');
  const rampEl = root.querySelector('[data-out="ramp"]');
  let timer = 0;

  const read = () => ({
    passings: field('passings').value,
    coverage: field('coverage').value,
    orderRate: field('orderRate').value,
    installRate: field('installRate').value,
    months: field('months').value,
  });

  const render = (announce) => {
    const r = plan(read());
    root.classList.toggle('is-invalid', !r.ok);
    clearTimeout(timer);
    if (!r.ok) {
      set('[data-calc-error]', r.error);
      if (live) timer = setTimeout(() => { live.textContent = r.error; }, announce ? 0 : 700);
      return;
    }
    set('[data-calc-error]', '');
    for (const [name, text] of cells(r)) set('[data-out="' + name + '"]', text);
    if (notesEl) notesEl.innerHTML = r.notes.map((n) => '<li>' + n.replace(/</g, '&lt;') + '</li>').join('');
    if (rampEl) {
      rampEl.innerHTML = rampRows(r).map((row) => '<tr><th scope="row">' + row[0] + '</th><td>' + row[1] + '</td><td>' + row[2] + '</td><td>' + row[3] + '</td><td>' + row[4] + '</td><td>' + row[5] + '</td></tr>').join('');
    }
    const say = 'Month 1 new active subscribers ' + fmt(r.first.installs) + '. Ending active subscribers ' + fmt(r.last.cumulative) + '. Remaining passings ' + fmt(r.last.remaining) + '.';
    if (live) timer = setTimeout(() => { live.textContent = say; }, announce ? 0 : 700);
  };

  fields.addEventListener('input', () => render(false));
  fields.addEventListener('change', () => render(false));
  fields.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); render(true); } });
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="ramp"]').forEach(init);
