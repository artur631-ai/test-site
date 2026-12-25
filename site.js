/* NanoIT – kleine Helfer, ohne Cookies, ohne externe Dienste.
   1) Analyse-Vorbereitung: window.nanoTrack(event, data) schreibt nur in window.dataLayer
      (Format von Google Tag Manager). Es wird NICHTS gesendet, solange kein Tag-Manager
      eingebunden ist. Einbindung von GTM/GA4/Google Ads erst nach Freigabe durch Artur
      und mit Cookie-Einwilligung (TTDSG/DSGVO) – dann hier unten im Block ANALYTICS.
   2) UTM: utm_source/medium/campaign/term/content und gclid aus der Adresse werden
      an die Telegram-Nachricht angehängt und an die Sprachlinks weitergegeben.
      Keine Speicherung im Browser.
   3) Sanftes Einblenden beim Scrollen, Rechner.
   4) Menü in der Kopfzeile (Knopf „Menü“ unter 900 px). */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var lang = (root.lang || "de").slice(0, 2);

  /* ---------- 1) Analyse-Vorbereitung ---------- */
  window.dataLayer = window.dataLayer || [];
  window.nanoTrack = function (event, data) {
    var o = { event: event, page_lang: lang };
    if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) o[k] = data[k];
    window.dataLayer.push(o);
  };
  /* ANALYTICS: hier später GTM-Snippet laden (nur nach Einwilligung). */

  /* ---------- 2) UTM ---------- */
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"];
  var params = {};
  try {
    var sp = new URLSearchParams(location.search);
    KEYS.forEach(function (k) { var v = sp.get(k); if (v) params[k] = v.slice(0, 80); });
  } catch (e) { /* alter Browser */ }
  var hasUtm = Object.keys(params).length > 0;
  if (hasUtm) window.nanoTrack("landing_utm", params);

  function utmTag() {
    var p = [];
    if (params.utm_source || params.utm_medium) p.push((params.utm_source || "?") + "/" + (params.utm_medium || "?"));
    if (params.utm_campaign) p.push(params.utm_campaign);
    if (params.utm_term) p.push(params.utm_term);
    if (params.gclid) p.push("gclid");
    return p.join(" · ");
  }

  d.querySelectorAll("a[data-tg]").forEach(function (a) {
    if (hasUtm) {
      try {
        var u = new URL(a.href);
        var text = u.searchParams.get("text") || "";
        text = text.replace(/\]\s*$/, " · " + utmTag() + "]");
        a.href = u.origin + u.pathname + "?text=" + encodeURIComponent(text);
      } catch (e) { /* ignorieren */ }
    }
    a.addEventListener("click", function () { window.nanoTrack("cta_telegram", { cta_position: a.getAttribute("data-tg") || "" }); });
  });
  if (hasUtm) {
    var qs = "?" + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    d.querySelectorAll(".lang-switch a").forEach(function (a) { a.href = a.href.split("?")[0].split("#")[0] + qs; });
  }
  d.querySelectorAll("a[data-demo]").forEach(function (a) {
    a.addEventListener("click", function () { window.nanoTrack("demo_open", { demo: a.getAttribute("data-demo") }); });
  });

  /* ---------- 3) Einblenden beim Scrollen ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = d.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    root.classList.add("js-reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4) Menü in der Kopfzeile ---------- */
  var navBtn = d.querySelector(".nav-toggle"), nav = d.getElementById("site-nav");
  if (navBtn && nav) {
    var setNav = function (open) {
      nav.classList.toggle("open", open);
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    navBtn.addEventListener("click", function () { setNav(navBtn.getAttribute("aria-expanded") !== "true"); });
    nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href").slice(1), el = d.getElementById(id);
        if (!el) return;
        e.preventDefault();
        setNav(false); /* erst schließen, dann scrollen – sonst verschiebt die zugeklappte Liste das Ziel */
        el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        try { history.replaceState(null, "", "#" + id); } catch (er) { /* ignorieren */ }
        window.nanoTrack("nav_click", { section: id });
      });
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setNav(false); navBtn.focus(); }
    });
  }

  /* Rechner */
  var calc = d.getElementById("calc");
  if (calc) {
    var h = calc.querySelector("#calc-h"), r = calc.querySelector("#calc-r");
    var oh = calc.querySelector("#calc-h-out"), or = calc.querySelector("#calc-r-out"), out = calc.querySelector("#calc-out");
    var loc = { de: "de-DE", en: "en-IE", uk: "uk-UA" }[lang] || "de-DE";
    var cur = calc.getAttribute("data-cur") || "EUR";
    var fmt = function (n) { return new Intl.NumberFormat(loc, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n); };
    var upd = function () {
      oh.textContent = h.value + " " + (calc.getAttribute("data-h-unit") || "h");
      or.textContent = fmt(+r.value);
      out.textContent = fmt(h.value * r.value * 46);
    };
    h.addEventListener("input", upd); r.addEventListener("input", upd);
    upd();
  }
})();

