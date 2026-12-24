/* NanoIT – сценарний помічник для посадкових сторінок /uk/crm/, /uk/erp/, /uk/automation/, /uk/bots/.
   Не ШІ і без сервера: три питання з кнопками, у кінці – готове повідомлення в Telegram.
   Нічого не надсилає, крім подій gtag (bot_open, bot_step); cta_telegram рахує site.js
   (делегований обробник на [data-tg]). У sessionStorage – лише позначка «підказку закрито».
   Стилі – усередині цього файлу (styles.css і site.js не змінюємо). */
(function () {
  "use strict";
  if (window.__nanoLeadBot) return;
  window.__nanoLeadBot = true;

  var d = document, root = d.documentElement, W = window;
  var reduce = W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = (root.lang || "uk").slice(0, 2);
  var m = location.pathname.match(/\/uk\/([^\/]+)\/?/);
  var slug = m ? m[1] : "uk";
  var KEY = "nanoit_lb_tip_closed";

  /* ---------- Тексти ---------- */
  var Q1 = { id: "automate", q: "Що хочете автоматизувати?", opts: [
    { k: "leads", t: "Заявки й продажі", name: "CRM", ben: "усі заявки й клієнти в одному місці" },
    { k: "stock", t: "Склад і закупівлі", name: "облік складу й закупівель (ERP)", ben: "видно залишки й що пора дозамовити" },
    { k: "pay", t: "Рахунки й оплати", name: "автоматизація рахунків і оплат", ben: "рахунки формуються із замовлень, а оплати видно одразу" },
    { k: "bot", t: "Чат-бот для клієнтів", name: "чат-бот для клієнтів", ben: "відповідає на часті питання й передає заявки менеджеру" },
    { k: "all", t: "Все разом", name: "повна автоматизація", ben: "CRM, склад, рахунки й чат-бот в одній системі" }
  ] };
  var Q2 = { id: "business", q: "Який у вас бізнес?", cols: 2, input: true, opts: [
    { k: "trade", t: "Торгівля", g: "торгівлі" },
    { k: "services", t: "Послуги", g: "сфери послуг" },
    { k: "production", t: "Виробництво", g: "виробництва" },
    { k: "other", t: "Інше", g: "вашого бізнесу" }
  ] };
  var Q3 = { id: "team", q: "Скільки людей у команді?", cols: 3, opts: [
    { k: "1-5", t: "1-5", tail: ", і почати можна з одного найважливішого процесу" },
    { k: "6-20", t: "6-20", tail: ", з окремим доступом для кожного в команді" },
    { k: "20+", t: "20+", tail: ", з ролями, доступами й звітами для керівника" }
  ] };
  var STEPS = [Q1, Q2, Q3];
  var TG_BASE = "https://t.me/nanoit_alina?text=";

  /* ---------- UTM – так само, як site.js для статичних кнопок ---------- */
  var params = {};
  try {
    var sp = new URLSearchParams(location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"].forEach(function (k) {
      var v = sp.get(k); if (v) params[k] = v.slice(0, 80);
    });
  } catch (e) { /* старий браузер */ }
  function utmTag() {
    var p = [];
    if (params.utm_source || params.utm_medium) p.push((params.utm_source || "?") + "/" + (params.utm_medium || "?"));
    if (params.utm_campaign) p.push(params.utm_campaign);
    if (params.utm_term) p.push(params.utm_term);
    if (params.gclid) p.push("gclid");
    return p.join(" · ");
  }

  function track(name, data) {
    var o = { page_lang: lang, bot_page: slug };
    if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) o[k] = data[k];
    if (typeof W.gtag === "function") { try { W.gtag("event", name, o); } catch (e) { /* ігноруємо */ } }
    if (typeof W.nanoTrack === "function") { try { W.nanoTrack(name, o); } catch (e) { /* ігноруємо */ } }
  }
  function tipClosed() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function setTipClosed() { try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* приватний режим */ } }

  /* ---------- Стилі ---------- */
  var css = [
    ".nlb-launch{position:fixed;z-index:71;right:20px;bottom:20px;width:60px;height:60px;padding:0;border:0;border-radius:50%;cursor:pointer;",
    "display:grid;place-items:center;color:#140f06;background:linear-gradient(145deg,#f8e8b4 0%,#e8c06a 32%,#c99a42 62%,#a87c38 100%);",
    "box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 26px -6px rgba(232,192,106,.55),inset 0 1px 0 rgba(255,250,232,.55);",
    "opacity:0;visibility:hidden;pointer-events:none;transform:translateY(14px) scale(.9);",
    "transition:opacity .3s ease,transform .3s ease,bottom .3s ease,visibility 0s linear .3s;-webkit-tap-highlight-color:transparent}",
    ".nlb-launch.nlb-on{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition:opacity .3s ease,transform .3s ease,bottom .3s ease}",
    ".nlb-launch:hover{background:linear-gradient(145deg,#fff6d8 0%,#f6e3a6 34%,#e0b65c 66%,#c0902f 100%)}",
    ".nlb-launch:focus-visible{outline:3px solid #f6e3a6;outline-offset:4px}",
    ".nlb-launch svg{width:34px;height:34px;position:relative;z-index:1}",
    ".nlb-launch::before,.nlb-launch::after{content:\"\";position:absolute;inset:0;border-radius:50%;pointer-events:none;box-shadow:0 0 0 0 rgba(232,192,106,.55)}",
    ".nlb-launch.nlb-on::before{animation:nlb-pulse 2.6s cubic-bezier(.22,.61,.36,1) infinite}",
    ".nlb-launch.nlb-on::after{animation:nlb-pulse 2.6s cubic-bezier(.22,.61,.36,1) .9s infinite}",
    ".nlb-launch:hover::before,.nlb-launch:hover::after,.nlb-launch:focus-visible::before,.nlb-launch:focus-visible::after{animation-play-state:paused}",
    "@keyframes nlb-pulse{0%{box-shadow:0 0 0 0 rgba(232,192,106,.5)}70%{box-shadow:0 0 0 20px rgba(232,192,106,0)}100%{box-shadow:0 0 0 0 rgba(232,192,106,0)}}",
    "html.nlb-raised .nlb-launch{bottom:98px}",
    "html.nlb-open .nlb-launch,html.nlb-open .nlb-tip{opacity:0;visibility:hidden;pointer-events:none}",

    ".nlb-tip{position:fixed;z-index:71;right:94px;bottom:22px;max-width:380px;display:flex;align-items:center;",
    "background:#141416;color:#fff8ec;border:1px solid rgba(214,176,106,.45);border-radius:18px 18px 6px 18px;",
    "box-shadow:0 16px 40px -10px rgba(0,0,0,.85),0 0 30px -12px rgba(232,192,106,.5);transition:bottom .3s ease,opacity .3s ease,transform .3s ease}",
    ".nlb-tip[hidden]{display:none}",
    ".nlb-tip.nlb-in{animation:nlb-pop .42s cubic-bezier(.2,.8,.2,1) both}",
    "html.nlb-raised .nlb-tip{bottom:100px}",
    ".nlb-tip-text{flex:1 1 auto;min-height:56px;padding:12px 4px 12px 18px;border:0;background:none;color:inherit;font:inherit;font-size:17px;font-weight:600;line-height:1.3;text-align:left;cursor:pointer;border-radius:18px 0 0 6px}",
    ".nlb-tip-text:focus-visible,.nlb-tip-x:focus-visible{outline:2px solid #e8c06a;outline-offset:-2px}",
    ".nlb-tip-x{flex:0 0 44px;width:44px;height:44px;margin-right:6px;border:0;border-radius:50%;background:none;color:#b6afa4;font:inherit;font-size:24px;line-height:1;cursor:pointer;display:grid;place-items:center}",
    ".nlb-tip-x:hover{color:#fff8ec;background:rgba(232,192,106,.12)}",

    ".nlb-back{position:fixed;inset:0;z-index:85;background:rgba(0,0,0,.6);display:none}",
    ".nlb-panel{position:fixed;z-index:86;right:20px;bottom:20px;width:400px;height:min(660px,calc(100vh - 40px));display:flex;flex-direction:column;",
    "background:linear-gradient(180deg,#131315 0%,#0b0b0c 100%);color:#ece7de;border:1px solid rgba(214,176,106,.38);border-radius:22px;overflow:hidden;",
    "box-shadow:0 30px 80px -20px rgba(0,0,0,.95),0 0 0 1px rgba(232,192,106,.06) inset,0 0 50px -20px rgba(232,192,106,.45);",
    "font-family:inherit;font-size:16px;line-height:1.4;transform-origin:100% 100%}",
    ".nlb-panel[hidden]{display:none}",
    ".nlb-panel.nlb-in{animation:nlb-open .32s cubic-bezier(.2,.8,.2,1) both}",
    "@keyframes nlb-open{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}",
    "@keyframes nlb-pop{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}",
    ".nlb-head{display:flex;align-items:center;gap:12px;padding:12px 10px 12px 16px;border-bottom:1px solid rgba(214,176,106,.2);",
    "background:linear-gradient(180deg,rgba(232,192,106,.08),rgba(232,192,106,0))}",
    ".nlb-ava{flex:0 0 auto;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#140f06;position:relative;",
    "background:linear-gradient(145deg,#f8e8b4 0%,#e8c06a 32%,#c99a42 62%,#a87c38 100%);box-shadow:inset 0 1px 0 rgba(255,250,232,.55)}",
    ".nlb-ava svg{width:26px;height:26px}",
    ".nlb-ava.sm{width:32px;height:32px}.nlb-ava.sm svg{width:20px;height:20px}",
    ".nlb-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}",
    ".nlb-who b{font-size:17px;color:#fff8ec;line-height:1.25}",
    ".nlb-who span{font-size:15px;color:#b6afa4;line-height:1.3}",
    ".nlb-x{flex:0 0 auto;width:44px;height:44px;border:0;border-radius:50%;background:none;color:#b6afa4;cursor:pointer;display:grid;place-items:center}",
    ".nlb-x:hover{background:rgba(232,192,106,.12);color:#fff8ec}",
    ".nlb-x:focus-visible{outline:2px solid #e8c06a;outline-offset:0}",
    ".nlb-x svg{width:22px;height:22px}",
    ".nlb-log{position:relative;flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;padding:16px 14px 12px;display:flex;flex-direction:column;gap:10px;",
    "background:radial-gradient(420px 260px at 100% 0%,rgba(232,192,106,.07),rgba(232,192,106,0))}",
    ".nlb-row{display:flex;align-items:flex-end;gap:8px;max-width:100%}",
    ".nlb-row.me{justify-content:flex-end}",
    ".nlb-row.nlb-new{animation:nlb-pop .32s cubic-bezier(.2,.8,.2,1) both}",
    ".nlb-msg{max-width:84%;padding:10px 14px;font-size:16px;line-height:1.42;border-radius:18px 18px 18px 6px;background:#1d1d21;",
    "border:1px solid rgba(232,192,106,.15);color:#fff8ec;overflow-wrap:anywhere}",
    ".nlb-row.me .nlb-msg{border-radius:18px 18px 6px 18px;border:0;color:#140f06;font-weight:600;",
    "background:linear-gradient(145deg,#f8e8b4 0%,#e8c06a 40%,#c99a42 100%)}",
    ".nlb-msg.nlb-sum{border-color:rgba(232,192,106,.5);box-shadow:0 0 0 3px rgba(232,192,106,.07)}",
    ".nlb-typing{display:inline-flex;align-items:center;gap:4px;color:#b6afa4;font-size:15px}",
    ".nlb-typing i{width:6px;height:6px;border-radius:50%;background:#e8c06a;opacity:.35;animation:nlb-dot 1.1s ease-in-out infinite}",
    ".nlb-typing i:nth-of-type(1){margin-left:4px}.nlb-typing i:nth-of-type(2){animation-delay:.18s}.nlb-typing i:nth-of-type(3){animation-delay:.36s}",
    "@keyframes nlb-dot{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}",
    ".nlb-opts{flex:0 0 auto;padding:12px 14px 6px;border-top:1px solid rgba(214,176,106,.18);display:grid;gap:8px;background:#0e0e10}",
    ".nlb-opts:empty{display:none}",
    ".nlb-opts.c2{grid-template-columns:1fr 1fr}.nlb-opts.c3{grid-template-columns:1fr 1fr 1fr}",
    ".nlb-opts.nlb-new>*{animation:nlb-pop .3s cubic-bezier(.2,.8,.2,1) both}",
    ".nlb-opt{min-height:50px;padding:10px 16px;border:1.5px solid rgba(232,192,106,.45);border-radius:14px;background:rgba(232,192,106,.06);",
    "color:#fff8ec;font:inherit;font-size:16px;font-weight:600;line-height:1.25;text-align:left;cursor:pointer;transition:background .15s,border-color .15s,color .15s}",
    ".nlb-opts.c2 .nlb-opt,.nlb-opts.c3 .nlb-opt{text-align:center}",
    ".nlb-opt:hover{background:rgba(232,192,106,.16);border-color:#e8c06a;color:#f6e3a6}",
    ".nlb-opt:focus-visible,.nlb-in-txt:focus-visible,.nlb-send:focus-visible,.nlb-cta:focus-visible,.nlb-again:focus-visible{outline:3px solid #f6e3a6;outline-offset:2px}",
    ".nlb-form{grid-column:1/-1;display:flex;gap:8px;margin:2px 0 0}",
    ".nlb-in-txt{flex:1 1 auto;min-width:0;min-height:50px;padding:10px 14px;border:1.5px solid rgba(214,176,106,.3);border-radius:14px;background:#151518;",
    "color:#fff8ec;font:inherit;font-size:16px}",
    ".nlb-in-txt::placeholder{color:#8f897f}",
    ".nlb-send{flex:0 0 50px;width:50px;min-height:50px;border:0;border-radius:14px;cursor:pointer;color:#140f06;display:grid;place-items:center;",
    "background:linear-gradient(145deg,#f8e8b4 0%,#e8c06a 40%,#c99a42 100%)}",
    ".nlb-send svg{width:22px;height:22px}",
    ".nlb-cta{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;gap:10px;min-height:58px;padding:12px 16px;border-radius:999px;",
    "text-decoration:none;color:#140f06;font-size:16.5px;font-weight:800;line-height:1.2;text-align:center;letter-spacing:-.01em;",
    "background:linear-gradient(145deg,#f8e8b4 0%,#e8c06a 32%,#c99a42 62%,#a87c38 100%);",
    "box-shadow:0 10px 26px -8px rgba(232,192,106,.55),inset 0 1px 0 rgba(255,250,232,.55)}",
    ".nlb-cta:hover{color:#140f06;background:linear-gradient(145deg,#fff6d8 0%,#f6e3a6 34%,#e0b65c 66%,#c0902f 100%)}",
    ".nlb-cta svg{width:22px;height:22px;flex:0 0 22px}",
    ".nlb-cta::before{content:\"\";position:absolute;inset:-2px;border-radius:999px;pointer-events:none;z-index:-1;animation:nlb-pulse 2.6s cubic-bezier(.22,.61,.36,1) infinite}",
    ".nlb-note{margin:0;font-size:15px;line-height:1.35;color:#b6afa4;text-align:center}",
    ".nlb-again{justify-self:center;min-height:44px;padding:8px 16px;border:0;background:none;color:#e8c06a;font:inherit;font-size:16px;font-weight:600;cursor:pointer;border-radius:999px}",
    ".nlb-again:hover{color:#f6e3a6;background:rgba(232,192,106,.1)}",
    ".nlb-foot{flex:0 0 auto;margin:0;padding:6px 12px 10px;text-align:center;font-size:13px;color:#8f897f;background:#0e0e10}",
    ".nlb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",

    "@media (max-width:560px){",
    ".nlb-launch{right:10px;bottom:calc(10px + env(safe-area-inset-bottom));width:52px;height:52px}",
    ".nlb-launch svg{width:30px;height:30px}",
    "html.nlb-raised .nlb-launch{bottom:calc(66px + env(safe-area-inset-bottom))}",
    ".nlb-tip{right:72px;bottom:calc(10px + env(safe-area-inset-bottom));max-width:calc(100vw - 86px)}",
    "html.nlb-raised .nlb-tip{bottom:calc(66px + env(safe-area-inset-bottom))}",
    ".nlb-tip-text{font-size:16px;min-height:52px;padding:10px 2px 10px 14px}",
    ".nlb-back{display:block}.nlb-back[hidden]{display:none}",
    ".nlb-panel{left:0;right:0;bottom:0;width:auto;height:min(720px,calc(100vh - 24px));height:min(720px,calc(100dvh - 24px));border-radius:22px 22px 0 0;border-bottom:0}",
    ".nlb-foot{padding-bottom:calc(10px + env(safe-area-inset-bottom))}",
    "html.nlb-open,html.nlb-open body{overflow:hidden}",
    "}",
    "@media (prefers-reduced-motion:reduce){",
    ".nlb-launch.nlb-on::before,.nlb-launch.nlb-on::after,.nlb-cta::before,.nlb-typing i{animation:none}",
    ".nlb-tip.nlb-in,.nlb-panel.nlb-in,.nlb-row.nlb-new,.nlb-opts.nlb-new>*{animation:none}",
    ".nlb-launch,.nlb-tip{transition:none}",
    "}"
  ].join("\n");

  /* ---------- Іконки ---------- */
  var BOT_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
    '<path d="M16 4.5V9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="4" r="2.2" fill="currentColor"/>' +
    '<rect x="2" y="15" width="3.2" height="6.5" rx="1.6" fill="currentColor"/><rect x="26.8" y="15" width="3.2" height="6.5" rx="1.6" fill="currentColor"/>' +
    '<rect x="5.5" y="9" width="21" height="18" rx="7" fill="currentColor"/>' +
    '<circle cx="12" cy="17.2" r="2.4" fill="#F2CF7A"/><circle cx="20" cy="17.2" r="2.4" fill="#F2CF7A"/>' +
    '<path d="M12.6 21.8c2 1.3 4.8 1.3 6.8 0" stroke="#F2CF7A" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>';
  var X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var TG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.4l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.4 3.2c.9-.3 1.7.2 1.5 1.4Z"/></svg>';
  var SEND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------- Розмітка ---------- */
  function el(tag, cls, html) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  var style = el("style"); style.id = "nlb-style"; style.textContent = css; d.head.appendChild(style);

  var launch = el("button", "nlb-launch", BOT_SVG);
  launch.type = "button";
  launch.setAttribute("aria-label", "Помічник NanoIT: підказати, з чого почати");
  launch.setAttribute("aria-expanded", "false");
  launch.setAttribute("aria-controls", "nlb-panel");
  launch.tabIndex = -1;

  var tip = el("div", "nlb-tip");
  tip.hidden = true;
  var tipText = el("button", "nlb-tip-text"); tipText.type = "button";
  tipText.textContent = "Привіт! Підкажу, з чого почати? 👋";
  var tipX = el("button", "nlb-tip-x", "×"); tipX.type = "button";
  tipX.setAttribute("aria-label", "Закрити підказку");
  tip.appendChild(tipText); tip.appendChild(tipX);

  var back = el("div", "nlb-back"); back.hidden = true;

  var panel = el("div", "nlb-panel");
  panel.id = "nlb-panel"; panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Помічник NanoIT");
  var head = el("div", "nlb-head");
  head.appendChild(el("span", "nlb-ava", BOT_SVG));
  head.appendChild(el("span", "nlb-who", "<b>Помічник NanoIT</b><span>3 коротких питання</span>"));
  var closeBtn = el("button", "nlb-x", X_SVG); closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Закрити помічника");
  head.appendChild(closeBtn);
  var log = el("div", "nlb-log");
  log.setAttribute("aria-live", "polite");
  var opts = el("div", "nlb-opts");
  var foot = el("p", "nlb-foot"); foot.textContent = "Помічник NanoIT · відповіді автоматичні";
  panel.appendChild(head); panel.appendChild(log); panel.appendChild(opts); panel.appendChild(foot);

  d.body.appendChild(back); d.body.appendChild(tip); d.body.appendChild(launch); d.body.appendChild(panel);

  /* ---------- Розмова ---------- */
  var answers = {}, started = false, run = 0, isOpen = false;

  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function delay(text) { return reduce ? 250 : Math.min(1300, 520 + text.length * 11); }

  function addRow(me, text, extraCls) {
    var row = el("div", "nlb-row nlb-new" + (me ? " me" : ""));
    if (!me) row.appendChild(el("span", "nlb-ava sm", BOT_SVG));
    var msg = el("div", "nlb-msg" + (extraCls ? " " + extraCls : ""));
    msg.textContent = text;
    if (me) { var sr = el("span", "nlb-sr"); sr.textContent = "Ви: "; msg.insertBefore(sr, msg.firstChild); }
    row.appendChild(msg);
    log.appendChild(row);
    scrollDown();
    return row;
  }
  /* показує «друкує…», потім повідомлення бота */
  function say(text, cb, extraCls) {
    var my = run;
    var row = el("div", "nlb-row nlb-new");
    row.appendChild(el("span", "nlb-ava sm", BOT_SVG));
    row.appendChild(el("div", "nlb-msg", '<span class="nlb-typing">друкує<i></i><i></i><i></i></span>'));
    log.appendChild(row); scrollDown();
    setTimeout(function () {
      if (my !== run) return;
      log.removeChild(row);
      addRow(false, text, extraCls);
      if (cb) setTimeout(function () { if (my === run) cb(); }, reduce ? 0 : 180);
    }, delay(text));
  }
  function focusFirst() {
    var a = d.activeElement;
    if (!isOpen || !(panel.contains(a) || a === launch || a === tipText || a === d.body)) return;
    var f = opts.querySelector("button, a, input");
    if (f && !(W.matchMedia && W.matchMedia("(hover: none)").matches && f.tagName === "INPUT")) f.focus({ preventScroll: true });
  }
  function clearOpts() { opts.innerHTML = ""; opts.className = "nlb-opts"; }
  function showOpts(step, idx) {
    clearOpts();
    opts.className = "nlb-opts nlb-new" + (step.cols ? " c" + step.cols : "");
    step.opts.forEach(function (o) {
      var b = el("button", "nlb-opt"); b.type = "button"; b.textContent = o.t;
      b.addEventListener("click", function () { answer(idx, o, o.t); });
      opts.appendChild(b);
    });
    if (step.input) {
      var f = el("form", "nlb-form");
      var inp = el("input", "nlb-in-txt");
      inp.type = "text"; inp.maxLength = 60; inp.autocomplete = "off";
      inp.placeholder = "Або напишіть свій варіант";
      inp.setAttribute("aria-label", "Свій варіант: який у вас бізнес");
      var s = el("button", "nlb-send", SEND_SVG); s.type = "submit"; s.setAttribute("aria-label", "Надіслати");
      f.appendChild(inp); f.appendChild(s);
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = (inp.value || "").replace(/[\[\]<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
        if (!v) { inp.focus(); return; }
        answer(idx, { k: "custom", t: v, g: "вашого бізнесу", custom: true }, v);
      });
      opts.appendChild(f);
    }
    setTimeout(function () { opts.classList.remove("nlb-new"); }, 400);
    scrollDown();
    focusFirst();
  }
  function ask(idx) { say(STEPS[idx].q, function () { showOpts(STEPS[idx], idx); }); }
  function answer(idx, o, shown) {
    var step = STEPS[idx];
    answers[step.id] = o;
    clearOpts();
    addRow(true, shown);
    track("bot_step", { step: idx + 1, step_name: step.id, answer: o.k });
    if (idx + 1 < STEPS.length) ask(idx + 1); else finish();
  }

  function tgHref() {
    var a = answers.automate, b = answers.business, t = answers.team;
    var biz = b.custom ? b.t : b.t.toLowerCase();
    var text = "Вітаю, Аліно! Хочу безкоштовний розбір. Автоматизувати: " + a.t.toLowerCase() +
      "; бізнес: " + biz + "; команда: " + t.t + ". [nanoitstudio.com/" + slug + " · UA · bot]";
    if (Object.keys(params).length) text = text.replace(/\]\s*$/, " · " + utmTag() + "]");
    return TG_BASE + encodeURIComponent(text);
  }
  function finish() {
    var a = answers.automate, b = answers.business, t = answers.team;
    var sum = "Дякую! Для вашого випадку підійде: " + a.name + " для " + b.g + " – " + a.ben + t.tail + ".";
    say(sum, function () {
      say("На безкоштовному розборі в Telegram підкажемо, з чого почати саме вам. Повідомлення вже готове – просто надішліть його.", function () {
        clearOpts();
        var cta = el("a", "nlb-cta", TG_SVG + "<span>Записатися на безкоштовний розбір</span>");
        cta.href = tgHref(); cta.target = "_blank"; cta.rel = "noopener";
        cta.setAttribute("data-tg", "bot");
        /* gtag('event','cta_telegram') шле site.js делегуванням по [data-tg]; тут – лише dataLayer, як у site.js для статичних кнопок */
        cta.addEventListener("click", function () {
          setTipClosed();
          if (typeof W.nanoTrack === "function") W.nanoTrack("cta_telegram", { cta_position: "bot" });
        });
        var note = el("p", "nlb-note"); note.textContent = "Відкриється Telegram із готовим повідомленням – його можна змінити перед надсиланням.";
        var again = el("button", "nlb-again"); again.type = "button"; again.textContent = "Почати спочатку";
        again.addEventListener("click", restart);
        opts.className = "nlb-opts nlb-new";
        opts.appendChild(cta); opts.appendChild(note); opts.appendChild(again);
        setTimeout(function () { opts.classList.remove("nlb-new"); }, 400);
        /* панель кнопок стала вищою – показуємо підсумок від початку */
        var s = log.querySelector(".nlb-sum");
        if (s) log.scrollTop = s.parentNode.offsetTop - 10; else scrollDown();
        focusFirst();
      });
    }, "nlb-sum");
  }
  function start() {
    started = true; run++; answers = {};
    log.innerHTML = ""; clearOpts();
    say("Привіт! Я помічник NanoIT. Три коротких питання – і підкажу, з чого почати.", function () { ask(0); });
  }
  function restart() { track("bot_step", { step: 0, step_name: "restart" }); start(); }

  /* ---------- Відкрити / закрити ---------- */
  var lastFocus = null;
  function openPanel() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = d.activeElement;
    hideTip(true);
    panel.hidden = false; back.hidden = false;
    panel.classList.remove("nlb-in"); void panel.offsetWidth; panel.classList.add("nlb-in");
    root.classList.add("nlb-open");
    launch.setAttribute("aria-expanded", "true");
    track("bot_open");
    closeBtn.focus({ preventScroll: true });
    if (!started) start(); else { scrollDown(); focusFirst(); }
  }
  function closePanel() {
    if (!isOpen) return;
    isOpen = false;
    panel.hidden = true; back.hidden = true;
    root.classList.remove("nlb-open");
    launch.setAttribute("aria-expanded", "false");
    var to = launch.classList.contains("nlb-on") ? launch : lastFocus;
    if (to && to.focus) to.focus({ preventScroll: true });
  }
  function showTip() {
    if (isOpen || tipClosed() || !launch.classList.contains("nlb-on")) return;
    tip.hidden = false; tip.classList.add("nlb-in");
  }
  function hideTip(remember) {
    if (remember) setTipClosed();
    tip.hidden = true; tip.classList.remove("nlb-in");
  }

  launch.addEventListener("click", function () { if (isOpen) closePanel(); else openPanel(); });
  tipText.addEventListener("click", openPanel);
  tipX.addEventListener("click", function () { hideTip(true); launch.focus({ preventScroll: true }); });
  closeBtn.addEventListener("click", closePanel);
  back.addEventListener("click", closePanel);
  d.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (isOpen) { e.preventDefault(); closePanel(); }
    else if (!tip.hidden) hideTip(true);
  });

  /* ---------- Коли показувати ---------- */
  var triggered = false, blocked = false;
  function trigger() {
    if (triggered) return;
    triggered = true;
    W.removeEventListener("scroll", onScroll);
    updVis();
    setTimeout(showTip, reduce ? 0 : 450);
  }
  function onScroll() {
    var h = (d.documentElement.scrollHeight || d.body.scrollHeight) - W.innerHeight;
    if (h > 0 && W.pageYOffset / h >= 0.4) trigger();
  }
  W.addEventListener("scroll", onScroll, { passive: true });
  setTimeout(trigger, 12000);

  /* не заважаємо голосовій панелі й демо-вікну; піднімаємось над «Написати Аліні» */
  var fl = d.querySelector(".float-tg");
  function updVis() {
    blocked = !!d.querySelector(".voice-panel:not([hidden])") || root.classList.contains("modal-open");
    var on = triggered && !blocked;
    launch.classList.toggle("nlb-on", on);
    launch.tabIndex = on ? 0 : -1;
    launch.setAttribute("aria-hidden", on ? "false" : "true");
    if (!on && !tip.hidden) tip.hidden = true;
    if (blocked && isOpen) closePanel();
    root.classList.toggle("nlb-raised", !!(fl && fl.classList.contains("show")));
  }
  if ("MutationObserver" in W) {
    var mo = new MutationObserver(updVis);
    if (fl) mo.observe(fl, { attributes: true, attributeFilter: ["class"] });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    mo.observe(d.body, { childList: true });
    d.querySelectorAll(".voice-panel").forEach(function (v) { mo.observe(v, { attributes: true, attributeFilter: ["hidden"] }); });
    /* voice.js створює панель пізніше – стежимо за появою */
    new MutationObserver(function (list) {
      list.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.classList && n.classList.contains("voice-panel")) mo.observe(n, { attributes: true, attributeFilter: ["hidden"] }); }); });
    }).observe(d.body, { childList: true });
  }
  updVis();
})();
