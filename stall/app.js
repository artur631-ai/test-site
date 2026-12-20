/* ===================================================================
   KONTAKT-EINSTELLUNGEN – HIER ÄNDERN
   Alle Knöpfe "Anfrage senden" öffnen direkt den Telegram-Chat.
   Der Link steht zusätzlich fest im HTML (href), damit er auch ohne
   JavaScript funktioniert. Bei einem neuen Telegram-Namen bitte auch
   in den HTML-Dateien "t.me/evahelll" suchen und ersetzen.
   Werte mit "XXXX" gelten als Platzhalter (Knopf zeigt dann "bald").
   =================================================================== */
var CONTACT = {
  telegram: "https://t.me/evahelll",       // Haupt-Knopf "Anfrage senden"
  telegramText: "Guten Tag, ich interessiere mich für die Sanierung meines Futtertisches.",
  whatsapp: "https://wa.me/49XXXXXXXXXX",  // später: echte Nummer, nur Ziffern
  phone:    "+491742801111"                // echte Nummer (bestätigt 20.12)
};
/* =================================================================== */

(function () {
  "use strict";

  function isPlaceholder(v) { return !v || /X{4,}/.test(v); }

  function tgLink(text) {
    var t = text || CONTACT.telegramText;
    return t ? CONTACT.telegram + "?text=" + encodeURIComponent(t) : CONTACT.telegram;
  }

  function targetFor(kind, el) {
    if (kind === "tg") return tgLink(el.getAttribute("data-tg-text"));
    if (kind === "wa") return CONTACT.whatsapp;
    if (kind === "tel") return "tel:" + CONTACT.phone.replace(/[^+\d]/g, "");
    return null;
  }

  function showSoon(el) {
    var box = el.closest("[data-soon-box]");
    var msg = box ? box.querySelector(".soon-msg") : null;
    var text = "Diese Möglichkeit kommt bald. Bitte nutzen Sie solange „Anfrage senden“.";
    if (msg) { msg.textContent = text; } else { window.alert(text); }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-link]"), function (el) {
    var kind = el.getAttribute("data-link");
    var raw = kind === "tel" ? CONTACT.phone : kind === "wa" ? CONTACT.whatsapp : CONTACT.telegram;
    el.setAttribute("href", targetFor(kind, el));
    if (kind === "tg" || kind === "wa") {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    }
    if (kind !== "tg" && isPlaceholder(raw)) {
      if (el.hasAttribute("data-hide-soon")) { el.hidden = true; el.style.display = "none"; return; }
      el.classList.add("is-soon");
      el.setAttribute("aria-disabled", "true");
      if (!el.querySelector(".soon-tag")) {
        var tag = document.createElement("span");
        tag.className = "soon-tag";
        tag.textContent = "bald";
        el.appendChild(tag);
      }
      el.addEventListener("click", function (e) { e.preventDefault(); showSoon(el); });
    }
  });
})();

/* Kopf-Navigation: Burger-Knopf öffnet/schließt das Menü (Slide-in auf dem Telefon). */
(function () {
  "use strict";
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("hauptmenu");
  var backdrop = document.querySelector(".nav-backdrop");
  var closeBtn = nav ? nav.querySelector(".nav-close") : null;
  if (!toggle || !nav) return;

  function open() {
    nav.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Menü schließen");
    if (backdrop) backdrop.hidden = false;
  }
  function close() {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Menü öffnen");
    if (backdrop) backdrop.hidden = true;
  }
  function isOpen() { return nav.classList.contains("is-open"); }

  toggle.addEventListener("click", function () { isOpen() ? close() : open(); });
  if (closeBtn) closeBtn.addEventListener("click", close);
  if (backdrop) backdrop.addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { close(); toggle.focus(); }
  });
  // Nach Klick auf einen Menüpunkt schließen (nur im Slide-in-Zustand).
  Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
    a.addEventListener("click", function () { if (isOpen()) close(); });
  });
})();

/* Mobile Leiste unten: erst zeigen, wenn man ca. 2 Bildschirme gescrollt hat
   (oder den Abschnitt "Was bringt ein glatter Futtertisch?" erreicht). */
(function () {
  "use strict";
  var bar = document.querySelector(".sticky-cta");
  if (!bar) return;
  var nutzen = document.getElementById("nutzen");
  var ticking = false;
  function check() {
    ticking = false;
    var limit = 2 * window.innerHeight;
    if (nutzen) limit = Math.min(limit, nutzen.getBoundingClientRect().top + window.pageYOffset);
    bar.classList.toggle("is-shown", window.pageYOffset > limit);
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(check); }
  }, { passive: true });
  window.addEventListener("resize", check);
  check();
})();
