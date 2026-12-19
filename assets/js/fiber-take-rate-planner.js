// Fiber take-rate planner. Runs in the browser: the numbers typed are not stored or sent anywhere, and there is no form to
// submit. The page prints a worked example as plain HTML, so it reads the same without this script; the script only
// recomputes the results as the numbers change.
//
// The formulas, as the page states them in words:
//   current take-rate %              = installed subscribers / serviceable homes passed x 100
//   unconnected serviceable homes    = serviceable homes passed - installed subscribers
//   installs needed to reach target  = ceil(serviceable homes passed x target take-rate / 100)
//   additional installs needed       = max(0, installs needed to reach target - installed subscribers)

const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
const bad = (error) => ({ ok: false, error });
const fmt = (n) => Number(n).toLocaleString('en-US');
const pct = (n) => n.toFixed(2) + '%';

export const DEPLOYMENTS = [
  { id: 'new-market', label: 'New-market launch' },
  { id: 'overbuild', label: 'Overbuild' },
  { id: 'bead', label: 'BEAD-funded build' },
];

export const EXAMPLE = { homes: 10000, installed: 2500, target: 40, deployment: 'new-market' };

const deploymentOf = (id) => DEPLOYMENTS.find((d) => d.id === id);

/** { homes, installed, target, deployment } -> { ok: true, ... } or { ok: false, error }. */
export function plan(input = {}) {
  const homes = num(input.homes);
  const installed = num(input.installed);
  const target = num(input.target);
  const deployment = deploymentOf(input.deployment);
  if (!(homes >= 1) || !Number.isInteger(homes)) return bad('Enter serviceable homes passed as a whole number of at least 1.');
  if (!(installed >= 0) || !Number.isInteger(installed)) return bad('Enter current installed subscribers as a whole number, 0 or more.');
  if (installed > homes) return bad('Installed subscribers cannot be more than serviceable homes passed.');
  if (!(target >= 0 && target <= 100)) return bad('Enter the target take-rate as a percent, 0 to 100.');
  if (!deployment) return bad('Choose a deployment type: new-market launch, overbuild, or BEAD-funded build.');
  const currentRate = (installed / homes) * 100;
  const unconnected = homes - installed;
  const targetInstalls = Math.ceil((homes * target) / 100);
  const additional = Math.max(0, targetInstalls - installed);
  const notes = scenarioNotes({ homes, installed, target, currentRate, unconnected, additional, deployment });
  return { ok: true, homes, installed, target, deployment, currentRate, unconnected, targetInstalls, additional, notes };
}

function scenarioNotes({ homes, installed, target, currentRate, unconnected, additional, deployment }) {
  const notes = [
    'These figures use only the numbers entered: ' + fmt(homes) + ' serviceable homes passed, ' + fmt(installed) + ' installed subscribers, and a target take-rate of ' + pct(target) + '.',
    'Current take-rate is ' + pct(currentRate) + '. Unconnected serviceable homes: ' + fmt(unconnected) + '.',
  ];
  if (additional === 0) {
    notes.push('The current installed count already meets or exceeds the target on these inputs. No additional installs are needed to reach that target.');
  } else {
    notes.push('Additional installs needed to reach the target: ' + fmt(additional) + '.');
  }
  if (deployment.id === 'new-market') {
    notes.push('On a new-market launch, the remaining work on these inputs is turning unconnected serviceable homes into installed subscribers as streets go live.');
  } else if (deployment.id === 'overbuild') {
    notes.push('On an overbuild, the remaining work on these inputs is take-up on homes that can already order, not construction.');
  } else {
    notes.push('On a BEAD-funded build, funded or newly built is not the same as installed. These inputs still count only homes passed and subscribers installed.');
  }
  notes.push('This is arithmetic on the provider\'s own inputs. It is not a forecast and not a promise of installs.');
  return notes;
}

export function cells(r) {
  return [
    ['current-rate', pct(r.currentRate)],
    ['unconnected', fmt(r.unconnected)],
    ['additional', fmt(r.additional)],
    ['deployment', r.deployment.label],
  ];
}

function init(root) {
  const fields = root.querySelector('[data-calc-fields]');
  if (!fields) return;
  const field = (name) => fields.querySelector('[name="' + name + '"]');
  const set = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
  const live = root.querySelector('[data-calc-live]');
  const notesEl = root.querySelector('[data-out="notes"]');
  let timer = 0;

  const read = () => ({
    homes: field('homes').value,
    installed: field('installed').value,
    target: field('target').value,
    deployment: field('deployment').value,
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
    const say = 'Current take-rate ' + pct(r.currentRate) + '. Unconnected homes ' + fmt(r.unconnected) + '. Additional installs needed ' + fmt(r.additional) + '.';
    if (live) timer = setTimeout(() => { live.textContent = say; }, announce ? 0 : 700);
  };

  fields.addEventListener('input', () => render(false));
  fields.addEventListener('change', () => render(false));
  fields.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); render(true); } });
  root.classList.add('is-ready');
  render(false);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc="take-rate"]').forEach(init);
