/* Beispielrechnung "Mehr Futter = mehr Milch".
   Quelle Faktor 1,13 kg Milch je kg Futter (50 % TM): Prof. J. Fetrow, zitiert in top agrar 02/2025.
   Ergebnis = Kühe × kg Futter je Kuh und Tag × 1,13 × 365. Kein Versprechen. */
(function () {
  "use strict";
  var cows = document.getElementById("calc-cows");
  var cowsRange = document.getElementById("calc-cows-range");
  var feed = document.getElementById("calc-feed");
  var feedVal = document.getElementById("calc-feed-val");
  var out = document.getElementById("calc-out");
  var outDay = document.getElementById("calc-out-day");
  if (!cows || !feed || !out) return;

  var MILK_PER_KG_FEED = 1.13;
  function fmt(n, d) { return n.toLocaleString("de-DE", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }

  function update() {
    var c = parseInt(cows.value, 10);
    if (!(c > 0)) c = 0;
    if (c > 2000) c = 2000;
    var f = parseFloat(feed.value) || 0;
    var day = c * f * MILK_PER_KG_FEED;
    var year = day * 365;
    out.textContent = fmt(year >= 1000 ? Math.round(year / 10) * 10 : Math.round(year));
    outDay.textContent = fmt(Math.round(day));
    feedVal.textContent = fmt(f, 2) + " kg";
  }

  cows.addEventListener("input", function () {
    var c = parseInt(cows.value, 10);
    if (c > 0) cowsRange.value = Math.min(300, Math.max(10, c));
    update();
  });
  cowsRange.addEventListener("input", function () { cows.value = cowsRange.value; update(); });
  feed.addEventListener("input", update);
  update();
})();
