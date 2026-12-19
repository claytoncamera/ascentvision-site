/* Embeddable fiber coverage table from Ascent Vision LLC.
   Loads the published JSON for the US state table or the Florida county table and draws it in the host page.
   No storage, no cookies, and no requests other than that JSON file. */
(function () {
  var LIVE = 'https://ascentvision.org';
  var DATASETS = {
    us: {
      path: '/research/us-fiber-expansion-2026/us-fiber-expansion-2026.json',
      page: 'https://ascentvision.org/research/us-fiber-expansion-2026/',
      noun: 'state',
      nounPlural: 'states',
      searchLabel: 'Filter by state',
      caption: 'Residential fiber availability by state, FCC filings as of June 30, 2026, with NTIA BEAD allocations.',
      columns: [
        { key: 'geography_name', label: 'State', kind: 'name' },
        { key: 'residential_units', label: 'Residential units', kind: 'int' },
        { key: 'fiber_pct_100_20', label: 'Fiber at 100/20', kind: 'pct' },
        { key: 'fiber_units_100_20_calculated', label: 'Fiber units at 100/20', kind: 'int' },
        { key: 'bead_allocation_dollars', label: 'BEAD allocation', kind: 'dollars' }
      ]
    },
    florida: {
      path: '/research/florida-fiber-expansion-2026/florida-fiber-expansion-2026.json',
      page: 'https://ascentvision.org/research/florida-fiber-expansion-2026/',
      noun: 'county',
      nounPlural: 'counties',
      searchLabel: 'Filter by county',
      caption: 'Residential fiber availability by Florida county, FCC filings as of June 30, 2026, with BEAD fiber locations.',
      columns: [
        { key: 'geography_name', label: 'County', kind: 'name' },
        { key: 'residential_units', label: 'Residential units', kind: 'int' },
        { key: 'fiber_pct_100_20', label: 'Fiber at 100/20', kind: 'pct' },
        { key: 'fiber_units_100_20_calculated', label: 'Fiber units at 100/20', kind: 'int' },
        { key: 'bead_fiber_locations', label: 'BEAD fiber locations', kind: 'int' }
      ]
    }
  };
  var FIPS = {
    AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06', CO: '08', CT: '09', DE: '10', DC: '11', FL: '12',
    GA: '13', HI: '15', ID: '16', IL: '17', IN: '18', IA: '19', KS: '20', KY: '21', LA: '22', ME: '23',
    MD: '24', MA: '25', MI: '26', MN: '27', MS: '28', MO: '29', MT: '30', NE: '31', NV: '32', NH: '33',
    NJ: '34', NM: '35', NY: '36', NC: '37', ND: '38', OH: '39', OK: '40', OR: '41', PA: '42', RI: '44',
    SC: '45', SD: '46', TN: '47', TX: '48', UT: '49', VT: '50', VA: '51', WA: '53', WV: '54', WI: '55',
    WY: '56'
  };
  var CSS = [
    ':host { display: block; font: 16px/1.45 "Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif; color: #111418; }',
    '.av-ft { box-sizing: border-box; }',
    '.av-ft *, .av-ft *::before, .av-ft *::after { box-sizing: border-box; }',
    '.av-ft__toolbar { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: end; margin: 0 0 12px; }',
    '.av-ft__label { display: block; font-weight: 650; font-size: 0.92rem; margin: 0 0 4px; }',
    '.av-ft__input { width: min(100%, 280px); padding: 8px 10px; border: 1px solid rgba(17,20,24,.28); border-radius: 8px; font: inherit; background: #fff; color: inherit; }',
    '.av-ft__status { margin: 0; color: #5b626b; font-size: 0.92rem; }',
    '.av-ft__wrap { overflow-x: auto; }',
    '.av-ft table { width: 100%; border-collapse: collapse; min-width: 520px; background: #fff; }',
    '.av-ft caption { caption-side: bottom; text-align: left; padding-top: 8px; color: #5b626b; font-size: 0.88rem; }',
    '.av-ft th, .av-ft td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid rgba(17,20,24,.14); }',
    '.av-ft thead th { font-weight: 750; border-bottom: 2px solid #111418; }',
    '.av-ft tbody th { font-weight: 650; white-space: nowrap; }',
    '.av-ft .av-ft__num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.av-ft tr.av-ft__hq th, .av-ft tr.av-ft__hq td { background: #e7eef8; }',
    '.av-ft__foot { margin: 12px 0 0; font-size: 0.92rem; }',
    '.av-ft__foot a { color: #2557e8; }',
    '.av-ft__error { margin: 0; color: #8a1c1c; }'
  ].join('');

  function currentScript() {
    if (document.currentScript) return document.currentScript;
    var scripts = document.querySelectorAll('script[src*="fiber-table.js"]');
    return scripts.length ? scripts[scripts.length - 1] : null;
  }

  function localHost() {
    var host = (location.hostname || '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }

  function jsonUrls(spec) {
    var urls = [];
    var script = currentScript();
    if (localHost()) urls.push(spec.path);
    urls.push(LIVE + spec.path);
    if (script && script.src) {
      try {
        var origin = new URL(script.src, location.href).origin;
        var fromScript = origin + spec.path;
        if (urls.indexOf(fromScript) < 0) urls.push(fromScript);
      } catch (e) {}
    }
    if (urls.indexOf(spec.path) < 0) urls.push(spec.path);
    return urls;
  }

  function fetchJson(urls) {
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.reject(new Error('The fiber table could not load.'));
      var url = urls[i++];
      return fetch(url, { credentials: 'omit' }).then(function (res) {
        if (!res.ok) return next();
        return res.json();
      }).catch(function () { return next(); });
    }
    return next();
  }

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }
  function fmtPct(n) {
    return Number(n).toFixed(2) + '%';
  }
  function fmtDollars(s) {
    var parts = String(s).split('.');
    var whole = Number(parts[0]).toLocaleString('en-US');
    var frac = (parts[1] || '00').padEnd(2, '0');
    return whole + '.' + frac + ' dollars';
  }
  function cellText(col, row) {
    var v = row[col.key];
    if (col.kind === 'int') return fmtInt(v);
    if (col.kind === 'pct') return fmtPct(v);
    if (col.kind === 'dollars') return fmtDollars(v);
    return String(v == null ? '' : v);
  }

  function matchesState(row, wanted) {
    if (!wanted) return true;
    var q = String(wanted).trim();
    if (!q) return true;
    var upper = q.toUpperCase();
    var digits = q.length >= 1 && q.length <= 2 && Number(q) === Math.floor(Number(q)) && Number(q) >= 0;
    var fips = FIPS[upper] || (digits ? q.padStart(2, '0') : '');
    if (fips && String(row.geography_id) === fips) return true;
    return String(row.geography_name).toLowerCase() === q.toLowerCase();
  }

  function mount(host) {
    if (host.getAttribute('data-av-fiber-ready') === '1') return;
    host.setAttribute('data-av-fiber-ready', '1');
    var dataset = (host.getAttribute('data-dataset') || 'us').toLowerCase();
    var spec = DATASETS[dataset];
    var shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '';
    var style = document.createElement('style');
    style.textContent = CSS;
    shadow.appendChild(style);
    var root = document.createElement('div');
    root.className = 'av-ft';
    shadow.appendChild(root);
    if (!spec) {
      root.innerHTML = '<p class="av-ft__error">Choose data-dataset="us" or data-dataset="florida".</p>';
      return;
    }

    var limitAttr = host.getAttribute('data-limit');
    var limit = limitAttr ? parseInt(limitAttr, 10) : 0;
    if (!(limit > 0)) limit = 0;
    var stateFilter = host.getAttribute('data-state') || '';

    root.innerHTML = '<p class="av-ft__status">Loading the fiber table…</p>';

    fetchJson(jsonUrls(spec)).then(function (data) {
      var rows = Array.isArray(data.rows) ? data.rows.slice() : [];
      if (dataset === 'us' && stateFilter) rows = rows.filter(function (r) { return matchesState(r, stateFilter); });
      if (dataset === 'florida' && stateFilter && String(stateFilter).toUpperCase() !== 'FL' && String(stateFilter) !== '12' && String(stateFilter).toLowerCase() !== 'florida') {
        rows = [];
      }

      var toolbar = document.createElement('div');
      toolbar.className = 'av-ft__toolbar';
      var field = document.createElement('div');
      var label = document.createElement('label');
      label.className = 'av-ft__label';
      label.setAttribute('for', 'av-ft-filter');
      label.textContent = spec.searchLabel;
      var input = document.createElement('input');
      input.className = 'av-ft__input';
      input.id = 'av-ft-filter';
      input.type = 'search';
      input.setAttribute('autocomplete', 'off');
      field.appendChild(label);
      field.appendChild(input);
      var status = document.createElement('p');
      status.className = 'av-ft__status';
      status.setAttribute('aria-live', 'polite');
      toolbar.appendChild(field);
      toolbar.appendChild(status);

      var wrap = document.createElement('div');
      wrap.className = 'av-ft__wrap';
      var table = document.createElement('table');
      var caption = document.createElement('caption');
      caption.textContent = spec.caption;
      table.appendChild(caption);
      var thead = document.createElement('thead');
      var hr = document.createElement('tr');
      spec.columns.forEach(function (col) {
        var th = document.createElement('th');
        th.scope = 'col';
        th.textContent = col.label;
        if (col.kind !== 'name') th.className = 'av-ft__num';
        hr.appendChild(th);
      });
      thead.appendChild(hr);
      table.appendChild(thead);
      var tbody = document.createElement('tbody');
      table.appendChild(tbody);
      wrap.appendChild(table);

      var foot = document.createElement('p');
      foot.className = 'av-ft__foot';
      foot.appendChild(document.createTextNode('Source: Ascent Vision LLC, '));
      var home = document.createElement('a');
      home.href = 'https://ascentvision.org';
      home.textContent = 'ascentvision.org';
      foot.appendChild(home);
      foot.appendChild(document.createTextNode(' (CC BY 4.0). Figures: '));
      var page = document.createElement('a');
      page.href = spec.page;
      page.textContent = data.title || spec.page;
      foot.appendChild(page);
      foot.appendChild(document.createTextNode('.'));

      function render() {
        var q = input.value.trim().toLowerCase();
        var shown = rows.filter(function (r) {
          return !q || String(r.geography_name).toLowerCase().indexOf(q) >= 0;
        });
        if (limit) shown = shown.slice(0, limit);
        tbody.innerHTML = '';
        shown.forEach(function (row) {
          var tr = document.createElement('tr');
          if (row.hq_state || row.hq_county) tr.className = 'av-ft__hq';
          spec.columns.forEach(function (col, idx) {
            var cell = document.createElement(idx === 0 ? 'th' : 'td');
            if (idx === 0) cell.scope = 'row';
            else cell.className = 'av-ft__num';
            var text = cellText(col, row);
            if (idx === 0 && (row.hq_state || row.hq_county)) text += ' (Tallahassee, FL)';
            cell.textContent = text;
            tr.appendChild(cell);
          });
          tbody.appendChild(tr);
        });
        var total = rows.length;
        status.textContent = shown.length + ' of ' + total + ' ' + (total === 1 ? spec.noun : spec.nounPlural);
      }

      input.addEventListener('input', render);
      root.innerHTML = '';
      root.appendChild(toolbar);
      root.appendChild(wrap);
      root.appendChild(foot);
      render();
    }).catch(function () {
      root.innerHTML = '<p class="av-ft__error">The fiber table could not load.</p>';
    });
  }

  function boot() {
    var nodes = document.querySelectorAll('[data-av-fiber-table]');
    for (var i = 0; i < nodes.length; i++) mount(nodes[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
