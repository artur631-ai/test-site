/* ===================================================================
   KONTAKT-EINSTELLUNGEN – NUR HIER ÄNDERN
   Alle Knöpfe "Anfrage senden", "WhatsApp" und "Anrufen" auf allen
   Seiten holen ihre Ziele aus diesen drei Werten.
   Werte mit "XXXX" oder "EVA_USERNAME" gelten als Platzhalter.
   =================================================================== */
var CONTACT = {
  telegram: "https://t.me/EVA_USERNAME",   // Haupt-Knopf "Anfrage senden"
  whatsapp: "https://wa.me/49XXXXXXXXXX",  // später: echte Nummer, nur Ziffern
  phone:    "+49XXXXXXXXXX"                // später: echte Nummer
};
/* =================================================================== */

(function () {
  "use strict";

  function isPlaceholder(v) { return !v || /X{4,}/.test(v); }

  function targetFor(kind) {
    if (kind === "tg") return CONTACT.telegram;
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

  // Links setzen
  var links = document.querySelectorAll("[data-link]");
  Array.prototype.forEach.call(links, function (el) {
    var kind = el.getAttribute("data-link");
    var raw = kind === "tel" ? CONTACT.phone : targetFor(kind);
    el.setAttribute("href", targetFor(kind));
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

  // Telefonnummer als Text anzeigen (falls vorhanden)
  Array.prototype.forEach.call(document.querySelectorAll("[data-phone-text]"), function (el) {
    el.textContent = isPlaceholder(CONTACT.phone) ? "folgt" : CONTACT.phone;
  });

  // ---------- Anfrage-Formular: Text bauen und kopieren ----------
  var form = document.getElementById("anfrage-form");
  if (!form) return;
  var out = document.getElementById("anfrage-output");
  var area = document.getElementById("anfrage-text");
  var status = document.getElementById("anfrage-status");
  var copyBtn = document.getElementById("copy-btn");

  function val(name) {
    var f = form.elements[name];
    return f && f.value ? f.value.trim() : "";
  }

  function buildText() {
    var lines = ["Guten Tag, ich möchte eine Anfrage stellen."];
    var map = [
      ["art", "Art der Arbeit"],
      ["betrieb", "Betrieb / Name"],
      ["ort", "Ort / PLZ"],
      ["tiere", "Anzahl Tiere"],
      ["flaeche", "Fläche ca. m² oder Länge Futtertisch in m"],
      ["zustand", "Zustand"],
      ["zeitraum", "Wunschzeitraum"]
    ];
    map.forEach(function (p) {
      var v = val(p[0]);
      if (v) lines.push(p[1] + ": " + v);
    });
    lines.push("Fotos schicke ich gleich hier im Chat.");
    return lines.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      area.focus();
      area.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
    });
  }

  function doCopy() {
    copyText(area.value).then(function () {
      status.textContent = "✓ Text kopiert. Jetzt „Chat öffnen“ tippen und im Chat einfügen (lange drücken → Einfügen).";
    }, function () {
      area.focus();
      area.select();
      status.textContent = "Bitte den Text oben markieren und kopieren, dann im Chat einfügen.";
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    area.value = buildText();
    out.classList.add("show");
    doCopy();
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  if (copyBtn) copyBtn.addEventListener("click", doCopy);
})();
