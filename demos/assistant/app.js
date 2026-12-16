/* Scripted AI booking assistant demo: no real AI, no network. Branches + simple keyword matching. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t;
  var chatEl = document.getElementById('chat');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('msg');
  var notifsEl = document.getElementById('notifs');
  var crmEl = document.getElementById('crm');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DELAY = reduced ? 150 : 650;

  var SERVICES = ['cut', 'color', 'mani'];
  var S; // state
  var queue = Promise.resolve();
  var gen = 0; // invalidates pending timers after restart

  function fresh() {
    return { step: 'idle', service: null, slot: null, name: '', phone: '', status: null, messages: [], choices: [], notifs: [], typing: false };
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtSlot(d) {
    return new Intl.DateTimeFormat(I.locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
  }
  function fmtTime(d) { return new Intl.DateTimeFormat(I.locale, { hour: '2-digit', minute: '2-digit' }).format(d); }
  function svcName(id) { return id ? t('svc_' + id) : ''; }

  function slotsFor(service) {
    var times = { cut: ['10:00', '14:30'], color: ['09:30', '13:00'], mani: ['11:00', '16:00'] }[service];
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    while (out.length < 4) {
      d = new Date(d.getTime() + 86400000);
      var wd = d.getDay();
      if (wd === 0) continue; // Sunday closed
      var ts = wd === 6 ? ['10:30', '13:30'] : times;
      for (var i = 0; i < ts.length && out.length < 4; i++) {
        var p = ts[i].split(':'), s = new Date(d); s.setHours(+p[0], +p[1], 0, 0);
        out.push(s);
      }
    }
    return out;
  }

  function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
  var KW = {
    human: ['human', 'person', 'admin', 'manager', 'operator', 'staff', 'real person', 'mensch', 'mitarbeiter', 'personal', 'empfang', 'людин', 'адмін', 'оператор', 'менеджер', 'живий', 'працівник', 'человек', 'админ', 'живой', 'сотрудник'],
    svc_cut: ['haircut', 'hair cut', '=cut', 'hair', 'haar', 'schnitt', 'стриж', 'волос'],
    svc_color: ['colour', 'color', 'dye', 'färb', 'farbe', 'фарбув', 'пофарб', 'окраш', 'покрас'],
    svc_mani: ['mani', 'nail', 'nägel', 'nagel', 'манік', 'нігт', 'маник', 'ногт'],
    prices: ['price', 'cost', 'how much', '€', '=eur', 'preis', 'kost', 'wie viel', 'wieviel', 'ціна', 'ціни', 'варт', 'скільки', 'кошту', 'цен', 'стоим', 'сколько', 'прайс'],
    hours: ['hour', 'open', 'close', 'when are you', 'öffnung', 'geöffnet', 'offen', 'wann', 'годин', 'працюєте', 'відчин', 'графік', 'час', 'работаете', 'открыт', 'график', 'режим'],
    book: ['book', 'appointment', 'slot', 'reserv', 'schedule', 'termin', 'buch', 'запис', 'бронюв', 'заброн', 'бронь', 'забронир', 'слот'],
    thanks: ['thank', 'thx', 'danke', 'дякую', 'дяку', 'спасибо', 'благодар'],
    greet: ['=hi', 'hello', '=hey', 'hallo', 'guten tag', 'moin', 'servus', 'вітаю', 'привіт', 'добрий день', 'доброго', 'привет', 'здравств', 'добрый']
  };
  function has(text, list) {
    return list.some(function (k) {
      // '=word' -> whole word; short keys (<=4 letters) -> must start a word; longer keys -> substring
      if (k.charAt(0) === '=') return new RegExp('(^|[^\\p{L}])' + k.slice(1) + '($|[^\\p{L}])', 'u').test(text);
      if (/^\p{L}{1,4}$/u.test(k)) return new RegExp('(^|[^\\p{L}])' + k, 'u').test(text);
      return text.indexOf(k) >= 0;
    });
  }
  function detect(raw) {
    var x = norm(raw);
    if (has(x, KW.human)) return { intent: 'human' };
    var svc = null;
    ['svc_cut', 'svc_color', 'svc_mani'].forEach(function (k) { if (!svc && has(x, KW[k])) svc = k.slice(4); });
    if (has(x, KW.prices)) return { intent: 'prices', service: svc };
    if (has(x, KW.hours)) return { intent: 'hours' };
    if (has(x, KW.book) || svc) return { intent: 'book', service: svc };
    if (has(x, KW.thanks)) return { intent: 'thanks' };
    if (has(x, KW.greet)) return { intent: 'greet' };
    return { intent: 'unknown' };
  }
  function validName(v) {
    v = v.trim();
    return /^[\p{L}][\p{L}\s.'’-]{1,39}$/u.test(v) && (v.match(/\p{L}/gu) || []).length >= 2;
  }
  function cleanPhone(v) { return v.replace(/[\s()\-/.]/g, ''); }
  function validPhone(v) { return /^\+?\d{7,15}$/.test(cleanPhone(v)); }

  /* ---------- rendering ---------- */
  function msgHTML(m) {
    var vars = m.vars ? m.vars() : null;
    var text = m.text != null ? m.text : t(m.key, vars);
    if (m.type === 'sys') return '<div class="sysmsg' + (m.shown ? '' : ' anim') + '">' + esc(text) + '</div>';
    var who = m.type === 'bot' ? '<span class="who">' + esc(t('who_bot')) + '</span>' :
      m.type === 'admin' ? '<span class="who">' + esc(t('who_admin')) + '</span>' : '';
    return '<div class="msg ' + m.type + (m.shown ? '' : ' anim') + '">' + who + esc(text) + '</div>';
  }
  function renderChat() {
    var h = S.messages.map(msgHTML).join('');
    S.messages.forEach(function (m) { m.shown = true; });
    if (S.typing) h += '<div class="typing" aria-label="…" role="status"><span></span><span></span><span></span></div>';
    if (S.choices.length && !S.typing) {
      h += '<div class="quick" role="group">' + S.choices.map(function (c, i) {
        return '<button type="button" data-choice="' + i + '"' + (c.primary ? ' class="primary"' : '') + '>' + esc(c.label()) + '</button>';
      }).join('') + '</div>';
    }
    chatEl.innerHTML = h;
    chatEl.scrollTop = chatEl.scrollHeight;
    var ph = S.step === 'name' ? 'ph_name' : S.step === 'phone' ? 'ph_phone' : 'ph_default';
    input.setAttribute('data-i18n-ph', ph);
    input.placeholder = t(ph);
  }

  function badge(st) {
    var cls = { new: 'new', slot: 'progress', contact: 'progress', ok: 'ok', human: 'human' }[st];
    return '<span class="badge ' + cls + '">' + esc(t('st_' + st)) + '</span>';
  }
  function field(label, val) {
    return '<dt>' + esc(t(label)) + '</dt><dd' + (val ? '' : ' class="empty"') + '>' + esc(val || t('empty')) + '</dd>';
  }
  function renderOwner() {
    notifsEl.innerHTML = S.notifs.length ? S.notifs.map(function (n) {
      var cls = 'notif' + (n.alert ? ' alert' : '') + (n.shown ? '' : ' anim');
      n.shown = true;
      return '<li class="' + cls + '"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><div>' +
        esc(t(n.key, n.vars ? n.vars() : null)) + '<span class="ntime">' + esc(fmtTime(n.at)) + '</span></div></li>';
    }).join('') : '<li class="notif-empty">' + esc(t('notif_empty')) + '</li>';

    var today = new Date();
    var seed = [
      { name: 'Lena W.', service: 'mani', at: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 11, 0), channel: 'ch_wa', phone: '+49 151 •••• 021', status: 'ok' },
      { name: 'Tom B.', service: 'cut', at: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 15, 30), channel: 'ch_phone', phone: '+49 160 •••• 774', status: 'ok' }
    ];
    var h = '';
    if (S.status) {
      h += '<li class="req live' + (S.liveShown ? '' : ' anim') + '" id="live-req">';
      S.liveShown = true;
      h += '<div class="req-top"><span class="req-name">' + esc(S.name || t('new_req')) + '</span>' + badge(S.status) + '</div><dl>' +
        field('f_channel', t('ch_chat')) + field('f_service', svcName(S.service)) + field('f_slot', S.slot ? fmtSlot(S.slot) : '') +
        field('f_phone', S.phone) + '</dl></li>';
    }
    h += seed.map(function (r) {
      return '<li class="req"><div class="req-top"><span class="req-name">' + esc(r.name) + '</span>' + badge(r.status) + '</div><dl>' +
        field('f_channel', t(r.channel)) + field('f_service', svcName(r.service)) + field('f_slot', fmtSlot(r.at)) + field('f_phone', r.phone) + '</dl></li>';
    }).join('');
    crmEl.innerHTML = h;
  }
  function render() { renderChat(); renderOwner(); }

  /* ---------- conversation primitives ---------- */
  function say(type, key, vars) { S.messages.push({ type: type, key: key, vars: vars }); }
  function bot(key, vars, choices) {
    var g = gen;
    queue = queue.then(function () {
      if (g !== gen) return;
      S.typing = true; S.choices = []; renderChat();
      return new Promise(function (res) {
        setTimeout(function () {
          if (g !== gen) return res();
          S.typing = false;
          say('bot', key, vars);
          if (choices) S.choices = choices;
          render();
          res();
        }, DELAY);
      });
    });
  }
  function notify(key, vars, alert) {
    S.notifs.unshift({ key: key, vars: vars, alert: !!alert, at: new Date() });
    S.notifs = S.notifs.slice(0, 4);
  }
  function startLead() {
    if (!S.status) { S.status = 'new'; notify('n_new'); }
  }

  var C = {
    prices: { label: function () { return t('q_prices'); }, run: function () { userSays(t('q_prices')); doPrices(); } },
    hours: { label: function () { return t('q_hours'); }, run: function () { userSays(t('q_hours')); doHours(); } },
    book: { label: function () { return t('q_book'); }, primary: true, run: function () { userSays(t('q_book')); doBook(null); } },
    human: { label: function () { return t('q_human'); }, run: function () { userSays(t('q_human')); doHuman(); } }
  };
  function mainChoices() { return [C.book, C.prices, C.hours, C.human]; }
  function userSays(text) { S.choices = []; S.messages.push({ type: 'user', text: text }); startLead(); render(); }

  /* ---------- flows ---------- */
  function doPrices() { bot('b_prices', null, [C.book, C.hours, C.human]); }
  function doHours() { bot('b_hours', null, [C.book, C.prices, C.human]); }
  function serviceChoices() {
    return SERVICES.map(function (id) {
      return { label: function () { return svcName(id); }, run: function () { userSays(svcName(id)); pickService(id); } };
    });
  }
  function doBook(service) {
    if (service) return pickService(service);
    S.step = 'service';
    bot('b_which', null, serviceChoices().concat([C.human]));
  }
  function pickService(id) {
    S.service = id; S.slot = null; S.step = 'slot';
    var slots = slotsFor(id);
    var ch = slots.map(function (d) {
      return { label: function () { return fmtSlot(d); }, run: function () { userSays(fmtSlot(d)); pickSlot(d); } };
    });
    ch.push({ label: function () { return t('q_other'); }, run: function () { userSays(t('q_other')); bot('b_other', null, ch); } });
    bot('b_slots', function () { return { service: svcName(id) }; }, ch);
  }
  function pickSlot(d) {
    S.slot = d; S.step = 'name'; S.status = 'slot';
    var svc = S.service;
    notify('n_slot', function () { return { service: svcName(svc), slot: fmtSlot(d) }; });
    renderOwner();
    bot('b_name', function () { return { slot: fmtSlot(d) }; });
    if (!S.auto) setTimeout(function () { input.focus({ preventScroll: true }); }, DELAY + 20);
  }
  function gotName(v) {
    if (!validName(v)) { input.setAttribute('aria-invalid', 'true'); return bot('b_name_bad'); }
    input.removeAttribute('aria-invalid');
    S.name = v.trim().replace(/\s+/g, ' ');
    S.step = 'phone'; renderOwner();
    var n = S.name;
    bot('b_phone', function () { return { name: n }; });
  }
  function gotPhone(v) {
    if (!validPhone(v)) { input.setAttribute('aria-invalid', 'true'); return bot('b_phone_bad'); }
    input.removeAttribute('aria-invalid');
    S.phone = v.trim().replace(/\s+/g, ' ');
    S.step = 'confirm'; S.status = 'contact'; renderOwner();
    var snap = { service: S.service, slot: S.slot, name: S.name, phone: S.phone };
    bot('b_summary', function () { return { service: svcName(snap.service), slot: fmtSlot(snap.slot), name: snap.name, phone: snap.phone }; }, [
      { label: function () { return t('q_confirm'); }, primary: true, run: function () { userSays(t('q_confirm')); confirmBooking(); } },
      { label: function () { return t('q_change'); }, run: function () { userSays(t('q_change')); S.step = 'slot'; bot('b_change'); pickService(S.service); } },
      C.human
    ]);
  }
  function confirmBooking() {
    S.step = 'done'; S.status = 'ok';
    var snap = { service: S.service, slot: S.slot, name: S.name };
    notify('n_ok', function () { return { service: svcName(snap.service), slot: fmtSlot(snap.slot), name: snap.name }; });
    renderOwner();
    bot('b_done');
    bot('b_after', null, [C.prices, C.hours, C.human]);
  }
  function doHuman() {
    S.step = 'handoff'; S.status = 'human';
    notify('n_human', null, true);
    renderOwner();
    bot('b_handoff');
    var g = gen;
    queue = queue.then(function () {
      if (g !== gen) return;
      say('sys', 'sys_handoff'); render();
      return new Promise(function (res) {
        setTimeout(function () {
          if (g !== gen) return res();
          say('admin', 'b_admin'); render(); res();
        }, reduced ? 200 : 1400);
      });
    });
  }

  function onText(raw) {
    var v = raw.trim();
    if (!v) return;
    userSays(v);
    var d = detect(v);
    if (S.step === 'handoff') { say('sys', 'sys_forward'); render(); return; }
    if (d.intent === 'human') return doHuman();
    if (S.step === 'name') { if (validName(v) || ['prices', 'hours', 'book'].indexOf(d.intent) < 0) return gotName(v); }
    if (S.step === 'phone') return gotPhone(v);
    switch (d.intent) {
      case 'prices': return doPrices();
      case 'hours': return doHours();
      case 'book': return doBook(d.service);
      case 'thanks': return bot('b_thanks', null, mainChoices());
      case 'greet': return bot('b_greet', null, mainChoices());
      default: return bot('b_unknown', null, mainChoices());
    }
  }

  /* ---------- events ---------- */
  chatEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-choice]');
    if (!b) return;
    S.auto = false;
    var c = S.choices[+b.getAttribute('data-choice')];
    if (c) c.run();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    S.auto = false;
    var v = input.value;
    input.value = '';
    onText(v);
  });
  input.addEventListener('input', function () { input.removeAttribute('aria-invalid'); });
  document.getElementById('restart').addEventListener('click', start);
  I.onChange(render);

  /* ---------- self-playing scenario ---------- */
  function autoplay() {
    var g = gen;
    var steps = [
      function () { userSays(t('q_book')); doBook(null); },
      function () { userSays(svcName('cut')); pickService('cut'); },
      function () { var d = slotsFor('cut')[0]; userSays(fmtSlot(d)); pickSlot(d); },
      function () { userSays('Maria K.'); gotName('Maria K.'); },
      function () { userSays('+49 151 23456789'); gotPhone('+49 151 23456789'); },
      function () { userSays(t('q_confirm')); confirmBooking(); }
    ];
    var i = 0, PAUSE = reduced ? 220 : 950;
    function next() {
      if (g !== gen || !S.auto) return;
      var step = steps[i++];
      if (!step) return;
      step();
      queue.then(function () {
        if (g !== gen || !S.auto) return;
        setTimeout(next, PAUSE);
      });
    }
    queue.then(function () {
      if (g !== gen || !S.auto) return;
      setTimeout(next, PAUSE);
    });
  }

  function start() {
    gen++;
    queue = Promise.resolve();
    S = fresh();
    S.auto = true;
    input.value = ''; input.removeAttribute('aria-invalid');
    render();
    bot('b_hello', null, mainChoices());
    autoplay();
  }
  start();
})();