/* ---------- Demo im Fenster + schwebender Knopf ---------- */
(function () {
  var d = document, root = d.documentElement;
  var modal = d.querySelector(".demo-modal");
  var frame = modal && modal.querySelector(".demo-frame");
  var titleEl = modal && modal.querySelector(".demo-modal-title");
  var closeBtn = modal && modal.querySelector(".demo-close");
  var opener = null, pushed = false, scrollY = 0;

  function openDemo(a) {
    opener = a; scrollY = window.pageYOffset;
    var u = new URL(a.href, location.href);
    u.searchParams.set("embed", "1");
    /* neues iframe je Öffnen: keine Einträge im Browser-Verlauf durch das iframe */
    var nf = d.createElement("iframe");
    nf.className = "demo-frame"; nf.title = frame.title; nf.src = u.pathname + u.search;
    frame.parentNode.replaceChild(nf, frame); frame = nf;
    titleEl.textContent = a.getAttribute("data-modal-title") || "";
    modal.hidden = false; root.classList.add("modal-open");
    try { history.pushState({ nanoDemo: 1 }, ""); pushed = true; } catch (e) { pushed = false; }
    closeBtn.focus();
    updFloat();
  }
  function closeDemo(fromPop) {
    if (!modal || modal.hidden) return;
    modal.hidden = true; root.classList.remove("modal-open");
    var ef = d.createElement("iframe");
    ef.className = "demo-frame"; ef.title = frame.title;
    frame.parentNode.replaceChild(ef, frame); frame = ef;
    window.scrollTo(0, scrollY);
    if (pushed && !fromPop) { pushed = false; history.back(); }
    pushed = false;
    if (opener) opener.focus({ preventScroll: true });
    updFloat();
  }
  if (modal) {
    d.querySelectorAll("a[data-demo]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;
        e.preventDefault(); openDemo(a);
      });
    });
    closeBtn.addEventListener("click", function () { closeDemo(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeDemo(false); });
    window.addEventListener("popstate", function () { if (!modal.hidden) closeDemo(true); });
    window.addEventListener("message", function (e) { if (e.origin === location.origin && e.data === "nanoit-demo-close") closeDemo(false); });
  }

  var fl = d.querySelector(".float-tg");
  var hero = d.querySelector(".hero");
  var hideZones = [].slice.call(d.querySelectorAll(".final, .site-footer"));
  var inZone = {};
  function updFloat() {
    if (!fl) return;
    var pastHero = hero ? hero.getBoundingClientRect().bottom < 0 : window.pageYOffset > window.innerHeight;
    var voiceOpen = !!d.querySelector(".voice-panel:not([hidden])");
    var zone = Object.keys(inZone).some(function (k) { return inZone[k]; });
    var show = pastHero && !zone && !voiceOpen && !(modal && !modal.hidden);
    fl.classList.toggle("show", show);
    fl.setAttribute("aria-hidden", show ? "false" : "true");
    fl.tabIndex = show ? 0 : -1;
  }
  if (fl) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { inZone[hideZones.indexOf(e.target)] = e.isIntersecting; });
        updFloat();
      });
      hideZones.forEach(function (z) { io.observe(z); });
    }
    window.addEventListener("scroll", updFloat, { passive: true });
    window.addEventListener("resize", updFloat);
    if ("MutationObserver" in window) new MutationObserver(updFloat).observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    updFloat();
  }
})();

