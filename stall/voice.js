/* ===================================================================
   SPRACH-ASSISTENTIN "EVA" (ElevenLabs Conversational AI)
   Knopf "Jetzt anrufen" startet ein Gespräch direkt im Browser.
   - Das Programm (vendor/elevenlabs-client.min.js) liegt auf DIESEM Server
     und wird erst beim Tippen auf den Knopf geladen.
   - Erst dann wird eine Verbindung zu ElevenLabs aufgebaut.
   - Agent-ID ist öffentlich (kein Geheimnis). Zugriff ist im ElevenLabs-
     Konto auf die Domain artur631-ai.github.io beschränkt.
   =================================================================== */
var VOICE = {
  agentId: "agent_8301m9j5w0qvetv9nhyf1e9dq5df",
  sdk: "vendor/elevenlabs-client.min.js",
  libsamplerate: "vendor/libsamplerate.worklet.js"  // nur für Browser ohne Abtastraten-Wahl (z. B. Firefox)
};
/* =================================================================== */

(function () {
  "use strict";

  var buttons = document.querySelectorAll("[data-voice]");
  if (!buttons.length) return;

  var conv = null;        // laufendes Gespräch
  var busy = false;       // Verbindungsaufbau läuft
  var cancelled = false;  // während des Verbindens aufgelegt
  var sdkPromise = null;

  /* ---------- Status-Leiste (einmal für die ganze Seite) ---------- */
  var panel = document.createElement("div");
  panel.className = "voice-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Gespräch mit Eva");
  panel.innerHTML =
    '<div class="voice-panel-inner">' +
      '<span class="voice-dot" aria-hidden="true"></span>' +
      '<div class="voice-text">' +
        '<strong class="voice-status" aria-live="polite">Verbinde …</strong>' +
        '<span class="voice-hint">Bitte Mikrofon erlauben.</span>' +
      '</div>' +
      '<button type="button" class="btn voice-hangup">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 9c-1.6 0-3.2.3-4.6.8v3.1c0 .4-.2.7-.6.9-1 .5-1.9 1.1-2.6 1.8-.2.2-.4.3-.7.3s-.5-.1-.7-.3L.3 13.1c-.2-.2-.3-.4-.3-.7s.1-.5.3-.7C3.3 8.9 7.4 7 12 7s8.7 1.9 11.7 4.7c.2.2.3.4.3.7s-.1.5-.3.7l-2.5 2.5c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.8-.7-1.7-1.3-2.6-1.8-.3-.2-.6-.5-.6-.9V9.8C15.2 9.3 13.6 9 12 9Z"/></svg>' +
        '<span class="voice-hangup-label">Auflegen</span>' +
      '</button>' +
    '</div>';
  document.body.appendChild(panel);

  var statusEl = panel.querySelector(".voice-status");
  var hintEl = panel.querySelector(".voice-hint");
  var hangupBtn = panel.querySelector(".voice-hangup");
  var hangupLabel = panel.querySelector(".voice-hangup-label");

  function setState(state, status, hint) {
    panel.hidden = false;
    panel.setAttribute("data-state", state);
    document.documentElement.classList.toggle("voice-open", true);
    statusEl.textContent = status;
    hintEl.textContent = hint || "";
    hangupLabel.textContent = (state === "ended" || state === "error") ? "Schließen" : "Auflegen";
    var active = state === "connecting" || state === "listening" || state === "speaking";
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute("aria-pressed", active ? "true" : "false");
      b.classList.toggle("is-active", active);
    });
    if (window.console) console.info("[voice] " + state);
  }

  function closePanel() {
    panel.hidden = true;
    document.documentElement.classList.remove("voice-open");
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute("aria-pressed", "false");
      b.classList.remove("is-active");
    });
  }

  /* ---------- SDK erst bei Bedarf laden (vom eigenen Server) ---------- */
  function loadSdk() {
    if (window.ElevenLabsClient) return Promise.resolve(window.ElevenLabsClient);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = VOICE.sdk;
      s.async = true;
      s.onload = function () { window.ElevenLabsClient ? resolve(window.ElevenLabsClient) : reject(new Error("sdk")); };
      s.onerror = function () { sdkPromise = null; reject(new Error("sdk")); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  function friendlyError(err) {
    var name = err && (err.name || "");
    if (name === "NotAllowedError" || name === "SecurityError") {
      return ["Mikrofon ist gesperrt",
              "Bitte erlauben Sie das Mikrofon (Schloss-Symbol neben der Adresse) und tippen Sie noch einmal auf „Jetzt anrufen“. Oder schicken Sie uns Fotos im Chat."];
    }
    if (name === "NotFoundError" || name === "NotReadableError") {
      return ["Kein Mikrofon gefunden",
              "An diesem Gerät ist kein Mikrofon verfügbar. Schicken Sie uns gern Fotos im Chat."];
    }
    return ["Verbindung hat nicht geklappt",
            "Bitte versuchen Sie es gleich noch einmal oder schicken Sie uns Fotos im Chat."];
  }

  function start() {
    if (busy || conv) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.WebSocket) {
      setState("error", "Ihr Browser kann das leider nicht",
               "Bitte nutzen Sie einen aktuellen Browser oder schicken Sie uns Fotos im Chat.");
      return;
    }
    busy = true; cancelled = false;
    setState("connecting", "Verbinde …", "Bitte Mikrofon erlauben, wenn Ihr Gerät fragt.");

    // Mikrofon sofort (noch im Klick) anfragen, parallel das Programm laden.
    var micPromise = navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
    });

    Promise.all([micPromise, loadSdk()]).then(function (res) {
      if (cancelled) throw { name: "Cancelled" };
      var EL = res[1];
      setState("connecting", "Verbinde …", "Gleich meldet sich Eva.");
      return EL.Conversation.startSession({
        agentId: VOICE.agentId,
        connectionType: "websocket",
        libsampleratePath: VOICE.libsamplerate,
        onConnect: function () {
          if (cancelled) return;
          setState("listening", "Verbunden – Eva meldet sich", "Sprechen Sie ganz normal. Zum Beenden: Auflegen.");
        },
        onModeChange: function (m) {
          if (cancelled || (!conv && !busy)) return;
          if (m.mode === "speaking") setState("speaking", "Eva spricht …", "Sie können sie jederzeit unterbrechen.");
          else setState("listening", "Eva hört zu", "Sprechen Sie ganz normal. Zum Beenden: Auflegen.");
        },
        onDisconnect: function () {
          conv = null; busy = false;
          if (cancelled) return;
          setState("ended", "Gespräch beendet", "Danke! Firma Weitz meldet sich bei Ihnen. Fotos gern im Chat schicken.");
        },
        onError: function (msg) {
          if (window.console) console.warn("[voice] error", msg);
        }
      });
    }).then(function (c) {
      busy = false;
      if (cancelled) { c.endSession().catch(function () {}); return; }
      conv = c;
    }).catch(function (err) {
      busy = false; conv = null;
      if (cancelled || (err && err.name === "Cancelled")) return;
      if (window.console) console.warn("[voice] start failed", err && (err.name || err.message || err));
      var t = friendlyError(err);
      setState("error", t[0], t[1]);
    });
  }

  function stop() {
    if (conv) {
      var c = conv; conv = null;
      c.endSession().catch(function () {});
      setState("ended", "Gespräch beendet", "Danke! Firma Weitz meldet sich bei Ihnen. Fotos gern im Chat schicken.");
    } else {
      if (busy) cancelled = true;
      closePanel();
    }
  }

  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      if (conv || busy) { stop(); } else { start(); }
    });
    // Programm schon beim Antippen/Überfahren vorladen (eigener Server, keine Daten an Dritte).
    ["pointerenter", "touchstart", "focus"].forEach(function (ev) {
      b.addEventListener(ev, function () { loadSdk().catch(function () {}); }, { once: true, passive: true });
    });
  });

  hangupBtn.addEventListener("click", function () {
    var st = panel.getAttribute("data-state");
    if (st === "ended" || st === "error") closePanel(); else stop();
  });

  window.addEventListener("pagehide", function () { if (conv) conv.endSession().catch(function () {}); });
})();
