// The application on /work-with-us/: one question at a time, Back/Next/Skip, number keys pick chips, and the answers
// survive a refresh (sessionStorage, cleared on send). forms.js owns attribution and the final POST to HQ; this file only
// decides which step is visible. Without JavaScript every step is visible and the form posts the ordinary way.
const form = document.querySelector('form[data-apply]');

if (form) {
  const $ = (sel) => form.querySelector(sel);
  const $$ = (sel) => [...form.querySelectorAll(sel)];
  // One saved draft per page (2026-12-18): /apply/ and /partner-with-us/ must not resume each other's step.
  const KEY = 'av_apply' + (location.pathname === '/work-with-us/' ? '' : ':' + location.pathname);
  const steps = $$('[data-step]');
  const top = $('[data-apply-top]');
  const bar = $$('[data-apply-bar] li');
  const count = $('[data-apply-count]');
  const nav = $('[data-apply-nav]');
  const back = $('[data-apply-back]');
  const next = $('[data-apply-next]');
  const nextLabel = $('[data-apply-next-label]');
  const need = $('[data-apply-need]');
  const send = $('.apply__send');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const err = $('.form__error');
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  let idx = 0;
  let arrowed = false; // the last choice came from an arrow key, so do not move on by itself

  const fields = (step) => [...step.querySelectorAll('input:not([type=hidden]), textarea')];
  const badValue = (el) => {
    const v = el.value.trim();
    if (el.type === 'email') return !EMAIL.test(v);
    if (el.type === 'tel') return v.replace(/\D/g, '').length < 10; // HQ refuses fewer than 10 digits
    return !v;
  };
  const answered = (step) =>
    fields(step).some((el) => (el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value.trim()));
  const requiredDone = (step) =>
    step.hasAttribute('data-required') &&
    fields(step).every((el) => {
      return !el.required || !badValue(el);
    }) &&
    answered(step);
  const ready = (step) => (step.hasAttribute('data-required') ? requiredDone(step) : true);
  // A step can depend on an earlier single-choice answer (data-when-field / data-when-value): it is skipped, and its own
  // answer cleared, unless that choice is picked. Steps without the attributes are always live.
  const live = (step) => {
    const field = step.dataset.whenField;
    if (!field) return true;
    return $$(`input[name="${CSS.escape(field)}"]`).some((el) => el.checked && el.value === step.dataset.whenValue);
  };
  const liveSteps = () => steps.filter(live);
  const clearDead = () => {
    for (const s of steps) if (!live(s)) for (const el of fields(s)) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = false; else el.value = ''; }
  };
  // A skipped conditional step can still send a fixed answer (data-when-else): the back office labels an individual
  // applicant from team_size "Just me", which nobody is asked any more. It is sent only once the deciding question is answered.
  const syncElse = () => {
    for (const s of steps) {
      const value = s.dataset.whenElse;
      const name = fields(s)[0]?.name;
      if (value === undefined || !name) continue;
      let h = $(`input[type=hidden][data-else-for="${CSS.escape(name)}"]`);
      if (!h) {
        h = document.createElement('input');
        h.type = 'hidden';
        h.name = name;
        h.value = value;
        h.dataset.elseFor = name;
        form.append(h);
      }
      const decided = $$(`input[name="${CSS.escape(s.dataset.whenField)}"]`).some((el) => el.checked);
      h.disabled = live(s) || !decided;
    }
  };
  /** The next live step from i in direction dir, or i itself if there is none. */
  const seek = (i, dir) => {
    for (let j = i; j >= 0 && j < steps.length; j += dir) if (live(steps[j])) return j;
    return dir > 0 ? steps.findLastIndex(live) : steps.findIndex(live);
  };

  // ---- remember answers across a refresh (this tab only) ------------------------------------------------------
  const save = () => {
    try {
      const data = {};
      for (const el of $$('input:not([type=hidden]), textarea')) {
        if (el.name === 'company') continue; // honeypot
        if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) (data[el.name] ||= []).push(el.value); }
        else if (el.value) data[el.name] = el.value;
      }
      sessionStorage.setItem(KEY, JSON.stringify({ idx, data }));
    } catch {}
  };
  const restore = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (!saved) return;
      for (const el of $$('input:not([type=hidden]), textarea')) {
        const v = saved.data[el.name];
        if (v === undefined) continue;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = v.includes(el.value);
        else el.value = v;
      }
      idx = Math.min(Number(saved.idx) || 0, steps.length - 1);
    } catch {}
  };
  const MARKET_KEY = KEY + ':market';
  const forget = () => { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(MARKET_KEY); } catch {} };

  // ---- showing one step ---------------------------------------------------------------------------------------
  const show = (i, focus = true, dir = 1) => {
    clearDead();
    syncElse();
    if (err) err.hidden = true; // an old message must not follow the visitor to another question
    idx = seek(Math.max(0, Math.min(i, steps.length - 1)), dir);
    const shown = liveSteps();
    const pos = shown.indexOf(steps[idx]);
    const last = pos === shown.length - 1;
    steps.forEach((s, j) => {
      s.hidden = j !== idx;
      s.classList.toggle('is-active', j === idx);
    });
    bar.forEach((li, j) => { li.hidden = !live(steps[j]); li.classList.toggle('is-done', j < idx); li.classList.toggle('is-now', j === idx); });
    count.textContent = `Question ${pos + 1} of ${shown.length}`;
    const badge = steps[idx].querySelector('.astep__n');
    if (badge) badge.textContent = String(pos + 1).padStart(2, '0');
    top.hidden = false;
    nav.hidden = false; // Back stays on the last step
    next.hidden = last;
    need.hidden = last;
    send.hidden = !last;
    back.hidden = pos === 0;
    updateNext();
    if (focus) {
      const h = steps[idx].querySelector('.aq');
      h?.focus({ preventScroll: true });
      if (!reduced) steps[idx].scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    save();
  };
  const updateNext = () => {
    const s = steps[idx];
    const required = s.hasAttribute('data-required');
    const ok = ready(s);
    const has = answered(s);
    next.disabled = required && !ok;
    nextLabel.textContent = required || has ? 'Next' : 'Skip';
    next.classList.toggle('btn--primary', required || has);
    next.classList.toggle('btn--ghost', !(required || has));
    need.textContent = required && !ok ? (s.dataset.step === 'needs' ? 'Pick at least one to continue.' : 'This one is required.') : '';
  };

  // ---- wiring -------------------------------------------------------------------------------------------------
  next.addEventListener('click', () => show(idx + 1));
  back.addEventListener('click', () => show(idx - 1, true, -1));
  form.addEventListener('input', () => { updateNext(); save(); if (err) err.hidden = true; });
  form.addEventListener('change', (e) => {
    updateNext();
    save();
    // A single-choice question moves on by itself after a short beat.
    // Arrow keys select a radio as they move, so a keyboard user would be pushed on before reaching their choice.
    const byArrow = arrowed;
    arrowed = false;
    // Only if the visitor is still on the same question when the beat ends (a quick tap on Next must not skip one).
    const at = idx;
    if (steps[idx].hasAttribute('data-auto') && e.target.type === 'radio' && !byArrow) setTimeout(() => { if (idx === at) show(idx + 1); }, reduced ? 0 : 260);
  });
  form.addEventListener('keydown', (e) => {
    const t = e.target;
    arrowed = t.type === 'radio' && /^Arrow/.test(e.key);
    const typing = t.matches('input[type=text], input[type=email], input[type=tel], input[type=url], textarea');
    // Enter means Next until the last question. On a choice it would otherwise send the form past unanswered questions.
    const choosing = t.type === 'radio' || t.type === 'checkbox';
    if (e.key === 'Enter' && ((typing && !t.matches('textarea')) || choosing) && send.hidden) {
      e.preventDefault();
      if (!next.disabled) show(idx + 1);
      return;
    }
    if (!typing && /^[1-9]$/.test(e.key)) {
      const chip = steps[idx].querySelectorAll('.achip input')[Number(e.key) - 1];
      if (chip) { chip.checked = chip.type === 'radio' ? true : !chip.checked; chip.dispatchEvent(new Event('change', { bubbles: true })); }
    }
  });
  // forms.js validates and posts; when it sends the visitor to the thanks page, the saved answers go with it.
  form.addEventListener('submit', (e) => {
    syncElse();
    // If a required step was skipped by editing the DOM, go there instead of posting a half application.
    const bad = steps.findIndex((s) => live(s) && s.hasAttribute('data-required') && !requiredDone(s));
    if (bad >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      show(bad);
      // Say which answer is missing: forms.js never runs here, so without this the button just does nothing.
      const el = fields(steps[bad]).find((f) => f.required && badValue(f));
      const label = { name: 'name', email: 'email', phone: 'phone number', location: 'city and state', business: 'company name' }[el?.name] || 'answer';
      if (err) {
        err.textContent = !el ? 'Pick one to continue.' : el.value.trim() ? (el.type === 'tel' ? 'Please enter a 10-digit phone number with the area code.' : 'Please check your email address.') : `Please add your ${label}.`;
        err.hidden = false;
      }
      el?.focus();
    }
  });
  form.addEventListener('av:sent', forget);

  restore();
  // A job page links here as /apply/?market=<slug>. The form carries its open markets in data-markets; an unknown value
  // is ignored. The answer stays editable, and nothing is filled in over what the visitor already typed.
  try {
    const markets = JSON.parse(form.dataset.markets || '{}');
    const market = new URLSearchParams(location.search).get('market') || '';
    const loc = form.elements.location;
    // The market this tab came in on is remembered with the draft, so a return to /apply/ without ?market= keeps it.
    let before = '';
    try { before = sessionStorage.getItem(MARKET_KEY) || ''; } catch {}
    if (!Object.hasOwn(markets, before)) before = '';
    const now = Object.hasOwn(markets, market) ? market : '';
    if (loc && now) {
      // Fill it when it is empty, or when it still holds the city an earlier job link filled in. Anything the visitor
      // typed themselves is left alone, even if it happens to be an open market.
      if (!loc.value.trim() || (before && loc.value.trim() === markets[before])) loc.value = markets[now];
      try { sessionStorage.setItem(MARKET_KEY, now); } catch {}
    }
    const from = now || before;
    if (from && form.elements.found) form.elements.found.value = `Job page: ${markets[from]}`;
  } catch {}
  show(idx, false);
}