// Lücke geschlossen (Alina 20.12): Anruf-Klicks fehlten im vorhandenen Schema
// (cta_telegram / demo_open / nav_click / landing_utm sind oben schon abgedeckt)
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-voice]');
  if (!a || typeof window.nanoTrack !== 'function') return;
  window.nanoTrack('call_click', { cta_position: a.closest('.hero') ? 'hero' : 'page' });
});
// GA4 direkt (ohne GTM-Container) bekommt dieselben Ereignisse
window.dataLayer = window.dataLayer || [];
(function () {
  var send = function (name, data) { if (typeof gtag === 'function') gtag('event', name, data || {}); };
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-tg]');
    if (t) return send('cta_telegram', { cta_position: t.getAttribute('data-tg') || '', page_lang: (document.documentElement.lang || '').slice(0, 2) });
    var d = e.target.closest && e.target.closest('[data-demo]');
    if (d) return send('demo_open', { demo: d.getAttribute('data-demo') || '', page_lang: (document.documentElement.lang || '').slice(0, 2) });
    var v = e.target.closest && e.target.closest('[data-voice]');
    if (v) return send('call_click', { cta_position: v.closest('.hero') ? 'hero' : 'page', page_lang: (document.documentElement.lang || '').slice(0, 2) });
  });
})();

/* Конструктор звернення: збирає текст і підставляє його в фінальну кнопку Telegram (25.12, Alina) */
(function(){
  var box=document.getElementById('brief');
  if(!box) return;
  var btn=document.querySelector('.final .cta-row a.btn-gold');
  if(!btn) return;
  var base=btn.getAttribute('href');
  var prev=document.getElementById('brief-prev');
  var pick={};
  /* мітку беремо з уже готового href (там може бути UTM-добавка з блоку 2 вище) */
  var tag='[nanoitstudio.com · UA]';
  try{ var m=(new URL(btn.href).searchParams.get('text')||'').match(/\[[^\]]*\]\s*$/); if(m) tag=m[0].trim(); }catch(e){}
  function build(){
    if(!pick.niche&&!pick.chan&&!pick.pain) return null;
    var t='Вітаю, Аліно! У мене '+(pick.niche||'бізнес')+'.';
    if(pick.chan) t+=' Клієнти звертаються переважно через '+pick.chan+'.';
    if(pick.pain) t+=' Головна проблема: '+pick.pain+'.';
    t+=' Підкажіть, що тут можна віддати ШІ. '+tag;
    return t;
  }
  box.addEventListener('click',function(e){
    var c=e.target.closest('.chip'); if(!c) return;
    var g=c.parentNode.getAttribute('data-g');
    var on=c.getAttribute('aria-pressed')==='true';
    Array.prototype.forEach.call(c.parentNode.querySelectorAll('.chip'),function(x){x.setAttribute('aria-pressed','false');});
    if(on){ delete pick[g]; } else { c.setAttribute('aria-pressed','true'); pick[g]=c.getAttribute('data-v'); }
    var t=build();
    if(t){
      btn.setAttribute('href','https://t.me/nanoit_alina?text='+encodeURIComponent(t));
      prev.textContent='Повідомлення: '+t.replace(' '+tag,'');
      prev.hidden=false;
    } else {
      btn.setAttribute('href',base);
      prev.hidden=true;
    }
  });
})();
