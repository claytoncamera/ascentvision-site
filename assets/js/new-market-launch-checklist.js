// New-market fiber launch checklist. Runs in the browser: the boxes ticked are not stored or sent anywhere, and there is
// no form to submit. The page prints the list and a worked example as plain HTML, so it reads the same without this script.
//
// The count, as the page states it:
//   ready = boxes ticked, out of every item
//   before the first knock = boxes ticked in the first two groups, out of the items in those groups
//   the first knock waits until every item in the first two groups is ticked

export const PHASES = [
  { id: 'weeks', label: 'Several weeks before the first knock', short: 'several weeks before', before: true },
  { id: 'week', label: 'The week before', short: 'the week before', before: true },
  { id: 'launch', label: 'Launch week', short: 'launch week', before: false },
  { id: 'after', label: 'The first full week', short: 'the first full week', before: false },
];

export const OWNERS = ['Network', 'Legal', 'Installs', 'Marketing', 'Field sales', 'Customer care', 'Launch lead'];

export const ITEMS = [
  {
    id: 'addresses',
    phase: 'weeks',
    label: 'Addresses the order system accepts',
    prompt: 'The addresses on the first streets have been run through the live order system, units included. The ones that failed are off the list.',
    owner: 'Network',
    proof: 'the address file, with a pass or fail and a test date on every row.',
  },
  {
    id: 'buildings',
    phase: 'weeks',
    label: 'Apartments, condos and gated communities',
    prompt: 'Each property has given written permission that names the dates, the buildings and where reps may stand. The rest are marked off limits.',
    owner: 'Legal',
    proof: 'the signed permission, with the manager\'s name and number.',
  },
  {
    id: 'permits',
    phase: 'weeks',
    label: 'Permits, hours and No Soliciting rules',
    prompt: 'For every town and county on the list, check whether a permit is needed, who has to apply, which days and hours are allowed, and what a No Soliciting sign or a no-knock list means there.',
    owner: 'Legal',
    proof: 'one page per town and county with the answers, the office and the date, plus a copy of any permit.',
  },
  {
    id: 'crews',
    phase: 'weeks',
    label: 'Crew capacity and lead time',
    prompt: 'The installs set aside here each week are written down, and so is the current wait from order to install.',
    owner: 'Installs',
    proof: 'the crew calendar for the first four weeks, with the open slots counted.',
  },
  {
    id: 'offer',
    phase: 'weeks',
    label: 'Approved offer sheet',
    prompt: 'One page gives the price, the later price, the fees, the term and what leaving early costs, in words a rep may say.',
    owner: 'Marketing',
    proof: 'the sheet, with a version number, an approval date and a name.',
  },
  {
    id: 'label',
    phase: 'weeks',
    label: 'Broadband label at the door',
    prompt: 'The label for each plan matches the sheet. It is agreed how a household sees it before ordering, and what record is kept.',
    owner: 'Legal',
    proof: 'the label for each plan, the written process, and the training page that covers it.',
  },
  {
    id: 'cancel',
    phase: 'weeks',
    label: 'Cancellation notices',
    prompt: 'Check which federal and state cancellation rules cover these sales. The contract or receipt and the notice are approved for each state and each language reps will sell in.',
    owner: 'Legal',
    proof: 'the approved forms, and a filled-in sample for each state.',
  },
  {
    id: 'signoff',
    phase: 'week',
    label: 'Reps signed off',
    prompt: 'Each rep has explained the price, the label and the right to cancel out loud to someone outside the sales team.',
    owner: 'Field sales',
    proof: 'a dated sign-off for each rep, by name.',
  },
  {
    id: 'badges',
    phase: 'week',
    label: 'Badges, and a way to check a rep',
    prompt: 'Each rep carries the ID and any permit that the town, county or state requires. A resident can confirm a name through a phone number or web page you have published.',
    owner: 'Field sales',
    proof: 'a test call from someone outside the project, answered correctly.',
  },
  {
    id: 'complaints',
    phase: 'week',
    label: 'Complaint line',
    prompt: 'There is one number, a person who answers it, a backup, and someone who can take a rep off a street the same day.',
    owner: 'Customer care',
    proof: 'a test complaint logged with the time, the name and the outcome.',
  },
  {
    id: 'handoff',
    phase: 'week',
    label: 'Daily order handoff',
    prompt: 'One test order has gone from entry to a booked install date. The daily cut-off time and the person who clears rejected orders are agreed.',
    owner: 'Installs',
    proof: 'the test order number, with the times it was entered, accepted and booked.',
  },
  {
    id: 'notice',
    phase: 'week',
    label: 'Notice to the city and homeowner groups',
    prompt: 'Check who should hear from you first, such as the police desk, the clerk or a homeowners association. They have the dates, the streets and the number residents can call.',
    owner: 'Marketing',
    proof: 'the notice, and a list of who received it.',
  },
  {
    id: 'stop',
    phase: 'week',
    label: 'Stop rule for streets that slip',
    prompt: 'Three limits are written down: the install wait, the rejected addresses and the complaints that pause new streets. One named person can call the pause.',
    owner: 'Launch lead',
    proof: 'the rule, the three limits and the name, sent to every owner on this list.',
  },
  {
    id: 'streets',
    phase: 'launch',
    label: 'Street list checked each morning',
    prompt: 'Every street on the day\'s list is still live. Current customers, open orders and homes that asked for no visits are marked.',
    owner: 'Network',
    proof: 'the day\'s list with a yes beside each street, before reps leave.',
  },
  {
    id: 'orders',
    phase: 'launch',
    label: 'Orders matched each evening',
    prompt: 'The orders reps took match the orders in your system, and someone is working on each rejected one.',
    owner: 'Installs',
    proof: 'four counts for the day: taken, accepted, rejected, booked for install.',
  },
  {
    id: 'report',
    phase: 'after',
    label: 'First weekly report',
    prompt: 'It shows orders, installs, cancellations with reasons, and complaints, by area, with a written meaning for every column.',
    owner: 'Field sales',
    proof: 'order numbers in the report that match your own system.',
  },
  {
    id: 'review',
    phase: 'after',
    label: 'Review date',
    prompt: 'A meeting is booked with the people who can add streets, hold or stop. They get the report the day before.',
    owner: 'Launch lead',
    proof: 'the invitation, then the decision and the reason in writing.',
  },
];

