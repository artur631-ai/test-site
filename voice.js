/* ===================================================================
   KI-MANAGERIN "ANNA" (ElevenLabs Agents) – NanoIT
   Knopf [data-voice] startet ein Gespräch direkt im Browser.
   - Sprache = <html lang> (de | en | uk), wird als Override an den Agenten übergeben.
   - Das Programm (vendor/) liegt auf diesem Server und wird ERST NACH DEM KLICK geladen;
     erst dann entsteht eine Verbindung zu ElevenLabs (DSGVO: nichts beim Seitenaufruf).
   - Agent-ID ist öffentlich. Zugriff im ElevenLabs-Konto nur für nanoitstudio.com
     und www.nanoitstudio.com, max. 360 s pro Gespräch, max. 40 Gespräche pro Tag.
   =================================================================== */
(function () {
  "use strict";
  var AGENT_ID = "agent_9901m9jbh8xnewvbptdkgfwg02rg";
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/voice\.js(\?.*)?$/, "") : "/";
  var SDK = base + "vendor/elevenlabs-client.min.js";
  var LSR = base + "vendor/libsamplerate.worklet.js";

  var lang = (document.documentElement.lang || "de").slice(0, 2);
  if (["de", "en", "uk"].indexOf(lang) < 0) lang = "de";
  var T = {
    de: { ai: "Anna ist eine KI, keine echte Person. Das Gespräch läuft über ElevenLabs und wird gespeichert.", priv: "Datenschutz",
          dlg: "Gespräch mit Anna, KI-Managerin von NanoIT", connecting: "Verbinde …", allowMic: "Bitte Mikrofon erlauben, wenn Ihr Gerät fragt.",
          soon: "Gleich meldet sich Anna.", connected: "Verbunden – Anna, KI-Managerin, meldet sich", talk: "Sprechen Sie ganz normal. Zum Beenden: Auflegen.",
          speaking: "Anna spricht …", interrupt: "Sie können sie jederzeit unterbrechen.", listening: "Anna hört zu",
          ended: "Gespräch beendet", thanks: "Danke! Artur meldet sich bei Ihnen. Schreiben geht auch: Telegram-Knopf.",
          hang: "Auflegen", close: "Schließen", micBlocked: "Mikrofon ist gesperrt",
          micBlockedT: "Bitte Mikrofon erlauben (Schloss-Symbol neben der Adresse) und noch einmal tippen. Oder schreiben Sie uns in Telegram.",
          noMic: "Kein Mikrofon gefunden", noMicT: "An diesem Gerät gibt es kein Mikrofon. Schreiben Sie uns gern in Telegram.",
          fail: "Verbindung hat nicht geklappt", failT: "Bitte gleich noch einmal versuchen oder in Telegram schreiben.",
          old: "Ihr Browser kann das leider nicht", oldT: "Bitte einen aktuellen Browser nutzen oder in Telegram schreiben." },
    en: { ai: "Anna is an AI, not a real person. The call runs via ElevenLabs and is recorded.", priv: "Privacy",
          dlg: "Call with Anna, AI manager of NanoIT", connecting: "Connecting …", allowMic: "Please allow the microphone if your device asks.",
          soon: "Anna will answer in a moment.", connected: "Connected – Anna, AI manager, is answering", talk: "Just talk normally. To finish: hang up.",
          speaking: "Anna is speaking …", interrupt: "You can interrupt her at any time.", listening: "Anna is listening",
          ended: "Call ended", thanks: "Thank you! Artur will get in touch. You can also write: Telegram button.",
          hang: "Hang up", close: "Close", micBlocked: "Microphone is blocked",
          micBlockedT: "Please allow the microphone (lock icon next to the address) and tap again. Or write to us on Telegram.",
          noMic: "No microphone found", noMicT: "This device has no microphone. Feel free to write to us on Telegram.",
          fail: "Connection failed", failT: "Please try again in a moment or write to us on Telegram.",
          old: "Your browser can't do this", oldT: "Please use a current browser or write to us on Telegram." },
    uk: { ai: "Анна – це ШІ, не жива людина. Розмова йде через ElevenLabs і зберігається.", priv: "Політика конфіденційності",
          dlg: "Розмова з Анною, ШІ-менеджеркою NanoIT", connecting: "З'єднання …", allowMic: "Дозвольте мікрофон, якщо пристрій запитає.",
          soon: "Зараз Анна відповість.", connected: "З'єднано – Анна, ШІ-менеджерка, відповідає", talk: "Говоріть як зазвичай. Щоб завершити: «Завершити».",
          speaking: "Анна говорить …", interrupt: "Її можна перебити будь-коли.", listening: "Анна слухає",
          ended: "Розмову завершено", thanks: "Дякуємо! Артур зв'яжеться з вами. Можна й написати: кнопка Telegram.",
          hang: "Завершити", close: "Закрити", micBlocked: "Мікрофон заблоковано",
          micBlockedT: "Дозвольте мікрофон (значок замка біля адреси) і натисніть ще раз. Або напишіть нам у Telegram.",
          noMic: "Мікрофон не знайдено", noMicT: "На цьому пристрої немає мікрофона. Напишіть нам у Telegram.",
          fail: "Не вдалося з'єднатися", failT: "Спробуйте ще раз або напишіть нам у Telegram.",
          old: "Ваш браузер цього не вміє", oldT: "Скористайтеся сучасним браузером або напишіть нам у Telegram." }
  }[lang];

  var buttons = document.querySelectorAll("[data-voice]");
  if (!buttons.length) return;
  var conv = null, busy = false, cancelled = false, sdkPromise = null;

  var panel = document.createElement("div");
  panel.className = "voice-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", T.dlg);
  panel.innerHTML =
    '<div class="voice-panel-inner">' +
      '<span class="voice-dot" aria-hidden="true"></span>' +
      '<div class="voice-text"><strong class="voice-status" aria-live="polite"></strong><span class="voice-hint"></span>' +
        '<span class="voice-ai"></span></div>' +
      '<button type="button" class="btn voice-hangup">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 9c-1.6 0-3.2.3-4.6.8v3.1c0 .4-.2.7-.6.9-1 .5-1.9 1.1-2.6 1.8-.2.2-.4.3-.7.3s-.5-.1-.7-.3L.3 13.1c-.2-.2-.3-.4-.3-.7s.1-.5.3-.7C3.3 8.9 7.4 7 12 7s8.7 1.9 11.7 4.7c.2.2.3.4.3.7s-.1.5-.3.7l-2.5 2.5c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.8-.7-1.7-1.3-2.6-1.8-.3-.2-.6-.5-.6-.9V9.8C15.2 9.3 13.6 9 12 9Z"/></svg>' +
        '<span class="voice-hangup-label"></span>' +
      '</button>' +
    '</div>';
  document.body.appendChild(panel);
  var aiEl = panel.querySelector(".voice-ai");
  aiEl.textContent = T.ai + " ";
  var privA = document.createElement("a");
  privA.href = base + (lang === "uk" ? "privacy-uk.html" : "datenschutz.html") + "#sprach-assistentin";
  privA.target = "_blank"; privA.rel = "noopener"; privA.textContent = T.priv;
  aiEl.appendChild(privA);
  var statusEl = panel.querySelector(".voice-status");
  var hintEl = panel.querySelector(".voice-hint");
  var hangupBtn = panel.querySelector(".voice-hangup");
  var hangupLabel = panel.querySelector(".voice-hangup-label");

  function track(ev) { if (window.nanoTrack) window.nanoTrack(ev, { lang: lang }); }

  function setState(state, status, hint) {
    panel.hidden = false;
    panel.setAttribute("data-state", state);
    statusEl.textContent = status;
    hintEl.textContent = hint || "";
    hangupLabel.textContent = (state === "ended" || state === "error") ? T.close : T.hang;
    var active = state === "connecting" || state === "listening" || state === "speaking";
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute("aria-pressed", active ? "true" : "false");
      b.classList.toggle("is-active", active);
    });
    if (window.console) console.info("[voice] " + state);
  }
  function closePanel() {
    panel.hidden = true;
    Array.prototype.forEach.call(buttons, function (b) { b.setAttribute("aria-pressed", "false"); b.classList.remove("is-active"); });
  }
  function loadSdk() {
    if (window.ElevenLabsClient) return Promise.resolve(window.ElevenLabsClient);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = SDK; s.async = true;
      s.onload = function () { window.ElevenLabsClient ? resolve(window.ElevenLabsClient) : reject(new Error("sdk")); };
      s.onerror = function () { sdkPromise = null; reject(new Error("sdk")); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }
  function friendly(err) {
    var n = err && (err.name || "");
    if (n === "NotAllowedError" || n === "SecurityError") return [T.micBlocked, T.micBlockedT];
    if (n === "NotFoundError" || n === "NotReadableError") return [T.noMic, T.noMicT];
    return [T.fail, T.failT];
  }
  function start() {
    if (busy || conv) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.WebSocket) {
      setState("error", T.old, T.oldT); return;
    }
    busy = true; cancelled = false;
    track("voice_start");
    setState("connecting", T.connecting, T.allowMic);
    var mic = navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { s.getTracks().forEach(function (t) { t.stop(); }); });
    Promise.all([mic, loadSdk()]).then(function (res) {
      if (cancelled) throw { name: "Cancelled" };
      setState("connecting", T.connecting, T.soon);
      return res[1].Conversation.startSession({
        agentId: AGENT_ID,
        connectionType: "websocket",
        libsampleratePath: LSR,
        overrides: lang === "de" ? undefined : { agent: { language: lang } },
        onConnect: function () { if (!cancelled) { setState("listening", T.connected, T.talk); track("voice_connected"); } },
        onModeChange: function (m) {
          if (cancelled || (!conv && !busy)) return;
          if (m.mode === "speaking") setState("speaking", T.speaking, T.interrupt);
          else setState("listening", T.listening, T.talk);
        },
        onDisconnect: function () { conv = null; busy = false; if (!cancelled) setState("ended", T.ended, T.thanks); },
        onError: function (msg) { if (window.console) console.warn("[voice] error", msg); }
      });
    }).then(function (c) {
      busy = false;
      if (cancelled) { c.endSession().catch(function () {}); return; }
      conv = c;
    }).catch(function (err) {
      busy = false; conv = null;
      if (cancelled || (err && err.name === "Cancelled")) return;
      if (window.console) console.warn("[voice] start failed", err && (err.name || err.message || err));
      var t = friendly(err); setState("error", t[0], t[1]);
    });
  }
  function stop() {
    if (conv) { var c = conv; conv = null; c.endSession().catch(function () {}); setState("ended", T.ended, T.thanks); }
    else { if (busy) cancelled = true; closePanel(); }
  }
  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); if (conv || busy) stop(); else start(); });
  });
  hangupBtn.addEventListener("click", function () {
    var st = panel.getAttribute("data-state");
    if (st === "ended" || st === "error") closePanel(); else stop();
  });
  window.addEventListener("pagehide", function () { if (conv) conv.endSession().catch(function () {}); });
})();
