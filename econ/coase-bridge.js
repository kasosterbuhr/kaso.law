/* Coase Machine Bridge: seamlessly transfer any of the 120 canonical corpus cases
   between /econ/play.html, /econ/surface.html, and /econ/explorer.html.
   100% client-side URL parameters; zero server calls or personal data storage. */
(function () {
  "use strict";

  var CASES = window.KASO_CASES || [];
  if (!CASES.length) return;

  // Populate all 120 empirical-pyramid scenarios into explorer.html's scenario selector
  // while keeping the active transferred case pinned at the top if ?case= or ?from=play is set.
  var q = new URLSearchParams(location.search);
  var coming = q.get("from") === "play";
  var requested = Number(q.get("case"));
  var hasExplicitCase = Number.isInteger(requested) && requested >= 1 && requested <= CASES.length;

  // Always append the full 120-case pyramid to explorer.html's <select id="scenarioSelect">
  // so the user can pick any of the 120 cases directly inside the Subgame Bargaining Tree!
  var sel = document.getElementById("scenarioSelect");
  var surfHdrLink = document.getElementById("explorerToSurfaceLink");
  var corpusStartIndex = typeof SCENARIOS !== "undefined" ? SCENARIOS.length : 0;
  if (typeof SCENARIOS !== "undefined" && sel) {
    var optGroup = document.createElement("optgroup");
    optGroup.label = "120-Case Empirical Pyramid (#001 Non-Starters → #120 SCOTUS)";
    for (var i = 0; i < CASES.length; i++) {
      var item = CASES[i];
      var sc = buildExplorerScenario(item, false, "solo", "verified", {}, item.base, 0.62, item.lawyer * 0.35);
      var idx = SCENARIOS.push(sc) - 1;
      var opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = item.code + " · [" + item.docket + "] " + item.title + " ($" + item.stakes.toLocaleString("en-US") + ")";
      optGroup.appendChild(opt);
    }
    sel.appendChild(optGroup);
    if (surfHdrLink) {
      sel.addEventListener("change", function () {
        var chosen = SCENARIOS[Number(sel.value)];
        if (chosen && typeof chosen.id === "string" && chosen.id.indexOf("corpus-") === 0) {
          surfHdrLink.href = "./surface.html?case=" + chosen.id.slice(7);
        } else if (chosen && chosen.id === "coase-play" && hasExplicitCase) {
          surfHdrLink.href = "./surface.html?case=" + requested;
        }
      });
    }
  }

  if (!coming && !hasExplicitCase) return;
  if (surfHdrLink && hasExplicitCase) surfHdrLink.href = "./surface.html?case=" + requested;

  var c = window.getKasoCase ? window.getKasoCase(requested) : (CASES[requested - 1] || CASES[25]);
  var pick = function (key, values, def) {
    return values.includes(q.get(key)) ? q.get(key) : def;
  };
  var number = function (key, lo, hi, def) {
    var v = q.get(key);
    var n = Number(v);
    return v !== null && v !== "" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
  };

  var rep = coming ? pick("rep", ["attorney", "ai", "solo"], "solo") : "solo";
  var verify = coming ? pick("verify", ["fast", "verified", "rule115a"], "verified") : "verified";
  var locked = coming && q.get("locked") === "1";
  var ai = coming ? pick("ai", ["none", "free", "basic", "boost"], "none") : "basic";
  var prep = coming ? pick("prep", ["light", "normal", "deep"], "normal") : "normal";
  var bargaining = coming ? pick("bargain", ["cooperate", "counter", "hard"], "counter") : "counter";
  var decision = coming ? pick("exit", ["settle", "hearing", "walk"], "hearing") : "hearing";
  var opponent = coming ? pick("opp", ["unassisted", "ai", "lawyer"], "unassisted") : "lawyer";
  var label = {
    attorney: "Full Counsel",
    ai: "DIY Pro Se + AI",
    solo: "DIY Pro Se (Manual)",
    fast: "Fast / Unverified",
    verified: "Self-Verified",
    rule115a: "Rule 115A Lawyer Check ($500)",
    cooperate: "Settle Early",
    counter: "Balanced",
    hard: "Firm Settlement",
    settle: "Negotiate Settlement",
    hearing: "Straight to Hearing",
    walk: "Walk Away / Concede"
  };

  var repLevel = rep === "attorney" ? 100 : verify === "rule115a" ? 35 : 0;
  var aiUnits = coming ? Math.round(number("aiunits", 0, 100, {none: 0, free: 25, basic: 40, boost: 75}[ai])) : 50;
  var aiLevel = aiUnits;
  var role = c.side === "claim" ? "plaintiff" : "defense";
  var chance = number("win", 0.06, 0.89, c.base);
  var settlementChance = number("settle", 0.10, 0.96, 0.60);
  var oppMode = opponent === "ai" ? (aiLevel > 0 ? "symmetric" : "asymmetric_repeat") : (aiLevel > 0 ? "asymmetric_player" : "symmetric");

  var lambda = repLevel / 100, alpha = aiLevel / 100;
  var otherAlpha = oppMode === "asymmetric_player" ? alpha * 0.15 : oppMode === "asymmetric_repeat" ? Math.min(1, alpha + 0.45) : alpha;
  var shift = (1 - lambda) * -0.16 + lambda * 0.04 + (1 - lambda) * 0.16 * Math.sin(alpha * Math.PI * 0.72) - (1 - lambda) * (alpha > 0.70 ? (alpha - 0.70) * 0.30 : 0) - (otherAlpha - (0.5 * alpha + 0.5 * lambda)) * 0.08;
  var targetPlaintiff = role === "defense" ? 1 - chance : chance;
  var baseP = Math.max(0.05, Math.min(0.95, targetPlaintiff + (role === "defense" ? shift : -shift)));
  var baseSettlement = Math.max(0.05, Math.min(0.95, settlementChance - 0.08 * lambda - 0.08 * alpha * (1 - lambda)));
  var time = number("time", 0, 500000, c.lawyer * 0.35);

  function buildExplorerScenario(item, isTransferred, repKey, verKey, lblMap, pVal, s2Val, timeVal) {
    var aFactor = isTransferred ? Math.max(0.25, 1 - 0.62 * Math.pow(alpha, 0.85)) : 1;
    return {
      id: "corpus-" + item.id,
      short: item.code + " " + item.title,
      caseType: item.flag === "criminal" ? "criminal" : "civil",
      title: item.code + " · " + item.title,
      domain: item.category + " · " + item.docket,
      context: item.description + (isTransferred ? " Transferred from Coase Sandbox: " + lblMap[repKey] + " (" + lblMap[verKey] + ")." : " Canonical 120-case empirical corpus."),
      V: item.stakes,
      p: pVal,
      pStage2: s2Val,
      C0: item.lawyer,
      proseTimeBase: isTransferred ? Math.max(120, Math.round(timeVal / aFactor)) : Math.round(item.lawyer * 0.35),
      filingFee: item.filingFee || Math.round(75 + 34 * item.complexity),
      defendantV: item.stakes,
      defendantC0: Math.round(item.lawyer * 0.75),
      publicCostBase: 220 + 260 * item.complexity,
      deterrenceWeight: 1 + item.complexity * 0.08,
      victimImpact: "Lower participation friction helps test valid claims; nonmonetary consequences also govern.",
      publicImpact: "Private enforcement and bargaining intervals shift as transaction costs change.",
      courtImpact: "Verified structure reduces review friction; unverified AI increases docket screening costs.",
      barImpact: "Demand shifts from full retainers on small claims toward Rule 115A audits and complex advocacy.",
      opponentImpact: "Repeat-player settlement incentives shift when self-represented filings clear survival gates."
    };
  }

  var f = buildExplorerScenario(c, coming, rep, verify, label, baseP, baseSettlement, time);
  var activeIdx = SCENARIOS.push(f) - 1;

  var container = document.getElementById("scenarioButtons");
  if (container) {
    var caseButton = document.createElement("button");
    caseButton.type = "button";
    caseButton.dataset.idx = String(activeIdx);
    caseButton.textContent = f.short;
    caseButton.className = "scenario-btn px-2.5 py-1 text-xs font-bold border bg-slate-950 text-slate-200 border-slate-700 hover:border-sky-400 transition";
    caseButton.addEventListener("click", function () { loadScenario(activeIdx); });
    container.prepend(caseButton);
  }
  if (sel) {
    var topOpt = document.createElement("option");
    topOpt.value = String(activeIdx);
    topOpt.textContent = "★ Active " + f.short + " ($" + c.stakes.toLocaleString("en-US") + ")";
    sel.prepend(topOpt);
    sel.value = String(activeIdx);
  }

  loadScenario(activeIdx);
  setRole(role);
  state.rep = repLevel;
  state.ai = aiLevel;
  state.V = c.stakes;
  state.p = baseP;
  state.pStage2 = baseSettlement;
  state.C0 = c.lawyer;
  state.oppMode = oppMode;

  function slider(id, v, min, max) {
    var e = document.getElementById(id);
    if (!e) return;
    e.step = "1";
    e.min = String(min);
    e.max = String(max);
    e.value = String(v);
  }
  slider("valSlider", c.stakes, Math.min(200, c.stakes), Math.max(250000, Math.ceil(c.stakes * 1.5)));
  slider("costSlider", c.lawyer, 0, Math.max(80000, Math.ceil(c.lawyer * 1.5)));
  slider("probSlider", Math.round(baseP * 100), 1, 99);
  slider("repSlider", repLevel, 0, 100);
  slider("aiSlider", aiLevel, 0, 100);

  var other = document.getElementById("oppAiSelect");
  if (other) {
    other.value = oppMode;
    document.getElementById("oppAiOut").textContent = other.options[other.selectedIndex].text.split(" ")[0];
  }
  recalculate();
  switchTab("simulator");

  var dollars = function (n) { return (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US"); };
  var header = document.createElement("section");
  header.id = "coaseBridgeBanner";
  header.className = "mx-auto w-full max-w-[1600px] px-3 sm:px-4 pt-2.5";
  var event = q.get("outcome") || "Loaded from 120-case pyramid";
  var safeEvent = event.length <= 100 && /^[\w\s\/→–—().#-]+$/.test(event) ? event : "Completed run";
  var drawPct = (number("draw", 0, 1, 0.5) * 100).toFixed(1);

  header.innerHTML =
    '<details class="border border-emerald-500/50 bg-[#0d1722] px-3.5 py-2 text-xs text-slate-100">' +
      '<summary class="cursor-pointer flex flex-wrap items-center justify-between gap-2 font-semibold list-none">' +
        '<div class="flex flex-wrap items-center gap-2">' +
          '<span class="ocr-font text-[11px] font-bold uppercase tracking-wider text-emerald-300">' + c.code + ' · SIMULATION ONLY</span>' +
          '<strong class="text-white">' + c.title + '</strong>' +
          (coming
            ? '<span class="text-slate-300">· ' + label[rep] + ' (' + label[verify] + ')' + (locked ? ' <span class="text-rose-300 font-bold">[Priced Out of Counsel]</span>' : '') + '</span>' +
              '<span class="ocr-font text-emerald-300">· Simulated Net ' + dollars(number("actual", -1e8, 1e8, 0)) + ' (EV ' + dollars(number("expected", -1e8, 1e8, 0)) + ')</span>'
            : '<span class="text-slate-300">· ' + c.docket + ' · Stakes ' + dollars(c.stakes) + '</span>') +
        '</div>' +
        '<div class="flex items-center gap-2">' +
          '<a href="./surface.html?case=' + c.id + '" class="px-2.5 py-1 bg-[#e03116] text-white font-bold hover:opacity-90">3D Hypercube ↗</a>' +
          '<a href="./play.html?case=' + c.id + '" class="px-2.5 py-1 bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400">Coase Sandbox ↻</a>' +
          '<a href="./explorer.html" class="px-2 py-1 bg-slate-800 text-slate-200 border border-slate-600 hover:bg-slate-700">Clear</a>' +
        '</div>' +
      '</summary>' +
      (coming
        ? '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 mt-2 border-t border-emerald-500/25 text-[11px] text-slate-200">' +
            '<div><strong>Household Cash (SHED):</strong> ' + dollars(number("budget", 0, 1000000, 0)) + ' · Wage ' + dollars(number("hourly", 0, 500, 0)) + '/hr</div>' +
            '<div><strong>CSPRNG Roll:</strong> ' + drawPct + '/100 → ' + safeEvent + '</div>' +
            '<div><strong>Opponent (NCSC):</strong> ' + opponent + ' · Hearing Index: ' + Math.round(chance * 100) + '%</div>' +
          '</div>'
        : '') +
    '</details>';

  var main = document.getElementById("view-simulator");
  if (main && main.parentElement) main.parentElement.insertBefore(header, main);
  window.__coaseHandoff = {caseId: c.id, fromGame: coming, rep: rep, verify: verify, locked: locked, scenarioIndex: activeIdx};
})();
