/* Tiny i18n helper for the demos. Each page sets window.DICT = { en:{}, de:{}, uk:{} } before loading this file.
   Markup: data-i18n="key" (textContent), data-i18n-html="key" (innerHTML, trusted strings only),
   data-i18n-aria="key" (aria-label), data-i18n-ph="key" (placeholder), data-i18n-title="key" (title).
   Language buttons: <button data-lang="en">. Listeners: window.I18N.onChange(fn). */
(function () {
  var KEY = 'nanoit-demo-lang';
  var LANGS = ['en', 'de', 'uk'];
  /* NanoIT: gemeinsame Texte für Zurück-Knopf und Telegram-CTA (alle Demos) */
  var SITE = { uk: '/', de: '/de/', en: '/en/' };
  var SHARED = {
    uk: { back_site: '← Назад на сайт', cta_h: 'Хочете таке у своєму бізнесі?', cta_p: 'Напишіть, що забирає у вас час. Отримаєте чесну оцінку й фіксовану ціну – безкоштовно.',
          cta_btn: 'Безкоштовна консультація в Telegram', cta_site: 'Повернутися на сайт', tg: 'Вітаю, Аліно! Хочу безкоштовну консультацію щодо ШІ-автоматизації. [nanoitstudio.com · UA · demo]' },
    de: { back_site: '← Zurück zur Website', cta_h: 'So etwas für Ihr Unternehmen?', cta_p: 'Schreiben Sie uns, was Sie Zeit kostet. Sie bekommen eine ehrliche Einschätzung und einen Festpreis – kostenlos.',
          cta_btn: 'Kostenlose Beratung in Telegram', cta_site: 'Zurück zur Website', tg: 'Hallo Alina! Ich möchte eine kostenlose Beratung zur KI-Automatisierung. [nanoitstudio.com · DE · demo]' },
    en: { back_site: '← Back to website', cta_h: 'Want this in your business?', cta_p: 'Tell us what costs you time. You get an honest assessment and a fixed price – free.',
          cta_btn: 'Free consultation on Telegram', cta_site: 'Back to website', tg: "Hi Alina! I'd like a free consultation on AI automation. [nanoitstudio.com · EN · demo]" }
  };
  var listeners = [];
  var lang = 'uk';
  try { var saved = localStorage.getItem(KEY); if (LANGS.indexOf(saved) >= 0) lang = saved; } catch (e) { /* storage unavailable */ }
  try { var q = new URLSearchParams(location.search).get('lang'); if (LANGS.indexOf(q) >= 0) { lang = q; try { localStorage.setItem(KEY, q); } catch (e2) { /* ignore */ } } } catch (e) { /* old browser */ }

  /* ?embed=1: Demo läuft im Fenster auf der Hauptseite – ohne eigene Navigation */
  try { if (new URLSearchParams(location.search).get('embed') === '1') { document.documentElement.classList.add('embed');
    /* Esc im Demo schließt das Fenster auf der Hauptseite */
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && window.parent !== window) { try { window.parent.postMessage('nanoit-demo-close', location.origin); } catch (e2) { /* ignore */ } } });
  } } catch (e) { /* ignore */ }

  function t(key, vars) {
    var d = window.DICT || {};
    var s = (d[lang] && d[lang][key] != null) ? d[lang][key] : (d.en && d.en[key] != null ? d.en[key] : key);
    if (vars) s = String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  }
  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    root.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    root.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    root.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    root.querySelectorAll('[data-shared]').forEach(function (el) { el.textContent = SHARED[lang][el.getAttribute('data-shared')]; });
    root.querySelectorAll('[data-site-href]').forEach(function (el) { el.setAttribute('href', SITE[lang]); });
    root.querySelectorAll('[data-tg-cta]').forEach(function (el) { el.setAttribute('href', 'https://t.me/nanoit_alina?text=' + encodeURIComponent(SHARED[lang].tg)); });
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    var tt = document.querySelector('[data-i18n-doctitle]');
    if (tt) document.title = t(tt.getAttribute('data-i18n-doctitle'));
  }
  function set(l) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    apply();
    listeners.forEach(function (fn) { fn(lang); });
  }
  var locales = { en: 'en-GB', de: 'de-DE', uk: 'uk-UA' };
  window.I18N = {
    t: t, apply: apply, set: set,
    get lang() { return lang; },
    get locale() { return locales[lang]; },
    onChange: function (fn) { listeners.push(fn); },
    money: function (n, digits) {
      return new Intl.NumberFormat(locales[lang], { style: 'currency', currency: 'EUR', minimumFractionDigits: digits == null ? 2 : digits, maximumFractionDigits: digits == null ? 2 : digits }).format(n);
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lang]');
    if (b) set(b.getAttribute('data-lang'));
  });
  apply();
})();
