/* Mini CRM demo: kanban + KPIs + SVG weekly chart. Data in localStorage only. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'nanoit-demo-crm-v1';
  var STAGES = ['new', 'contacted', 'offer', 'won', 'lost'];
  /* Schwarz-Gold: von neutralem Warmgrau (neu) zu hellem Gold (gewonnen), Verloren bleibt neutral. */
  var DOTS = { new: '#8a7f6a', contacted: '#b8862f', offer: '#e8c06a', won: '#f8e8b4', lost: '#6b6560' };
  var SOURCES = ['website', 'whatsapp', 'phone', 'referral', 'google'];
  var DAY = 86400000;

  // [company, contact, value, source, stage, days ago, note]
  var SEED = [
    ['Café Morgenrot', 'Jana P.', 1250, 'website', 'offer', 8, 'Service contract for 2 espresso machines.'],
    ['Bäckerei Sonnenkorn', 'Mehmet A.', 2400, 'referral', 'contacted', 9, 'Oven door seals + yearly maintenance.'],
    ['Yoga Studio Kranich', 'Lea S.', 380, 'whatsapp', 'new', 1, 'Washing machine is leaking.'],
    ['Hotel Seeblick Nord', 'Front office', 4900, 'phone', 'offer', 15, 'Maintenance for 12 minibars.'],
    ['Familie Brandt', 'Ute B.', 190, 'google', 'won', 12, 'Dishwasher pump replaced.'],
    ['Kita Pusteblume', 'Frau Weber', 860, 'website', 'contacted', 2, 'Check of dryer and washing machine.'],
    ['Oskar M.', 'Oskar M.', 140, 'whatsapp', 'lost', 22, 'Fridge too old — bought a new one.'],
    ['Salon Schnittpunkt', 'Aylin K.', 320, 'google', 'new', 0, 'Hood dryer does not heat.'],
    ['Pension Lindenhof', 'Herr Vogt', 1780, 'referral', 'won', 26, 'Laundry room, 3 machines.'],
    ['Food Truck „Rollende Gabel“', 'Sam R.', 540, 'whatsapp', 'offer', 6, 'Deep fryer thermostat.'],
    ['Nina L.', 'Nina L.', 160, 'website', 'won', 33, 'Oven door hinge.'],
    ['Büro Quadrat GmbH', 'Facility team', 2950, 'phone', 'new', 4, 'Coffee machines on 3 floors.'],
    ['Familie Okafor', 'Chidi O.', 230, 'google', 'contacted', 18, 'Washing machine error E18.'],
    ['Waschsalon Blubb', 'Dennis H.', 3600, 'referral', 'offer', 20, 'Maintenance plan, 10 machines.'],
    ['Eisdiele Polarstern', 'Giulia R.', 1100, 'website', 'lost', 40, 'Chose a cheaper offer.'],
    ['Peter Z.', 'Peter Z.', 110, 'whatsapp', 'won', 47, 'Cooker hood fan.'],
    ['Restaurant Zum Anker', 'Kitchen team', 2200, 'phone', 'won', 52, 'Cold room compressor.'],
    ['Coworking Hafenkante', 'Mia T.', 690, 'website', 'new', 2, 'Dishwasher in the shared kitchen.']
  ];

  function seed() {
    var now = Date.now();
    return SEED.map(function (r, i) {
      return { id: 'L' + (i + 1), co: r[0], person: r[1], value: r[2], source: r[3], stage: r[4], created: now - r[5] * DAY - i * 37 * 60000,
        phone: '+49 160 000 ' + String(1000 + i * 37).slice(-4), note: r[6] };
    });
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.leads)) return d.leads;
    } catch (e) { /* ignore */ }
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, leads: leads })); } catch (e) { /* ignore */ } }

  var leads = load();
  save();
  var filter = { q: '', src: '' };
  var flashId = null;
  var editing = null;
  var introPulse = true; // one-time soft highlight of the key KPIs on open / reset

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money0(n) { return I.money(n, 0); }
  function ago(ts) {
    var days = Math.floor((startOfDay(Date.now()) - startOfDay(ts)) / DAY);
    return new Intl.RelativeTimeFormat(I.locale, { numeric: 'auto' }).format(-days, 'day');
  }
  function startOfDay(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function visible() {
    var q = filter.q.trim().toLowerCase();
    return leads.filter(function (l) {
      if (filter.src && l.source !== filter.src) return false;
      if (!q) return true;
      return (l.co + ' ' + l.person + ' ' + l.note).toLowerCase().indexOf(q) >= 0;
    });
  }

  /* ---------- KPIs ---------- */
  function renderKpis(list, pulse) {
    var today = startOfDay(Date.now()), d7 = today - 6 * DAY, d14 = today - 13 * DAY;
    var week = list.filter(function (l) { return l.created >= d7; }).length;
    var prev = list.filter(function (l) { return l.created >= d14 && l.created < d7; }).length;
    var won = list.filter(function (l) { return l.stage === 'won'; });
    var lost = list.filter(function (l) { return l.stage === 'lost'; }).length;
    var closed = won.length + lost;
    var open = list.filter(function (l) { return ['new', 'contacted', 'offer'].indexOf(l.stage) >= 0; });
    var sum = function (a) { return a.reduce(function (s, l) { return s + (+l.value || 0); }, 0); };
    var conv = closed ? Math.round(won.length / closed * 100) + ' %' : '—';
    // The two key numbers lead and are softly highlighted: pipeline value and conversion.
    var KEY = { k_pipe: 1, k_conv: 1 };
    var tiles = [
      ['k_pipe', money0(sum(open)), t('k_pipe_sub', { n: open.length })],
      ['k_conv', conv, t('k_conv_sub', { won: won.length, closed: closed })],
      ['k_week', String(week), t('k_week_sub', { n: prev })],
      ['k_won', money0(sum(won)), t('k_won_sub', { n: won.length })]
    ];
    $('kpis').innerHTML = tiles.map(function (k) {
      var key = KEY[k[0]];
      return '<div class="kpi' + (key ? ' kpi-key' : '') + (key && pulse ? ' pulse' : '') + '"><p class="kpi-label">' + esc(t(k[0])) + '</p><p class="kpi-value" data-kpi="' + k[0] + '">' + esc(k[1]) + '</p><p class="kpi-sub">' + esc(k[2]) + '</p></div>';
    }).join('');
  }

  /* ---------- Chart (single series, 8 weekly bars) ---------- */
  function weeks(list) {
    var today = startOfDay(Date.now()), out = [];
    for (var w = 7; w >= 0; w--) {
      var start = today - (w * 7 + 6) * DAY, end = today - w * 7 * DAY + DAY;
      var inW = list.filter(function (l) { return l.created >= start && l.created < end; });
      out.push({ start: start, n: inW.length, won: inW.filter(function (l) { return l.stage === 'won'; }).length });
    }
    return out;
  }
  function renderChart(list) {
    var data = weeks(list);
    var wrap = $('chart');
    var W = Math.max(280, Math.round(wrap.clientWidth || 600)), H = 220;
    var m = { l: 30, r: 8, t: 22, b: 30 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var max = Math.max(4, Math.max.apply(null, data.map(function (d) { return d.n; })));
    max = Math.ceil(max / 2) * 2;
    var step = iw / data.length, bw = Math.min(44, step * 0.56);
    var fmtD = new Intl.DateTimeFormat(I.locale, { day: 'numeric', month: 'short' });
    var narrow = W < 460;
    var s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(t('chart_h')) + '">';
    for (var g = 0; g <= max; g += max / 2) {
      var gy = m.t + ih - g / max * ih;
      s += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + gy + '" y2="' + gy + '"/>';
      s += '<text class="axis" x="' + (m.l - 8) + '" y="' + (gy + 4) + '" text-anchor="end">' + g + '</text>';
    }
    data.forEach(function (d, i) {
      var cx = m.l + step * i + step / 2, h = d.n / max * ih, y = m.t + ih - h, x = cx - bw / 2;
      var r = Math.min(4, h / 2, bw / 2);
      var label = t('week_of', { d: fmtD.format(d.start) }) + ': ' + t('tip', { n: d.n, won: d.won });
      s += '<g class="col" data-i="' + i + '">';
      if (d.n > 0) s += '<path class="bar" d="M' + x + ' ' + (m.t + ih) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + bw - r) + 'Q' + (x + bw) + ' ' + y + ' ' + (x + bw) + ' ' + (y + r) + 'V' + (m.t + ih) + 'Z"/>';
      s += '<rect class="bar-hit" tabindex="0" role="img" aria-label="' + esc(label) + '" x="' + (cx - step / 2 + 2) + '" y="' + m.t + '" width="' + (step - 4) + '" height="' + ih + '" rx="6"/>';
      if (i === data.length - 1 || d.n === max) s += '<text class="val" x="' + cx + '" y="' + (y - 6) + '" text-anchor="middle">' + d.n + '</text>';
      if (!narrow || i % 2 === 1) s += '<text class="axis" x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(fmtD.format(d.start)) + '</text>';
      s += '</g>';
    });
    s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (m.t + ih) + '" y2="' + (m.t + ih) + '" stroke="rgba(232,192,106,.35)" stroke-width="1"/></svg>';
    s += '<div class="tip" id="tip" hidden></div>';
    wrap.innerHTML = s;
    wrap._data = data; wrap._geo = { m: m, step: step, ih: ih, max: max };

    $('chart-table').innerHTML = '<table><thead><tr><th scope="col">' + esc(t('th_week')) + '</th><th scope="col">' + esc(t('th_leads')) + '</th><th scope="col">' + esc(t('th_won')) + '</th></tr></thead><tbody>' +
      data.map(function (d) { return '<tr><td>' + esc(fmtD.format(d.start)) + '</td><td>' + d.n + '</td><td>' + d.won + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function showTip(i) {
    var wrap = $('chart'), d = wrap._data[i], g = wrap._geo, tip = $('tip');
    if (!d) return;
    var fmtD = new Intl.DateTimeFormat(I.locale, { day: 'numeric', month: 'short' });
    tip.innerHTML = '<strong>' + esc(t('week_of', { d: fmtD.format(d.start) })) + '</strong><br>' + esc(t('tip', { n: d.n, won: d.won }));
    tip.hidden = false;
    var cx = g.m.l + g.step * i + g.step / 2, y = g.m.t + g.ih - d.n / g.max * g.ih;
    var W = wrap.clientWidth, tw = tip.offsetWidth;
    var left = Math.min(Math.max(cx, tw / 2 + 4), W - tw / 2 - 4);
    tip.style.left = left + 'px'; tip.style.top = Math.max(y, tip.offsetHeight + 14) + 'px';
    wrap.querySelectorAll('g.col').forEach(function (el) { el.classList.toggle('on', +el.getAttribute('data-i') === i); });
  }
  function hideTip() {
    var tip = $('tip'); if (tip) tip.hidden = true;
    $('chart').querySelectorAll('g.col.on').forEach(function (el) { el.classList.remove('on'); });
  }
  $('chart').addEventListener('mouseover', function (e) { var g = e.target.closest('g.col'); if (g) showTip(+g.getAttribute('data-i')); });
  $('chart').addEventListener('mouseleave', hideTip);
  $('chart').addEventListener('focusin', function (e) { var g = e.target.closest('g.col'); if (g) showTip(+g.getAttribute('data-i')); });
  $('chart').addEventListener('focusout', hideTip);

  /* ---------- Board ---------- */
  var ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
  function card(l) {
    var si = STAGES.indexOf(l.stage);
    var prev = STAGES[si - 1], next = STAGES[si + 1];
    return '<li class="lead-card' + (flashId === l.id ? ' flash' : '') + '" draggable="true" data-id="' + l.id + '">' +
      '<button type="button" class="lead-open" data-open="' + l.id + '" aria-label="' + esc(t('open_lead', { co: l.co })) + '">' +
      '<span class="lead-co">' + esc(l.co) + '</span>' + (l.person && l.person !== l.co ? '<span class="lead-person">' + esc(l.person) + '</span>' : '') + '</button>' +
      '<div class="lead-meta"><span class="lead-val">' + esc(money0(+l.value || 0)) + '</span><span class="lead-src">' + esc(t('src_' + l.source)) + ' · ' + esc(ago(l.created)) + '</span></div>' +
      '<div class="lead-moves">' +
      '<button type="button" class="icon-btn" data-move="' + l.id + '" data-to="' + (prev || '') + '"' + (prev ? ' aria-label="' + esc(t('move_to', { co: l.co, stage: t('st_' + prev) })) + '"' : ' disabled aria-hidden="true" tabindex="-1"') + '>' + ARROW_L + '</button>' +
      '<button type="button" class="icon-btn" data-move="' + l.id + '" data-to="' + (next || '') + '"' + (next ? ' aria-label="' + esc(t('move_to', { co: l.co, stage: t('st_' + next) })) + '"' : ' disabled aria-hidden="true" tabindex="-1"') + '>' + ARROW_R + '</button>' +
      '</div></li>';
  }
  function renderBoard(list) {
    $('board').innerHTML = STAGES.map(function (st) {
      var items = list.filter(function (l) { return l.stage === st; }).sort(function (a, b) { return b.created - a.created; });
      var total = items.reduce(function (s, l) { return s + (+l.value || 0); }, 0);
      return '<section class="col-stage" data-stage="' + st + '" style="--dot:' + DOTS[st] + '" aria-label="' + esc(t('st_' + st)) + '">' +
        '<div class="col-head"><h3>' + esc(t('st_' + st)) + ' <span class="sr">(' + items.length + ')</span></h3><span class="col-count" aria-hidden="true">' + items.length + ' · ' + esc(money0(total)) + '</span></div>' +
        '<ul class="cards">' + (items.length ? items.map(card).join('') : '<li class="empty-col">' + esc(t('empty_col')) + '</li>') + '</ul></section>';
    }).join('');
  }
  function renderSources() {
    var sel = $('src');
    sel.innerHTML = '<option value="">' + esc(t('all_sources')) + '</option>' + SOURCES.map(function (s) {
      return '<option value="' + s + '"' + (filter.src === s ? ' selected' : '') + '>' + esc(t('src_' + s)) + '</option>';
    }).join('');
  }
  function render() {
    var list = visible();
    renderKpis(list, introPulse);
    introPulse = false;
    renderChart(list);
    renderBoard(list);
    var info = list.length === leads.length ? t('showing_all', { total: leads.length }) : t('showing', { n: list.length, total: leads.length });
    if (lastMsg) info = lastMsg + ' ' + info;
    $('filter-info').textContent = info;
  }
  var lastMsg = '';

  function move(id, to, focusAfter) {
    var l = leads.filter(function (x) { return x.id === id; })[0];
    if (!l || STAGES.indexOf(to) < 0 || l.stage === to) return;
    l.stage = to;
    flashId = id;
    lastMsg = t('moved', { co: l.co, stage: t('st_' + to) });
    save(); render();
    if (focusAfter) {
      var btn = document.querySelector('[data-open="' + id + '"]');
      if (btn) btn.focus();
    }
    setTimeout(function () { flashId = null; }, 50);
  }

  $('board').addEventListener('click', function (e) {
    var mv = e.target.closest('[data-move]');
    if (mv && mv.getAttribute('data-to')) return move(mv.getAttribute('data-move'), mv.getAttribute('data-to'), true);
    var op = e.target.closest('[data-open]');
    if (op) openDialog(op.getAttribute('data-open'));
  });

  // HTML5 drag & drop (desktop). Touch users use the arrow buttons.
  var dragId = null;
  $('board').addEventListener('dragstart', function (e) {
    var c = e.target.closest('.lead-card'); if (!c) return;
    dragId = c.getAttribute('data-id');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dragId); } catch (err) { /* ignore */ }
    c.classList.add('dragging');
  });
  $('board').addEventListener('dragend', function (e) {
    var c = e.target.closest('.lead-card'); if (c) c.classList.remove('dragging');
    document.querySelectorAll('.col-stage.drop').forEach(function (el) { el.classList.remove('drop'); });
  });
  $('board').addEventListener('dragover', function (e) {
    var col = e.target.closest('.col-stage'); if (!col || !dragId) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.col-stage.drop').forEach(function (el) { if (el !== col) el.classList.remove('drop'); });
    col.classList.add('drop');
  });
  $('board').addEventListener('drop', function (e) {
    var col = e.target.closest('.col-stage'); if (!col) return;
    e.preventDefault();
    var id = dragId || e.dataTransfer.getData('text/plain');
    dragId = null;
    move(id, col.getAttribute('data-stage'));
  });

  /* ---------- Filters & buttons ---------- */
  $('q').addEventListener('input', function () { filter.q = this.value; lastMsg = ''; render(); });
  $('src').addEventListener('change', function () { filter.src = this.value; lastMsg = ''; render(); });
  $('reset').addEventListener('click', function () {
    leads = seed(); save();
    filter = { q: '', src: '' }; $('q').value = ''; lastMsg = '';
    introPulse = true;
    renderSources(); render();
  });
  $('add').addEventListener('click', function () { openDialog(null); });

  /* ---------- Dialog ---------- */
  var dlg = $('dlg');
  function openDialog(id) {
    editing = id ? leads.filter(function (x) { return x.id === id; })[0] : null;
    var l = editing || { co: '', person: '', phone: '', value: 500, source: 'website', stage: 'new', note: '', created: Date.now() };
    $('dlg-title').textContent = t(editing ? 'dlg_edit' : 'dlg_new');
    function opts(list, cur, prefix) { return list.map(function (v) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(t(prefix + v)) + '</option>'; }).join(''); }
    $('dlg-body').innerHTML =
      '<label class="field full"><span>' + esc(t('l_co')) + '</span><input name="co" required maxlength="60" value="' + esc(l.co) + '"></label>' +
      '<label class="field"><span>' + esc(t('l_person')) + '</span><input name="person" maxlength="60" value="' + esc(l.person) + '"></label>' +
      '<label class="field"><span>' + esc(t('l_phone')) + '</span><input name="phone" type="tel" maxlength="30" value="' + esc(l.phone) + '"></label>' +
      '<label class="field"><span>' + esc(t('l_value')) + '</span><input name="value" type="number" min="0" step="any" inputmode="numeric" value="' + esc(l.value) + '"></label>' +
      '<label class="field"><span>' + esc(t('l_source')) + '</span><select name="source">' + opts(SOURCES, l.source, 'src_') + '</select></label>' +
      '<label class="field full"><span>' + esc(t('l_stage')) + '</span><select name="stage">' + opts(STAGES, l.stage, 'st_') + '</select></label>' +
      '<label class="field full"><span>' + esc(t('l_note')) + '</span><textarea name="note" maxlength="400">' + esc(l.note) + '</textarea></label>' +
      (editing ? '<p class="dlg-info">' + esc(t('l_created', { d: ago(l.created) })) + '</p>' : '') +
      '<p class="dlg-err" id="dlg-err" role="alert"></p>';
    dlg.showModal();
    var first = dlg.querySelector('input[name="co"]');
    if (first) first.focus();
  }
  $('dlg-form').addEventListener('input', function () { var er = $('dlg-err'); if (er) er.textContent = ''; });
  $('dlg-form').addEventListener('submit', function (e) {
    var sub = e.submitter;
    if (!sub || sub.value !== 'save') return;
    var f = e.target, co = f.co.value.trim(), val = Number(f.value.value);
    var err = !co ? t('err_co') : (!isFinite(val) || val < 0 || f.value.value === '') ? t('err_value') : '';
    if (err) { e.preventDefault(); $('dlg-err').textContent = err; return; }
    var data = { co: co, person: f.person.value.trim(), phone: f.phone.value.trim(), value: Math.round(val), source: f.source.value, stage: f.stage.value, note: f.note.value.trim() };
    if (editing) { Object.assign(editing, data); flashId = editing.id; }
    else {
      var id = 'L' + Date.now().toString(36);
      leads.push(Object.assign({ id: id, created: Date.now() }, data));
      flashId = id;
    }
    lastMsg = '';
    save(); render();
    setTimeout(function () { flashId = null; }, 50);
  });

  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { renderChart(visible()); }, 120); });
  I.onChange(function () { lastMsg = ''; renderSources(); render(); });
  renderSources();
  render();
})();