// Made up: 5 of the first 7, 3 of the next 6, none of the last 4.
export const EXAMPLE = {
  addresses: true,
  permits: true,
  crews: true,
  offer: true,
  cancel: true,
  badges: true,
  complaints: true,
  notice: true,
};

const phaseOf = (item) => PHASES.find((p) => p.id === item.phase);

/** { addresses: true, ... } -> the counts, the open items by owner, one sentence on what to do, and the text to copy. */
export function summarize(input = {}) {
  const items = ITEMS.map((item, i) => ({ ...item, n: i + 1, before: phaseOf(item).before, ready: Boolean(input[item.id]) }));
  const done = items.filter((item) => item.ready);
  const open = items.filter((item) => !item.ready);
  const due = items.filter((item) => item.before);
  const dueOpen = due.filter((item) => !item.ready);
  const byOwner = OWNERS.map((owner) => ({ owner, items: open.filter((item) => item.owner === owner) })).filter((o) => o.items.length);

  let status;
  if (dueOpen.length) {
    status = 'Do not knock yet. ' + dueOpen.length + ' of the ' + due.length + ' items due before the first knock ' + (dueOpen.length === 1 ? 'is' : 'are') + ' still open. Start with item ' + dueOpen[0].n + ', ' + dueOpen[0].label + '.';
  } else if (open.length) {
    status = 'Items 1 to ' + due.length + ' are marked ready. Each morning, finish item 14, Street list checked each morning, before reps leave. Still open: ' + open.map((item) => 'item ' + item.n + ', ' + item.label).join('; ') + '.';
  } else {
    status = 'All ' + items.length + ' items are marked ready. Use the review to decide whether to add streets, hold or stop.';
  }

  const text = [
    'New-market fiber launch checklist',
    ...(items.every((item) => item.ready === Boolean(EXAMPLE[item.id])) ? ['These ticks match the made-up example on the page.'] : []),
    'Ready: ' + done.length + ' of ' + items.length + '. Before the first knock: ' + (due.length - dueOpen.length) + ' of ' + due.length + '.',
    status,
    ...byOwner.flatMap((o) => ['', o.owner + ', ' + o.items.length + ' open', ...o.items.map((item) => item.n + '. ' + item.label + ' (' + phaseOf(item).short + '). Proof: ' + item.proof)]),
    ...(done.length ? ['', 'Marked ready: ' + done.map((item) => item.n + '. ' + item.label).join('; ')] : []),
  ].join('\n');

  return { done: done.length, total: items.length, before: { done: due.length - dueOpen.length, total: due.length }, open, byOwner, status, text };
}

export function cells(r) {
  return [
    ['count', r.done + ' of ' + r.total],
    ['before', r.before.done + ' of ' + r.before.total],
  ];
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const live = root.querySelector('[data-calc-live]');
  const status = root.querySelector('[data-out="status"]');
  const summary = root.querySelector('[data-out="summary"]');
  const copyBtn = root.querySelector('[data-copy-summary]');
  const clearBtn = root.querySelector('[data-clear]');
  let timer = 0;

  const read = () => {
    const input = {};
    for (const item of ITEMS) {
      const box = fields.querySelector('[name="' + item.id + '"]');
      input[item.id] = Boolean(box && box.checked);
    }
    return input;
  };
  const say = (message, wait) => {
    clearTimeout(timer);
    if (live) timer = setTimeout(() => { live.textContent = message; }, wait);
  };

  const render = () => {
    const r = summarize(read());
    for (const [name, value] of cells(r)) {
      const el = root.querySelector('[data-out="' + name + '"]');
      if (el) el.textContent = value;
    }
    if (status) status.textContent = r.status;
    if (summary) summary.value = r.text;
    return r;
  };
  const change = () => {
    const r = render();
    say(r.done + ' of ' + r.total + ' ready. Before the first knock: ' + r.before.done + ' of ' + r.before.total + '.', 400);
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
  if (copyBtn && summary) {
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summary.value);
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy the summary'; }, 2000);
        say('Summary copied.', 0);
      } catch {
        summary.focus();
        summary.select();
        say('The summary is selected. Copy it from the box.', 0);
      }
    });
  }
  root.classList.add('is-ready');
  render();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="launch-checklist"]').forEach(init);
