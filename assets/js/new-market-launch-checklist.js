// New-market fiber launch checklist. Runs in the browser: the boxes ticked are not stored or sent anywhere, and there is
// no form to submit. The page prints the empty checklist as plain HTML, so it reads the same without this script.

export const ITEMS = [
  {
    id: 'addresses',
    label: 'Serviceable address list',
    prompt: 'The streets and addresses that can take an order are written down, and the list can grow as more streets go live.',
  },
  {
    id: 'installs',
    label: 'Install capacity',
    prompt: 'Installs can keep up if orders start coming in, so new customers are not left waiting.',
  },
  {
    id: 'offer',
    label: 'Offer clarity',
    prompt: 'The approved offer, the price said plainly, and the wording reps may use are settled.',
  },
  {
    id: 'doors',
    label: 'Door standards',
    prompt: 'ID, clothing, scripts and door standards are written down, including a posted No Soliciting sign.',
  },
  {
    id: 'reporting',
    label: 'Reporting cadence',
    prompt: 'The report is named: orders, installs and cancellations, by rep, on a set schedule.',
  },
  {
    id: 'notice',
    label: 'Community notice',
    prompt: 'Any local permit, hour limit or community notice required before door-to-door work is checked.',
  },
];

export const EXAMPLE = {
  addresses: true,
  installs: true,
  offer: false,
  doors: true,
  reporting: false,
  notice: false,
};

export function summarize(input = {}) {
  const done = ITEMS.filter((item) => Boolean(input[item.id]));
  const open = ITEMS.filter((item) => !input[item.id]);
  const lines = [
    'New-market fiber launch checklist: ' + done.length + ' of ' + ITEMS.length + ' items marked ready.',
    ...ITEMS.map((item) => (input[item.id] ? '[ready] ' : '[open] ') + item.label),
  ];
  if (open.length) lines.push('Still open: ' + open.map((item) => item.label).join('; ') + '.');
  else lines.push('Every listed launch item is marked ready. The next step is a conversation about the addresses, the offer and the start window.');
  return { done: done.length, total: ITEMS.length, open, text: lines.join('\n') };
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const live = root.querySelector('[data-calc-live]');
  const summary = root.querySelector('[data-out="summary"]');
  const copyBtn = root.querySelector('[data-copy-summary]');
  let timer = 0;

  const read = () => {
    const input = {};
    for (const item of ITEMS) {
      const box = fields.querySelector('[name="' + item.id + '"]');
      input[item.id] = Boolean(box && box.checked);
    }
    return input;
  };

  const render = (announce) => {
    const r = summarize(read());
    const count = root.querySelector('[data-out="count"]');
    if (count) count.textContent = r.done + ' of ' + r.total;
    if (summary) summary.value = r.text;
    if (live) timer = setTimeout(() => { live.textContent = r.done + ' of ' + r.total + ' launch items marked ready.'; }, announce ? 0 : 400);
  };

  fields.addEventListener('change', () => render(false));
  if (copyBtn && summary) {
    copyBtn.addEventListener('click', async () => {
      render(true);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(summary.value);
        else {
          summary.focus();
          summary.select();
        }
        if (live) live.textContent = 'Checklist summary copied.';
      } catch {
        summary.focus();
        summary.select();
        if (live) live.textContent = 'Select the summary and copy it.';
      }
    });
  }
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="launch-checklist"]').forEach(init);
