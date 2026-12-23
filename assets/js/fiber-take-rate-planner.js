// Fiber take-rate planner. Runs in the browser: the numbers typed are not stored or sent anywhere, and there is no form to
// submit. The page prints a worked example as plain HTML, so it reads the same without this script; the script only
// recomputes the results as the numbers change.
//
// It works backward from a target. The formulas, as the page states them in words (each result is rounded up to a whole
// number for display, and the next step uses the figure before rounding):
//   current take rate %      = active subscribers / serviceable homes passed x 100
//   unconnected homes        = serviceable homes passed - active subscribers
//   installs still needed    = serviceable homes passed x target / 100 - active subscribers, never below zero
//   orders needed            = installs still needed / completion rate
//   conversations needed     = orders needed / order rate
//   home visits needed       = conversations needed / answer share
//   share who must order %   = orders needed / unconnected homes x 100
//   rate after one visit %   = (active + unconnected x answer x order x completion) / serviceable homes passed x 100
//   rate after one talk %    = (active + unconnected x order x completion) / serviceable homes passed x 100

const num = (v) => {
  const s = String(v == null ? '' : v).replace(/[,\s]/g, '');
  const n = s === '' ? NaN : Number(s);
  return Number.isFinite(n) ? n : NaN;
};
const bad = (field, error) => ({ ok: false, field, error });
const fmt = (n) => Number(n).toLocaleString('en-US');
const pct = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%';
const plural = (n, one) => fmt(n) + ' ' + one + (n === 1 ? '' : 's');
// 1,000 homes at 32.3% is 323 homes, not the 323.0000000001 a computer may make of it, which would round up to 324.
const roundUp = (n) => Math.ceil(Number(n.toFixed(6)));

export const EXAMPLE = { homes: 10000, installed: 2500, target: 30, answerRate: 50, orderRate: 20, installRate: 80 };
export const COLUMNS = ['Target', 'Installs', 'Orders', 'Conversations', 'Home visits', 'Result'];
export const REACH = {
  met: 'Already met',
  'one-round': 'One visit each is enough',
  repeat: 'Needs repeat visits',
  conversations: 'More conversations than homes',
  orders: 'More orders than homes',
};

/** The sums for one target, given the market and the three rates. */
function workBack({ homes, installed, unconnected, answerRate, orderRate, installRate }, target) {
  const targetInstalls = roundUp((homes * target) / 100);
  const additional = Math.max(0, targetInstalls - installed);
  const orders = roundUp((additional * 100) / installRate);
  const conversations = roundUp((additional * 1e4) / (installRate * orderRate));
  const visits = roundUp((additional * 1e6) / (installRate * orderRate * answerRate));
  const reach = additional === 0 ? 'met' : orders > unconnected ? 'orders' : conversations > unconnected ? 'conversations' : visits > unconnected ? 'repeat' : 'one-round';
  return { target, targetInstalls, additional, orders, conversations, visits, reach };
}

/** The EXAMPLE fields -> { ok: true, ... } or { ok: false, field, error }. */
export function plan(input = {}) {
  const homes = num(input.homes);
  const installed = num(input.installed);
  const target = num(input.target);
  const answerRate = num(input.answerRate);
  const orderRate = num(input.orderRate);
  const installRate = num(input.installRate);
  if (!(homes >= 1) || !Number.isInteger(homes)) return bad('homes', 'Enter the serviceable homes passed as a whole number of at least 1.');
  if (!(installed >= 0) || !Number.isInteger(installed)) return bad('installed', 'Enter the active subscribers as a whole number, 0 or more.');
  if (installed > homes) return bad('installed', 'Active subscribers cannot be more than the homes passed. Check that both numbers come from the same address list.');
  if (!(target >= 0 && target <= 100)) return bad('target', 'Enter the target take rate as a percent, 0 to 100.');
  if (!(answerRate > 0 && answerRate <= 100)) return bad('answerRate', 'Enter the share of visits that become a conversation as a percent above 0 and up to 100.');
  if (!(orderRate > 0 && orderRate <= 100)) return bad('orderRate', 'Enter the share of conversations that become an order as a percent above 0 and up to 100.');
  if (!(installRate > 0 && installRate <= 100)) return bad('installRate', 'Enter the share of orders that end in a finished install as a percent above 0 and up to 100.');
  const unconnected = homes - installed;
  const currentRate = (installed / homes) * 100;
  const market = { homes, installed, unconnected, answerRate, orderRate, installRate };
  const perTalk = (orderRate * installRate) / 1e4;
  const r = {
    ok: true, ...market, ...workBack(market, target), currentRate,
    oneTalkRate: ((installed + unconnected * perTalk) / homes) * 100,
    oneVisitRate: ((installed + (unconnected * perTalk * answerRate) / 100) / homes) * 100,
    // The other targets: 5 points below, 5 and 10 above, leaving out any rate already passed and anything over 100.
    rows: [target - 5, target, target + 5, target + 10].filter((t) => t === target || (t > currentRate && t <= 100)).map((t) => workBack(market, t)),
  };
  r.orderShare = unconnected ? (r.orders / unconnected) * 100 : 0;
  r.notes = scenarioNotes(r);
  return r;
}

