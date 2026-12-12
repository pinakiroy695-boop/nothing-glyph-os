/* ============================================================================
   NOTHING OS // GLYPH — LastWave Desktop Theme Script (apiVersion 1)
   ----------------------------------------------------------------------------
   Runs as `new Function('LastWave', 'pluginId', code)`:
     - No import/export; LastWave and pluginId are in scope.
     - Every register* receives pluginId.
     - Returns an idempotent cleanup() function that tears down every DOM node,
       timer, RAF loop, observer, listener, subscription and root CSS variable.
   ========================================================================== */

var NG_ROUTE = "/app/glyph-os";
var NG_LYRICS_ROUTE = "/now-playing";
var rootEl = document.documentElement;
var ngCleanups = [];
var ngDisposed = false;

/* ---------------------------------------------------------------------------
   1. Persistent Settings (LastWave.storage)
   ------------------------------------------------------------------------ */

var ngStore = null;
try {
  if (LastWave && typeof LastWave.storage === "function") {
    ngStore = LastWave.storage(pluginId);
  }
} catch (_) {
  ngStore = null;
}

var NG_DEFAULTS = {
  visMode: 0, /* 0: GLYPH, 1: MATRIX, 2: SCOPE */
  visFps: 60,
  showRemaining: false,
  appearance: "dark" /* "dark" | "light" */
};

var ngSanitize = function (raw) {
  var r = raw && typeof raw === "object" ? raw : {};
  var mode = Number(r.visMode);
  var fps = Number(r.visFps);
  var app = r.appearance === "light" || r.appearance === "dark" ? r.appearance : null;
  if (!app) {
    try {
      var hv = LastWave && LastWave.theme && typeof LastWave.theme.getVariant === "function"
        ? LastWave.theme.getVariant()
        : "";
      app = hv === "light" ? "light" : NG_DEFAULTS.appearance;
    } catch (_) {
      app = NG_DEFAULTS.appearance;
    }
  }
  return {
    visMode: mode === 0 || mode === 1 || mode === 2 ? mode : NG_DEFAULTS.visMode,
    visFps: fps === 30 || fps === 60 ? fps : NG_DEFAULTS.visFps,
    showRemaining: typeof r.showRemaining === "boolean" ? r.showRemaining : NG_DEFAULTS.showRemaining,
    appearance: app
  };
};

var ngState = ngSanitize(
  (function () {
    try {
      return ngStore ? ngStore.get("prefs", {}) : {};
    } catch (_) {
      return {};
    }
  })()
);

var ngApplyAppearance = function (app) {
  if (ngDisposed) return;
  rootEl.setAttribute("data-ng-appearance", app === "light" ? "light" : "dark");
};
ngApplyAppearance(ngState.appearance);
ngCleanups.push(function () {
  rootEl.removeAttribute("data-ng-appearance");
});

var ngPrefListeners = new Set();
var ngSetState = function (patch) {
  ngState = ngSanitize(Object.assign({}, ngState, patch));
  ngApplyAppearance(ngState.appearance);
  try {
    if (ngStore) ngStore.set("prefs", ngState);
  } catch (_) {}
  ngPrefListeners.forEach(function (fn) {
    try {
      fn(ngState);
    } catch (_) {}
  });
};

var ngToggleAppearance = function () {
  ngSetState({ appearance: ngState.appearance === "light" ? "dark" : "light" });
};

try {
  if (LastWave && LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
    var offGlobalVar = LastWave.theme.onVariantChange(function (v) {
      if (ngDisposed) return;
      if (v === "light") ngSetState({ appearance: "light" });
      else if (v === "carbon" || v === "ash") ngSetState({ appearance: "dark" });
    });
    if (typeof offGlobalVar === "function") ngCleanups.push(offGlobalVar);
  }
} catch (_) {}

/* ---------------------------------------------------------------------------
   2. Geometric Nothing OS Icon Pack
   ------------------------------------------------------------------------ */

var ngStroke = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};

var ngSolid = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" ' +
    'aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};

var ngSpeaker = '<path d="M4 9.5h3L11.2 6v12L7 14.5H4z"/>';
var ngRepeatPath =
  '<path d="M7 6.5h10a3 3 0 013 3v2"/><path d="M20 14v.5a3 3 0 01-3 3H7"/>' +
  '<path d="M9 4L6.5 6.5 9 9"/><path d="M15 20l2.5-2.5L15 15"/>';

