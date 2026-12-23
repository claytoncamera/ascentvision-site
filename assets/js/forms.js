// Forms: attribution (last non-direct touch + first touch) and submit with a no-JS fallback.
// Attribution: the last non-direct touch of the visit (UTMs, click IDs, outside referrer, landing page) is kept in
// sessionStorage and the very first visit in localStorage, then copied into the hidden fields of any form on submit.
// conversion_page is the path of the page that posted the form, which can differ from the landing page.
document.documentElement.classList.add('js');

const KEY = 'av_touch';
const CLICK_IDS = ['gclid', 'msclkid', 'fbclid', 'ttclid', 'li_fat_id'];
const TOUCH_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'landing', ...CLICK_IDS];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const store = (s) => { try { return s(); } catch { return null; } };
const params = new URLSearchParams(location.search);
const stripQuery = (url) => {
  try { const u = new URL(url); return u.origin + u.pathname; } catch { return ''; }
};
const touch = {
  utm_source: params.get('utm_source') || '',
  utm_medium: params.get('utm_medium') || '',
  utm_campaign: params.get('utm_campaign') || '',
  utm_term: params.get('utm_term') || '',
  utm_content: params.get('utm_content') || '',
  referrer: document.referrer && !document.referrer.startsWith(location.origin) ? stripQuery(document.referrer) : '',
  landing: location.pathname,
  at: new Date().toISOString(),
};
for (const k of CLICK_IDS) touch[k] = params.get(k) || '';
// Last non-direct touch wins: a visit that carries UTMs, a click ID or an outside referrer replaces the stored one; a
// plain internal page view never overwrites a tagged one.
const tagged = (t) => Boolean(t && (t.utm_source || t.utm_medium || t.utm_campaign || t.utm_term || t.utm_content || t.referrer || CLICK_IDS.some((k) => t[k])));
const session = store(() => JSON.parse(sessionStorage.getItem(KEY) || 'null'));
if (!session || tagged(touch)) store(() => sessionStorage.setItem(KEY, JSON.stringify(touch)));
if (!store(() => localStorage.getItem(KEY + '_first'))) store(() => localStorage.setItem(KEY + '_first', JSON.stringify(touch)));

function fillSource(form) {
  const s = store(() => JSON.parse(sessionStorage.getItem(KEY) || 'null')) || touch;
  const first = store(() => localStorage.getItem(KEY + '_first')) || '';
  for (const k of TOUCH_KEYS)
    if (form.elements[k]) form.elements[k].value = s[k] || '';
  if (form.elements.first_touch) form.elements.first_touch.value = first;
  if (form.elements.conversion_page) form.elements.conversion_page.value = location.pathname;
}

const showError = (form, text) => {
  const err = form.querySelector('.form__error');
  if (!err) return;
  err.textContent = text;
  err.hidden = false;
};

// ---- submit ------------------------------------------------------------------
function initSubmit(form) {
  // Back from the thanks page can restore this page with the button still disabled.
  addEventListener('pageshow', (e) => { const b = form.querySelector('button[type=submit]'); if (e.persisted && b) b.disabled = false; });
  form.addEventListener('submit', async (e) => {
    fillSource(form);
    const missing = [...form.querySelectorAll('[required]')].find((el) => {
      if (el.type === 'radio' || el.type === 'checkbox') return !form.querySelector(`[name="${CSS.escape(el.name)}"]:checked`);
      return !el.value.trim();
    });
    if (missing) {
      e.preventDefault();
      // A label that already starts with "Your" would read "your your name".
      const what = (missing.closest('label')?.querySelector('span')?.textContent || 'details').trim().toLowerCase().replace(/^your\s+/, '');
      showError(form, 'Please fill in your ' + what + '.');
      missing.focus();
      return;
    }
    const email = form.elements.email;
    if (email && email.value.trim() && !EMAIL.test(email.value.trim())) {
      e.preventDefault();
      showError(form, 'Name and a valid email are required.');
      email.focus();
      return;
    }
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;
    const body = new URLSearchParams(new FormData(form));
    try {
      const res = await fetch(form.action, { method: 'POST', body, headers: { Accept: 'application/json' } });
      if (!res.ok) {
        let message = '';
        try {
          const data = await res.json();
          if (data && typeof data.error === 'string') message = data.error.trim();
        } catch {}
        if (btn) btn.disabled = false;
        // 4xx is a validation or request problem HQ already named; only a network failure or 5xx keeps the connection line.
        if (res.status >= 400 && res.status < 500) showError(form, message || 'That did not go through. Please check your details and try again.');
        else showError(form, 'That did not go through. Check your connection and try again.');
        return;
      }
      form.dispatchEvent(new Event('av:sent')); // apply.js clears the answers it kept for a refresh
      location.href = form.elements.return.value;
    } catch {
      if (btn) btn.disabled = false;
      showError(form, 'That did not go through. Check your connection and try again.');
    }
  });
}

for (const form of document.querySelectorAll('form[data-form]')) {
  initSubmit(form);
}
