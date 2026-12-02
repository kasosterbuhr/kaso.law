/* ==========================================================================
   kaso.law — Global Search Modal across Site Pages, 142 Archived PDFs, and 120 Cases
   Exposes window.kasoSearch = { open(query, typeFilter), close() }
   100% client-side static index (/assets/data/search-index.json), zero server telemetry.
   ========================================================================== */
(function () {
  "use strict";

  var INDEX_URL = "/assets/data/search-index.json";
  var indexPromise = null;
  var indexData = null;
  var activeType = "all";
  var activeIndex = 0;
  var currentResults = [];
  var modal = null;
  var inputEl = null;
  var resultsEl = null;
  var countEl = null;
  var lastFocused = null;

  function injectStyles() {
    if (document.getElementById("kaso-global-search-styles")) return;
    var style = document.createElement("style");
    style.id = "kaso-global-search-styles";
    style.textContent = [
      ".kaso-search-trigger{display:inline-flex;align-items:center;gap:6px;background:rgba(11,12,14,0.06);border:1.5px solid currentColor;color:inherit;padding:4px 9px;min-height:30px;font-family:var(--mono,'IBM Plex Mono',ui-monospace,monospace);font-size:11px;font-weight:700;letter-spacing:0.02em;cursor:pointer;white-space:nowrap;border-radius:0!important;line-height:1.1}",
      ".kaso-search-trigger:hover{background:#e03116;border-color:#e03116;color:#ffffff}",
      ".kaso-search-kbd{font-size:9.5px;opacity:.75;border:1px solid currentColor;padding:1px 4px;line-height:1}",
      ".kaso-search-backdrop{position:fixed;inset:0;z-index:10050;background:rgba(8,10,14,0.78);backdrop-filter:blur(3px);display:none;align-items:flex-start;justify-content:center;padding:clamp(12px,5vh,56px) 12px 24px;overflow-y:auto}",
      ".kaso-search-backdrop.is-open{display:flex}",
      ".kaso-search-dialog{width:100%;max-width:820px;background:#faf9f5;color:#0b0c0e;border:2px solid #0b0c0e;box-shadow:0 24px 64px rgba(0,0,0,0.45);font-family:'IBM Plex Sans',system-ui,sans-serif;border-radius:0!important}",
      ".kaso-search-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#0c0e13;color:#f2f0ea;border-bottom:2px solid #0b0c0e}",
      ".kaso-search-input{flex:1;min-width:0;background:#151923;color:#ffffff;border:1.5px solid #353e52;padding:9px 12px;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:13.5px;outline:none}",
      ".kaso-search-input:focus{border-color:#ff5c38}",
      ".kaso-search-close{background:#1b2130;color:#f2f0ea;border:1px solid #454f66;padding:8px 12px;min-height:36px;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:700;cursor:pointer}",
      ".kaso-search-close:hover{background:#e03116;border-color:#e03116;color:#ffffff}",
      ".kaso-search-tabs{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:8px 14px;background:#e7e4dc;border-bottom:1px solid #c8c4b8}",
      ".kaso-search-filter-row{display:flex;flex-wrap:wrap;gap:5px}",
      ".kaso-search-tab{background:#faf9f5;color:#0b0c0e;border:1px solid #0b0c0e;padding:4px 10px;min-height:28px;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:700;cursor:pointer}",
      ".kaso-search-tab.is-active{background:#0b0c0e;color:#ffffff}",
      ".kaso-search-count{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#4a4e57;font-weight:600}",
      ".kaso-search-results{max-height:min(64vh,520px);overflow-y:auto;background:#faf9f5}",
      ".kaso-search-item{display:block;padding:12px 15px;border-bottom:1px solid #dcd8ce;text-decoration:none!important;color:#0b0c0e!important;transition:background-color .08s ease}",
      ".kaso-search-item:hover,.kaso-search-item.is-selected{background:#fceeeb;border-left:4px solid #e03116;padding-left:11px}",
      ".kaso-search-item-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:3px}",
      ".kaso-search-badge{font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;padding:2px 6px;border:1px solid #0b0c0e;background:#e7e4dc;color:#0b0c0e}",
      ".kaso-search-badge.pdf{background:#0c0e13;color:#ff6a4f;border-color:#0c0e13}",
      ".kaso-search-badge.page{background:#e6f5f0;color:#0b5c47;border-color:#0d7a5f}",
      ".kaso-search-badge.case{background:#eaf0fc;color:#1239a3;border-color:#1648ce}",
      ".kaso-search-cite{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#555963}",
      ".kaso-search-title{font-weight:700;font-size:14.5px;color:#0b0c0e;line-height:1.3}",
      ".kaso-search-snippet{font-size:12.5px;color:#2e323b;margin-top:4px;line-height:1.45}",
      ".kaso-search-snippet mark{background:#ffe26a;color:#0b0c0e;padding:0 2px;font-weight:600}",
      ".kaso-search-empty{padding:26px 18px;font-size:13.5px;color:#444852;line-height:1.55}",
      ".kaso-search-foot{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 14px;background:#e7e4dc;border-top:1px solid #c8c4b8;font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:#4a4e57}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function ensureIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (!indexPromise) {
      indexPromise = fetch(INDEX_URL, {cache: "default"})
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          indexData = data;
          return data;
        });
    }
    return indexPromise;
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (ch) {
      return {"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[ch];
    });
  }

  function parseQuery(q) {
    var phrases = [];
    var rest = String(q || "").replace(/"([^"]+)"/g, function (_, ph) {
      var clean = ph.trim().toLowerCase();
      if (clean) phrases.push(clean);
      return " ";
    });
    var terms = rest.toLowerCase().split(/\s+/).filter(Boolean);
    return {phrases: phrases, terms: terms, all: phrases.concat(terms)};
  }

  function buildSnippet(doc, tokens) {
    var hay = (doc.summary ? doc.summary + " — " : "") + (doc.text || "");
    if (!hay) return "";
    var low = hay.toLowerCase();
    var pos = -1;
    for (var i = 0; i < tokens.length; i++) {
      var idx = low.indexOf(tokens[i]);
      if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx;
    }
    var start = pos > 75 ? pos - 75 : 0;
    var slice = (start > 0 ? "…" : "") + hay.slice(start, start + 210).trim() + (start + 210 < hay.length ? "…" : "");
    var safe = escapeHtml(slice);
    tokens.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (tok) {
      if (tok.length < 2) return;
      var escTok = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      safe = safe.replace(new RegExp("(" + escTok + ")", "gi"), "<mark>$1</mark>");
    });
    return safe;
  }

  function scoreDoc(doc, parsed) {
    var title = (doc.title || "").toLowerCase();
    var cite = (doc.citation || "").toLowerCase();
    var cat = (doc.category || "").toLowerCase();
    var sum = (doc.summary || "").toLowerCase();
    var tags = (doc.tags || []).join(" ").toLowerCase();
    var body = (doc.text || "").toLowerCase();
    var score = 0;

    for (var i = 0; i < parsed.all.length; i++) {
      var tok = parsed.all[i];
      var hit = false;
      var esc = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var wb = new RegExp("(^|[^a-z0-9])" + esc + "($|[^a-z0-9])", "i");
      if (title.indexOf(tok) !== -1) { score += wb.test(title) ? 26 : 14; hit = true; }
      if (cite.indexOf(tok) !== -1)  { score += wb.test(cite)  ? 18 : 9;  hit = true; }
      if (tags.indexOf(tok) !== -1)  { score += wb.test(tags)  ? 14 : 7;  hit = true; }
      if (cat.indexOf(tok) !== -1)   { score += 6;  hit = true; }
      if (sum.indexOf(tok) !== -1)   { score += wb.test(sum)   ? 10 : 5;  hit = true; }
      if (body.indexOf(tok) !== -1)  { score += wb.test(body)  ? 6  : 2;  hit = true; }
      if (!hit) return 0; // Require all terms/phrases to match
    }
    if (doc.type === "pdf" && doc.url && doc.url.indexOf("/econ/papers/") === 0) score += 2;
    return score;
  }

  function renderResults() {
    if (!resultsEl) return;
    if (!indexData) {
      resultsEl.innerHTML = '<div class="kaso-search-empty">Loading full-text database across 142 archived PDFs, all pages, and 120 dispute archetypes…</div>';
      return;
    }

    var q = inputEl ? inputEl.value.trim() : "";
    var pool = indexData.docs.filter(function (d) {
      return activeType === "all" || d.type === activeType;
    });

    if (!q) {
      currentResults = pool.slice(0, 18);
      if (countEl) countEl.textContent = "Showing quick index (" + indexData.counts.pdfs + " PDFs · " + indexData.counts.pages + " pages · " + indexData.counts.cases + " cases)";
    } else {
      var parsed = parseQuery(q);
      var scored = [];
      for (var i = 0; i < pool.length; i++) {
        var sc = scoreDoc(pool[i], parsed);
        if (sc > 0) scored.push({doc: pool[i], score: sc});
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      currentResults = scored.slice(0, 45).map(function (x) { return x.doc; });
      if (countEl) countEl.textContent = scored.length + " match" + (scored.length === 1 ? "" : "es") + " for \"" + q + "\"";
    }

    if (!currentResults.length) {
      resultsEl.innerHTML = '<div class="kaso-search-empty">No archived PDFs, pages, or dispute scenarios matched <strong>' + escapeHtml(q) + '</strong>. Try broader terms like <code>Rule 115A</code>, <code>Lingle</code>, <code>SHED</code>, <code>protective order</code>, <code>C(H,A)</code>, or <code>fenceline</code>.</div>';
      return;
    }

    activeIndex = Math.min(activeIndex, currentResults.length - 1);
    var parsedToks = parseQuery(q).all;
    var html = currentResults.map(function (doc, idx) {
      var badgeLabel = doc.type === "pdf" ? "PDF" : doc.type === "case" ? "CASE ARCHETYPE" : "PAGE";
      var snip = q ? buildSnippet(doc, parsedToks) : escapeHtml((doc.summary || doc.text || "").slice(0, 175));
      var extraLink = doc.altUrl ? ' · <span style="color:#1648ce">Play or View 3D</span>' : "";
      return '<a class="kaso-search-item' + (idx === activeIndex ? " is-selected" : "") + '" href="' + escapeHtml(doc.url) + '"' + (doc.type === "pdf" ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<div class="kaso-search-item-top">' +
          '<span class="kaso-search-badge ' + escapeHtml(doc.type) + '">' + badgeLabel + ' · ' + escapeHtml(doc.category || "") + '</span>' +
          '<span class="kaso-search-cite">' + escapeHtml(doc.citation || doc.url) + extraLink + '</span>' +
        '</div>' +
        '<div class="kaso-search-title">' + escapeHtml(doc.title) + (doc.type === "pdf" ? " ↗" : "") + '</div>' +
        (snip ? '<div class="kaso-search-snippet">' + snip + '</div>' : '') +
      '</a>';
    }).join("");
    resultsEl.innerHTML = html;
  }

  function ensureModal() {
    if (modal) return modal;
    injectStyles();
    modal = document.createElement("div");
    modal.className = "kaso-search-backdrop";
    modal.id = "kaso-global-search-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Global search across kaso.law pages, 142 PDFs, and 120 cases");
    modal.innerHTML =
      '<div class="kaso-search-dialog">' +
        '<div class="kaso-search-head">' +
          '<input type="search" id="kaso-global-search-input" class="kaso-search-input" placeholder="Search 142 PDFs, judicial opinions, FRCP/Kan. rules, statutes, HTML pages, or #001-#120..." autocomplete="off" spellcheck="false">' +
          '<button type="button" class="kaso-search-close" id="kaso-global-search-close">ESC · Close</button>' +
        '</div>' +
        '<div class="kaso-search-tabs">' +
          '<div class="kaso-search-filter-row" role="group" aria-label="Filter global search scope">' +
            '<button type="button" class="kaso-search-tab is-active" data-stype="all">All</button>' +
            '<button type="button" class="kaso-search-tab" data-stype="pdf">PDFs (142)</button>' +
            '<button type="button" class="kaso-search-tab" data-stype="page">HTML Pages</button>' +
            '<button type="button" class="kaso-search-tab" data-stype="case">120 Cases</button>' +
          '</div>' +
          '<span class="kaso-search-count" id="kaso-global-search-count">Indexed site + PDF full text</span>' +
        '</div>' +
        '<div class="kaso-search-results" id="kaso-global-search-results"></div>' +
        '<div class="kaso-search-foot">' +
          '<span>↑↓ Navigate · Enter Open · Quote exact phrases ("Standing Order 26-01")</span>' +
          '<span>100% Client-Side Static Index · Zero Query Logging</span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    inputEl = document.getElementById("kaso-global-search-input");
    resultsEl = document.getElementById("kaso-global-search-results");
    countEl = document.getElementById("kaso-global-search-count");

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeSearch();
    });
    document.getElementById("kaso-global-search-close").addEventListener("click", closeSearch);

    modal.querySelectorAll("[data-stype]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeType = btn.getAttribute("data-stype");
        activeIndex = 0;
        modal.querySelectorAll("[data-stype]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        renderResults();
        if (inputEl) inputEl.focus();
      });
    });

    inputEl.addEventListener("input", function () {
      activeIndex = 0;
      renderResults();
    });

    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentResults.length) {
          activeIndex = (activeIndex + 1) % currentResults.length;
          renderResults();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentResults.length) {
          activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
          renderResults();
        }
      } else if (e.key === "Enter" && currentResults[activeIndex]) {
        e.preventDefault();
        var item = resultsEl.querySelectorAll(".kaso-search-item")[activeIndex];
        if (item) item.click();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeSearch();
      }
    });

    return modal;
  }

  function openSearch(initialQuery, typeFilter) {
    lastFocused = document.activeElement;
    ensureModal();
    if (typeFilter && ["all", "pdf", "page", "case"].indexOf(typeFilter) !== -1) {
      activeType = typeFilter;
      modal.querySelectorAll("[data-stype]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-stype") === activeType);
      });
    }
    modal.classList.add("is-open");
    if (typeof initialQuery === "string" && inputEl) {
      inputEl.value = initialQuery;
    }
    activeIndex = 0;
    renderResults();
    ensureIndex().then(renderResults).catch(function (err) {
      if (resultsEl) {
        resultsEl.innerHTML = '<div class="kaso-search-empty">Unable to load search index (<code>' + escapeHtml(err.message) + '</code>). Serve the repository over HTTP/HTTPS or run <code>node scripts/build-search-index.mjs</code>.</div>';
      }
    });
    setTimeout(function () { if (inputEl) inputEl.focus(); }, 20);
  }

  function closeSearch() {
    if (modal) modal.classList.remove("is-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function createTriggerButton(compact) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kaso-search-trigger";
    btn.setAttribute("aria-label", "Search all pages, 142 PDFs, and 120 cases (Ctrl+K)");
    btn.innerHTML = '<span>⌕ Search</span>' + (compact ? '' : '<span class="kaso-search-kbd">Ctrl+K</span>');
    btn.addEventListener("click", function () { openSearch(); });
    return btn;
  }

  function mountNavTriggers() {
    injectStyles();
    var slots = document.querySelectorAll("[data-global-search-slot]");
    if (slots.length) {
      slots.forEach(function (slot) {
        if (slot.childElementCount) return;
        slot.appendChild(createTriggerButton(false));
      });
      return;
    }
    var fallbackNav = document.querySelector(".academic-nav, .masthead-inner nav, header nav");
    if (fallbackNav && !fallbackNav.querySelector(".kaso-search-trigger")) {
      fallbackNav.appendChild(createTriggerButton(true));
    }
  }

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal && modal.classList.contains("is-open")) closeSearch();
      else openSearch();
    } else if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
      closeSearch();
    }
  });

  window.kasoSearch = {open: openSearch, close: closeSearch};

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountNavTriggers);
  } else {
    mountNavTriggers();
  }
})();