var NG_ICONS = {
  play: ngSolid('<path d="M8.5 5.8l10 6.2-10 6.2z"/>'),
  pause: ngSolid('<rect x="7" y="5.8" width="3.4" height="12.4" rx="1.2"/><rect x="13.6" y="5.8" width="3.4" height="12.4" rx="1.2"/>'),
  prev: ngSolid('<rect x="5.8" y="6" width="2.4" height="12" rx="1"/><path d="M18.6 6.4L9.8 12l8.8 5.6z"/>'),
  next: ngSolid('<rect x="15.8" y="6" width="2.4" height="12" rx="1"/><path d="M5.4 6.4L14.2 12l-8.8 5.6z"/>'),
  shuffle: ngStroke('<path d="M3.5 7h3.2l9.8 10h4"/><path d="M17.2 14.5L20.5 17l-3.3 2.5"/><path d="M3.5 17h3.2l3-3.1"/><path d="M17.2 4.5L20.5 7l-3.3 2.5"/>'),
  repeat: ngStroke(ngRepeatPath),
  repeatOne: ngStroke(ngRepeatPath + '<circle cx="12" cy="12" r="1.4" fill="currentColor"/>'),
  volume: ngStroke(ngSpeaker + '<path d="M14.8 10a3.6 3.6 0 010 4"/><path d="M17.4 8a6.2 6.2 0 010 8"/>'),
  volumeLow: ngStroke(ngSpeaker + '<path d="M14.8 10a3.6 3.6 0 010 4"/>'),
  volumeHigh: ngStroke(ngSpeaker + '<path d="M14.8 10a3.6 3.6 0 010 4"/><path d="M17.4 8a6.2 6.2 0 010 8"/><path d="M19.8 6.2a9 9 0 010 11.6"/>'),
  volumeMute: ngStroke(ngSpeaker + '<path d="M15 9.8l4.5 4.4M19.5 9.8L15 14.2"/>'),
  home: ngStroke('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>'),
  search: ngStroke('<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20.4 20.4"/>'),
  library: ngStroke('<circle cx="7" cy="7" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),
  playlists: ngStroke('<path d="M4 7h11M4 12h8M4 17h6"/><circle cx="17" cy="16" r="2.6"/><path d="M19.6 16V8.5l2 .8"/>'),
  stats: ngStroke('<circle cx="6.5" cy="17" r="1.5" fill="currentColor" stroke="none"/><path d="M6.5 13V11M12 18.5V7M17.5 18.5V10.5"/>'),
  settings: ngStroke('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8.2" stroke-dasharray="2.4 3.2"/>'),
  visualizer: ngStroke('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5" stroke-dasharray="2 2.4"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
  heart: ngStroke('<path d="M12 19.5l-6.6-6.2a3.9 3.9 0 015.5-5.5l1.1 1.1 1.1-1.1a3.9 3.9 0 015.5 5.5z"/>'),
  queue: ngStroke('<path d="M4 7h16M4 12h10M4 17h8"/><circle cx="18.5" cy="14.5" r="2"/>'),
  eq: ngStroke('<path d="M6.5 4.5v15M12 4.5v15M17.5 4.5v15"/><circle cx="6.5" cy="10" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="2" fill="currentColor" stroke="none"/><circle cx="17.5" cy="8.5" r="2" fill="currentColor" stroke="none"/>'),
  lyrics: ngStroke('<path d="M4.5 6.5h15M4.5 11.5h11M4.5 16.5h8"/><circle cx="17.5" cy="16.5" r="1.5" fill="currentColor" stroke="none"/>'),
  radio: ngStroke('<circle cx="12" cy="12" r="2.2"/><path d="M8.4 8.4a5 5 0 000 7.2M15.6 15.6a5 5 0 000-7.2M5.6 5.6a9 9 0 000 12.8M18.4 18.4a9 9 0 000-12.8"/>'),
  album: ngStroke('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2.6"/>'),
  artist: ngStroke('<circle cx="12" cy="8.8" r="3.4"/><path d="M5 19.5c1-3.4 3.6-5.2 7-5.2s6 1.8 7 5.2"/>'),
  store: ngStroke('<rect x="4.5" y="8.5" width="15" height="11" rx="2"/><path d="M9 8.5V7a3 3 0 016 0v1.5"/>'),
  miniPlayer: ngStroke('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="15.5" cy="14" r="2.2" fill="currentColor" stroke="none"/>'),
  expand: ngStroke('<path d="M8.5 4.5H4.5v4M15.5 4.5h4v4M19.5 15.5v4h-4M8.5 19.5h-4v-4"/>'),
  close: ngStroke('<path d="M6 6l12 12M18 6L6 18"/>'),
  chevronLeft: ngStroke('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  chevronRight: ngStroke('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
  chevronDown: ngStroke('<path d="M5.5 9.5L12 16l6.5-6.5"/>'),
  plus: ngStroke('<path d="M12 5v14M5 12h14"/>'),
  check: ngStroke('<path d="M5 12.5l4.6 4.5L19 7"/>'),
  more: ngSolid('<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>'),
  clock: ngStroke('<circle cx="12" cy="12" r="8.4"/><path d="M12 7.5V12l3 2"/>'),
  compass: ngStroke('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>'),
  podcast: ngStroke('<circle cx="12" cy="9.5" r="2.6"/><path d="M12 12.2v6M8 14.2a5.8 5.8 0 010-9.4M16 4.8a5.8 5.8 0 010 9.4"/>'),
  headphones: ngStroke('<path d="M4.5 15v-2.8a7.5 7.5 0 0115 0V15"/><rect x="3.5" y="13.8" width="3.2" height="5.4" rx="1.5"/><rect x="17.3" y="13.8" width="3.2" height="5.4" rx="1.5"/>'),
  panelLeft: ngStroke('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>'),
  chromeMinimize: ngStroke('<path d="M5 12h14"/>'),
  chromeMaximize: ngStroke('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
  chromeRestore: ngStroke('<rect x="4.5" y="8" width="11" height="11" rx="2"/><path d="M8.5 8V6a1.5 1.5 0 011.5-1.5h8A1.5 1.5 0 0119.5 6v8a1.5 1.5 0 01-1.5 1.5h-2"/>'),
  streamPath: ngStroke('<circle cx="5.5" cy="7" r="1.8" fill="currentColor" stroke="none"/><path d="M7.5 7h6.5a3 3 0 013 3v7.5M14 14.5l3 3 3-3"/>'),
  download: ngStroke('<path d="M12 4.5v10.5M8 11l4 4 4-4M5 19h14"/>'),
  trash: ngStroke('<path d="M5 7h14M9.5 7V5h5v2M7.5 7l.8 12h7.4l.8-12"/>'),
  folder: ngStroke('<path d="M4 7.5A1.5 1.5 0 015.5 6h4l2 2h7A1.5 1.5 0 0120 9.5v8a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5z"/>'),
  /* Lucide icons (ISC licence, lucide.dev) for the bar and deck switches. */
  audioLines: ngStroke('<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>'),
  captions: ngStroke('<rect width="18" height="14" x="3" y="5" rx="2" ry="2"/><path d="M7 15h4m4 0h2M7 11h2m4 0h4"/>'),
  listMusic: ngStroke('<path d="M16 5H3"/><path d="M11 12H3"/><path d="M11 19H3"/><path d="M21 16V5"/><circle cx="18" cy="16" r="3"/>'),
  sliders: ngStroke('<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>'),
  speaker: ngStroke('<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6h.01"/><circle cx="12" cy="14" r="4"/><path d="M12 14h.01"/>'),
  pip: ngStroke('<path d="M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4"/><rect width="10" height="7" x="12" y="13" rx="2"/>'),
  ring: ngStroke('<circle cx="12" cy="12" r="1"/><circle cx="12" cy="12" r="10"/>'),
  matrix: ngStroke('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>'),
  scope: ngStroke('<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>'),
  fpsGauge: ngStroke('<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'),
  sun: ngStroke('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
  moon: ngStroke('<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>'),
  sparkles: ngSolid('<circle cx="12" cy="5.5" r="1.5"/><circle cx="12" cy="18.5" r="1.5"/><circle cx="5.5" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="2.4"/>')
};

/* ---------------------------------------------------------------------------
   3. Helpers & Shared Spectrum Bus
   ------------------------------------------------------------------------ */

var ngEl = function (tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
};

var ngFmt = function (sec) {
  if (!isFinite(sec)) return "0:00";
  var neg = sec < 0;
  var s = Math.max(0, Math.floor(Math.abs(sec)));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return (neg ? "-" : "") + m + ":" + (r < 10 ? "0" : "") + r;
};

var ngTrackSpec = function (t) {
  if (!t) return "";
  var bits = [];
  if (t.codec) bits.push(String(t.codec).toUpperCase());
  if (t.bitDepth && t.sampleRateHz) {
    bits.push(t.bitDepth + "B/" + (t.sampleRateHz / 1000).toFixed(t.sampleRateHz % 1000 === 0 ? 0 : 1) + "K");
  } else if (t.sampleRateHz) {
    bits.push((t.sampleRateHz / 1000).toFixed(1) + "K");
  }
  return bits.join(" · ");
};

var ngReadColors = function () {
  var cs = getComputedStyle(rootEl);
  return {
    ink: cs.getPropertyValue("--ng-ink").trim() || "#f4f4f4",
    ink2: cs.getPropertyValue("--ng-ink-2").trim() || "#858585",
    dim: cs.getPropertyValue("--ng-track-dim").trim() || "rgba(244, 244, 244, 0.14)",
    mid: cs.getPropertyValue("--ng-hair-3").trim() || "rgba(244, 244, 244, 0.35)",
    signal: cs.getPropertyValue("--lw-accent").trim() || "#e52b35"
  };
};

var ngSpectrumSubs = new Set();
var ngLastBins = new Array(48).fill(0);
var ngLastRms = 0;
var ngLastFrameMs = 0;
var ngEasedRms = 0;
var ngLastRmsCss = "";

try {
  if (LastWave && LastWave.player && typeof LastWave.player.onSpectrum === "function") {
    var offSpec = LastWave.player.onSpectrum(function (frame) {
      if (ngDisposed) return;
      var perf = rootEl.dataset.performance === "true";
      var bins = frame && Array.isArray(frame.bins) ? frame.bins : null;
      var rms = frame && typeof frame.rms === "number" ? frame.rms : 0;
      if (bins && bins.length) ngLastBins = bins;
      ngLastRms = rms;
      ngLastFrameMs = performance.now();

      if (!perf) {
        ngEasedRms = ngEasedRms * 0.65 + Math.min(1, rms * 2.2) * 0.35;
        var val = ngEasedRms.toFixed(2);
        if (val !== ngLastRmsCss) {
          ngLastRmsCss = val;
          rootEl.style.setProperty("--ng-rms", val);
        }
      } else if (ngLastRmsCss !== "0") {
        ngLastRmsCss = "0";
        rootEl.style.setProperty("--ng-rms", "0");
      }

      ngSpectrumSubs.forEach(function (cb) {
        try {
          cb(ngLastBins, ngLastRms);
        } catch (_) {}
      });
    });
    if (typeof offSpec === "function") ngCleanups.push(offSpec);
  }
} catch (_) {}

ngCleanups.push(function () {
  ngDisposed = true;
  ngSpectrumSubs.clear();
  rootEl.style.removeProperty("--ng-rms");
});

/* ---------------------------------------------------------------------------
   4. Custom Glyph Playback Console (registerPlayerBar)
   ------------------------------------------------------------------------ */

var ngMountBar = function (container) {
  var bar = ngEl("div", "ng-bar");
  var scrubRatio = null;
  var volDragging = false;
  var barDisposed = false;

  /* ---- Left: Circular 36-segment Glyph Dial + Artwork + Telemetry ---- */
  var left = ngEl("div", "ng-bar-left");
  var dialBtn = ngEl("button", "ng-dial-btn");
  dialBtn.type = "button";
  dialBtn.title = "Open Now Playing";
  dialBtn.setAttribute("aria-label", "Open Now Playing");
  dialBtn.addEventListener("click", function () {
    try {
      LastWave.nav.navigate(NG_LYRICS_ROUTE);
    } catch (_) {}
  });

  var svgNS = "http://www.w3.org/2000/svg";
  var dialSvg = document.createElementNS(svgNS, "svg");
  dialSvg.setAttribute("viewBox", "0 0 58 58");
  dialSvg.setAttribute("class", "ng-dial-svg");
  dialSvg.setAttribute("aria-hidden", "true");
  var R = 26;
  var CIRC = 2 * Math.PI * R;
  var cTrack = document.createElementNS(svgNS, "circle");
  cTrack.setAttribute("cx", "29");
  cTrack.setAttribute("cy", "29");
  cTrack.setAttribute("r", String(R));
  cTrack.setAttribute("class", "ng-dial-track");
  var cFill = document.createElementNS(svgNS, "circle");
  cFill.setAttribute("cx", "29");
  cFill.setAttribute("cy", "29");
  cFill.setAttribute("r", String(R));
  cFill.setAttribute("class", "ng-dial-fill");
  cFill.style.strokeDasharray = CIRC.toFixed(2);
  cFill.style.strokeDashoffset = CIRC.toFixed(2);
  dialSvg.append(cTrack, cFill);

  var artBox = ngEl("div", "ng-dial-art");
  var artEmpty = ngEl("div", "ng-dial-empty");
  var artImg = document.createElement("img");
  artImg.alt = "";
  artImg.hidden = true;
  artBox.append(artEmpty, artImg);
  dialBtn.append(dialSvg, artBox);

  var meta = ngEl("div", "ng-meta");
  var titleRow = ngEl("div", "ng-title-row");
  var trackBtn = ngEl("button", "ng-track-btn", "NOTHING OS // STANDBY");
  trackBtn.type = "button";
  trackBtn.addEventListener("click", function () {
    try {
      LastWave.nav.navigate(NG_LYRICS_ROUTE);
    } catch (_) {}
  });
  var specPill = ngEl("span", "ng-spec-pill", "");
  specPill.hidden = true;
  titleRow.append(trackBtn, specPill);

  var subRow = ngEl("div", "ng-sub-row");
  var timeBtn = ngEl("button", "ng-time-btn", "0:00 / 0:00");
  timeBtn.type = "button";
  timeBtn.title = "Toggle elapsed / remaining time";
  timeBtn.addEventListener("click", function () {
    ngSetState({ showRemaining: !ngState.showRemaining });
    refresh();
  });
  var artistEl = ngEl("span", "ng-artist", "Select a track");
  subRow.append(timeBtn, artistEl);
  meta.append(titleRow, subRow);
  left.append(dialBtn, meta);

  /* ---- Center: Transport + 48-segment LED Scrubber ---- */
  var center = ngEl("div", "ng-bar-center");
  var transport = ngEl("div", "ng-transport");

  var mkBtn = function (iconKey, label, onClick, cls) {
    var b = ngEl("button", cls || "ng-btn");
    b.type = "button";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.innerHTML = NG_ICONS[iconKey] || "";
    b.addEventListener("click", onClick);
    return b;
  };

  var bShuf = mkBtn("shuffle", "Shuffle", function () {
    try { LastWave.player.toggleShuffle(); } catch (_) {}
    refresh();
  });
  var bPrev = mkBtn("prev", "Previous", function () {
    try { LastWave.player.previous(); } catch (_) {}
  });
  var bPlay = mkBtn("play", "Play / Pause", function () {
    try { LastWave.player.togglePlay(); } catch (_) {}
    refresh();
  }, "ng-play-btn");
  var bNext = mkBtn("next", "Next", function () {
    try { LastWave.player.next(); } catch (_) {}
  });
  var bRep = mkBtn("repeat", "Repeat", function () {
    try { LastWave.player.cycleRepeat(); } catch (_) {}
    refresh();
  });
  var bLike = mkBtn("heart", "Like track", function () {
    try { LastWave.library.toggleLike(); } catch (_) {}
    refresh();
  });

  transport.append(bShuf, bPrev, bPlay, bNext, bRep, bLike);

  var scrub = ngEl("div", "ng-scrub");
  scrub.setAttribute("role", "slider");
  scrub.setAttribute("tabindex", "0");
  scrub.setAttribute("aria-label", "Seek");
  scrub.setAttribute("aria-valuemin", "0");
  scrub.setAttribute("aria-valuemax", "100");
  var scrubTrack = ngEl("div", "ng-scrub-track");
  var scrubFill = ngEl("div", "ng-scrub-fill");
  var scrubHead = ngEl("div", "ng-scrub-head");
  scrubTrack.append(scrubFill);
  scrub.append(scrubTrack, scrubHead);

  var ratioFromEv = function (elNode, clientX) {
    var r = elNode.getBoundingClientRect();
    if (!r.width) return 0;
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  scrub.addEventListener("pointerdown", function (e) {
    scrub.setPointerCapture(e.pointerId);
    scrubRatio = ratioFromEv(scrub, e.clientX);
    refresh();
  });
  scrub.addEventListener("pointermove", function (e) {
    if (scrubRatio === null) return;
    scrubRatio = ratioFromEv(scrub, e.clientX);
    refresh();
  });
  var endScrub = function (e) {
    if (scrubRatio === null) return;
    var finalRatio = ratioFromEv(scrub, e.clientX);
    scrubRatio = null;
    try {
      var dur = LastWave.player.getDuration();
      if (dur > 0) LastWave.player.seek(finalRatio * dur);
    } catch (_) {}
    refresh();
  };
  scrub.addEventListener("pointerup", endScrub);
  scrub.addEventListener("pointercancel", function () {
    scrubRatio = null;
    refresh();
  });
  scrub.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    try {
      var dur = LastWave.player.getDuration();
      var pos = LastWave.player.getPosition();
      if (dur > 0) {
        var nextPos = Math.min(dur, Math.max(0, pos + (e.key === "ArrowRight" ? 5 : -5)));
        LastWave.player.seek(nextPos);
      }
    } catch (_) {}
  });

  center.append(transport, scrub);

  /* ---- Dot-Matrix 14x6 Mini FFT Canvas ---- */
  var barVis = ngEl("canvas", "ng-bar-vis");
  barVis.title = "Open Glyph OS Deck";
  barVis.addEventListener("click", function () {
    try {
      if (LastWave.nav.getPath() === NG_ROUTE) LastWave.nav.back();
      else LastWave.nav.navigate(NG_ROUTE);
    } catch (_) {}
  });

  var barCtx = barVis.getContext("2d");
  var barCols = 14;
  var barRows = 6;
  var barLevels = new Float32Array(barCols);
  var barPeaks = new Float32Array(barCols);
  var barPalette = ngReadColors();
  var barRaf = 0;

  var drawBarVis = function () {
    if (barDisposed || !barCtx) return;
    var cw = barVis.clientWidth;
    var ch = barVis.clientHeight;
    if (cw < 16 || ch < 16) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round(cw * dpr));
    var h = Math.max(1, Math.round(ch * dpr));
    if (barVis.width !== w || barVis.height !== h) {
      barVis.width = w;
      barVis.height = h;
    }
    barCtx.clearRect(0, 0, w, h);

    var perf = rootEl.dataset.performance === "true";
    var playing = !perf && Boolean(LastWave.player && LastWave.player.isPlaying && LastWave.player.isPlaying());
    var stale = performance.now() - ngLastFrameMs > 450;

    for (var c = 0; c < barCols; c++) {
      var target = 0.06;
      if (playing && !stale && ngLastBins.length) {
        var s = Math.floor((c * ngLastBins.length) / barCols);
        var e = Math.max(s + 1, Math.floor(((c + 1) * ngLastBins.length) / barCols));
        var sum = 0;
        for (var j = s; j < e; j++) sum += ngLastBins[Math.min(ngLastBins.length - 1, j)] || 0;
        target = Math.min(1, Math.max(0.06, (sum / (e - s)) * 1.15));
      } else if (playing) {
        target = 0.14 + 0.12 * Math.sin(performance.now() * 0.004 + c * 0.55);
      }
      barLevels[c] = barLevels[c] * 0.48 + target * 0.52;
      if (barLevels[c] >= barPeaks[c]) {
        barPeaks[c] = barLevels[c];
      } else {
        barPeaks[c] = Math.max(0, barPeaks[c] - 0.028);
      }
    }

    var padX = 8 * dpr;
    var padY = 6 * dpr;
    var cellW = (w - padX * 2) / barCols;
    var cellH = (h - padY * 2) / barRows;
    var dotR = Math.max(0.5, Math.min(cellW, cellH) * 0.31);
    if (cellW <= 0 || cellH <= 0) return;

    for (var col = 0; col < barCols; col++) {
      var lit = Math.round(barLevels[col] * barRows);
      var pk = Math.min(barRows - 1, Math.floor(barPeaks[col] * barRows));
      for (var row = 0; row < barRows; row++) {
        var fromBottom = barRows - 1 - row;
        var cx = padX + (col + 0.5) * cellW;
        var cy = padY + (row + 0.5) * cellH;
        if (playing && fromBottom === pk && barPeaks[col] > 0.18) {
          barCtx.fillStyle = barPalette.signal;
        } else if (fromBottom < lit) {
          barCtx.fillStyle = barPalette.ink;
        } else {
          barCtx.fillStyle = barPalette.dim;
        }
        barCtx.beginPath();
        barCtx.arc(cx, cy, dotR, 0, Math.PI * 2);
        barCtx.fill();
      }
    }
  };

  var scheduleBarVis = function () {
    if (barRaf || barDisposed) return;
    barRaf = requestAnimationFrame(function () {
      barRaf = 0;
      drawBarVis();
    });
  };
  var barVisSub = function () {
    scheduleBarVis();
  };
  ngSpectrumSubs.add(barVisSub);

  /* ---- Right: Segmented Volume + OS Switches ---- */
  var right = ngEl("div", "ng-bar-right");
  var volWrap = ngEl("div", "ng-vol-wrap");
  var bMute = mkBtn("volume", "Mute", function () {
    try { LastWave.player.toggleMute(); } catch (_) {}
    refresh();
  });
  var volScrub = ngEl("div", "ng-vol-scrub");
  volScrub.setAttribute("role", "slider");
  volScrub.setAttribute("tabindex", "0");
  volScrub.setAttribute("aria-label", "Volume");
  volScrub.setAttribute("aria-valuemin", "0");
  volScrub.setAttribute("aria-valuemax", "100");
  var volTrack = ngEl("div", "ng-vol-track");
  var volFill = ngEl("div", "ng-vol-fill");
  volTrack.append(volFill);
  volScrub.append(volTrack);

  volScrub.addEventListener("pointerdown", function (e) {
    volScrub.setPointerCapture(e.pointerId);
    volDragging = true;
    try { LastWave.player.setVolume(ratioFromEv(volScrub, e.clientX)); } catch (_) {}
    refresh();
  });
  volScrub.addEventListener("pointermove", function (e) {
    if (!volDragging) return;
    try { LastWave.player.setVolume(ratioFromEv(volScrub, e.clientX)); } catch (_) {}
    refresh();
  });
  volScrub.addEventListener("pointerup", function () {
    volDragging = false;
  });
  volScrub.addEventListener("pointercancel", function () {
    volDragging = false;
  });
  volWrap.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      try {
        var v = Math.min(1, Math.max(0, LastWave.player.getVolume() + (e.deltaY < 0 ? 0.05 : -0.05)));
        LastWave.player.setVolume(v);
        refresh();
      } catch (_) {}
    },
    { passive: false }
  );

  var volPct = ngEl("span", "ng-vol-pct", "100%");
  volWrap.append(bMute, volScrub, volPct);

  var pills = ngEl("div", "ng-os-pills");
  var mkPill = function (txt, title, fn, hideMd) {
    var b = ngEl("button", "ng-pill-btn" + (hideMd ? " ng-pill-hide-md" : ""), txt);
    b.type = "button";
    b.title = title;
    b.addEventListener("click", fn);
    return b;
  };

  var mkPillIcon = function (icon, title, fn) {
    var b = mkPill("", title, fn);
    b.classList.add("ng-pill-icon");
    b.innerHTML = icon;
    b.setAttribute("aria-label", title);
    return b;
  };

  var pDeck = mkPillIcon(NG_ICONS.audioLines, "Glyph OS Deck", function () {
    try {
      if (LastWave.nav.getPath() === NG_ROUTE) LastWave.nav.back();
      else LastWave.nav.navigate(NG_ROUTE);
    } catch (_) {}
    refresh();
  });
  var pLyr = mkPillIcon(NG_ICONS.captions, "Now Playing & Lyrics", function () {
    try {
      if (LastWave.nav.getPath() === NG_LYRICS_ROUTE) LastWave.nav.back();
      else LastWave.nav.navigate(NG_LYRICS_ROUTE);
    } catch (_) {}
    refresh();
  });
  var pQue = mkPillIcon(NG_ICONS.listMusic, "Queue", function () {
    try { LastWave.window.toggleRightPanel("queue"); } catch (_) {}
    refresh();
  });
  var pEq = mkPillIcon(NG_ICONS.sliders, "Equalizer", function () {
    try { LastWave.window.toggleRightPanel("eq"); } catch (_) {}
    refresh();
  });
  var pOut = mkPillIcon(NG_ICONS.speaker, "Output", function () {
    try { LastWave.window.toggleRightPanel("output"); } catch (_) {}
    refresh();
  });
  var pMini = mkPillIcon(NG_ICONS.pip, "Mini Player", function () {
    try { LastWave.window.toggleMiniPlayer && LastWave.window.toggleMiniPlayer(); } catch (_) {}
  });
  var pMode = ngEl("button", "ng-pill-btn ng-pill-icon");
  pMode.type = "button";
  pMode.title = "Switch Dark / Light appearance";
  var syncModePill = function () {
    var isLight = ngState.appearance === "light";
    pMode.innerHTML = isLight ? NG_ICONS.moon : NG_ICONS.sun;
    pMode.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
  };
  syncModePill();
  pMode.addEventListener("click", ngToggleAppearance);

  pills.append(pDeck, pLyr, pQue, pEq, pOut, pMini, pMode);
  right.append(volWrap, pills);

  bar.append(left, center, barVis, right);
  container.append(bar);

  /* ---- Live Sync ---- */
  var lastArtUrl = "";
  var refresh = function () {
    if (barDisposed) return;
    try {
      var p = LastWave.player;
      var t = p.getCurrentTrack();
      var dur = p.getDuration() || 0;
      var pos = scrubRatio !== null ? scrubRatio * dur : p.getPosition() || 0;
      var playing = Boolean(p.isPlaying());
      var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;

      trackBtn.textContent = t && t.title ? t.title : "NOTHING OS // STANDBY";
      artistEl.textContent = t && t.artist ? t.artist : "Ready for audio stream";

      var sp = ngTrackSpec(t);
      specPill.textContent = sp;
      specPill.hidden = !sp;

      var nextArt = (t && t.artworkUrl) || "";
      if (nextArt !== lastArtUrl) {
        lastArtUrl = nextArt;
        if (nextArt) {
          artImg.src = nextArt;
          artImg.hidden = false;
          artEmpty.hidden = true;
        } else {
          artImg.removeAttribute("src");
          artImg.hidden = true;
          artEmpty.hidden = false;
        }
      }

      var timeStr =
        ngState.showRemaining && dur > 0
          ? ngFmt(-(dur - pos)) + " / " + ngFmt(dur)
          : ngFmt(pos) + " / " + ngFmt(dur);
      timeBtn.textContent = timeStr;

      /* Ring & LED Scrubber */
      cFill.style.strokeDashoffset = (CIRC * (1 - ratio)).toFixed(2);
      var pct = (ratio * 100).toFixed(2) + "%";
      scrubFill.style.width = pct;
      scrubHead.style.left = pct;
      scrub.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));

      /* Transport States */
      bPlay.innerHTML = playing ? NG_ICONS.pause : NG_ICONS.play;
      bPlay.classList.toggle("is-on", playing);
      bPlay.setAttribute("aria-label", playing ? "Pause" : "Play");

      var shuf = typeof p.getShuffle === "function" ? Boolean(p.getShuffle()) : false;
      bShuf.setAttribute("aria-pressed", String(shuf));
      bShuf.classList.toggle("is-on", shuf);

      var rep = typeof p.getRepeat === "function" ? p.getRepeat() : "off";
      bRep.innerHTML = rep === "one" ? NG_ICONS.repeatOne : NG_ICONS.repeat;
      bRep.setAttribute("aria-pressed", String(rep !== "off"));
      bRep.classList.toggle("is-on", rep !== "off");

      var liked = Boolean(t && t.id && LastWave.library && LastWave.library.isLiked(t.id));
      bLike.setAttribute("aria-pressed", String(liked));
      bLike.classList.toggle("is-on", liked);
      bLike.disabled = !t;

      /* Volume */
      var muted = typeof p.isMuted === "function" ? Boolean(p.isMuted()) : false;
      var v = muted ? 0 : typeof p.getVolume === "function" ? p.getVolume() : 1;
      volFill.style.width = (v * 100).toFixed(1) + "%";
      volPct.textContent = muted ? "MUTE" : Math.round(v * 100) + "%";
      bMute.innerHTML = muted
        ? NG_ICONS.volumeMute
        : v < 0.35
        ? NG_ICONS.volumeLow
        : v > 0.72
        ? NG_ICONS.volumeHigh
        : NG_ICONS.volume;
      bMute.classList.toggle("is-on", muted);

      /* OS Route / Panel Pills */
      var path = LastWave.nav && LastWave.nav.getPath ? LastWave.nav.getPath() : "";
      var rp = LastWave.window && LastWave.window.getRightPanel ? LastWave.window.getRightPanel() : "none";
      pDeck.classList.toggle("is-on", path === NG_ROUTE);
      pLyr.classList.toggle("is-on", path === NG_LYRICS_ROUTE);
      pQue.classList.toggle("is-on", rp === "queue");
      pEq.classList.toggle("is-on", rp === "eq");
      pOut.classList.toggle("is-on", rp === "output");
    } catch (_) {}
  };

  var evOffs = ["trackChange", "playState", "progress", "queueUpdate"].map(function (ev) {
    try {
      return LastWave.events.on(ev, refresh);
    } catch (_) {
      return null;
    }
  });
  var varOff = null;
  try {
    if (LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
      varOff = LastWave.theme.onVariantChange(function () {
        setTimeout(function () {
          barPalette = ngReadColors();
          scheduleBarVis();
        }, 40);
      });
    }
  } catch (_) {}

  var tickId = setInterval(function () {
    if (!document.hidden && !barDisposed) {
      refresh();
      scheduleBarVis();
    }
  }, 220);

  var onBarPref = function () {
    syncModePill();
    setTimeout(function () {
      barPalette = ngReadColors();
      scheduleBarVis();
    }, 30);
    refresh();
  };
  ngPrefListeners.add(onBarPref);

  var barRo = new ResizeObserver(function () {
    scheduleBarVis();
  });
  barRo.observe(barVis);

  refresh();
  drawBarVis();

  return function unmountBar() {
    barDisposed = true;
    clearInterval(tickId);
    if (barRaf) cancelAnimationFrame(barRaf);
    try { barRo.disconnect(); } catch (_) {}
    ngPrefListeners.delete(onBarPref);
    ngSpectrumSubs.delete(barVisSub);
    evOffs.forEach(function (off) {
      try {
        if (typeof off === "function") off();
      } catch (_) {}
    });
    try {
      if (typeof varOff === "function") varOff();
    } catch (_) {}
    container.innerHTML = "";
  };
};

