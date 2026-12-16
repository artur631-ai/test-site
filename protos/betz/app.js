/* ===== Betz GmbH — Demo-Interaktionen (reines JS, keine Netzwerkaufrufe) ===== */
(function () {
  "use strict";
  var euro = function (n) {
    return n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  };

  /* ---------- Jahr im Footer ---------- */
  var yEl = document.getElementById("year");
  if (yEl) yEl.textContent = new Date().getFullYear();

  /* ---------- Stadtteile ---------- */
  var DISTRICTS = ["Bogenhausen","Giesing","Haidhausen","Innenstadt","Laim","Maxvorstadt",
    "Moosach","Neuhausen","Nord","Ost","Pasing","Schwabing","Sendling","Süd","Trudering"];
  var dGrid = document.getElementById("district-grid");
  if (dGrid) {
    DISTRICTS.forEach(function (d) {
      var li = document.createElement("li");
      li.textContent = d;
      dGrid.appendChild(li);
    });
  }
  var bSel = document.getElementById("b-district");
  if (bSel) {
    DISTRICTS.forEach(function (d) {
      var o = document.createElement("option");
      o.value = d; o.textContent = d; bSel.appendChild(o);
    });
  }

  /* ---------- Preisrechner ---------- */
  var ANFAHRT = 23.80;
  var lockSel = document.getElementById("calc-lock");
  var timeSel = document.getElementById("calc-time");
  var extraSel = document.getElementById("calc-extra");
  var totalEl = document.getElementById("calc-total");
  var breakEl = document.getElementById("calc-break");

  function calc() {
    if (!lockSel) return;
    var base = parseFloat(lockSel.value);
    var surchargePct = parseFloat(timeSel.value) || 0;
    var extra = parseFloat(extraSel.value) || 0;
    var surcharge = base * surchargePct / 100;
    var total = base + surcharge + extra + ANFAHRT;

    totalEl.textContent = euro(total);
    var rows = [
      ["Grundpreis (" + lockSel.options[lockSel.selectedIndex].text.split("—")[0].trim() + ")", euro(base)]
    ];
    if (surcharge > 0) rows.push(["Zeitzuschlag (+" + surchargePct + " %)", euro(surcharge)]);
    if (extra > 0) rows.push(["Erschwerniszuschlag", euro(extra)]);
    rows.push(["Anfahrtspauschale", euro(ANFAHRT)]);
    breakEl.innerHTML = "";
    rows.forEach(function (r, i) {
      var li = document.createElement("li");
      var isLast = i === rows.length - 1;
      li.innerHTML = "<span>" + r[0] + "</span><" + (isLast ? "b" : "span") + ">" + r[1] + "</" + (isLast ? "b" : "span") + ">";
      breakEl.appendChild(li);
    });
  }
  [lockSel, timeSel, extraSel].forEach(function (el) { if (el) el.addEventListener("change", calc); });
  calc();

  /* ---------- Count-up bei Sichtbarkeit ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-target"));
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var dur = 1300, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = target * eased;
      el.textContent = dec ? val.toFixed(dec).replace(".", ",") : Math.round(val).toString();
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = dec ? target.toFixed(dec).replace(".", ",") : Math.round(target).toString();
    }
    requestAnimationFrame(step);
  }

  /* ---------- Chart: Ø Anfahrtszeit nach Stadtteil ---------- */
  var CHART_DATA = [
    { name: "Innenstadt", min: 12 },
    { name: "Schwabing", min: 15 },
    { name: "Maxvorstadt", min: 16 },
    { name: "Haidhausen", min: 18 },
    { name: "Giesing", min: 22 },
    { name: "Bogenhausen", min: 26 },
    { name: "Pasing", min: 31 },
    { name: "Trudering", min: 36 }
  ];
  var chartEl = document.getElementById("chart");
  var maxMin = 40;
  if (chartEl) {
    CHART_DATA.forEach(function (d) {
      var cls = d.min <= 16 ? "fast" : (d.min >= 30 ? "slow" : "");
      var row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML =
        '<div class="bar-lbl">' + d.name + '</div>' +
        '<div class="bar-track"><span class="bar-fill ' + cls + '" data-w="' + (d.min / maxMin * 100) + '"></span></div>' +
        '<div class="bar-val">' + d.min + ' Min</div>';
      chartEl.appendChild(row);
    });
  }
  function fillChart() {
    if (!chartEl) return;
    chartEl.querySelectorAll(".bar-fill").forEach(function (f) {
      f.style.width = f.getAttribute("data-w") + "%";
    });
  }

  /* ---------- IntersectionObserver zum Auslösen ---------- */
  var seen = new WeakSet();
  function trigger(el) {
    if (seen.has(el)) return;
    seen.add(el);
    if (el.hasAttribute("data-countup")) animateCount(el);
    if (el === chartEl) fillChart();
  }
  var toWatch = [].slice.call(document.querySelectorAll("[data-countup]"));
  if (chartEl) toWatch.push(chartEl);

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { trigger(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    toWatch.forEach(function (el) { io.observe(el); });
  } else {
    toWatch.forEach(trigger);
  }
  // Fallback: ensure chart/stats reveal even if observer never fires (e.g. captured off-screen)
  setTimeout(function () { toWatch.forEach(trigger); }, 2500);

  /* ---------- Monteur-Fortschritt (Demo-Animation) ---------- */
  var bar = document.getElementById("monteur-bar");
  var etaEl = document.getElementById("eta-min");
  var stageEl = document.getElementById("monteur-stage");
  if (bar) {
    var stages = [
      { p: 15, t: "Disposition – Auftrag angenommen", eta: "~24" },
      { p: 42, t: "Fahrzeug losgefahren", eta: "~18" },
      { p: 68, t: "Auf dem Weg zu Ihnen", eta: "~11" },
      { p: 88, t: "Fast da – letzte Minuten", eta: "~4" }
    ];
    var si = 1;
    bar.style.width = stages[si].p + "%";
    setInterval(function () {
      si = (si + 1) % stages.length;
      bar.style.width = stages[si].p + "%";
      if (stageEl) stageEl.textContent = stages[si].t.split("–").pop().trim();
      if (etaEl) etaEl.textContent = stages[si].eta;
    }, 3200);
  }

  /* ---------- Rückruf-Formular (Demo, keine echte Übertragung) ---------- */
  var form = document.getElementById("booking");
  if (form) {
    var nameI = document.getElementById("b-name");
    var phoneI = document.getElementById("b-phone");
    var distI = document.getElementById("b-district");
    var probI = document.getElementById("b-problem");
    var okEl = document.getElementById("booking-ok");

    function mark(el, bad) { el.classList.toggle("err", !!bad); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      if (!nameI.value.trim()) { mark(nameI, true); ok = false; } else mark(nameI, false);
      var digits = (phoneI.value.match(/\d/g) || []).length;
      if (digits < 6) { mark(phoneI, true); ok = false; } else mark(phoneI, false);
      if (!distI.value) { mark(distI, true); ok = false; } else mark(distI, false);
      if (!probI.value) { mark(probI, true); ok = false; } else mark(probI, false);
      if (!ok) { okEl.hidden = true; return; }
      okEl.hidden = false;
      form.querySelectorAll("input,select,button").forEach(function (el) {
        if (el.type !== "submit" && el.tagName !== "BUTTON") el.value = "";
      });
    });
    [nameI, phoneI, distI, probI].forEach(function (el) {
      el.addEventListener("input", function () { mark(el, false); });
      el.addEventListener("change", function () { mark(el, false); });
    });
  }
})();
