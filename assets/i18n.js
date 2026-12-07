/* Control My Mac — language switcher + first-visit redirect (client-side, no deps).
   English lives at the root (/, /pro, /support, ...). Each language lives under a
   prefix (/de/, /fr/, ...). The visitor's choice is remembered in localStorage +
   cookie; first-time visitors are sent to the version matching their browser
   language. Choosing a language (incl. English) sticks and stops auto-redirects. */
(function () {
  "use strict";

  // `short` is what the switcher button shows when the code is not a two-letter one.
  // Same order as scripts/sync-locales.py: English first, then the rest A-Z by their own name.
  var LOCALES = [
    { code: "en", name: "English", hreflang: "en" },
    { code: "cs", name: "Čeština", hreflang: "cs" },
    { code: "da", name: "Dansk", hreflang: "da" },
    { code: "de", name: "Deutsch", hreflang: "de" },
    { code: "es", name: "Español", hreflang: "es" },
    { code: "fr", name: "Français", hreflang: "fr" },
    { code: "it", name: "Italiano", hreflang: "it" },
    { code: "hu", name: "Magyar", hreflang: "hu" },
    { code: "nl", name: "Nederlands", hreflang: "nl" },
    { code: "no", name: "Norsk", hreflang: "nb" },
    { code: "pl", name: "Polski", hreflang: "pl" },
    { code: "pt", name: "Português", hreflang: "pt-BR" },
    { code: "ro", name: "Română", hreflang: "ro" },
    { code: "sk", name: "Slovenčina", hreflang: "sk" },
    { code: "sl", name: "Slovenščina", hreflang: "sl" },
    { code: "fi", name: "Suomi", hreflang: "fi" },
    { code: "sv", name: "Svenska", hreflang: "sv" },
    { code: "tr", name: "Türkçe", hreflang: "tr" },
    { code: "el", name: "Ελληνικά", hreflang: "el" },
    { code: "ru", name: "Русский", hreflang: "ru" },
    { code: "uk", name: "Українська", hreflang: "uk" },
    { code: "ja", name: "日本語", hreflang: "ja" },
    { code: "ko", name: "한국어", hreflang: "ko" },
    { code: "zh", name: "简体中文", hreflang: "zh-Hans" },
    { code: "zh-hant", name: "繁體中文", hreflang: "zh-Hant", short: "繁體" }
  ];
  var CODES = LOCALES.map(function (l) { return l.code; });
  var KEY = "cmm_lang";
  // Languages added after launch. A visitor whose browser asks for one of them, but who was
  // sent to another language before it existed, is moved over once (see below).
  // (The key below changes with every round, so only the newest round is listed: zh-hant, uk and sl
  // were round one.)
  var ADDED = ["cs", "sk", "sv", "no", "da", "fi", "hu", "ro", "el"];
  var MOVED_KEY = "cmm_lang_moved2";

  function getStored() {
    try { var v = localStorage.getItem(KEY); if (v) return v; } catch (e) {}
    var m = document.cookie.match(/(?:^|;\s*)cmm_lang=([a-z]{2}(?:-[a-z]{4})?)/);
    return m ? m[1] : null;
  }
  function setStored(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    document.cookie = KEY + "=" + v + "; path=/; max-age=31536000; samesite=lax";
  }

  // Current locale + the path with any locale prefix stripped ("bare" English path).
  var parts = location.pathname.split("/");
  var current = "en";
  if (CODES.indexOf(parts[1]) > -1 && parts[1] !== "en") { current = parts[1]; parts.splice(1, 1); }
  var bare = parts.join("/");
  if (bare === "") bare = "/";

  function match(tag) {
    tag = (tag || "").toLowerCase();
    var primary = tag.split("-")[0];
    // Chinese: Traditional for the Hant script and for Taiwan, Hong Kong and Macau.
    if (primary === "zh") return /-hans\b/.test(tag) ? "zh" : /-(hant|tw|hk|mo)\b/.test(tag) ? "zh-hant" : "zh";
    // Norwegian: Bokmål, Nynorsk and the plain "no" tag all go to /no.
    if (primary === "nb" || primary === "nn") primary = "no";
    return CODES.indexOf(primary) > -1 ? primary : null;
  }
  function detect() {
    var langs = navigator.languages || [navigator.language || "en"];
    for (var i = 0; i < langs.length; i++) { var m = match(langs[i]); if (m) return m; }
    return "en";
  }
  function go(code) {
    var target = code === "en" ? bare : "/" + code + (bare === "/" ? "" : bare);
    location.replace(target + location.search + location.hash);
  }

  // First-visit / remembered redirect — only ever triggered from an English (unprefixed) URL,
  // so a visitor deliberately on /de/… is never bounced away.
  var stored = getStored();
  // A link that names English (?lang=en, e.g. "Send it to your Mac" from an English page) is shown in English.
  var askedEn = /[?&]lang=en(&|$)/.test(location.search);
  if (current === "en" && askedEn) {
    if (!stored) setStored("en");
  } else if (current === "en") {
    // One-time move to a language that did not exist when the stored one was picked for them.
    var moved = true;
    try { moved = !!localStorage.getItem(MOVED_KEY); localStorage.setItem(MOVED_KEY, "1"); } catch (e) {}
    if (stored && !moved) {
      var first = detect();
      if (ADDED.indexOf(first) > -1 && first !== stored) { stored = first; setStored(first); }
    }
    if (stored && stored !== "en" && CODES.indexOf(stored) > -1) { go(stored); return; }
    if (!stored) {
      var want = detect();
      if (want !== "en") { setStored(want); go(want); return; }
    }
  } else {
    // Landing on a localized page records it only when nothing was chosen yet: one visit to /ja/ (a shared link,
    // a page check) must not turn every later English link Japanese. The switcher still changes it.
    if (!stored) setStored(current);
  }

  // Build the switcher UI (progressive enhancement; hidden until JS populates it).
  function build() {
    var host = document.querySelector("[data-i18n-switch]");
    if (!host) return;
    var cur = LOCALES.filter(function (l) { return l.code === current; })[0] || LOCALES.filter(function (l) { return l.code === "en"; })[0];
    host.hidden = false;
    host.innerHTML = "";

    var btn = document.createElement("button");
    btn.className = "lang-btn";
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Choose language");
    btn.innerHTML = '<span aria-hidden="true">🌐</span> <span class="lang-cur">' + (cur.short || cur.code.toUpperCase()) + "</span>";

    var menu = document.createElement("ul");
    menu.className = "lang-menu";
    menu.setAttribute("role", "listbox");
    menu.hidden = true;

    LOCALES.forEach(function (l) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.lang = l.hreflang;
      a.textContent = l.name;
      a.href = l.code === "en" ? bare : "/" + l.code + (bare === "/" ? "" : bare);
      if (l.code === current) { a.setAttribute("aria-current", "true"); li.className = "is-active"; }
      a.addEventListener("click", function () { setStored(l.code); });
      li.appendChild(a);
      menu.appendChild(li);
    });

    function close() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.hidden;
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", function (e) { if (!host.contains(e.target)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

    host.appendChild(btn);
    host.appendChild(menu);
  }

  if (document.readyState !== "loading") build();
  else document.addEventListener("DOMContentLoaded", build);
})();