/* ---------------------------------------------------------------------------
   5. Dedicated Glyph OS Deck (/app/glyph-os)
   ------------------------------------------------------------------------ */

var ngMountDeck = function (container) {
  var deckDisposed = false;
  var deck = ngEl("div", "ng-deck");

  /* Header */
  var head = ngEl("div", "ng-deck-head");
  var headLeft = ngEl("div");
  headLeft.append(
    ngEl("h1", "ng-deck-title", "GLYPH // AUDIO_OS"),
    ngEl("div", "ng-deck-sub", "REAL-TIME HARDWARE INTERFACE · 48-BAND LOG SPECTRUM")
  );

  var controls = ngEl("div", "ng-deck-controls");
  var modeDefs = [
    { icon: NG_ICONS.ring, title: "Glyph ring" },
    { icon: NG_ICONS.matrix, title: "Dot matrix" },
    { icon: NG_ICONS.scope, title: "Oscilloscope" }
  ];
  var modeBtns = modeDefs.map(function (def, idx) {
    var b = ngEl("button", "ng-pill-btn ng-pill-icon");
    b.type = "button";
    b.innerHTML = def.icon;
    b.title = def.title;
    b.setAttribute("aria-label", def.title);
    b.addEventListener("click", function () {
      ngSetState({ visMode: idx });
    });
    controls.append(b);
    return b;
  });
  var fpsBtn = ngEl("button", "ng-pill-btn ng-pill-icon");
  fpsBtn.type = "button";
  fpsBtn.innerHTML = NG_ICONS.fpsGauge;
  fpsBtn.addEventListener("click", function () {
    ngSetState({ visFps: ngState.visFps === 60 ? 30 : 60 });
  });
  var deckModeBtn = ngEl("button", "ng-pill-btn ng-pill-icon");
  deckModeBtn.type = "button";
  deckModeBtn.addEventListener("click", ngToggleAppearance);
  controls.append(fpsBtn, deckModeBtn);
  head.append(headLeft, controls);

  /* Bento Grid */
  var grid = ngEl("div", "ng-deck-grid");

  /* Left: Giant Glyph Visualiser */
  var visWidget = ngEl("section", "ng-widget");
  var visHead = ngEl("div", "ng-widget-head");
  visHead.append(ngEl("span", "ng-widget-label", "GLYPH_ARRAY // LIVE OUTPUT"));
  var visStatus = ngEl("span", "ng-clock-date", "STANDBY");
  visHead.append(visStatus);
  var canvasWrap = ngEl("div", "ng-deck-canvas-wrap");
  var canvas = ngEl("canvas", "ng-deck-canvas");
  canvasWrap.append(canvas);
  visWidget.append(visHead, canvasWrap);

  /* Right Column: Clock + Active Stream + Queue */
  var side = ngEl("div", "ng-deck-side");

  /* Clock Widget */
  var clockWidget = ngEl("section", "ng-widget");
  var clockHead = ngEl("div", "ng-widget-head");
  clockHead.append(ngEl("span", "ng-widget-label", "SYS_CLOCK // TELEMETRY"));
  var rmsBadge = ngEl("span", "ng-clock-date", "RMS 0%");
  clockHead.append(rmsBadge);
  var clockRow = ngEl("div", "ng-clock-row");
  var clockVal = ngEl("div", "ng-clock-val", "00:00:00");
  var clockDate = ngEl("div", "ng-clock-date", "");
  clockRow.append(clockVal, clockDate);
  clockWidget.append(clockHead, clockRow);

  /* Active Stream Widget */
  var nowWidget = ngEl("section", "ng-widget");
  var nowHead = ngEl("div", "ng-widget-head");
  nowHead.append(ngEl("span", "ng-widget-label", "ACTIVE_STREAM"));
  var nowSpec = ngEl("span", "ng-spec-pill", "IDLE");
  nowHead.append(nowSpec);

  var nowCard = ngEl("div", "ng-now-card");
  var nowArtBox = ngEl("div", "ng-now-art");
  var nowArtImg = document.createElement("img");
  nowArtImg.alt = "";
  nowArtImg.hidden = true;
  nowArtBox.append(nowArtImg);

  var nowInfo = ngEl("div", "ng-meta");
  var nowTitle = ngEl("div", "ng-track-btn", "NO STREAM ACTIVE");
  var nowArtist = ngEl("div", "ng-artist", "Queue a track to engage Glyph matrix");
  var nowTimer = ngEl("div", "ng-time-btn", "0:00 / 0:00");
  var nowBtns = ngEl("div", "ng-os-pills");
  nowBtns.style.marginTop = "8px";
  var dPrev = ngEl("button", "ng-pill-btn ng-pill-icon");
  dPrev.type = "button";
  dPrev.innerHTML = NG_ICONS.prev;
  dPrev.title = "Previous";
  dPrev.setAttribute("aria-label", "Previous");
  dPrev.addEventListener("click", function () { try { LastWave.player.previous(); } catch (_) {} });
  var dPlay = ngEl("button", "ng-pill-btn ng-pill-icon is-on");
  dPlay.type = "button";
  dPlay.innerHTML = NG_ICONS.play;
  dPlay.title = "Play";
  dPlay.setAttribute("aria-label", "Play");
  dPlay.addEventListener("click", function () { try { LastWave.player.togglePlay(); } catch (_) {} });
  var dNext = ngEl("button", "ng-pill-btn ng-pill-icon");
  dNext.type = "button";
  dNext.innerHTML = NG_ICONS.next;
  dNext.title = "Next";
  dNext.setAttribute("aria-label", "Next");
  dNext.addEventListener("click", function () { try { LastWave.player.next(); } catch (_) {} });
  var dOpen = ngEl("button", "ng-pill-btn ng-pill-icon");
  dOpen.type = "button";
  dOpen.innerHTML = NG_ICONS.captions;
  dOpen.title = "Now Playing & Lyrics";
  dOpen.setAttribute("aria-label", "Now Playing & Lyrics");
  dOpen.addEventListener("click", function () { try { LastWave.nav.navigate(NG_LYRICS_ROUTE); } catch (_) {} });
  nowBtns.append(dPrev, dPlay, dNext, dOpen);
  nowInfo.append(nowTitle, nowArtist, nowTimer, nowBtns);
  nowCard.append(nowArtBox, nowInfo);
  nowWidget.append(nowHead, nowCard);

  /* Queue Manifest Widget */
  var queueWidget = ngEl("section", "ng-widget");
  var queueHead = ngEl("div", "ng-widget-head");
  queueHead.append(ngEl("span", "ng-widget-label", "QUEUE_MANIFEST"));
  var queueCount = ngEl("span", "ng-clock-date", "0 TRACKS");
  queueHead.append(queueCount);
  var queueList = ngEl("div", "ng-queue-list");
  queueWidget.append(queueHead, queueList);

  side.append(clockWidget, nowWidget, queueWidget);
  grid.append(visWidget, side);
  deck.append(head, grid);
  container.append(deck);

  /* ---- Canvas Visualiser Engine ---- */
  var ctx = canvas.getContext("2d");
  var deckPalette = ngReadColors();
  var smoothBins = new Float32Array(48);
  var peakBins = new Float32Array(48);
  var deckRaf = 0;
  var lastDraw = 0;

  var drawGlyphInterface = function (w, h, dpr, playing, ratio) {
    var cx = w / 2;
    var cy = h / 2;
    var baseR = Math.min(w, h) * 0.37;

    /* Outer 60-segment track progress ring */
    for (var i = 0; i < 60; i++) {
      var a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      var active = i / 60 <= ratio;
      var r1 = baseR * 1.06;
      var r2 = baseR * (i % 5 === 0 ? 1.15 : 1.11);
      ctx.strokeStyle = active ? (i / 60 > ratio - 0.03 ? deckPalette.signal : deckPalette.ink) : deckPalette.dim;
      ctx.lineWidth = (i % 5 === 0 ? 2.2 : 1.4) * dpr;
      ctx.beginPath();
      ctx.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a));
      ctx.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a));
      ctx.stroke();
    }

    /* Sub-bass energy (bins 0..8) -> Broken C-Glyph Outer Arcs */
    var sub = 0;
    for (var b = 0; b < 9; b++) sub += smoothBins[b];
    sub /= 9;

    var arcs = [
      [-1.1, 0.95, 0.92, sub],
      [1.35, 3.1, 0.92, sub * 0.9],
      [3.55, 4.7, 0.92, sub * 0.85]
    ];
    arcs.forEach(function (arc, idx) {
      var r = baseR * arc[2];
      ctx.strokeStyle = arc[3] > 0.62 && idx === 0 ? deckPalette.signal : deckPalette.ink;
      ctx.globalAlpha = arc[3] > 0.62 && idx === 0 ? 1 : 0.16 + arc[3] * 0.72;
      ctx.lineWidth = (7 + arc[3] * 5) * dpr;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, r, arc[0], arc[1]);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    /* Concentric Dot-Matrix Rings (driven by full 48 bins) */
    var rings = [
      { r: baseR * 0.74, count: 32, off: 0 },
      { r: baseR * 0.56, count: 24, off: 12 },
      { r: baseR * 0.38, count: 16, off: 28 },
      { r: baseR * 0.21, count: 8, off: 40 }
    ];
    rings.forEach(function (ring) {
      for (var k = 0; k < ring.count; k++) {
        var binIdx = Math.min(47, Math.floor((k / ring.count) * 16 + ring.off * 0.7));
        var energy = smoothBins[binIdx];
        var ang = (k / ring.count) * Math.PI * 2 - Math.PI / 2;
        var dx = cx + ring.r * Math.cos(ang);
        var dy = cy + ring.r * Math.sin(ang);
        var dr = (2.1 + energy * 3.8) * dpr;
        ctx.fillStyle = energy > 0.72 ? deckPalette.signal : deckPalette.ink;
        ctx.globalAlpha = energy > 0.72 ? 1 : 0.14 + energy * 0.84;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;

    /* Center Signal Core */
    ctx.strokeStyle = deckPalette.mid;
    ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, baseR * 0.11), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = playing ? deckPalette.signal : deckPalette.mid;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, (4.2 + sub * 4) * dpr), 0, Math.PI * 2);
    ctx.fill();

    /* Corner Hardware Glyph Telemetry Strips (High-freq Air & Mid Energy) */
    var air = 0;
    for (var ab = 34; ab < 48; ab++) air += smoothBins[ab];
    air /= 14;
    var segCount = 12;
    var litSegs = Math.round(air * segCount);
    var stripW = Math.min(w * 0.34, 180 * dpr);
    var sx0 = cx - stripW / 2;
    var sy = h - 18 * dpr;
    for (var sg = 0; sg < segCount; sg++) {
      var sx = sx0 + (sg + 0.5) * (stripW / segCount);
      ctx.fillStyle = sg < litSegs ? (sg >= segCount - 2 ? deckPalette.signal : deckPalette.ink) : deckPalette.dim;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.5, 2.2 * dpr), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = deckPalette.ink2;
    ctx.font = Math.round(9.5 * dpr) + "px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SUB " + Math.round(sub * 100) + "%", 16 * dpr, 22 * dpr);
    ctx.textAlign = "right";
    ctx.fillText("AIR " + Math.round(air * 100) + "%", w - 16 * dpr, 22 * dpr);
    ctx.textAlign = "start";
  };

  var drawDotMatrix = function (w, h, dpr, playing) {
    var cols = 24;
    var rows = 10;
    var padX = 24 * dpr;
    var padY = 24 * dpr;
    var cellW = (w - padX * 2) / cols;
    var cellH = (h - padY * 2) / rows;
    var dotR = Math.min(cellW, cellH) * 0.33;

    for (var c = 0; c < cols; c++) {
      var b0 = Math.floor((c * 48) / cols);
      var b1 = Math.max(b0 + 1, Math.floor(((c + 1) * 48) / cols));
      var sum = 0;
      var pk = 0;
      for (var j = b0; j < b1; j++) {
        sum += smoothBins[j];
        if (peakBins[j] > pk) pk = peakBins[j];
      }
      var val = sum / (b1 - b0);
      var lit = Math.round(val * rows);
      var pkRow = Math.min(rows - 1, Math.floor(pk * rows));
      for (var r = 0; r < rows; r++) {
        var fromBot = rows - 1 - r;
        var cx = padX + (c + 0.5) * cellW;
        var cy = padY + (r + 0.5) * cellH;
        if (playing && fromBot === pkRow && pk > 0.15) {
          ctx.fillStyle = deckPalette.signal;
        } else if (fromBot < lit) {
          ctx.fillStyle = deckPalette.ink;
        } else {
          ctx.fillStyle = deckPalette.dim;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  var drawScope = function (w, h, dpr) {
    ctx.strokeStyle = deckPalette.dim;
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    var pad = 22 * dpr;
    var step = (w - pad * 2) / 47;
    for (var i = 0; i < 48; i++) {
      var x = pad + i * step;
      var amp = smoothBins[i] * (h * 0.36);
      var sign = i % 2 === 0 ? -1 : 1;
      var y = h / 2 + sign * amp;
      ctx.fillStyle = smoothBins[i] > 0.65 ? deckPalette.signal : deckPalette.ink;
      ctx.beginPath();
      ctx.arc(x, y, (2.6 + smoothBins[i] * 2.5) * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  var drawDeck = function () {
    if (deckDisposed || !ctx) return;
    var cw = canvas.clientWidth;
    var ch = canvas.clientHeight;
    if (cw < 24 || ch < 24) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round(cw * dpr));
    var h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);

    var perf = rootEl.dataset.performance === "true";
    var playing = !perf && Boolean(LastWave.player && LastWave.player.isPlaying && LastWave.player.isPlaying());
    var stale = performance.now() - ngLastFrameMs > 450;

    for (var i = 0; i < 48; i++) {
      var tgt = 0.04;
      if (playing && !stale && ngLastBins.length) {
        tgt = Math.min(1, Math.max(0.04, ngLastBins[i] || 0));
      } else if (playing) {
        tgt = 0.14 + 0.12 * Math.sin(performance.now() * 0.003 + i * 0.35);
      }
      smoothBins[i] = smoothBins[i] * 0.48 + tgt * 0.52;
      if (smoothBins[i] >= peakBins[i]) peakBins[i] = smoothBins[i];
      else peakBins[i] = Math.max(0, peakBins[i] - 0.022);
    }

    var dur = (LastWave.player && LastWave.player.getDuration && LastWave.player.getDuration()) || 0;
    var pos = (LastWave.player && LastWave.player.getPosition && LastWave.player.getPosition()) || 0;
    var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;

    if (ngState.visMode === 1) drawDotMatrix(w, h, dpr, playing);
    else if (ngState.visMode === 2) drawScope(w, h, dpr);
    else drawGlyphInterface(w, h, dpr, playing, ratio);
  };

  var scheduleDeck = function () {
    if (deckRaf || deckDisposed) return;
    deckRaf = requestAnimationFrame(function (now) {
      deckRaf = 0;
      if (now - lastDraw < 1000 / ngState.visFps - 2) {
        scheduleDeck();
        return;
      }
      lastDraw = now;
      drawDeck();
    });
  };

  var deckSpecSub = function () {
    scheduleDeck();
  };
  ngSpectrumSubs.add(deckSpecSub);

  var ro = new ResizeObserver(function () {
    drawDeck();
  });
  ro.observe(canvas);

  /* ---- Sync UI Data ---- */
  var lastQueueSig = "";
  var syncDeck = function () {
    if (deckDisposed) return;
    var now = new Date();
    var pad2 = function (n) { return n < 10 ? "0" + n : String(n); };
    clockVal.textContent = pad2(now.getHours()) + ":" + pad2(now.getMinutes()) + ":" + pad2(now.getSeconds());
    clockDate.textContent = now.toDateString().toUpperCase();
    rmsBadge.textContent = "RMS " + Math.round(ngEasedRms * 100) + "%";

    modeBtns.forEach(function (b, idx) {
      b.classList.toggle("is-on", ngState.visMode === idx);
    });
    fpsBtn.title = "Frame rate: " + ngState.visFps + " FPS";
    fpsBtn.setAttribute("aria-label", "Frame rate: " + ngState.visFps + " FPS");
    var deckLight = ngState.appearance === "light";
    deckModeBtn.innerHTML = deckLight ? NG_ICONS.sun : NG_ICONS.moon;
    deckModeBtn.title = deckLight ? "Light mode" : "Dark mode";
    deckModeBtn.setAttribute("aria-label", deckLight ? "Light mode" : "Dark mode");
    deckModeBtn.classList.toggle("is-on", deckLight);

    try {
      var p = LastWave.player;
      var t = p.getCurrentTrack();
      var dur = p.getDuration() || 0;
      var pos = p.getPosition() || 0;
      var playing = Boolean(p.isPlaying());

      visStatus.textContent = playing ? "SIGNAL ACTIVE" : "STANDBY";
      nowTitle.textContent = t && t.title ? t.title : "NO STREAM ACTIVE";
      nowArtist.textContent = t ? [t.artist, t.album].filter(Boolean).join(" — ") : "Queue a track to engage Glyph matrix";
      nowTimer.textContent = ngFmt(pos) + " / " + ngFmt(dur);
      nowSpec.textContent = ngTrackSpec(t) || (playing ? "LIVE" : "IDLE");
      dPlay.innerHTML = playing ? NG_ICONS.pause : NG_ICONS.play;
      dPlay.title = playing ? "Pause" : "Play";
      dPlay.setAttribute("aria-label", playing ? "Pause" : "Play");

      if (t && t.artworkUrl) {
        if (nowArtImg.src !== t.artworkUrl) nowArtImg.src = t.artworkUrl;
        nowArtImg.hidden = false;
      } else {
        nowArtImg.removeAttribute("src");
        nowArtImg.hidden = true;
      }

      var q = typeof p.getQueue === "function" ? p.getQueue() : [];
      var curId = t && t.id ? t.id : "";
      var sig = curId + ":" + q.length + ":" + (q[0] && q[0].id ? q[0].id : "");
      if (sig !== lastQueueSig) {
        lastQueueSig = sig;
        queueCount.textContent = q.length + " TRACKS";
        queueList.innerHTML = "";
        var cap = Math.min(120, q.length);
        for (var i = 0; i < cap; i++) {
          (function (idx, item) {
            var row = ngEl("button", "ng-queue-item" + (item && item.id === curId ? " is-cur" : ""));
            row.type = "button";
            var idxSpan = ngEl("span", "ng-queue-idx", idx + 1 < 10 ? "0" + (idx + 1) : String(idx + 1));
            var txtSpan = ngEl("span", "", (item && item.title ? item.title : "Track") + (item && item.artist ? " · " + item.artist : ""));
            txtSpan.style.overflow = "hidden";
            txtSpan.style.textOverflow = "ellipsis";
            txtSpan.style.whiteSpace = "nowrap";
            row.append(idxSpan, txtSpan);
            row.addEventListener("click", function () {
              try { LastWave.player.playAt(idx); } catch (_) {}
            });
            queueList.append(row);
          })(i, q[i]);
        }
      }
    } catch (_) {}
  };

  var onPref = function () {
    syncDeck();
    setTimeout(function () {
      deckPalette = ngReadColors();
      scheduleDeck();
    }, 30);
  };
  ngPrefListeners.add(onPref);

  var deckEvs = ["trackChange", "playState", "queueUpdate"].map(function (ev) {
    try { return LastWave.events.on(ev, syncDeck); } catch (_) { return null; }
  });

  var deckVarOff = null;
  try {
    if (LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
      deckVarOff = LastWave.theme.onVariantChange(function () {
        setTimeout(function () {
          deckPalette = ngReadColors();
          scheduleDeck();
        }, 40);
      });
    }
  } catch (_) {}

  var deckTick = setInterval(function () {
    if (!document.hidden && !deckDisposed) {
      syncDeck();
      scheduleDeck();
    }
  }, 400);

  syncDeck();
  drawDeck();

  return function unmountDeck() {
    deckDisposed = true;
    clearInterval(deckTick);
    if (deckRaf) cancelAnimationFrame(deckRaf);
    ro.disconnect();
    ngSpectrumSubs.delete(deckSpecSub);
    ngPrefListeners.delete(onPref);
    deckEvs.forEach(function (off) {
      try { if (typeof off === "function") off(); } catch (_) {}
    });
    try { if (typeof deckVarOff === "function") deckVarOff(); } catch (_) {}
    container.innerHTML = "";
  };
};

/* ---------------------------------------------------------------------------
   5b. GLYPH MINI - CUSTOM MINI PLAYER WINDOW
   --------------------------------------------------------------------------
   The mini player is a separate window. When its root is present the theme
   mounts this panel and hides the native card. The window buttons click the
   native glyphs when they exist, so minimise, expand and close keep the app's
   own handlers. All track text comes from LastWave.player and is written with
   textContent only.
   ------------------------------------------------------------------------ */

var NGM_ID = "ng-mini";
var ngmEl = null;
var ngmP = null;
var ngmArtUrl = "";
var ngmPlaying = null;
var ngmScrubbing = false;
var ngmLoop = 0;
var ngmOffs = [];

var NGM_MIN_ICON =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" ' +
  'stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M3 11h10"/></svg>';
var NGM_EXPAND_ICON =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" ' +
  'stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M3 7V3h4"/>' +
  '<path d="M13 9v4H9"/><path d="M3 3l5 5"/><path d="M13 13L8 8"/></svg>';
var NGM_CLOSE_ICON =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" ' +
  'stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

/* Click a native window glyph. It stays in the DOM but hidden, so the app's own
   minimise, expand and close handlers still run. */
var ngmNativeGlyph = function (labels) {
  var root = document.querySelector('[data-lw="mini-player"]');
  if (!root) return false;
  for (var i = 0; i < labels.length; i++) {
    var b = root.querySelector('button[aria-label="' + labels[i] + '"]');
    if (b) {
      try {
        b.click();
        return true;
      } catch (e) {}
    }
  }
  return false;
};

var ngmToggleWindow = function () {
  try {
    if (LastWave.window && typeof LastWave.window.toggleMiniPlayer === "function") {
      LastWave.window.toggleMiniPlayer();
    }
  } catch (e) {}
};

var ngmUnmount = function () {
  if (ngmEl) {
    try { ngmEl.remove(); } catch (e) {}
  }
  ngmEl = null;
  ngmP = null;
  ngmArtUrl = "";
  ngmPlaying = null;
  try { document.body.classList.remove("ngm-on"); } catch (e) {}
};

var ngmSeekTo = function (clientX) {
  if (!ngmP) return;
  var r = ngmP.seek.getBoundingClientRect();
  if (!r.width) return;
  var ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  ngmP.fill.style.width = (ratio * 100).toFixed(2) + "%";
  var dur = 0;
  try { dur = LastWave.player.getDuration() || 0; } catch (e) {}
  if (dur > 0) {
    try { LastWave.player.seek(ratio * dur); } catch (e) {}
  }
};

var ngmSync = function () {
  if (!ngmEl || !ngmEl.isConnected || !ngmP) return;
  var p = LastWave.player;
  var t = null;
  var pos = 0;
  var dur = 0;
  var playing = false;
  try {
    t = p.getCurrentTrack();
    pos = p.getPosition() || 0;
    dur = p.getDuration() || 0;
    playing = Boolean(p.isPlaying());
  } catch (e) {}

  ngmP.title.textContent = t && t.title ? String(t.title) : "NO SIGNAL";
  var artist = t ? [t.artist, t.album].filter(Boolean).join(" / ") : "";
  ngmP.artist.textContent = artist ? artist.toUpperCase() : "STANDBY // QUEUE A TRACK";

  var url = (t && typeof t.artworkUrl === "string" && t.artworkUrl) || "";
  if (url !== ngmArtUrl) {
    ngmArtUrl = url;
    if (url) {
      ngmP.img.src = url;
      ngmP.art.dataset.empty = "false";
    } else {
      ngmP.img.removeAttribute("src");
      ngmP.art.dataset.empty = "true";
    }
  }

  if (ngmPlaying !== playing) {
    ngmPlaying = playing;
    ngmP.play.innerHTML = playing ? NG_ICONS.pause : NG_ICONS.play;
    ngmP.play.setAttribute("aria-label", playing ? "Pause" : "Play");
    ngmP.play.classList.toggle("is-on", playing);
    ngmEl.classList.toggle("is-live", playing);
  }

  var liked = false;
  try { liked = Boolean(t && LastWave.library && LastWave.library.isLiked(t.id)); } catch (e) {}
  ngmP.like.setAttribute("aria-pressed", liked ? "true" : "false");
  ngmP.like.disabled = !t;

  var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;
  if (!ngmScrubbing) ngmP.fill.style.width = (ratio * 100).toFixed(2) + "%";
  ngmP.cur.textContent = ngFmt(pos);
  ngmP.dur.textContent = ngFmt(dur);
  ngmP.seek.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
  ngmP.seek.setAttribute("aria-valuetext", ngFmt(pos) + " of " + ngFmt(dur));
  ngmLyrLoad(t);
};

/* ---- One-line synced lyrics for the mini player ----
   The app's lyric document isn't exposed to plugins, but its lyrics pipeline
   is: we ask the app through the `lyrics_fetch` command (same providers,
   offsets and cache as the Now Playing page) and keep the line on time with an
   interpolated clock between the coarse position ticks. DOM text only ever
   goes through textContent. */
var ngmLyr = { id: "", lines: [], synced: false, idx: -1, shown: null, state: "empty", seq: 0, raw: -1, at: 0, cache: {}, order: [] };
var ngmLyrTimer = 0;

var ngmInvoke = function (cmd, args) {
  try {
    var t = window.__TAURI_INTERNALS__;
    if (t && typeof t.invoke === "function") return Promise.resolve(t.invoke(cmd, args || {}));
  } catch (e) {}
  return Promise.resolve(null);
};

/* The app's own one-line strip is hidden by the Glyph Mini card, but its text
   is still readable and makes a good bridge while lyrics resolve. */
var ngmLyrNative = function () {
  var root = document.querySelector('[data-lw="mini-player-lyrics"]');
  var span = root ? root.querySelector("span") : null;
  var txt = span ? String(span.textContent || "").trim() : "";
  return txt && txt !== "♪︎" ? txt : "";
};

var ngmLyrAdopt = function (id, res) {
  var raw = res && Array.isArray(res.lines) ? res.lines : [];
  var lines = [];
  for (var i = 0; i < raw.length; i++) {
    var l = raw[i] || {};
    var text = String(l.text || "").trim();
    if (text) lines.push({ t: Math.max(0, Number(l.timeMs) || 0) / 1000, text: text });
  }
  ngmLyr.cache[id] = lines;
  ngmLyr.order.push(id);
  if (ngmLyr.order.length > 30) delete ngmLyr.cache[ngmLyr.order.shift()];
  ngmLyr.lines = lines;
  ngmLyr.synced = Boolean(res && res.isSynced && lines.length);
  ngmLyr.idx = -1;
  ngmLyr.shown = null;
  ngmLyr.state = lines.length ? "ok" : "empty";
  ngmLyr.raw = -1;
};

var ngmLyrLoad = function (t) {
  var id = t && (t.id || t.title) ? String(t.id || t.title) : "";
  if (!id || id === ngmLyr.id) return;
  ngmLyr.id = id;
  ngmLyr.lines = [];
  ngmLyr.synced = false;
  ngmLyr.idx = -1;
  ngmLyr.shown = null;
  ngmLyr.state = "loading";
  ngmLyr.raw = -1;
  if (ngmLyr.cache[id]) {
    ngmLyr.lines = ngmLyr.cache[id];
    ngmLyr.synced = true;
    ngmLyr.state = ngmLyr.lines.length ? "ok" : "empty";
    return;
  }
  var seq = ++ngmLyr.seq;
  var dur = 0;
  try { dur = Math.max(0, Math.round(Number(t.durationSec) || LastWave.player.getDuration() || 0)); } catch (e) {}
  ngmInvoke("lyrics_fetch", {
    title: t.title || "",
    artist: t.artist || (t.artists || []).join(", "),
    album: t.album || "",
    durationSeconds: dur > 0 ? dur : null,
    forceRefresh: false,
    wordByWord: false,
    videoId: t.videoId || null,
    preferredProviderId: "auto",
    excludeProviderIds: [],
    trackId: t.id ? String(t.id) : null,
    requestId: "ng-mini-" + id + "-" + Date.now()
  }).then(function (res) {
    if (seq !== ngmLyr.seq) return;
    if (!res) { ngmLyr.state = "empty"; return; }
    ngmLyrAdopt(id, res);
  }).catch(function () {
    if (seq !== ngmLyr.seq) return;
    ngmLyr.state = "empty";
  });
};

var ngmLyrPaint = function () {
  if (!ngmP || !ngmP.lyric || !ngmP.lyricT) return;
  var line = ngmLyr.idx >= 0 ? ngmLyr.lines[ngmLyr.idx] : null;
  var txt = line ? line.text : ngmLyrNative();
  if (txt === ngmLyr.shown) return;
  ngmLyr.shown = txt;
  ngmP.lyric.dataset.state = txt ? "ok" : "empty";
  ngmP.lyricT.textContent = txt;
  if (txt) {
    ngmP.lyric.classList.remove("is-swap");
    void ngmP.lyric.offsetWidth;
    ngmP.lyric.classList.add("is-swap");
  }
};

var ngmLyrTick = function () {
  if (!ngmEl || !ngmEl.isConnected) return;
  var pos = 0;
  var playing = false;
  try {
    pos = LastWave.player.getPosition() || 0;
    playing = Boolean(LastWave.player.isPlaying());
  } catch (e) {}
  var now = performance.now();
  if (pos !== ngmLyr.raw) { ngmLyr.raw = pos; ngmLyr.at = now; }
  var est = pos + (playing ? Math.min(1.5, (now - ngmLyr.at) / 1000) : 0);
  if (!ngmLyr.lines.length) {
    ngmLyr.idx = -1;
    ngmLyrPaint();
    return;
  }
  var idx = -1;
  if (ngmLyr.synced) {
    for (var i = 0; i < ngmLyr.lines.length; i++) {
      var lt = ngmLyr.lines[i].t;
      if (lt <= est + 0.1) idx = i;
      else break;
    }
  } else {
    idx = Math.floor(Math.max(0, est) / 5000) % ngmLyr.lines.length;
  }
  if (idx !== ngmLyr.idx) {
    ngmLyr.idx = idx;
    ngmLyrPaint();
  }
};

var ngmMount = function () {
  if (ngDisposed) return;
  var host = document.querySelector('[data-lw="mini-player"]');
  if (!host) {
    if (ngmEl) ngmUnmount();
    return;
  }
  if (ngmEl && ngmEl.isConnected) return;
  if (!document.body) return;
  if (ngmEl) ngmUnmount();

  var el = ngEl("aside", "ngm");
  el.id = NGM_ID;
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", "Nothing OS mini player");
  el.innerHTML =
    '<div class="ngm-top" data-tauri-drag-region>' +
    '<span class="ngm-brand"><i class="ngm-dot" aria-hidden="true"></i>GLYPH<span class="ngm-brand-sub">// MINI</span></span>' +
    '<div class="ngm-win">' +
    '<button type="button" class="ngm-win-btn" data-ngm="min" aria-label="Minimize">' + NGM_MIN_ICON + "</button>" +
    '<button type="button" class="ngm-win-btn" data-ngm="expand" aria-label="Expand to window">' + NGM_EXPAND_ICON + "</button>" +
    '<button type="button" class="ngm-win-btn ngm-win-close" data-ngm="close" aria-label="Close mini player">' + NGM_CLOSE_ICON + "</button>" +
    "</div></div>" +
    '<div class="ngm-body">' +
    '<button type="button" class="ngm-art" data-ngm="expand" aria-label="Expand to window" data-empty="true">' +
    '<img alt="" decoding="async"><span class="ngm-art-empty">NO ART</span></button>' +
    '<div class="ngm-meta" data-tauri-drag-region>' +
    '<div class="ngm-title">NO SIGNAL</div>' +
    '<div class="ngm-artist">STANDBY // QUEUE A TRACK</div>' +
    '<div class="ngm-seekrow">' +
    '<span class="ngm-time ngm-cur">0:00</span>' +
    '<div class="ngm-seek" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="ngm-seek-fill"></div></div>' +
    '<span class="ngm-time ngm-dur">0:00</span>' +
    "</div>" +
    '<div class="ngm-transport">' +
    '<button type="button" class="ngm-btn" data-ngm="prev" aria-label="Previous track">' + NG_ICONS.prev + "</button>" +
    '<button type="button" class="ngm-btn ngm-play" data-ngm="play" aria-label="Play">' + NG_ICONS.play + "</button>" +
    '<button type="button" class="ngm-btn" data-ngm="next" aria-label="Next track">' + NG_ICONS.next + "</button>" +
    '<button type="button" class="ngm-btn ngm-like" data-ngm="like" aria-label="Like track" aria-pressed="false">' + NG_ICONS.heart + "</button>" +
    '<div class="ngm-lyric" data-state="empty"><span class="ngm-lyric-t"></span></div>' +
    "</div></div></div>";

  document.body.appendChild(el);
  document.body.classList.add("ngm-on");
  ngmEl = el;
  ngmP = {
    title: el.querySelector(".ngm-title"),
    artist: el.querySelector(".ngm-artist"),
    lyric: el.querySelector(".ngm-lyric"),
    lyricT: el.querySelector(".ngm-lyric-t"),
    art: el.querySelector(".ngm-art"),
    img: el.querySelector(".ngm-art img"),
    seek: el.querySelector(".ngm-seek"),
    fill: el.querySelector(".ngm-seek-fill"),
    cur: el.querySelector(".ngm-cur"),
    dur: el.querySelector(".ngm-dur"),
    play: el.querySelector('[data-ngm="play"]'),
    like: el.querySelector('[data-ngm="like"]')
  };

  var on = function (key, fn, all) {
    var nodes = all ? el.querySelectorAll('[data-ngm="' + key + '"]') : [el.querySelector('[data-ngm="' + key + '"]')];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i]) nodes[i].addEventListener("click", fn);
    }
  };

  on("prev", function () { try { LastWave.player.previous(); } catch (e) {} });
  on("next", function () { try { LastWave.player.next(); } catch (e) {} });
  on("play", function () {
    try { LastWave.player.togglePlay(); } catch (e) {}
    ngmSync();
  });
  on("like", function () {
    try { LastWave.library.toggleLike(); } catch (e) {}
    ngmSync();
  });

  var expand = function () {
    if (ngmNativeGlyph(["Expand to window", "Expand"])) return;
    ngmToggleWindow();
  };
  on("expand", expand, true);
  on("min", function () {
    if (ngmNativeGlyph(["Minimize"])) return;
    try { window.__TAURI_INTERNALS__.invoke("plugin:window:minimize", { label: "main" }); } catch (e) {}
  });
  on("close", function () {
    if (ngmNativeGlyph(["Close mini player", "Close"])) return;
    try { window.__TAURI_INTERNALS__.invoke("plugin:window:close", { label: "main" }); } catch (e) {}
    ngmToggleWindow();
  });

  var seek = ngmP.seek;
  seek.addEventListener("pointerdown", function (e) {
    ngmScrubbing = true;
    try { seek.setPointerCapture(e.pointerId); } catch (err) {}
    ngmSeekTo(e.clientX);
  });
  seek.addEventListener("pointermove", function (e) {
    if (ngmScrubbing) ngmSeekTo(e.clientX);
  });
  var endSeek = function () { ngmScrubbing = false; };
  seek.addEventListener("pointerup", endSeek);
  seek.addEventListener("pointercancel", endSeek);
  seek.addEventListener("keydown", function (e) {
    var step = 5;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    var pos = 0;
    var dur = 0;
    try {
      pos = LastWave.player.getPosition() || 0;
      dur = LastWave.player.getDuration() || 0;
      LastWave.player.seek(Math.min(dur, Math.max(0, pos + (e.key === "ArrowRight" ? step : -step))));
    } catch (err) {}
    ngmSync();
  });

  ngmArtUrl = "";
  ngmPlaying = null;
  ngmLyr.shown = null;
  ngmLyr.idx = -1;
  ngmSync();
};

ngmMount();
ngmLoop = setInterval(function () {
  ngmMount();
  ngmSync();
}, 600);
ngmLyrTimer = setInterval(ngmLyrTick, 200);

["trackChange", "playState", "progress"].forEach(function (ev) {
  try {
    var off = LastWave.events.on(ev, ngmSync);
    if (typeof off === "function") ngmOffs.push(off);
  } catch (e) {}
});

ngCleanups.push(function () {
  if (ngmLoop) {
    clearInterval(ngmLoop);
    ngmLoop = 0;
  }
  if (ngmLyrTimer) {
    clearInterval(ngmLyrTimer);
    ngmLyrTimer = 0;
  }
  ngmLyr.seq++;
  while (ngmOffs.length) {
    var off = ngmOffs.pop();
    try { if (typeof off === "function") off(); } catch (e) {}
  }
  ngmUnmount();
});

/* ---------------------------------------------------------------------------
   6. Register Everything with LastWave (pluginId passed on every call)
   ------------------------------------------------------------------------ */

var ngRegister = function (label, fn) {
  try {
    if (!LastWave || !LastWave.ui) return;
    var off = fn();
    if (typeof off === "function") ngCleanups.push(off);
  } catch (err) {
    if (window.console && console.warn) {
      console.warn("[nothing-glyph-os] failed to register " + label + ":", err);
    }
  }
};

ngRegister("icon pack", function () {
  return LastWave.ui.registerIconPack && LastWave.ui.registerIconPack(NG_ICONS, pluginId);
});

ngRegister("player bar", function () {
  return (
    LastWave.ui.registerPlayerBar &&
    LastWave.ui.registerPlayerBar({ id: "nothing-glyph-bar", mount: ngMountBar }, pluginId)
  );
});

ngRegister("glyph deck app", function () {
  return (
    LastWave.ui.registerCustomApp &&
    LastWave.ui.registerCustomApp(
      { id: "nothing-glyph-deck", route: NG_ROUTE, title: "Glyph OS", mount: ngMountDeck },
      pluginId
    )
  );
});

ngRegister("sidebar item", function () {
  return (
    LastWave.ui.registerSidebarItem &&
    LastWave.ui.registerSidebarItem(
      { id: "nothing-glyph-nav", label: "Glyph OS", route: NG_ROUTE, icon: "visualizer" },
      pluginId
    )
  );
});

/* ---------------------------------------------------------------------------
   7. Settings Appearance Selector (scoped mount inside [data-lw="settings-page"])
   ------------------------------------------------------------------------ */

var NG_SETTINGS_ID = "ng-settings-appearance";
var ngMountSettingsCard = function () {
  if (ngDisposed) return;
  var page = document.querySelector('[data-lw="settings-page"]');
  if (!page || document.getElementById(NG_SETTINGS_ID)) return;

  var card = ngEl("div", "ng-appearance-card");
  card.id = NG_SETTINGS_ID;

  var info = ngEl("div", "ng-appearance-info");
  info.append(
    ngEl("div", "ng-appearance-title", "NOTHING OS // APPEARANCE"),
    ngEl("div", "ng-appearance-desc", "SWITCH BETWEEN CARBON DARK AND PAPER LIGHT OPERATING MODES WITHOUT INTERRUPTING PLAYBACK")
  );

  var group = ngEl("div", "ng-mode-group");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", "Nothing OS Appearance Mode");

  var bDark = ngEl("button", "ng-mode-btn", "DARK // CARBON");
  bDark.type = "button";
  bDark.setAttribute("role", "radio");
  bDark.addEventListener("click", function () {
    ngSetState({ appearance: "dark" });
  });

  var bLight = ngEl("button", "ng-mode-btn", "LIGHT // PAPER");
  bLight.type = "button";
  bLight.setAttribute("role", "radio");
  bLight.addEventListener("click", function () {
    ngSetState({ appearance: "light" });
  });

  var syncButtons = function () {
    var isLight = ngState.appearance === "light";
    bDark.classList.toggle("is-active", !isLight);
    bDark.setAttribute("aria-checked", String(!isLight));
    bLight.classList.toggle("is-active", isLight);
    bLight.setAttribute("aria-checked", String(isLight));
  };
  syncButtons();
  ngPrefListeners.add(syncButtons);

  group.append(bDark, bLight);
  card.append(info, group);

  var header = page.querySelector(":scope > header");
  if (header && header.nextSibling) {
    page.insertBefore(card, header.nextSibling);
  } else {
    page.insertBefore(card, page.firstChild);
  }
};

try {
  var ngObsRaf = 0;
  var ngSettingsObserver = new MutationObserver(function () {
    if (ngDisposed || ngObsRaf) return;
    ngObsRaf = requestAnimationFrame(function () {
      ngObsRaf = 0;
      ngMountSettingsCard();
    });
  });
  var stageEl = document.querySelector('[data-lw="main-stage"]') || document.body;
  if (stageEl) ngSettingsObserver.observe(stageEl, { childList: true, subtree: true });
  ngMountSettingsCard();
  ngCleanups.push(function () {
    if (ngObsRaf) cancelAnimationFrame(ngObsRaf);
    try { ngSettingsObserver.disconnect(); } catch (_) {}
    var existing = document.getElementById(NG_SETTINGS_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  });
} catch (_) {}

return function cleanupNothingGlyphOS() {
  ngDisposed = true;
  ngPrefListeners.clear();
  while (ngCleanups.length) {
    var off = ngCleanups.pop();
    try {
      if (typeof off === "function") off();
    } catch (_) {}
  }
};
