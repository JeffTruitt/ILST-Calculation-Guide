/* ILST Calculation Guide
 * Static, no backend. Pages are generated from the JSON in content/.
 * To add a calculation: add content/<id>.json and its images, then set
 * "guide": "<id>" on its table in content/assumption-tables.json.
 * Product group pages (content with `tabs`) are listed in content/pages.json; a page shows in the nav
 * only when its file loads. Each may add content/queries/<key>.json and content/tables/<key>.json.
 * Routes: #<calc-id>--<step>, #<page-key>--<tab>  and  #queries
 */
(function () {
  'use strict';

  var STEPS = [
    { key: 'what',          label: 'What it is',     title: 'What it is' },
    { key: 'input',         label: 'Input in ILST',  title: 'Input in ILST',  icon: 'empyrean' },
    { key: 'result',        label: 'Result in ILST', title: 'Result in ILST', icon: 'empyrean' },
    { key: 'snowflake',     label: 'Snowflake',      title: 'Snowflake',      icon: 'snowflake' },
    { key: 'excel-inputs',  label: 'Excel inputs',   title: 'Excel inputs',   icon: 'excel' },
    { key: 'excel-results', label: 'Excel results',  title: 'Excel results',  icon: 'excel' },
    { key: 'trace',         label: 'Trace one account', title: 'Trace one account', needs: 'trace' }
  ];
  // a step with `needs` shows only for a calculation whose content has that step;
  // a page whose content has `tabs` shows those instead, each drawn by partsBody;
  // a tab with "kind": "assumption" carries the assumption marker, "kind": "results" the results marker
  var TAB_KINDS = { assumption: 'Input assumption', results: 'Run results' };
  function stepsFor(calc) {
    if (calc.tabs) return calc.tabs.map(function (t) {
      return { key: t.key, label: t.label, title: t.title || t.label, tab: t, icon: TAB_KINDS[t.kind] ? t.kind : '' };
    });
    return STEPS.filter(function (s) { return !s.needs || (calc.steps && calc.steps[s.needs]); });
  }

  var state = {
    tables: null,      // assumption-tables.json
    queries: null,     // queries.json
    tableDoc: null,    // tables.json
    pagesDoc: null,    // pages.json
    pages: [],         // pages.json entries whose file loaded, in pages.json order
    calcs: {},         // id -> content json
    inst: 'all',       // nav filter
    open: '',          // open query id
    copied: '',        // last copied query id
    search: ''         // query search text
  };

  var $nav = document.getElementById('nav');
  var $body = document.getElementById('body');
  var $title = document.getElementById('top-title');
  var $step = document.getElementById('top-step');

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function getJSON(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return r.json();
    });
  }
  function letter(i) { return String.fromCharCode(65 + i); }
  function h2(text, ic) {
    return '<h2 class="h2' + (ic ? ' h2-ico' : '') + '">' + (ic ? icon(ic) : '') + '<span>' + esc(text) + '</span></h2>';
  }
  function rulesTable(cols, rows, widths) {
    var head = cols.map(function (c, i) {
      return '<th scope="col"' + (widths ? ' style="width:' + widths[i] + '"' : '') + '>' + esc(c) + '</th>';
    }).join('');
    var body = rows.map(function (r) {
      return '<tr><th scope="row">' + esc(r[0]) + '</th>' +
        r.slice(1).map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="scroll-x"><table class="t"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  // every icon in the guide; content JSON names them ("empyrean", "excel", "snowflake", "assumption")
  var ICONS = {
    db: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"></ellipse><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"></path><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"></path></svg>',
    xls: '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:8px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path><path d="M8 13l4 5M12 13l-4 5"></path></svg>',
    copy: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V5a2 2 0 0 1 2-2h10"></path></svg>',
    // Empyrean / ILST: where to see it in the application
    empyrean: '<svg class="ico" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5" fill="#1a2942"></rect><path d="M8 6.5h8.5M8 12h6M8 17.5h8.5M8 6.5v11" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"></path><circle cx="18.2" cy="12" r="1.7" fill="#4682b4"></circle></svg>',
    excel: '<svg class="ico" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="4" fill="#107c41"></rect><path d="M7.5 6.8l9 10.4M16.5 6.8l-9 10.4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"></path></svg>',
    snowflake: '<svg class="ico" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#29b5e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"></path><path d="M9.5 3.6L12 6l2.5-2.4M9.5 20.4L12 18l2.5 2.4M3.7 10.3l3.2-.9-.9-3.2M17.9 17.7l-.8-3.1 3.2-.9M3.7 13.7l3.2.9-.9 3.2M17.9 6.3l-.8 3.1 3.2.9"></path></svg>',
    // an input assumption, as opposed to the positions it applies to
    assumption: '<svg class="ico ico-asm" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h8M18 7h2M4 17h2M12 17h8"></path><circle cx="15" cy="7" r="2.6"></circle><circle cx="9" cy="17" r="2.6"></circle></svg>',
    // what a run produces, as opposed to what goes into it
    results: '<svg class="ico ico-res" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 21h18"></path><path d="M6 17v-5M11 17V6M16 17v-8M20.5 17v-3"></path></svg>'
  };
  function icon(name) { return ICONS[name] || ''; }
  // "A = b × (1 − haircut[scenario, leaf])" -> bold left side, subscript the bracket
  function formulaLine(s) {
    var i = s.indexOf(' = ');
    var left = i > -1 ? s.slice(0, i) : '';
    var right = i > -1 ? s.slice(i + 3) : s;
    var r = esc(right).replace(/\[([^\]]+)\]/g, '<sub>$1</sub>');
    return '<div>' + (left ? '<b>' + esc(left) + '</b> = ' : '') + r + '</div>';
  }
  function instrumentOf(calc) {
    var t = (state.tables.instrumentTypes || []).filter(function (x) { return x.id === calc.instrumentType; })[0];
    return t ? t.name : '';
  }

  /* ---------- screenshot with markers ---------- */
  function shot(src, alt, markers, caption) {
    var m = (markers || []).map(function (k) {
      return '<span class="marker" aria-hidden="true" style="left:' + k.x + '%;top:' + k.y + '%">' + k.n + '</span>';
    }).join('');
    return '<figure class="shot"><div class="shot-frame"><img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy">' + m +
      '</div><figcaption>' + (caption ? esc(caption) + ' ' : '') +
      '<a href="' + esc(src) + '" target="_blank" rel="noopener">Open full size ↗</a></figcaption></figure>';
  }
  function markerLegend(markers) {
    var rows = markers.map(function (k) {
      return '<tr><th scope="row"><span class="marker-key">' + k.n + '</span><span class="sr-only"> marker ' + k.n + '</span></th>' +
        '<td style="font-weight:600;color:#1a2942">' + esc(k.label) + '</td><td>' + esc(k.text) + '</td></tr>';
    }).join('');
    return '<div class="scroll-x"><table class="t"><thead><tr><th scope="col" style="width:8%">#</th><th scope="col" style="width:30%">On the screen</th><th scope="col">What to do or read</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function slot(path) {
    return '<div class="slot" role="img" aria-label="Screenshot not available yet"><b>Screenshot coming</b><span>' + esc(path.join(' › ')) + ' is not in the ILST dev build yet.</span></div>';
  }

  /* ---------- left navigation ---------- */
  function renderNav(route) {
    var types = state.tables.instrumentTypes;
    var inst = state.inst;
    var shown = types.filter(function (g) { return inst === 'all' || g.id === inst; });
    var seen = {}, items = [];
    shown.forEach(function (g) {
      g.tables.forEach(function (t) {
        var key = t.name + '|' + (t.code || '');
        if (seen[key]) return; seen[key] = 1;
        items.push(t);
      });
    });
    var live = 0;
    var list = items.map(function (t) {
      if (t.guide) {
        live++;
        var on = route.calc === t.guide;
        return '<li><a class="nav-item' + (on ? ' on' : '') + '" href="#' + esc(t.guide) + '--what"' + (on ? ' aria-current="page"' : '') + '><span>' + esc(t.name) + '</span><span class="nav-badge">Guide</span></a></li>';
      }
      return '<li><span class="nav-item" aria-disabled="true" title="Guide coming later"><span>' + esc(t.name) + '</span><span class="sr-only"> (guide coming later)</span></span></li>';
    }).join('');
    var options = '<option value="all">All instrument types</option>' + types.map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (g.id === inst ? ' selected' : '') + '>' + esc(g.name) + '</option>';
    }).join('');
    var note = shown.length === 1 && shown[0].note ? '<div class="nav-note">' + esc(shown[0].note) + '</div>' : '';
    var n = items.length;
    var pages = state.pages;
    var pagesLabel = (state.pagesDoc || {}).pagesLabel;
    var pageList = pages.length ? '<div class="nav-pages">' + (pagesLabel ? '<div class="eyebrow">' + esc(pagesLabel) + '</div>' : '') +
      '<ul class="nav-list">' + pages.map(function (pg) {
        var on = route.calc === pg.key;
        var first = stepsFor(state.calcs[pg.key])[0].key;
        return '<li><a class="nav-item' + (on ? ' on' : '') + '" href="#' + esc(pg.key) + '--' + esc(first) + '"' + (on ? ' aria-current="page"' : '') + '><span>' + esc(pg.name) + '</span></a></li>';
      }).join('') + '</ul></div>' : '';
    // the assumption-table list and its instrument filter show only while assumption-tables.json lists a table
    var tablesNav = n ?
        '<div class="nav-filter"><label class="eyebrow" for="inst">Instrument type</label>' +
          '<select id="inst">' + options + '</select>' +
          '<span class="nav-count">' + n + (n === 1 ? ' assumption table' : ' assumption tables') + (live ? ' · ' + live + ' with a guide' : '') + '</span></div>' +
        '<details class="nav-tables" id="nav-tables"' + (navOpen() ? ' open' : '') + '><summary>Assumption tables</summary>' +
        '<ul class="nav-list">' + list + '</ul>' + note + '</details>' +
        '<p class="nav-foot">Every table is entered per scenario (' + esc(state.tables.scenarios.join(', ')) + '). Each guide follows the same steps.</p>' : '';
    $nav.innerHTML =
      '<nav class="nav" aria-label="Guide pages">' +
        '<a class="nav-q' + (route.page === 'queries' ? ' on' : '') + '" href="#queries">' + icon('db') + '<span class="grow">Snowflake queries</span><span aria-hidden="true">›</span></a>' +
        pageList + navReference(route) + tablesNav +
      '</nav>';
    if (!n) return;
    document.getElementById('inst').addEventListener('change', function (e) {
      state.inst = e.target.value;
      state.navOpen = true;
      renderNav(route);
    });
    document.getElementById('nav-tables').addEventListener('toggle', function (e) {
      state.navOpen = e.target.open;
    });
  }
  // reference pages (e.g. the Dictionary), listed under referenceLabel in assumption-tables.json
  function navReference(route) {
    var refs = state.tables.reference || [];
    if (!refs.length) return '';
    return '<div class="nav-pages">' + (state.tables.referenceLabel ? '<div class="eyebrow">' + esc(state.tables.referenceLabel) + '</div>' : '') +
      '<ul class="nav-list">' + refs.map(function (pg) {
        var on = route.calc === pg.guide;
        return '<li><a class="nav-item' + (on ? ' on' : '') + '" href="#' + esc(pg.guide) + '"' + (on ? ' aria-current="page"' : '') + '><span>' + esc(pg.name) + '</span></a></li>';
      }).join('') + '</ul></div>';
  }
  // open on wide screens; on phones closed until the user opens it
  function navOpen() {
    if (typeof state.navOpen === 'boolean') return state.navOpen;
    return !window.matchMedia('(max-width: 760px)').matches;
  }

  /* ---------- query list ---------- */
  function queryList(opts) {
    // opts: { scope: group name | 'all', search: bool, ids: optional list of query ids to show }
    var all = state.queries.queries;
    var pool = all.filter(function (q) {
      return (opts.scope === 'all' || q.group === opts.scope) && (!opts.ids || opts.ids.indexOf(q.id) > -1);
    });
    var s = opts.search ? state.search.toLowerCase().trim() : '';
    var hits = pool.filter(function (q) {
      return !s || (q.title + ' ' + q.purpose + ' ' + q.group + ' ' + q.sql).toLowerCase().indexOf(s) > -1;
    });
    var groups = [];
    hits.forEach(function (q) { if (groups.indexOf(q.group) < 0) groups.push(q.group); });
    var url = workspaceUrl();
    var cats = state.queries.categories || [];
    var html = groups.map(function (g) {
      // labels follow the full group order so "query P1" or "query A" means the same thing everywhere
      var row = function (q) {
        var L = queryLabel(q);
        var open = state.open === q.id;
        var done = state.copied === q.id;
        return '<div class="ql-row' + (open ? ' open' : '') + '">' +
          '<div class="ql-line">' +
            '<button type="button" class="ql-toggle" data-toggle="' + esc(q.id) + '" aria-expanded="' + open + '">' +
              '<span class="ql-letter" aria-label="Query ' + L + '">' + L + '</span>' +
              '<span class="ql-text"><span class="ql-title">' + esc(q.title) + '</span><span class="ql-purpose">' + esc(q.purpose) + '</span></span>' +
              '<span class="ql-action">' + (open ? 'HIDE SQL' : 'SHOW SQL') + '</span>' +
            '</button>' +
            '<div class="ql-quick"><button type="button" class="copy-btn' + (done ? ' done' : '') + '" data-copy="' + esc(q.id) + '" aria-label="Copy SQL: ' + esc(q.title) + '">' + icon('copy') + (done ? 'Copied' : 'Copy') + '</button></div>' +
          '</div>' +
          (open ? '<div class="ql-open"><pre class="sql">' + esc(q.sql) + '</pre><div class="ql-open-actions">' +
            '<button type="button" class="btn btn-primary' + (done ? ' done' : '') + '" data-copy="' + esc(q.id) + '">' + (done ? 'COPIED' : 'COPY SQL') + '</button>' +
            '<a class="btn btn-secondary" href="' + esc(url) + '" target="_blank" rel="noopener">OPEN SNOWFLAKE ↗</a></div></div>' : '') +
        '</div>';
      };
      var gHits = hits.filter(function (q) { return q.group === g; });
      var body;
      if (gHits.some(function (q) { return q.category; })) {
        body = cats.map(function (c) {
          var cHits = gHits.filter(function (q) { return q.category === c.code; });
          if (!cHits.length) return '';
          return '<div class="ql-cat"><div class="ql-cat-head"><span class="ql-cat-name">' + esc(c.code) + ' · ' + esc(c.name) + '</span>' +
            '<span class="ql-cat-text">' + esc(c.text) + '</span></div>' +
            '<div class="ql-box">' + cHits.map(row).join('') + '</div></div>';
        }).join('');
      } else {
        body = '<div class="ql-box">' + gHits.map(row).join('') + '</div>';
      }
      return '<div class="ql-group"><div class="eyebrow">' + esc(g) + '</div>' + body + '</div>';
    }).join('');
    var search = opts.search ?
      '<div class="ql-search"><label class="eyebrow" for="qsearch">Search queries</label>' +
      '<input id="qsearch" type="search" autocomplete="off" placeholder="Search by name, table or field, e.g. haircut, INVESTMENTS, encumbered" value="' + esc(state.search) + '">' +
      '<span class="nav-count" id="qcount" aria-live="polite">' + hits.length + ' of ' + pool.length + ' queries</span></div>' : '';
    return '<div class="ql" data-ql-scope="' + esc(opts.scope) + '" data-ql-search="' + (opts.search ? 1 : 0) + '"' +
      (opts.ids ? ' data-ql-ids="' + esc(opts.ids.join(' ')) + '"' : '') + '>' + search +
      '<div class="ql-results">' + html + (hits.length ? '' : '<div class="ql-none">No query matches that search.</div>') + '</div></div>';
  }
  /* ---------- tables used (content/tables.json) ---------- */
  function tableItems() {
    var out = [];
    ((state.tableDoc || {}).groups || []).forEach(function (g) {
      g.tables.forEach(function (t) { out.push({ id: 'table-' + t.name, title: t.name, sql: t.sql, t: t, g: g }); });
    });
    return out;
  }
  // names: optional list of table names to show (labels T1… still follow the full list)
  function tableList(names) {
    var items = tableItems();
    var url = workspaceUrl();
    if (names) names.forEach(function (n) {
      if (!items.some(function (x) { return x.t.name === n; })) console.warn('tables.json has no ' + n);
    });
    var groups = (state.tableDoc.groups || []).map(function (g) {
      var inGroup = items.filter(function (x) { return x.g === g && (!names || names.indexOf(x.t.name) > -1); });
      if (!inGroup.length) return '';
      var rows = inGroup.map(function (x) {
        var t = x.t;
        var L = 'T' + (items.indexOf(x) + 1);
        var open = state.open === x.id;
        var done = state.copied === x.id;
        return '<div class="ql-row' + (open ? ' open' : '') + '">' +
          '<div class="ql-line">' +
            '<button type="button" class="ql-toggle" data-toggle="' + esc(x.id) + '" aria-expanded="' + open + '">' +
              '<span class="ql-letter" aria-label="Table ' + L + '">' + L + '</span>' +
              '<span class="ql-text"><span class="ql-title tl-name">' + esc(t.name) + '<span class="tl-where">' + esc(t.schema) + ' · ' + esc(t.kind) + '</span></span>' +
                '<span class="ql-purpose">' + esc(t.row) + ' ' + esc(t.use) + '</span>' +
                '<span class="tl-cols"><b>Key columns</b> ' + esc(t.columns) + '</span></span>' +
              '<span class="ql-action">' + (open ? 'HIDE SQL' : 'SHOW SQL') + '</span>' +
            '</button>' +
            '<div class="ql-quick"><button type="button" class="copy-btn' + (done ? ' done' : '') + '" data-copy="' + esc(x.id) + '" aria-label="Copy SQL: first 100 rows of ' + esc(t.name) + '">' + icon('copy') + (done ? 'Copied' : 'Copy') + '</button></div>' +
          '</div>' +
          (open ? '<div class="ql-open"><pre class="sql">' + esc(t.sql) + '</pre><div class="ql-open-actions">' +
            '<button type="button" class="btn btn-primary' + (done ? ' done' : '') + '" data-copy="' + esc(x.id) + '">' + (done ? 'COPIED' : 'COPY SQL') + '</button>' +
            '<a class="btn btn-secondary" href="' + esc(url) + '" target="_blank" rel="noopener">OPEN SNOWFLAKE ↗</a></div></div>' : '') +
        '</div>';
      }).join('');
      return '<div class="ql-cat"><div class="ql-cat-head"><span class="ql-cat-name">' + esc(g.name) + '</span>' +
        '<span class="ql-cat-text">' + esc(g.text) + '</span></div><div class="ql-box">' + rows + '</div></div>';
    }).join('');
    return '<div class="ql" data-ql-tables="1"' + (names ? ' data-ql-tnames="' + esc(names.join(' ')) + '"' : '') + '>' + groups + '</div>';
  }
  function tablesSection() {
    var d = state.tableDoc;
    if (!d || !(d.groups || []).length) return '';
    return '<section class="tables-used">' + h2(d.title || 'Tables used', 'snowflake') +
      (d.intro ? '<p class="p">' + esc(d.intro) + '</p>' : '') + tableList() + '</section>';
  }
  function workspaceUrl() {
    if (state.queries.workspaceUrl) return state.queries.workspaceUrl;
    var ids = Object.keys(state.calcs);
    for (var i = 0; i < ids.length; i++) {
      var sf = (state.calcs[ids[i]].steps || {}).snowflake;
      if (sf && sf.workspaceUrl) return sf.workspaceUrl;
    }
    return 'https://app.snowflake.com/';
  }
  function refreshQueryLists() {
    Array.prototype.forEach.call(document.querySelectorAll('.ql'), function (el) {
      if (el.getAttribute('data-ql-tables')) {
        var tn = el.getAttribute('data-ql-tnames');
        el.outerHTML = tableList(tn ? tn.split(' ') : null);
        return;
      }
      var opts = { scope: el.getAttribute('data-ql-scope'), search: el.getAttribute('data-ql-search') === '1' };
      if (el.getAttribute('data-ql-ids')) opts.ids = el.getAttribute('data-ql-ids').split(' ');
      if (opts.search) {
        // only redraw results so the search box keeps focus
        var tmp = document.createElement('div');
        tmp.innerHTML = queryList(opts);
        el.querySelector('.ql-results').innerHTML = tmp.querySelector('.ql-results').innerHTML;
        var c = tmp.querySelector('#qcount');
        if (c) el.querySelector('#qcount').textContent = c.textContent;
      } else {
        el.outerHTML = queryList(opts);
      }
    });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); res();
      } catch (e) { rej(e); }
    });
  }
  $body.addEventListener('click', function (e) {
    var v = e.target.closest('[data-copy-value]');
    if (v) {
      copyText(v.getAttribute('data-copy-value')).then(function () {
        v.classList.add('done');
        v.lastChild.textContent = 'Copied';
        clearTimeout(v._t);
        v._t = setTimeout(function () { v.classList.remove('done'); v.lastChild.textContent = v.getAttribute('data-label'); }, 2500);
      }).catch(function () { alertless('Copy failed. Select the SQL and copy it instead.'); });
      return;
    }
    var c = e.target.closest('[data-copy]');
    if (c) {
      var q = state.queries.queries.concat(tableItems()).filter(function (x) { return x.id === c.getAttribute('data-copy'); })[0];
      if (!q) return;
      copyText(q.sql).then(function () {
        state.copied = q.id; refreshQueryLists();
        clearTimeout(copyText._t);
        copyText._t = setTimeout(function () { state.copied = ''; refreshQueryLists(); }, 2500);
      }).catch(function () { alertless('Copy failed. Open the query and select the SQL instead.'); });
      return;
    }
    var t = e.target.closest('[data-toggle]');
    if (t) {
      var id = t.getAttribute('data-toggle');
      state.open = state.open === id ? '' : id;
      refreshQueryLists();
      var again = document.querySelector('[data-toggle="' + id + '"]');
      if (again) again.focus();
    }
  });
  $body.addEventListener('input', function (e) {
    if (e.target.id === 'qsearch') { state.search = e.target.value; refreshQueryLists(); }
  });
  function alertless(msg) { console.warn(msg); }

  /* ---------- shared step chrome ---------- */
  function stepTabs(calc, idx) {
    return '<nav class="tabs" aria-label="Steps">' + stepsFor(calc).map(function (s, i) {
      var on = i === idx;
      var kind = TAB_KINDS[s.icon];
      return '<a class="tab' + (on ? ' on' : '') + (s.icon === 'assumption' ? ' tab-asm' : '') + (s.icon === 'results' ? ' tab-res' : '') + '" href="#' + esc(calc.id) + '--' + s.key + '"' + (on ? ' aria-current="step"' : '') +
        (kind ? ' title="' + kind + '"' : '') + '><span class="num">' + (i + 1) + '</span>' + icon(s.icon) + esc(s.label) +
        (kind ? '<span class="sr-only"> (' + kind.toLowerCase() + ')</span>' : '') + '</a>';
    }).join('') + '</nav>';
  }
  function pager(calc, idx) {
    var steps = stepsFor(calc);
    var prev = idx > 0 ? '<a class="btn btn-secondary" href="#' + esc(calc.id) + '--' + steps[idx - 1].key + '">← PREVIOUS</a>' : '<span></span>';
    var next = idx < steps.length - 1 ? '<a class="btn btn-primary" href="#' + esc(calc.id) + '--' + steps[idx + 1].key + '">NEXT STEP →</a>' : '<span></span>';
    return '<div class="pager">' + prev + next + '</div>';
  }
  function testRail(calc) {
    return '<aside class="rail" aria-label="How to test this calculation">' +
      '<div class="rail-head"><div class="h2">How to test it</div><div>The same check in ILST, Snowflake and Excel</div></div>' +
      '<ol>' + (calc.howToTest || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
      ((calc.ifNoTie || []).length ? '<div class="rail-tie"><div class="eyebrow">If something doesn\'t tie</div><ul>' +
        calc.ifNoTie.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
    '</aside>';
  }
  var SUBTITLES = {
    'what': 'What it is, why ILST applies it, and exactly how it is calculated.',
    'input': 'Where it is entered in ILST, and how to read the table.',
    'result': 'Where it shows up in a run\'s results, and what to check there.',
    'snowflake': 'Where the inputs and results sit in Snowflake, with queries to see them for any environment.',
    'excel-inputs': 'Where it and the positions it applies to are in the Excel worked example.',
    'excel-results': 'Where its results are in the Excel worked example, and how each cell is worked out.',
    'trace': 'One account from its starting balance to the end of the horizon.'
  };

  /* ---------- step bodies ---------- */
  var QUERIES_INTRO = 'Every query runs as copied against Demo Acme dev (project 401, Idiosyncratic). For another environment or project, change the role, warehouse, database and the values in the params block at the top.';
  var XL_CAPTION = 'Screenshot from the Excel worked example (Demo Acme, Idiosyncratic). Your own values will differ.';

  var bodies = {
    'what': function (c) {
      var w = c.steps.what;
      var flow = w.flow.map(function (f, i) {
        var last = i === w.flow.length - 1;
        return (i ? '<span class="flow-arrow" aria-hidden="true">→</span>' : '') +
          '<div class="flow-box' + (last ? ' last' : '') + '"><span class="eyebrow">' + esc(f.label) + '</span><span class="flow-title">' + esc(f.title) + '</span><span class="flow-detail">' + esc(f.detail) + '</span></div>';
      }).join('');
      return '<section class="plain">' + h2('In plain language') + '<p>' + esc(w.plainLanguage) + '</p></section>' +
        h2('How it flows') + '<div class="flow">' + flow + '</div>' +
        (w.trace ? h2(w.trace.title) + (w.trace.text ? '<p class="p">' + esc(w.trace.text) + '</p>' : '') +
          rulesTable(w.trace.columns, w.trace.rows, w.trace.widths) : '') +
        h2('The formula') + '<div class="formula">' + w.formula.map(formulaLine).join('') + '</div>' +
        h2('Which positions count as eligible') +
        rulesTable(['INVESTMENTS field', 'Must be', 'If not'], w.eligibility.map(function (r) { return [r.field, r.mustBe, r.ifNot]; }), ['28%', '22%', '50%']) +
        '<div class="example"><div class="eyebrow">Example · illustration only</div><p>' + esc(w.example) + '</p></div>' +
        h2('Key terms') + rulesTable(['Term', 'Meaning'], w.terms.map(function (t) { return [t.term, t.meaning]; }), ['28%', '72%']) +
        (w.rules ? h2('Rules ILST applies') + '<ul class="check-list">' + w.rules.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (w.regulatory ? h2('Regulatory basis (Reg YY)') + rulesTable(['Section', 'What it requires and how the haircut meets it'], w.regulatory, ['24%', '76%']) : '') +
        sourcesBlock(c);
    },
    'input': function (c) {
      var s = c.steps.ilstInput;
      var path = s.path.map(function (p, i) {
        return i === s.path.length - 1 ? '<span class="here">' + esc(p) + '</span>' : esc(p);
      }).join(' › ');
      return '<div class="crumb">' + path + '</div>' +
        shot(s.screenshot, 'ILST Assumption tables screen, ' + s.path.slice(-2).join(', '), s.markers, 'Screenshot from ILST. The values shown are one bank\'s setup; yours may differ.') +
        markerLegend(s.markers) +
        (s.feeds ? h2('What feeds it') + '<p class="p">' + esc(s.feeds) + '</p>' : '');
    },
    'result': function (c) {
      var r = c.steps.ilstResult;
      var screens = r.screens.map(function (sc, i) {
        var out = h2(letter(i) + ' · ' + sc.path.join(' › '), 'empyrean');
        out += sc.screenshot ? shot(sc.screenshot, 'ILST ' + sc.path.join(' › '), sc.markers, sc.caption || 'Screenshot from ILST.') + (sc.markers ? markerLegend(sc.markers) : '') : slot(sc.path);
        if (sc.columns) out += rulesTable(['Column', 'What it shows'], sc.columns, ['28%', '72%']);
        if (sc.text) out += '<p class="p">' + esc(sc.text) + '</p>';
        return out;
      }).join('');
      return screens + h2('What to check') + '<ul class="check-list">' + r.checks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    },
    'snowflake': function (c) {
      var s = c.steps.snowflake;
      return '<div class="callout"><p>Open the ILST workspace in Snowflake, set the role, warehouse and database for the environment you are testing, then run the queries below.</p>' +
          '<a class="btn btn-primary" href="' + esc(s.workspaceUrl) + '" target="_blank" rel="noopener">OPEN IN SNOWFLAKE ↗</a></div>' +
        shot(s.screenshot, 'Snowflake worksheet header with the role, warehouse and database pickers', s.markers, 'Screenshot from Snowflake, dev environment.') +
        markerLegend(s.markers) +
        h2('Helpful queries', 'snowflake') +
        '<p class="p">' + esc(s.queriesIntro || QUERIES_INTRO) + ' <a href="#queries">See all Snowflake queries</a>.</p>' +
        queryList({ scope: s.queryGroup, search: false }) +
        (s.placeholderNote ? '<div class="notice">' + esc(s.placeholderNote) + ' Run the <b>Setup</b> queries first to confirm the names.</div>' : '') +
        tablesSection();
    },
    'excel-inputs': function (c) {
      return workbookCallout(c, 'Open <b>' + esc((c.excelWorkbook || {}).name || 'the Excel worked example') + '</b>. Blue text on a yellow cell is an input you can change; everything else recalculates from it.') +
        excelBlocks(c.steps.excelInput);
    },
    'excel-results': function (c) {
      return workbookCallout(c, 'Open <b>' + esc((c.excelWorkbook || {}).name || 'the Excel worked example') + '</b> and go to the sheet and range named in each section below.') +
        excelBlocks(c.steps.excelResult);
    },
    // fixed four-part layout: starting point, assumptions applied, daily walk, Excel tie-out
    'trace': function (c) { return partsBody(c.steps.trace); }
  };
  // A part with a `type` is one of the four every tab has, in this order:
  //   explain   { text | paras, formula, table, listTitle, list, example, after }
  //   ilst      { path, text, shots: [{ src, alt, caption, markers }], pending: { path, text }, table, after }
  //   excel     { text, items: [{ image, alt, caption, cells: [{ cell: "Sheet!A1:B2", holds }] }], notPictured: [{ cell, holds }], after }
  //   snowflake { text, set, query (one query id) | queries: [ids], table, after, tables: [table names from tables.json] }
  // Any typed part may add `link: { href, text }`. `title` overrides the heading; the ilst, excel and
  // snowflake headings carry their icon.
  var PART_TITLES = { explain: 'What it is and how it affects results', ilst: 'Where to see it in ILST', excel: 'Where to see it in Excel', snowflake: 'Where to see it in Snowflake' };
  var PART_ICONS = { ilst: 'empyrean', excel: 'excel', snowflake: 'snowflake' };
  function paras(p) {
    return (p.paras || (p.text ? [p.text] : [])).map(function (x) { return '<p class="p">' + esc(x) + '</p>'; }).join('');
  }
  function pending(pd) {
    return '<div class="slot" role="img" aria-label="Screenshot pending: ' + esc((pd.path || []).join(' › ')) + '"><b>Screenshot pending</b>' +
      (pd.path ? '<span>' + esc(pd.path.join(' › ')) + '</span>' : '') + (pd.text ? '<span>' + esc(pd.text) + '</span>' : '') + '</div>';
  }
  var PART_BODIES = {
    explain: function (p) {
      return paras(p) +
        (p.formula ? '<div class="formula">' + p.formula.map(formulaLine).join('') + '</div>' : '') +
        (p.table ? rulesTable(p.table.columns, p.table.rows, p.table.widths) : '') +
        (p.listTitle ? '<h3 class="h3">' + esc(p.listTitle) + '</h3>' : '') +
        (p.list ? '<ul class="check-list">' + p.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (p.after ? '<p class="p">' + esc(p.after) + '</p>' : '') +
        (p.example ? '<div class="example"><div class="eyebrow">' + esc(p.exampleLabel || 'Example · Demo Acme') + '</div><p>' + esc(p.example) + '</p></div>' : '');
    },
    ilst: function (p) {
      var path = (p.path || []).map(function (x, i, a) { return i === a.length - 1 ? '<span class="here">' + esc(x) + '</span>' : esc(x); }).join(' › ');
      return (path ? '<div class="crumb">' + path + '</div>' : '') + paras(p) +
        (p.shots || []).map(function (s) {
          return shot(s.src, s.alt, s.markers, s.caption || 'Screenshot from ILST. The values shown are one bank\'s setup; yours may differ.') +
            (s.markers ? markerLegend(s.markers) : '');
        }).join('') +
        (p.pending ? pending(p.pending) : '') +
        (p.table ? rulesTable(p.table.columns, p.table.rows, p.table.widths) : '');
    },
    excel: function (p) {
      return paras(p) + excelItems(p.items, p.notPictured);
    },
    snowflake: function (p) {
      var ids = p.queries || (p.query ? [p.query] : []);
      var many = ids.length > 1;
      return paras(p) +
        (p.set ? paramsBox(p.set, ids) : '') +
        (p.table ? rulesTable(p.table.columns, p.table.rows, p.table.widths) : '') +
        (ids.length ? queryList({ scope: 'all', search: false, ids: ids }) : '') +
        (p.after ? '<p class="p">' + esc(p.after) + '</p>' : '') +
        (p.tables ? '<h3 class="h3">' + (many ? 'Tables these queries use' : 'Tables this query uses') + '</h3><p class="p">Each one\'s key columns and what ' +
          (many ? 'the queries read' : 'the query reads') + ' from it, with a query that shows its first 100 rows.</p>' +
          tableList(p.tables) : '');
    }
  };
  // numbered parts: typed (above) or free-form with text, a params box, a table and a query list; used by steps.trace and by tabs
  function partsBody(t) {
    var parts = t.parts.map(function (p, i) {
      if (p.type) {
        var body = PART_BODIES[p.type](p);
        if (p.after && p.type !== 'snowflake' && p.type !== 'explain') body += '<p class="p">' + esc(p.after) + '</p>';
        if (p.link) body += '<p class="p"><a href="' + esc(p.link.href) + '">' + esc(p.link.text) + '</a></p>';
        return '<section class="part part-' + esc(p.type) + '">' + h2((i + 1) + ' · ' + (p.title || PART_TITLES[p.type]), PART_ICONS[p.type]) + body + '</section>';
      }
      var out = h2((i + 1) + ' · ' + p.title, p.icon);
      if (p.text) out += '<p class="p">' + esc(p.text) + '</p>';
      if (p.set) out += paramsBox(p.set, p.queries);
      if (p.table) out += rulesTable(p.table.columns, p.table.rows, p.table.widths);
      if (p.items) out += excelItems(p.items, p.notPictured);
      if (p.after) out += '<p class="p">' + esc(p.after) + '</p>';
      if (p.queries) out += queryList({ scope: 'all', search: false, ids: p.queries });
      return out;
    }).join('');
    var notes = (t.notes || []).map(function (n) { return h2(n.title) + '<p class="p">' + esc(n.text) + '</p>'; }).join('');
    return (t.intro ? '<section class="plain">' + h2(t.introTitle || 'The account') + '<p>' + esc(t.intro) + '</p></section>' : '') +
      parts + notes;
  }
  // The stored query's top section (comments, USE lines, the whole params CTE through its closing "),")
  // with the value on each "<value> AS <name>" line replaced where `values` names it.
  // Returns { lines: [{ text, set }], next: the CTE name after params } or null.
  function paramsTop(sql, values) {
    var start = sql.search(/^WITH params AS \(/m);
    if (start < 0) return null;
    var close = /^\),?[ \t]*$/m.exec(sql.slice(start));
    if (!close) return null;
    var end = start + close.index + close[0].length;
    var used = {}, at = 0;
    var lines = sql.slice(0, end).split('\n').map(function (line) {
      var inParams = at >= start;
      at += line.length + 1;
      var m = inParams && /^(\s*(?:SELECT\s+)?)(\S.*?)(\s+)(AS\s+)(\w+)(.*)$/.exec(line);
      if (!m || !Object.prototype.hasOwnProperty.call(values, m[5])) return { text: line, set: false };
      used[m[5]] = 1;
      var v = String(values[m[5]]);
      var pad = Math.max(1, m[2].length + m[3].length - v.length);
      return { text: m[1] + v + new Array(pad + 1).join(' ') + m[4] + m[5] + m[6], set: true };
    });
    Object.keys(values).forEach(function (k) { if (!used[k]) console.warn('params has no ' + k); });
    var after = /^\s*(\w+)\s+AS\s*\(/m.exec(sql.slice(end));
    return { lines: lines, next: after ? after[1] + ' AS (' : '' };
  }
  function queryLabel(q) {
    if (q.label) return q.label;
    var groupAll = state.queries.queries.filter(function (x) { return x.group === q.group; });
    if (!q.category) return letter(groupAll.indexOf(q));
    return q.category + (groupAll.filter(function (x) { return x.category === q.category; }).indexOf(q) + 1);
  }
  // set: { where, paste ("{next}" and "{label}" filled in), legend, values: [{ name, value (SQL literal), note }], queries (default: the part's) }
  function paramsBox(set, partQueries) {
    var vals = set.values || [];
    var map = {};
    vals.forEach(function (v) { map[v.name] = v.value; });
    var blocks = (set.queries || partQueries || []).map(function (id) {
      var q = state.queries.queries.filter(function (x) { return x.id === id; })[0];
      var top = q && paramsTop(q.sql, map);
      if (!top) return '';
      var L = queryLabel(q);
      var text = top.lines.map(function (l) { return l.text; }).join('\n');
      var shown = top.lines.map(function (l) {
        return l.set ? '<span class="sql-set">' + esc(l.text) + '</span>' : esc(l.text);
      }).join('\n');
      var paste = esc(set.paste || '').replace('{next}', '<code>' + esc(top.next) + '</code>').replace('{label}', esc(L));
      return '<div class="params-block">' +
        '<div class="params-block-head"><span class="params-q"><span class="ql-letter">' + esc(L) + '</span><span>' + esc(q.title) + '</span></span>' +
          '<button type="button" class="copy-btn" data-copy-value="' + esc(text) + '" data-label="Copy" aria-label="Copy the top of ' + esc(L) + ' with the values set">' + icon('copy') + 'Copy</button></div>' +
        (paste ? '<p class="params-paste">' + paste + '</p>' : '') +
        '<pre class="sql">' + shown + '</pre></div>';
    }).join('');
    var legend = vals.length ? '<div class="params-legend">' + (set.legend ? '<span>' + esc(set.legend) + '</span>' : '') +
      '<ul>' + vals.map(function (v) {
        return '<li><code>' + esc(v.value) + ' AS ' + esc(v.name) + '</code>' + (v.note ? ' ' + esc(v.note) : '') + '</li>';
      }).join('') + '</ul></div>' : '';
    return '<div class="params"><div class="params-title"><b>' + esc(set.title || 'Set in params') + '</b>' +
      (set.where ? '<span class="params-where">' + esc(set.where) + '</span>' : '') + '</div>' +
      blocks + legend + '</div>';
  }
  function sourcesBlock(c) {
    if (!c.sources) return '';
    return '<div class="sources"><div class="eyebrow">Sources' + (c.sourcesNote ? ' · ' + esc(c.sourcesNote) : '') + '</div><ul>' +
      c.sources.map(function (s) { return '<li><code>' + esc(s.doc) + '</code>' + (s.where ? ' · ' + esc(s.where) : '') + '</li>'; }).join('') + '</ul></div>';
  }
  function workbookCallout(c, text) {
    var wb = c.excelWorkbook;
    if (!wb) return '<p class="p">' + text + '</p>';
    return '<div class="callout"><p>' + text + '</p>' +
      '<a class="btn btn-primary" href="' + esc(wb.href) + '" download="' + esc(wb.name) + '">' + icon('xls') + 'OPEN THE EXCEL WORKBOOK</a></div>';
  }
  // Excel screenshots, each beside a table of only the cells it shows: { image, alt, caption, cells: [{ cell, holds }] };
  // cells cited but not in any screenshot go in a final Not pictured table
  function cellTable(cells) {
    // a long reference may wrap after the sheet name or a comma, never inside a range
    var body = cells.map(function (c) {
      var ref = esc(c.cell).replace(/!/g, '!<wbr>').replace(/, /g, ',<wbr> ');
      return '<tr><th scope="row" class="xl-ref">' + ref + '</th><td>' + esc(c.holds) + '</td></tr>';
    }).join('');
    return '<div class="scroll-x"><table class="t"><thead><tr><th scope="col" style="width:38%">Cell</th>' +
      '<th scope="col" style="width:62%">What it holds</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function excelItems(items, notPictured) {
    return (items || []).map(function (it) {
      return '<div class="xl-item"><div class="xl-item-shot">' + shot(it.image, it.alt || 'Excel worked example', null, it.caption || XL_CAPTION) + '</div>' +
        '<div class="xl-item-cells">' + cellTable(it.cells || []) + '</div></div>';
    }).join('') +
      ((notPictured || []).length ? '<h3 class="h3">Not pictured</h3>' + cellTable(notPictured) : '');
  }
  function excelBlocks(list) {
    return list.map(function (b, i) {
      var out = h2(letter(i) + ' · ' + b.title + ' · ' + b.sheet + '!' + b.range, 'excel');
      out += excelItems([{ image: b.image, alt: 'Excel ' + b.sheet + ' ' + b.range + ': ' + b.title, cells: b.cells }], b.notPictured);
      if (b.text) out += '<p class="p">' + esc(b.text) + '</p>';
      if (b.note) out += '<p class="p">' + esc(b.note) + '</p>';
      return out;
    }).join('');
  }

  /* ---------- pages ---------- */
  function renderStep(calc, stepKey) {
    var steps = stepsFor(calc);
    var idx = steps.map(function (s) { return s.key; }).indexOf(stepKey);
    if (idx < 0) idx = 0;
    var s = steps[idx];
    var inst = instrumentOf(calc);
    $title.textContent = (inst ? inst + ' › ' : '') + calc.name;
    $step.hidden = false;
    $step.textContent = (calc.stepWord || 'Step') + ' ' + (idx + 1) + ' of ' + steps.length;
    document.title = calc.name + ' · ' + (idx + 1) + ' ' + s.title + ' · ILST Calculation Guide';
    var subtitle = s.tab ? s.tab.subtitle : ((s.needs && calc.steps[s.needs].subtitle) || SUBTITLES[s.key]);
    $body.innerHTML =
      '<main class="main" id="main">' +
        '<div class="main-head"><div class="eyebrow">' + esc(calc.title) + '</div>' +
          '<h1' + (s.icon ? ' class="h1-ico"' : '') + '>' + icon(s.icon) + '<span>' + (idx + 1) + ' · ' + esc(s.title) + '</span></h1><p>' + esc(subtitle || '') + '</p>' +
          (s.tab && s.tab.summary ? '<p class="lead">' + esc(s.tab.summary) + '</p>' : '') + '</div>' +
        stepTabs(calc, idx) +
        '<div class="main-body">' + (s.tab ? partsBody(s.tab) : bodies[s.key](calc)) + pager(calc, idx) + '</div>' +
      '</main>' +
      (calc.howToTest ? '<div class="col-rail">' + testRail(calc) + '</div>' : '');
  }
  function renderQueries() {
    $title.textContent = 'Snowflake queries';
    $step.hidden = true;
    document.title = 'Snowflake queries · ILST Calculation Guide';
    var n = state.queries.queries.length;
    $body.innerHTML =
      '<main class="main" id="main">' +
        '<div class="main-head"><div class="page-head-row"><div style="display:flex;flex-direction:column;gap:6px;flex:1 1 360px">' +
          '<div class="eyebrow">Snowflake</div><h1>Snowflake queries</h1>' +
          '<p>All ' + n + ' queries in the guide, for any environment and any bank\'s data. Search, open a query to see its SQL, then copy it into a Snowflake worksheet. ' + esc(state.queries.intro || QUERIES_INTRO) + '</p></div>' +
          '<a class="btn btn-primary" href="' + esc(workspaceUrl()) + '" target="_blank" rel="noopener">OPEN IN SNOWFLAKE ↗</a></div></div>' +
        '<div class="main-body">' + queryList({ scope: 'all', search: true }) +
          ((state.queries.placeholders || []).length ? '<div class="notice">Schema and table names are placeholders until confirmed: ' +
            state.queries.placeholders.map(function (p) { return '<code>&lt;' + esc(p) + '&gt;</code>'; }).join(', ') +
            '. Run <b>Setup</b> queries first to confirm the names.</div>' : '') +
          tablesSection() +
        '</div>' +
      '</main>';
  }

  function parseRoute() {
    // plain #name routes: #queries, #<calc-id>--<step>
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (h === 'queries') return { page: 'queries' };
    var i = h.lastIndexOf('--');
    var calc = i > -1 ? h.slice(0, i) : h;
    var step = i > -1 ? h.slice(i + 2) : 'what';
    if (calc && state.calcs[calc]) return { page: 'step', calc: calc, step: step };
    return null;
  }
  // the first product group page's first tab, else the first calculation's first step
  function firstRoute() {
    var id = state.pages.length ? state.pages[0].key : Object.keys(state.calcs)[0];
    return id + '--' + stepsFor(state.calcs[id])[0].key;
  }

  // redirects in pages.json: a whole hash, or the page part before "--", mapped to a new hash (old links keep working)
  function redirectTo() {
    var map = (state.pagesDoc || {}).redirects || {};
    var h = (location.hash || '').replace(/^#\/?/, '');
    var i = h.lastIndexOf('--');
    var to = Object.prototype.hasOwnProperty.call(map, h) ? map[h] :
      (i > -1 && Object.prototype.hasOwnProperty.call(map, h.slice(0, i)) ? map[h.slice(0, i)] : '');
    return to && to !== h ? to : '';
  }

  function render() {
    var to = redirectTo();
    if (to) { location.replace('#' + to); return; }
    var route = parseRoute();
    if (!route) { location.replace('#' + firstRoute()); return; }
    renderNav(route);
    var calc = state.calcs[route.calc];
    if (route.page === 'queries') renderQueries();
    else if (calc.kind) return renderKind(calc, route.step);
    else renderStep(calc, route.step);
    window.scrollTo(0, 0);
    measureChrome();
  }
  // the frozen header's and tab bar's heights, for the sticky tab bar, the rail and scroll-margin-top in guide.css;
  // remeasured when the web font lands or the header wraps, then the active tab is brought into the bar's view
  function measureChrome() {
    var root = document.documentElement.style;
    var top = document.querySelector('.top');
    var tabs = document.querySelector('.tabs');
    if (top) root.setProperty('--top-h', top.offsetHeight + 'px');
    root.setProperty('--tabs-h', (tabs ? tabs.offsetHeight : 0) + 'px');
    var on = tabs && tabs.querySelector('.tab.on');
    if (on && (on.offsetLeft < tabs.scrollLeft || on.offsetLeft + on.offsetWidth > tabs.scrollLeft + tabs.clientWidth)) {
      on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  window.addEventListener('resize', measureChrome);
  if (window.ResizeObserver) new ResizeObserver(measureChrome).observe(document.querySelector('.top'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureChrome);
  // A page whose content sets "kind" is drawn by window.ILSTGuide.renderers[kind] (e.g. js/dictionary.js):
  // renderer(calc, key, api) returns the page's HTML; the element with id "<calc-id>--<key>" is scrolled to.
  var hook = window.ILSTGuide = window.ILSTGuide || { renderers: {} };
  hook.renderers = hook.renderers || {};
  var api = { esc: esc, h2: h2, icon: icon, rulesTable: rulesTable, formulaLine: formulaLine, explain: function (p) { return PART_BODIES.explain(p); } };
  function renderKind(calc, key) {
    var draw = hook.renderers[calc.kind];
    $title.textContent = calc.name;
    $step.hidden = true;
    document.title = calc.name + ' · ILST Calculation Guide';
    $body.innerHTML = draw ? draw(calc, key, api) :
      '<div class="main"><div class="error">No renderer for "' + esc(calc.kind) + '".</div></div>';
    measureChrome();
    var target = document.getElementById(calc.id + '--' + key);
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  }

  /* ---------- boot ---------- */
  function optional(path) { return getJSON(path).catch(function () { return null; }); }
  // a product group page from pages.json plus its optional fragments; null when the page file doesn't load
  function loadPage(pg) {
    return optional(pg.file || 'content/' + pg.key + '.json').then(function (c) {
      if (!c) return null;
      return Promise.all([optional('content/queries/' + pg.key + '.json'), optional('content/tables/' + pg.key + '.json')])
        .then(function (frag) { return { pg: pg, calc: c, queries: frag[0], tables: frag[1] }; });
    });
  }
  // fragments are appended after queries.json and tables.json, in pages.json order; the first query with an id wins,
  // and a table already listed keeps its existing entry
  function mergeQueries(list, from) {
    var seen = {};
    state.queries.queries.forEach(function (q) { seen[q.id] = 1; });
    (list || []).forEach(function (q) {
      if (seen[q.id]) { console.warn('Duplicate query id ' + q.id + ' in ' + from + '; the first one is kept'); return; }
      seen[q.id] = 1;
      state.queries.queries.push(q);
    });
  }
  function mergeTables(list, pageName) {
    if (!(list || []).length) return;
    if (!state.tableDoc) state.tableDoc = { groups: [] };
    var groups = state.tableDoc.groups = state.tableDoc.groups || [];
    var have = {};
    groups.forEach(function (g) { g.tables.forEach(function (t) { have[t.name] = 1; }); });
    list.forEach(function (t) {
      if (have[t.name]) return;
      have[t.name] = 1;
      var name = t.group || pageName;
      var g = groups.filter(function (x) { return x.name === name; })[0];
      if (!g) { g = { name: name, text: t.groupText || '', tables: [] }; groups.push(g); }
      g.tables.push(t);
    });
  }
  Promise.all([getJSON('content/assumption-tables.json'), getJSON('content/queries.json'),
               optional('content/tables.json'), optional('content/pages.json')])
    .then(function (res) {
      state.tables = res[0];
      state.queries = res[1];
      state.tableDoc = res[2];
      state.pagesDoc = res[3] || { pages: [] };
      var ids = [];
      state.tables.instrumentTypes.forEach(function (g) {
        g.tables.forEach(function (t) { if (t.guide && ids.indexOf(t.guide) < 0) ids.push(t.guide); });
      });
      (state.tables.reference || []).forEach(function (pg) { if (pg.guide && ids.indexOf(pg.guide) < 0) ids.push(pg.guide); });
      return Promise.all([
        Promise.all(ids.map(function (id) { return getJSON('content/' + id + '.json'); })),
        Promise.all((state.pagesDoc.pages || []).map(loadPage))
      ]);
    })
    .then(function (res) {
      res[0].forEach(function (c) { state.calcs[c.id] = c; });
      res[1].forEach(function (p) {
        if (!p) return;
        var c = p.calc;
        if (c.id && c.id !== p.pg.key) console.warn(p.pg.file + ' has id ' + c.id + '; its pages.json key ' + p.pg.key + ' is used');
        c.id = p.pg.key;
        c.name = c.name || p.pg.label;
        c.title = c.title || p.pg.label;
        if (!c.tabs || !c.tabs.length) { console.warn(p.pg.file + ' has no tabs; skipped'); return; }
        state.calcs[c.id] = c;
        state.pages.push({ key: p.pg.key, name: c.name, productGroupId: p.pg.productGroupId });
        mergeQueries((p.queries || {}).queries, 'content/queries/' + p.pg.key + '.json');
        mergeTables((p.tables || {}).tables, c.name);
      });
      window.addEventListener('hashchange', render);
      render();
    })
    .catch(function (err) {
      $title.textContent = 'Could not load the guide';
      $body.innerHTML = '<div class="main"><div class="error">The guide content could not be loaded (' + esc(err.message) + '). If you opened index.html straight from disk, serve the folder instead, e.g. <code>python3 -m http.server</code>.</div></div>';
    });
})();
