// PolyGotcha site: language picker, theme toggle, glass nav state, scroll
// reveals, and the live keyboard demo. Shared by every page; the demo bails
// out where there is no keyboard. No dependencies. Dictionaries in i18n.js.

(function () {
  "use strict";

  // ----- Nav shadow once the page scrolls -----

  var navwrap = document.getElementById("navwrap");
  var startsScrolled = navwrap && navwrap.classList.contains("scrolled");
  if (navwrap && !startsScrolled) {
    var onScroll = function () {
      navwrap.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ----- Language -----
  //
  // English lives in the markup; dictionaries override per data-i18n key.
  // Resolution: ?lang= param, then the stored choice, then the browser
  // language, then English.

  var dicts = window.PG_I18N || {};
  var langNames = window.PG_LANGS || { en: "English" };
  var lang = "en";
  // True once the language is part of the URL contract: a ?lang= arrival or
  // a picker click. Only then do we write the key back into the address bar
  // and internal links, so bare visits keep clean URLs.
  var shareLang = false;
  try {
    var fromUrl = new URLSearchParams(location.search).get("lang");
    var requested = fromUrl || localStorage.getItem("pg-lang");
    if (requested && langNames[requested]) {
      lang = requested;
      if (fromUrl && langNames[fromUrl]) {
        // A shared link is an explicit choice; keep it across pages.
        shareLang = true;
        try { localStorage.setItem("pg-lang", fromUrl); } catch (e) {}
      }
    } else {
      var preferred = navigator.languages || [navigator.language || "en"];
      for (var i = 0; i < preferred.length; i++) {
        var code = String(preferred[i]).slice(0, 2).toLowerCase();
        if (langNames[code]) { lang = code; break; }
      }
    }
  } catch (e) {}

  function syncLangUrl(code) {
    if (!shareLang || !window.history || !history.replaceState) return;
    try {
      var url = new URL(location.href);
      url.searchParams.set("lang", code);
      history.replaceState(null, "", url);
    } catch (e) {}
    // Carry the key through internal navigation so the URL stays shareable.
    document.querySelectorAll('a[href^="/"]').forEach(function (link) {
      var raw = link.getAttribute("href");
      var hashIndex = raw.indexOf("#");
      var hash = hashIndex === -1 ? "" : raw.slice(hashIndex);
      var path = (hashIndex === -1 ? raw : raw.slice(0, hashIndex)).split("?")[0];
      link.setAttribute("href", path + "?lang=" + code + hash);
    });
  }

  function t(key, fallback) {
    var dict = dicts[lang];
    return (dict && dict[key]) || fallback;
  }

  var i18nNodes = document.querySelectorAll("[data-i18n]");
  i18nNodes.forEach(function (node) { node.__original = node.innerHTML; });

  var themeRefresh = null; // assigned by the theme section below
  var demoRefresh = null; // assigned by the keyboard demo, on the home page

  function applyLang(code) {
    lang = code;
    document.documentElement.lang = code;
    i18nNodes.forEach(function (node) {
      var dict = dicts[code];
      var value = dict && dict[node.getAttribute("data-i18n")];
      node.innerHTML = value || node.__original;
    });
    var bubble = document.getElementById("lang-toggle");
    if (bubble) {
      bubble.textContent = code.toUpperCase();
      bubble.setAttribute("aria-label", t("lang.label", "Language"));
      bubble.title = t("lang.label", "Language");
    }
    var cta = document.querySelector(".nav .cta");
    if (cta) cta.setAttribute("aria-label", t("nav.get", "Get the app"));
    syncLangUrl(code);
    if (themeRefresh) themeRefresh();
    if (demoRefresh) demoRefresh();
  }

  var langToggle = document.getElementById("lang-toggle");
  var langMenu = document.getElementById("lang-menu");
  if (langToggle && langMenu) {
    var closeMenu = function () {
      langMenu.classList.remove("open");
      langToggle.setAttribute("aria-expanded", "false");
    };
    Object.keys(langNames).forEach(function (code) {
      var item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", "menuitem");
      item.textContent = langNames[code];
      if (code === lang) item.classList.add("active");
      item.addEventListener("click", function () {
        try { localStorage.setItem("pg-lang", code); } catch (e) {}
        shareLang = true;
        applyLang(code);
        langMenu.querySelectorAll("button").forEach(function (other) {
          other.classList.toggle("active", other === item);
        });
        closeMenu();
      });
      langMenu.appendChild(item);
    });
    langToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      var opening = !langMenu.classList.contains("open");
      langMenu.classList.toggle("open", opening);
      langToggle.setAttribute("aria-expanded", String(opening));
    });
    document.addEventListener("click", function (event) {
      if (!langMenu.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
  }

  // ----- Theme toggle -----
  //
  // Auto is simply the unstored default: the site follows the system until
  // the visitor clicks, and the first click forces a choice (no cycling
  // back through an "auto" stop that visibly changes nothing). The icon
  // shows the theme you are IN, so every click flips something you can see.

  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    var icons = {
      light: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Zm0 17a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1Zm10-7a1 1 0 0 1-1 1h-2a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1ZM6 12a1 1 0 0 1-1 1H3a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1Zm12.7-6.7a1 1 0 0 1 0 1.4l-1.4 1.4a1 1 0 1 1-1.4-1.4l1.4-1.4a1 1 0 0 1 1.4 0ZM8.1 15.9a1 1 0 0 1 0 1.4l-1.4 1.4a1 1 0 1 1-1.4-1.4l1.4-1.4a1 1 0 0 1 1.4 0Zm10.6 2.8a1 1 0 0 1-1.4 0l-1.4-1.4a1 1 0 1 1 1.4-1.4l1.4 1.4a1 1 0 0 1 0 1.4ZM8.1 8.1a1 1 0 0 1-1.4 0L5.3 6.7a1 1 0 0 1 1.4-1.4l1.4 1.4a1 1 0 0 1 0 1.4Z"/></svg>',
      dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.2 13.6A9 9 0 1 1 10.4 2.8a1 1 0 0 1 1.2 1.3 7 7 0 0 0 8.3 8.3 1 1 0 0 1 1.3 1.2Z"/></svg>',
    };
    var media = window.matchMedia("(prefers-color-scheme: dark)");

    var stored = null;
    try {
      var saved = localStorage.getItem("pg-theme");
      if (saved === "light" || saved === "dark") stored = saved;
    } catch (e) {}

    function effective() {
      return stored || (media.matches ? "dark" : "light");
    }

    function render() {
      var mode = effective();
      if (stored) {
        document.documentElement.dataset.theme = stored;
      } else {
        delete document.documentElement.dataset.theme;
      }
      toggle.innerHTML = icons[mode];
      toggle.classList.toggle("is-light", mode === "light");
      toggle.classList.toggle("is-dark", mode === "dark");
      var label = mode === "dark"
        ? t("theme.toLight", "Switch to light mode")
        : t("theme.toDark", "Switch to dark mode");
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
      // Keep the browser chrome color in step with what is displayed.
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
        meta.content = mode === "dark" ? "#121316" : "#f7f6f3";
      });
    }

    toggle.addEventListener("click", function () {
      stored = effective() === "dark" ? "light" : "dark";
      try { localStorage.setItem("pg-theme", stored); } catch (e) {}
      render();
    });

    // While unforced, follow live system theme changes.
    media.addEventListener("change", function () {
      if (!stored) render();
    });

    render();
    themeRefresh = render;
  }

  // Translate the page into the resolved language (a no-op for English).
  applyLang(lang);

  // ----- Scroll reveals -----

  // Fire as soon as an element's edge clears the bottom tenth of the
  // viewport: iOS throttles observer callbacks during momentum scrolling,
  // and a visibility threshold on tall elements makes reveals land late and
  // pop mid-screen. Elements arriving in the same callback cascade with a
  // short delay instead of appearing as one block; the inline delay is
  // cleared afterwards so it cannot slow any later transition.
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        var batch = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.style.transitionDelay = Math.min(batch * 70, 350) + "ms";
          batch += 1;
          el.addEventListener(
            "transitionend",
            function () { el.style.transitionDelay = ""; },
            { once: true }
          );
          el.classList.add("in");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // ----- Keyboard demo -----
  //
  // A replica of the keyboard as it ships, Tone on, in whichever of its
  // three translation modes the switch below it selects; Preview, the app's
  // default, to begin with. Keys, widths, colours and what the bar shows in
  // each state follow the app's KeyboardLayout, KeyboardGeometry and
  // TranslationBar; when those change, change this.

  var krows = document.getElementById("krows");
  if (!krows) return;

  var ICON = {
    shift: '<svg viewBox="0 0 24 24"><path class="arrow" d="M12 3.8 4.2 12.2h4.6v7.3h6.4v-7.3h4.6Z"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M9.2 5.2h10.3a1.8 1.8 0 0 1 1.8 1.8v10a1.8 1.8 0 0 1-1.8 1.8H9.2L2.8 12Z"/><path d="m11.8 9.3 5.4 5.4m0-5.4-5.4 5.4"/></svg>',
    ret: '<svg viewBox="0 0 24 24"><path d="M19.5 6v5.3a2.2 2.2 0 0 1-2.2 2.2H5m3.9-4L5 13.5l3.9 4"/></svg>',
    face: '<svg class="face" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.6"/><circle class="solid" cx="8.9" cy="9.5" r="1.35"/><circle class="solid" cx="15.1" cy="9.5" r="1.35"/><path class="solid" d="M6.9 12.9h10.2a5.1 5.1 0 0 1-10.2 0Z"/></svg>',
    wave: '<svg viewBox="0 0 24 24"><path d="M3 10.5v3M7.5 7v10M12 3.5v17M16.5 7.5v9M21 10.5v3"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.6 4.6 4.6L19.2 7.4"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.2 12S5.8 5.4 12 5.4 21.8 12 21.8 12 18.2 18.6 12 18.6 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M8.8 14.2 3.8 9.2l5-5M3.8 9.2h10.8a5.6 5.6 0 0 1 0 11.2h-3.4"/></svg>',
    proof: '<svg viewBox="0 0 24 24"><path d="m3 6.5 2.1 2.1 3.7-3.9M11.6 6.6h9.2M3.4 12.4h17.4M3.4 18.1h17.4"/></svg>',
    // SF Symbols' "translate": an outlined bubble with an A, and a filled
    // one with 文 cut out of it in whatever is behind.
    translate: '<svg class="tr" viewBox="0 0 24 24"><path d="M3.6 2.8h8.2a2.1 2.1 0 0 1 2.1 2.1v4.6a2.1 2.1 0 0 1-2.1 2.1H8.3l-3.1 2.6v-2.6H3.6a2.1 2.1 0 0 1-2.1-2.1V4.9a2.1 2.1 0 0 1 2.1-2.1Z"/><path d="M5.3 9.6 7.7 4.4l2.4 5.2M6.2 7.8h3"/><path class="fillb" d="M12.2 9.4h8.2a2.1 2.1 0 0 1 2.1 2.1v4.6a2.1 2.1 0 0 1-2.1 2.1h-1.6v2.6l-3.1-2.6h-3.5a2.1 2.1 0 0 1-2.1-2.1v-4.6a2.1 2.1 0 0 1 2.1-2.1Z"/><path class="cut" d="M13.4 12h5.8M16.3 10.9V12M14.6 12.6c.5 1.9 1.9 3.3 4.1 4M18 12.6c-.5 1.9-1.9 3.3-4.1 4"/></svg>',
    done: '<svg class="ok" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8"/><path d="m4.7 8.3 2.2 2.2 4.4-4.5"/></svg>',
    look: '<svg class="look" viewBox="0 0 24 24"><path d="M2.2 12S5.8 5.4 12 5.4 21.8 12 21.8 12 18.2 18.6 12 18.6 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>',
  };

  // The seal for a round trip that came back as written, and the activity
  // indicator's eight spokes, are easier to compute than to hand-write.
  (function () {
    var seal = "", spokes = "", k, a, r;
    for (k = 0; k < 20; k++) {
      r = k % 2 ? 6.8 : 8;
      a = (k * Math.PI) / 10;
      seal += (k ? "L" : "M") + (8 + Math.sin(a) * r).toFixed(2) + " " + (8 - Math.cos(a) * r).toFixed(2);
    }
    ICON.seal = '<svg class="ok" viewBox="0 0 16 16"><path class="b" d="' + seal + 'Z"/><path d="m4.9 8.2 2.1 2.1 4.1-4.2"/></svg>';
    for (k = 0; k < 8; k++) {
      a = (k * Math.PI) / 4;
      spokes += '<path opacity="' + (1 - (((8 - k) % 8) / 8) * 0.85).toFixed(2) + '" d="M' +
        (10 + Math.sin(a) * 4.8).toFixed(2) + " " + (10 - Math.cos(a) * 4.8).toFixed(2) + "L" +
        (10 + Math.sin(a) * 8.4).toFixed(2) + " " + (10 - Math.cos(a) * 8.4).toFixed(2) + '"/>';
    }
    ICON.spin = '<svg class="spinner" viewBox="0 0 20 20">' + spokes + "</svg>";
  })();

  // Relative widths from KeyboardGeometry. Letter rows scale to fill; the
  // bottom row sits on a ten-unit grid and the space bar takes what is left.
  var WEIGHT = { shift: 1.35, del: 1.35, "123": 1.3, emoji: 1.1, ret: 2.4 };
  var rows = [
    "q w e r t y u i o p".split(" "),
    "a s d f g h j k l".split(" "),
    ["shift", "z", "x", "c", "v", "b", "n", "m", "del"],
    ["123", "emoji", "space", "ret"],
  ];
  WEIGHT.space = 10 - WEIGHT["123"] - WEIGHT.emoji - WEIGHT.ret;

  var letters = {};
  var fnKeys = {};
  var spaceLabel = null;
  rows.forEach(function (row) {
    var rowEl = document.createElement("div");
    rowEl.className = "krow";
    row.forEach(function (name) {
      var cell = document.createElement("div");
      cell.className = "kcell";
      cell.style.flexGrow = WEIGHT[name] || 1;
      var key = document.createElement("div");
      if (name.length === 1) {
        key.className = "key";
        key.textContent = name;
        letters[name] = key;
      } else {
        key.className = "key" + (name === "space" ? " space" : " fn");
        if (name === "space") {
          spaceLabel = document.createElement("span");
          spaceLabel.className = "lbl";
          key.appendChild(spaceLabel);
        } else if (name === "123") {
          key.innerHTML = '<span class="lbl">123</span>';
        } else if (name === "emoji") {
          key.innerHTML = ICON.face;
        } else {
          key.innerHTML = ICON[name];
        }
        fnKeys[name] = key;
      }
      cell.appendChild(key);
      rowEl.appendChild(cell);
    });
    krows.appendChild(rowEl);
  });

  var device = document.getElementById("device");
  var callout = document.getElementById("callout");
  var composed = document.getElementById("composed");
  var status = document.getElementById("kstatus");
  var slot1 = document.getElementById("kslot1");
  var slot2 = document.getElementById("kslot2");
  var bubble = document.getElementById("bubble");
  var sent = document.getElementById("sent");
  var sendButton = document.getElementById("send");
  var chipFrom = document.getElementById("chip-from");
  var chipTo = document.getElementById("chip-to");
  var modeGroup = document.getElementById("modes");
  var modeNote = document.getElementById("mode-note");

  var mode = "preview";
  var MODE_NOTE = {
    manual: ["demo.manual.p", "Translate only when you tap the translate button."],
    preview: ["demo.preview.p", "Shows a translation preview after you pause. Tap it to replace your text."],
    auto: ["demo.auto.p", "Replaces your text automatically after you pause. Undo is one tap away."],
  };

  // ---- The bar, one state at a time, as TranslationBar draws it ----

  function el(cls, html) {
    var node = document.createElement("span");
    node.className = cls;
    if (html) node.innerHTML = html;
    return node;
  }

  function note(icon, text, reading) {
    var node = el("note" + (reading ? " read" : ""), icon);
    var words = document.createElement("span");
    words.textContent = text;
    node.appendChild(words);
    return node;
  }

  function put(slot, node) {
    slot.innerHTML = "";
    if (node) slot.appendChild(node);
  }

  var toneSet = false;
  function toneChip() {
    var chip = el("glass tone" + (toneSet ? " on" : ""), ICON.wave);
    var label = document.createElement("span");
    label.textContent = toneSet ? t("demo.casual", "Casual") : t("demo.tone", "Tone");
    chip.appendChild(label);
    return chip;
  }

  var STATES = {
    idle: function () {
      if (mode === "manual") {
        // Manual puts the translate button in the action slot, so the tone
        // chip moves into the idle slot beside the hint, and proofreading
        // takes the secondary slot: the pause is free for it in this mode.
        var idle = el("idle");
        idle.appendChild(toneChip());
        idle.appendChild(el("hint two", t("demo.tap", "Tap {icon} to translate").replace("{icon}", ICON.translate)));
        put(status, idle);
        put(slot2, el("glass kbtn", ICON.proof));
        put(slot1, el("glass kbtn signal", ICON.translate));
      } else {
        put(status, el("hint", t("demo.hint", "Type, pause, translate")));
        put(slot2, null);
        put(slot1, toneChip());
      }
    },
    translating: function () {
      put(status, note(ICON.spin, t("demo.translating", "Translating…")));
      put(slot2, null);
      put(slot1, null);
    },
    preview: function (text) {
      var pill = el("glass preview");
      pill.textContent = text;
      put(status, pill);
      put(slot1, el("glass kbtn signal", ICON.check));
    },
    replaced: function () {
      put(status, note(ICON.done, t("demo.translated", "Translated")));
      put(slot2, el("glass kbtn", ICON.eye));
      put(slot1, el("glass kbtn", ICON.undo));
    },
    checking: function () {
      put(status, note(ICON.spin, t("demo.checking", "Checking…")));
    },
    back: function (text, same) {
      put(status, note(same ? ICON.seal : ICON.look, text, true));
    },
  };

  var shown = null;
  function show(name, a, b) {
    shown = [name, a, b];
    STATES[name](a, b);
  }

  function toneControl() {
    return mode === "manual" ? status.querySelector(".tone") : slot1.firstChild;
  }

  function renderModes() {
    modeGroup.setAttribute("aria-label", t("demo.modes", "Translation mode"));
    modeGroup.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-checked", String(button.getAttribute("data-mode") === mode));
    });
    modeNote.textContent = t(MODE_NOTE[mode][0], MODE_NOTE[mode][1]);
  }

  demoRefresh = function () {
    spaceLabel.textContent = t("demo.space", "space");
    renderModes();
    if (shown) show(shown[0], shown[1], shown[2]);
  };

  // ---- Keys ----

  var shift = false;
  function setShift(on) {
    shift = on;
    Object.keys(letters).forEach(function (ch) {
      letters[ch].textContent = on ? ch.toUpperCase() : ch;
    });
    fnKeys.shift.classList.toggle("on", on);
  }

  // At rest until the demo scrolls into view: an empty field, shift on.
  setShift(true);
  show("idle");
  demoRefresh();

  var calloutTimer = null;
  function press(key, ch) {
    key.classList.add("down");
    setTimeout(function () { key.classList.remove("down"); }, 110);
    if (!ch) return;
    // Placed against the key's drawn frame, the way the app's KeyCallout is:
    // a little wider than the key, just above it, kept inside the grid.
    var unit = device.clientWidth / 402;
    var grid = krows.getBoundingClientRect();
    var rect = key.getBoundingClientRect();
    var width = Math.max(rect.width + 14 * unit, 48 * unit);
    var height = 54 * unit;
    var x = rect.left - grid.left + rect.width / 2 - width / 2;
    x = Math.min(Math.max(x, 2 * unit), grid.width - width - 2 * unit);
    callout.style.width = width + "px";
    callout.style.left = x + "px";
    callout.style.top = rect.top - grid.top - height - 4 * unit + "px";
    callout.textContent = ch;
    callout.classList.add("on");
    clearTimeout(calloutTimer);
    calloutTimer = setTimeout(function () { callout.classList.remove("on"); }, 110);
  }

  var scenes = [
    {
      incoming: "Salut ! Tu viens ce soir ?",
      typed: "Yes! What time should I come?",
      translated: "Oui ! Je viens à quelle heure ?",
      back: "Yes! What time should I come?",
      same: true,
      from: "EN", to: "FR",
    },
    {
      incoming: "Almoço no domingo, filho?",
      typed: "Of course! I'll bring dessert.",
      translated: "Claro! Eu levo a sobremesa.",
      casual: true,
      from: "EN", to: "PT",
    },
    {
      incoming: "Treffen wir uns um 8?",
      typed: "Perfect, see you there!",
      translated: "Perfekt, bis dann!",
      back: "Perfect, see you then!",
      same: false,
      from: "EN", to: "DE",
    },
  ];

  function setScene(scene) {
    sent.classList.remove("show");
    bubble.classList.remove("show");
    bubble.textContent = scene.incoming;
    void bubble.offsetWidth;
    bubble.classList.add("show");
    composed.textContent = "";
    sendButton.classList.remove("on");
    chipFrom.textContent = scene.from;
    chipTo.textContent = scene.to;
    toneSet = false;
    setShift(true);
    show("idle");
  }

  // With reduced motion there is no loop: each mode gets one still frame,
  // the moment that tells it apart from the other two.
  function still() {
    var scene = scenes[0];
    setScene(scene);
    bubble.classList.remove("show");
    setShift(false);
    sendButton.classList.add("on");
    if (mode === "manual") {
      composed.textContent = scene.typed;
    } else if (mode === "preview") {
      composed.textContent = scene.typed;
      show("preview", scene.translated);
    } else {
      composed.textContent = scene.translated;
      show("replaced");
    }
  }

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Every pause in a scene belongs to one run of the loop. Picking a mode
  // starts a new run, and the old one stops at its next pause instead of
  // carrying on underneath it.
  var STOP = {};
  var run = 0;
  function wait(ms) {
    var mine = run;
    return new Promise(function (resolve, reject) {
      setTimeout(function () { mine === run ? resolve() : reject(STOP); }, ms);
    });
  }

  async function tap(node) {
    if (!node) return;
    node.classList.add("tap");
    try {
      await wait(170);
    } finally {
      node.classList.remove("tap");
    }
    await wait(60);
  }

  async function type(text) {
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var key = letters[ch.toLowerCase()];
      if (key) {
        press(key, ch);
        if (shift) setShift(false);
      } else if (ch === " ") {
        press(fnKeys.space);
      }
      // Punctuation lives on the 123 layer; the demo types it without
      // flipping layers, which would be a blur at this speed anyway.
      composed.textContent += ch;
      sendButton.classList.add("on");
      // Auto-capitalization, as the keyboard does it: shift comes back on
      // after the end of a sentence.
      if (ch === " " && /[.!?]\s$/.test(composed.textContent)) setShift(true);
      await wait(52 + Math.random() * 58);
    }
  }

  async function play(scene) {
    setScene(scene);
    await wait(1100);

    if (scene.casual) {
      await tap(toneControl());
      toneSet = true;
      show("idle");
      await wait(700);
    }

    await type(scene.typed);

    if (mode === "manual") {
      // Nothing runs on the pause; the translation waits for the button,
      // and lands straight in the field once asked for.
      await wait(700);
      await tap(slot1.firstChild);
      show("translating");
      await wait(850);
    } else {
      await wait(1100);
      show("translating");
      await wait(850);
      if (mode === "preview") {
        show("preview", scene.translated);
        await wait(1450);
        await tap(slot1.firstChild);
      }
    }
    composed.textContent = scene.translated;
    show("replaced");
    await wait(1100);

    if (scene.back) {
      await tap(slot2.firstChild);
      show("checking");
      await wait(900);
      show("back", scene.back, scene.same);
      await wait(2600);
    }

    await tap(sendButton);
    sent.textContent = scene.translated;
    sent.classList.add("show");
    composed.textContent = "";
    sendButton.classList.remove("on");
    setShift(true);
    show("idle");
    await wait(2300);
  }

  var sceneIndex = 0;
  async function loop() {
    try {
      for (;;) {
        await play(scenes[sceneIndex % scenes.length]);
        sceneIndex++;
      }
    } catch (error) {
      if (error !== STOP) throw error;
    }
  }

  var started = false;
  modeGroup.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-mode]");
    if (!button || button.getAttribute("data-mode") === mode) return;
    mode = button.getAttribute("data-mode");
    renderModes();
    if (reducedMotion) {
      still();
    } else if (started) {
      // Replay the current conversation from the top in the new mode.
      run++;
      loop();
    } else {
      show("idle");
    }
  });

  if (reducedMotion) {
    still();
    document.getElementById("caret").remove();
    return;
  }

  // Start the loop only when the demo scrolls into view.
  var demoIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting && !started) {
        started = true;
        loop();
        demoIO.disconnect();
      }
    });
  }, { threshold: 0.35 });
  demoIO.observe(device);
})();
