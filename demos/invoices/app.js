/* Invoice automation demo: simulated extraction of three built-in fictional invoices. No network. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t;
  var $ = function (id) { return document.getElementById(id); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPEED = reduced ? 0.15 : 1;

  var INV = [
    { id: 'c', file: '2026-447_Flinkwerk-Service.pdf', size: '112 KB (scan)', supplier: 'Flinkwerk Hausgeräte-Service', short: 'Flinkwerk-Service',
      addr: 'Demostraße 9 · 04109 Leipzig', no: '2026-447', date: '2026-12-02', due: '2026-12-16', rate: 19,
      lines: [['Reparatur Spülmaschine, Arbeitszeit (Std.)', 3, 65.00], ['Ersatzteil Laugenpumpe', 1, 149.00], ['Anfahrtspauschale', 1, 35.00]],
      net: 379.00, vat: 72.01, gross: 461.01, iban: 'DE77200400600987654321', conf: [97, 95, 96, 91, 98, 99, 97, 93, 92] },
    { id: 'a', file: 'RE-2026-1187_Papierhaus-Nordlicht.pdf', size: '84 KB', supplier: 'Papierhaus Nordlicht GmbH', short: 'Papierhaus-Nordlicht',
      addr: 'Musterweg 4 · 20095 Hamburg', no: 'RE-2026-1187', date: '2026-11-24', due: '2026-12-08', rate: 19,
      lines: [['Kopierpapier A4, 80 g (Karton)', 10, 24.90], ['Tonerkartusche schwarz XL', 2, 89.50]],
      net: 428.00, vat: 81.32, gross: 509.32, iban: 'DE12500105170000471100', conf: [99, 99, 98, 97, 99, 99, 99, 99, 96] },
    { id: 'b', file: 'INV-88213_Kaffeeland-Roesterei.pdf', size: '61 KB', supplier: 'Kaffeeland Rösterei OHG', short: 'Kaffeeland-Roesterei',
      addr: 'Beispielallee 17 · 50667 Köln', no: 'INV-88213', date: '2026-11-28', due: '2026-12-12', rate: 7,
      lines: [['Espressobohnen „Hafen“, 1 kg', 6, 21.00], ['Filterkaffee „Morgen“, 1 kg', 4, 18.50]],
      net: 200.00, vat: 14.00, gross: 214.00, iban: 'DE55100700000123456789', conf: [98, 97, 99, 94, 99, 98, 99, 99, 97] }
  ];
  var FIELDS = ['supplier', 'no', 'date', 'due', 'net', 'rate', 'vat', 'gross', 'iban'];
  var CHECKS = ['c_lines', 'c_sum', 'c_rate', 'c_dup', 'c_iban'];

  var S, gen = 0;
  function fresh() { return { cur: null, stage: 0, fieldsShown: 0, checksShown: 0, statusKey: '', busy: false, batch: [], folder: [], folderMsg: '' }; }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function deMoney(n) { return n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; }
  function fmtDate(iso, loc) { var p = iso.split('-'); return new Intl.DateTimeFormat(loc || I.locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(+p[0], p[1] - 1, +p[2])); }
  function maskIban(iban) { return iban.slice(0, 4) + ' **** **** **** ' + iban.slice(-4); }
  function maskIbanDoc(iban) { return iban.slice(0, 4) + ' **** **** **** **' + iban.slice(-4, -2) + ' ' + iban.slice(-2); }
  function linesSum(inv) { return r2(inv.lines.reduce(function (a, l) { return a + l[1] * l[2]; }, 0)); }
  function checkResults(inv) {
    var calc = r2(inv.net + inv.vat);
    return {
      c_lines: linesSum(inv) === r2(inv.net),
      c_sum: calc === r2(inv.gross),
      c_rate: (inv.rate === 19 || inv.rate === 7) && r2(inv.net * inv.rate / 100) === r2(inv.vat),
      c_dup: true,
      c_iban: true
    };
  }
  function isOk(inv) { var c = checkResults(inv); return CHECKS.every(function (k) { return c[k]; }); }
  function wait(ms) { var g = gen; return new Promise(function (res, rej) { setTimeout(function () { g === gen ? res() : rej('reset'); }, ms * SPEED); }); }
  function fieldValue(inv, f) {
    switch (f) {
      case 'supplier': return inv.supplier;
      case 'no': return inv.no;
      case 'date': return fmtDate(inv.date);
      case 'due': return fmtDate(inv.due);
      case 'net': return I.money(inv.net);
      case 'rate': return inv.rate + ' %';
      case 'vat': return I.money(inv.vat);
      case 'gross': return I.money(inv.gross);
      case 'iban': return maskIban(inv.iban);
    }
  }

  /* ---------- rendering ---------- */
  var ICON_OK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>';
  var ICON_BAD = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 21h20z"/><path d="M12 10v5"/><path d="M12 18h.01"/></svg>';
  var PDF_ICON = '<svg class="file-icon" viewBox="0 0 44 54" aria-hidden="true"><path d="M4 2h26l12 12v36a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#1b1b1f" stroke="#e8c06a" stroke-width="2"/><path d="M30 2v12h12" fill="none" stroke="#e8c06a" stroke-width="2"/><rect x="6" y="30" width="32" height="14" rx="3" fill="#e8c06a"/><text x="22" y="41" text-anchor="middle" font-size="10" font-weight="700" fill="#140f06" font-family="Arial, sans-serif">PDF</text></svg>';

  function renderFiles() {
    $('files').innerHTML = INV.map(function (inv) {
      var ok = isOk(inv);
      return '<button type="button" class="file" data-inv="' + inv.id + '" aria-pressed="' + (S.cur && S.cur.id === inv.id ? 'true' : 'false') + '"' + (S.busy ? ' disabled' : '') + '>' + PDF_ICON +
        '<span class="file-meta"><span class="file-name">' + esc(inv.file) + '</span><span class="file-sub">' + esc(inv.supplier) + ' · ' + esc(inv.size) + '</span>' +
        '<span class="file-tag ' + (ok ? 'ok' : 'review') + '">' + esc(t(ok ? 'tag_ok' : 'tag_review')) + '</span></span></button>';
    }).join('');
  }

  function renderDoc() {
    var inv = S.cur, el = $('doc');
    if (!inv) { el.className = 'doc'; el.innerHTML = '<div class="doc-empty">' + esc(t('doc_empty')) + '</div>'; return; }
    var hlIdx = S.stage === 2 ? FIELDS[S.fieldsShown - 1] : null;
    var bad = S.checksShown > 1 && !checkResults(inv).c_sum;
    function hl(f, html) {
      var cls = 'hl' + (hlIdx === f ? ' on' : '') + (f === 'gross' && bad ? ' bad' : '');
      return '<span class="' + cls + '" data-f="' + f + '">' + html + '</span>';
    }
    var rows = inv.lines.map(function (l) {
      return '<tr><td>' + esc(l[0]) + '</td><td class="r">' + l[1] + '</td><td class="r p">' + deMoney(l[2]) + '</td><td class="r">' + deMoney(r2(l[1] * l[2])) + '</td></tr>';
    }).join('');
    el.innerHTML = '<div class="scan" aria-hidden="true"></div>' +
      '<div class="inv-head"><div>' + hl('supplier', '<span class="inv-supplier">' + esc(inv.supplier) + '</span>') + '<br>' + esc(inv.addr) + '</div><div class="inv-title">RECHNUNG</div></div>' +
      '<div class="inv-grid"><span>Rechnungsnr.</span><span>' + hl('no', esc(inv.no)) + '</span><span>Datum</span><span>' + hl('date', fmtDate(inv.date, 'de-DE')) + '</span>' +
      '<span>Fällig</span><span>' + hl('due', fmtDate(inv.due, 'de-DE')) + '</span></div>' +
      '<table class="inv-lines"><thead><tr><th>Position</th><th class="r">Menge</th><th class="r p">Preis</th><th class="r">Summe</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="inv-tot"><span>Netto</span><span>' + hl('net', deMoney(inv.net)) + '</span><span>' + hl('rate', 'USt. ' + inv.rate + ' %') + '</span><span>' + hl('vat', deMoney(inv.vat)) + '</span>' +
      '<span class="g">Gesamt</span><span class="g">' + hl('gross', deMoney(inv.gross)) + '</span></div>' +
      '<div class="inv-foot">IBAN ' + hl('iban', maskIbanDoc(inv.iban)) + '<br>Fiktives Unternehmen · Demo-Rechnung</div>';
    el.className = 'doc' + (S.scanning ? ' scanning' : '');
  }

  function renderResult() {
    var inv = S.cur, tb = $('fields').querySelector('tbody');
    var st = $('status');
    st.textContent = S.statusKey ? t(S.statusKey) : '';
    st.className = 'status-line' + (S.statusKey === 's_ok' ? ' ok' : S.statusKey === 's_review' ? ' review' : '');
    if (!inv) { tb.innerHTML = '<tr class="empty-row"><td colspan="3">—</td></tr>'; $('checks').innerHTML = ''; return; }
    var bad = S.checksShown > 1 && !checkResults(inv).c_sum;
    tb.innerHTML = FIELDS.slice(0, S.fieldsShown).map(function (f, i) {
      var c = inv.conf[i];
      return '<tr' + (f === 'gross' && bad ? ' class="bad"' : '') + '><th scope="row">' + esc(t('f_' + f)) + '</th><td>' + esc(fieldValue(inv, f)) + '</td>' +
        '<td><span class="conf' + (c < 95 ? ' low' : '') + '"><i aria-hidden="true"><b style="width:' + c + '%"></b></i>' + c + '&nbsp;%</span></td></tr>';
    }).join('') || '<tr class="empty-row"><td colspan="3">…</td></tr>';
    var res = checkResults(inv);
    $('checks').innerHTML = CHECKS.slice(0, S.checksShown).map(function (k) {
      var ok = res[k], detail = '';
      if (!ok && k === 'c_sum') {
        var calc = r2(inv.net + inv.vat);
        detail = '<span class="detail">' + esc(t('c_sum_bad', { calc: I.money(calc), stated: I.money(inv.gross), diff: I.money(Math.abs(r2(inv.gross - calc))) })) + '</span>';
      }
      return '<li class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? ICON_OK : ICON_BAD) + '<span>' + esc(t(k)) + detail + '</span></li>';
    }).join('');
  }

  function renderPipeline() {
    document.querySelectorAll('#pipeline li').forEach(function (li) {
      var n = +li.getAttribute('data-stage');
      li.className = n === S.stage && S.busy ? 'active' : (n <= S.stage ? 'done' : '');
      if (n === S.stage && S.busy) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function renderBatch() {
    var tb = $('batch').querySelector('tbody');
    tb.innerHTML = S.batch.length ? S.batch.map(function (b) {
      var cls = b.status === 'ok' ? 'ok' : b.status === 'review' ? 'review' : 'sent';
      var L = function (k) { return ' data-label="' + esc(t(k)) + '"'; };
      return '<tr><td' + L('b_supplier') + '>' + esc(b.inv.supplier) + '</td><td' + L('b_no') + '>' + esc(b.inv.no) + '</td><td' + L('b_date') + '>' + fmtDate(b.inv.date) + '</td><td class="num-col"' + L('b_gross') + '>' + I.money(b.inv.gross) + '</td>' +
        '<td' + L('b_status') + '><span class="pill ' + cls + '">' + esc(t('st_' + b.status)) + '</span></td></tr>';
    }).join('') : '<tr class="empty-row"><td colspan="5">' + esc(t('batch_empty')) + '</td></tr>';
    $('csv').disabled = !S.batch.length || S.busy;
    $('send').disabled = !S.batch.length || S.busy;
    var f = $('folder');
    f.hidden = !S.folder.length && !S.folderMsg;
    $('folder-path').textContent = t('folder_path', { month: monthKey() });
    $('folder-list').innerHTML = S.folder.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    $('folder-msg').textContent = S.folderMsg ? S.folderMsg() : '';
  }
  function render() { renderFiles(); renderDoc(); renderResult(); renderPipeline(); renderBatch(); }

  function monthKey() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

  /* ---------- processing ---------- */
  function process(id) {
    if (S.busy) return;
    var inv = INV.filter(function (x) { return x.id === id; })[0];
    S.cur = inv; S.busy = true; S.stage = 1; S.fieldsShown = 0; S.checksShown = 0; S.statusKey = 's_reading'; S.scanning = false;
    render();
    wait(500).then(function () {
      S.stage = 2; S.statusKey = 's_extract'; S.scanning = true; render();
      var chain = wait(450);
      FIELDS.forEach(function () {
        chain = chain.then(function () { S.fieldsShown++; S.scanning = false; renderDoc(); renderResult(); return wait(200); });
      });
      return chain;
    }).then(function () {
      S.stage = 3; S.statusKey = 's_check'; renderDoc(); renderResult(); renderPipeline();
      var chain = wait(250);
      CHECKS.forEach(function () {
        chain = chain.then(function () { S.checksShown++; renderDoc(); renderResult(); return wait(260); });
      });
      return chain;
    }).then(function () {
      var ok = isOk(inv);
      S.stage = 4; S.busy = false; S.statusKey = ok ? 's_ok' : 's_review';
      var existing = S.batch.filter(function (b) { return b.inv.id === inv.id; })[0];
      if (existing) { if (existing.status !== 'sent') existing.status = ok ? 'ok' : 'review'; }
      else S.batch.push({ inv: inv, status: ok ? 'ok' : 'review' });
      render();
    }).catch(function (e) { if (e !== 'reset') throw e; });
  }

  function csvText() {
    var head = ['file', 'supplier', 'invoice_no', 'invoice_date', 'due_date', 'net', 'vat_rate', 'vat', 'gross_stated', 'gross_calculated', 'currency', 'iban_masked', 'status'];
    function dec(n) { return n.toFixed(2).replace('.', ','); }
    function cell(v) { v = String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var rows = S.batch.map(function (b) {
      var i = b.inv;
      return [i.file, i.supplier, i.no, i.date, i.due, dec(i.net), i.rate, dec(i.vat), dec(i.gross), dec(r2(i.net + i.vat)), 'EUR', maskIban(i.iban),
        b.status === 'review' ? 'REVIEW' : b.status === 'sent' ? 'SENT' : 'READY'].map(cell).join(';');
    });
    return '﻿' + [head.join(';')].concat(rows).join('\r\n') + '\r\n';
  }
  function downloadCsv() {
    var blob = new Blob([csvText()], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'demo-invoices-export-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    var n = S.batch.length;
    $('status').textContent = t('csv_done', { n: n });
    $('status').className = 'status-line ok';
  }
  function sendToFolder() {
    var toSend = S.batch.filter(function (b) { return b.status === 'ok'; });
    var held = S.batch.filter(function (b) { return b.status === 'review'; }).length;
    toSend.forEach(function (b) {
      b.status = 'sent';
      S.folder.push(b.inv.date + '_' + b.inv.short + '_' + b.inv.no + '.pdf');
    });
    if (toSend.length) S.folder.push('export_' + monthKey() + '_' + new Date().toTimeString().slice(0, 5).replace(':', '') + '.csv');
    var sent = toSend.length;
    S.folderMsg = function () {
      var m = sent ? t('sent_msg', { n: sent + 1 }) : t('nothing_to_send');
      if (held) m += ' ' + t('held_msg', { n: held });
      return m;
    };
    renderBatch();
  }

  /* ---------- events ---------- */
  $('files').addEventListener('click', function (e) {
    var b = e.target.closest('[data-inv]');
    if (b) process(b.getAttribute('data-inv'));
  });
  $('csv').addEventListener('click', downloadCsv);
  $('send').addEventListener('click', sendToFolder);
  $('reset').addEventListener('click', function () { restart(); });
  I.onChange(render);

  /* ---------- self-playing: auto-run the first built-in invoice ---------- */
  function autorun() {
    if (S.busy || S.cur) return;
    process(INV[0].id);
  }
  function restart() {
    gen++; S = fresh(); render();
    setTimeout(autorun, reduced ? 150 : 450);
  }

  S = fresh();
  render();
  setTimeout(autorun, reduced ? 200 : 650);
  window.__demoCsv = csvText; // exposed for automated checks
})();
