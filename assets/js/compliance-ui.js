/* ==========================================================================
   kaso.law — Shared Banner Minimize & One-Time Sandbox Acknowledgment UI
   Stores strictly boolean UI preference flags in browser storage (zero PII,
   zero case facts, zero simulation parameters).
   ========================================================================== */
(function () {
  "use strict";

  var BANNER_KEY = "kaso_banner_minimized";
  var FIRST_SEEN_KEY = "kaso_banner_first_seen_ms";
  var SANDBOX_KEY = "kaso_sandbox_ack";
  var AUTO_MINIMIZE_MS = 30000;
  var autoTimer = null;

  function storageGet(store, key) {
    try {
      return store.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (e) {}
  }

  function storageRemove(store, key) {
    try {
      store.removeItem(key);
    } catch (e) {}
  }

  function isBannerMinimized() {
    return storageGet(window.localStorage, BANNER_KEY) === "1";
  }

  function isSandboxAcknowledged() {
    return storageGet(window.localStorage, SANDBOX_KEY) === "1";
  }

  // Apply classes immediately before first paint when loaded in <head>
  var root = document.documentElement;
  if (isBannerMinimized()) {
    root.classList.add("banner-minimized");
  }
  if (isSandboxAcknowledged()) {
    root.classList.add("sandbox-acknowledged");
  }

  function setBannerMinimized(minimized, persist) {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
    root.classList.toggle("banner-minimized", Boolean(minimized));
    if (persist !== false) {
      if (minimized) {
        storageSet(window.localStorage, BANNER_KEY, "1");
      } else {
        storageSet(window.localStorage, BANNER_KEY, "0");
      }
    }
    var pills = document.querySelectorAll("[data-banner-expand]");
    for (var i = 0; i < pills.length; i++) {
      pills[i].hidden = !minimized;
      pills[i].setAttribute("aria-expanded", String(!minimized));
    }
  }

  function scheduleAutoMinimize(delayMs) {
    if (autoTimer) {
      clearTimeout(autoTimer);
    }
    autoTimer = setTimeout(function () {
      setBannerMinimized(true, true);
    }, Math.max(0, delayMs));
  }

  function syncSandboxDom(acknowledged) {
    root.classList.toggle("sandbox-acknowledged", Boolean(acknowledged));

    var checkboxes = document.querySelectorAll(
      ".sandbox-gate input[type='checkbox'], [data-sandbox-ack]"
    );
    for (var i = 0; i < checkboxes.length; i++) {
      if (checkboxes[i].checked !== Boolean(acknowledged)) {
        checkboxes[i].checked = Boolean(acknowledged);
      }
    }

    var gates = document.querySelectorAll(".sandbox-gate");
    for (var j = 0; j < gates.length; j++) {
      gates[j].classList.toggle("is-acknowledged", Boolean(acknowledged));
    }

    var shells = document.querySelectorAll(".sandbox-gated");
    for (var k = 0; k < shells.length; k++) {
      shells[k].classList.toggle("is-locked", !acknowledged);
    }
  }

  function setSandboxAcknowledged(acknowledged) {
    if (acknowledged) {
      storageSet(window.localStorage, SANDBOX_KEY, "1");
    } else {
      storageRemove(window.localStorage, SANDBOX_KEY);
    }
    syncSandboxDom(acknowledged);
  }

  function initComplianceUi() {
    // 1. Banner minimize & top-bar pill expand controls
    var minimizedNow = isBannerMinimized();
    setBannerMinimized(minimizedNow, false);

    if (!minimizedNow && storageGet(window.localStorage, BANNER_KEY) !== "0") {
      var now = Date.now();
      var firstSeenRaw = Number(storageGet(window.sessionStorage, FIRST_SEEN_KEY));
      var firstSeen = Number.isFinite(firstSeenRaw) && firstSeenRaw > 0 ? firstSeenRaw : now;
      if (!firstSeenRaw) {
        storageSet(window.sessionStorage, FIRST_SEEN_KEY, String(now));
      }
      var remaining = AUTO_MINIMIZE_MS - (now - firstSeen);
      if (remaining <= 0) {
        setBannerMinimized(true, true);
      } else {
        scheduleAutoMinimize(remaining);
      }
    } else if (!minimizedNow) {
      // User manually re-opened the banner; auto-minimize gently after 30s
      scheduleAutoMinimize(AUTO_MINIMIZE_MS);
    }

    var dismissBtns = document.querySelectorAll("[data-banner-minimize]");
    for (var i = 0; i < dismissBtns.length; i++) {
      dismissBtns[i].addEventListener("click", function () {
        setBannerMinimized(true, true);
      });
    }

    var expandBtns = document.querySelectorAll("[data-banner-expand]");
    for (var j = 0; j < expandBtns.length; j++) {
      expandBtns[j].addEventListener("click", function () {
        setBannerMinimized(false, true);
        scheduleAutoMinimize(AUTO_MINIMIZE_MS);
      });
    }

    // 2. Shared one-time "I understand" sandbox acknowledgment across all pages
    var ackNow = isSandboxAcknowledged();
    syncSandboxDom(ackNow);

    var checkboxes = document.querySelectorAll(
      ".sandbox-gate input[type='checkbox'], [data-sandbox-ack]"
    );
    for (var k = 0; k < checkboxes.length; k++) {
      checkboxes[k].addEventListener("change", function (e) {
        setSandboxAcknowledged(Boolean(e.target.checked));
      });
    }

    var resetBtns = document.querySelectorAll("[data-sandbox-reset]");
    for (var m = 0; m < resetBtns.length; m++) {
      resetBtns[m].addEventListener("click", function (e) {
        e.preventDefault();
        setSandboxAcknowledged(false);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initComplianceUi);
  } else {
    initComplianceUi();
  }

  window.addEventListener("storage", function (e) {
    if (e.key === BANNER_KEY) {
      setBannerMinimized(e.newValue === "1", false);
    } else if (e.key === SANDBOX_KEY) {
      syncSandboxDom(e.newValue === "1");
    }
  });

  window.kasoCompliance = {
    isBannerMinimized: isBannerMinimized,
    setBannerMinimized: setBannerMinimized,
    isSandboxAcknowledged: isSandboxAcknowledged,
    setSandboxAcknowledged: setSandboxAcknowledged,
  };
})();