const isAre = (n) => (n === 1 ? 'is' : 'are');

/** Each round goes back only to the homes with no conversation yet, so each one reaches fewer people than the last. */
function roundsNote(r) {
  let left = r.unconnected;
  let talked = 0;
  let rounds = 0;
  while (rounds < 6 && talked < r.conversations - 1e-6) {
    talked += (left * r.answerRate) / 100;
    left -= (left * r.answerRate) / 100;
    rounds += 1;
  }
  const need = talked < r.conversations - 1e-6 ? 'more than 6 rounds' : rounds + ' rounds';
  return 'Going back only to homes with no conversation yet, that is ' + need + ', if later visits are answered as often as the first. Measure that before you count on it.';
}

function scenarioNotes(r) {
  if (r.reach === 'met') {
    return ['A ' + pct(r.target) + ' take rate is ' + plural(r.targetInstalls, 'subscriber') + ' and you have ' + fmt(r.installed) + '. No more installs are needed for this target.'];
  }
  const notes = ['A ' + pct(r.target) + ' take rate is ' + plural(r.targetInstalls, 'subscriber') + ', ' + fmt(r.additional) + ' more than today.'];
  if (r.reach === 'one-round') {
    notes.push('The target fits in one round of visits: ' + fmt(r.visits) + ' of the ' + fmt(r.unconnected) + ' unconnected homes, or ' + pct((r.visits / r.unconnected) * 100) + ' of them.');
  } else if (r.reach === 'repeat') {
    notes.push('One round of visits is not enough. The target needs ' + plural(r.visits, 'home visit') + ' and there ' + isAre(r.unconnected) + ' ' + plural(r.unconnected, 'unconnected home') + '. ' + roundsNote(r));
  } else if (r.reach === 'conversations') {
    notes.push('The target needs ' + plural(r.conversations, 'conversation') + ' and there ' + isAre(r.unconnected) + ' only ' + plural(r.unconnected, 'unconnected home') + ' to have them with. A bigger team cannot change that. The order rate, the completion rate or the target has to change.');
  } else {
    notes.push('The target needs ' + plural(r.orders, 'order') + ' and there ' + isAre(r.unconnected) + ' only ' + plural(r.unconnected, 'unconnected home') + '. Too many orders are lost before the install for this target to be reached.');
  }
  notes.push('At these rates, one visit to every unconnected home would bring the take rate to about ' + pct(r.oneVisitRate) + '. One conversation with every one of them would bring it to about ' + pct(r.oneTalkRate) + '.');
  return notes;
}

export function cells(r) {
  return [
    ['current-rate', pct(r.currentRate)],
    ['unconnected', fmt(r.unconnected)],
    ['additional', fmt(r.additional)],
    ['orders', fmt(r.orders)],
    ['conversations', fmt(r.conversations)],
    ['visits', fmt(r.visits)],
    ['order-share', pct(r.orderShare)],
    ['one-visit-rate', pct(r.oneVisitRate)],
  ];
}

export const targetRows = (r) => r.rows.map((x) => [pct(x.target), fmt(x.additional), fmt(x.orders), fmt(x.conversations), fmt(x.visits), REACH[x.reach]]);

export const announce = (r) =>
  'Current take rate ' + pct(r.currentRate) + '. Installs still needed ' + fmt(r.additional) + '. Home visits needed ' + fmt(r.visits) + '. ' + REACH[r.reach] + '.';

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const set = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
  const el = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
  const live = root.querySelector('[data-calc-live]');
  const notesEl = root.querySelector('[data-out="notes"]');
  const targetsEl = root.querySelector('[data-out="targets"]');
  let timer = 0;

  const say = (text, delay) => { clearTimeout(timer); if (live) timer = setTimeout(() => { live.textContent = text; }, delay); };
  const read = () => Object.fromEntries([...fields.querySelectorAll('input')].map((i) => [i.name, i.value]));

  const render = (now) => {
    const r = plan(read());
    root.classList.toggle('is-invalid', !r.ok);
    for (const i of fields.querySelectorAll('input')) i.setAttribute('aria-invalid', String(!r.ok && i.name === r.field));
    set('[data-calc-error]', r.ok ? '' : r.error);
    if (!r.ok) return say(r.error, now ? 0 : 700);
    for (const [name, text] of cells(r)) set('[data-out="' + name + '"]', text);
    if (notesEl) notesEl.replaceChildren(...r.notes.map((n) => el('li', n)));
    if (targetsEl) {
      targetsEl.replaceChildren(...targetRows(r).map((row) => {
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
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="take-rate"]').forEach(init);
