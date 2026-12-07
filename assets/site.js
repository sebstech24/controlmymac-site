/* Control My Mac — tiny shared script.
   Remembers which audience page the visitor chose (localStorage only,
   this device only). Never force-redirects. */
(function () {
  "use strict";
  window.va = window.va || function () {
    (window.vaq = window.vaq || []).push(arguments);
  };
  var analyticsScript = document.createElement("script");
  analyticsScript.defer = true;
  analyticsScript.src = "/_vercel/insights/script.js";
  document.head.appendChild(analyticsScript);

  // Visitor statistics: PostHog EU, cookieless (assets/stats.js; privacy page "Website hosting and statistics").
  // Empty key = off. Never put a key here before the privacy pages that name PostHog are live.
  var POSTHOG_KEY = "phc_AXryUm8UkeEBD7T6G4xRX7NwRUkzBsTK3aVrK9JQPD9m";
  if (POSTHOG_KEY) {
    var statsScript = document.createElement("script");
    statsScript.defer = true;
    statsScript.src = "/assets/stats.js";
    statsScript.setAttribute("data-key", POSTHOG_KEY);
    document.head.appendChild(statsScript);
  }

  var KEY = "cmm-audience";
  // The link sent to the Mac opens in the language of the page it was sent from. English carries ?lang=en so a
  // Mac that remembers another language (assets/i18n.js) still shows English.
  var langSeg = location.pathname.split("/")[1];
  var DOWNLOAD_PAGE_URL = "https://www.controlmymac.com" +
    (/^[a-z]{2}(-hant)?$/.test(langSeg) && langSeg !== "en" ? "/" + langSeg + "/download" : "/download?lang=en");
  var PAGES = {
    "one-hand": { href: "/one-hand", label: "One-finger control" },
    "couch":    { href: "/couch",    label: "Couch mode" },
    "present":  { href: "/present",  label: "Presenting" },
    "pro":      { href: "/pro",      label: "Power-user deck" }
  };

  function get() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function set(v) {
    try {
      if (v === null) { localStorage.removeItem(KEY); }
      else { localStorage.setItem(KEY, v); }
    } catch (e) { /* private mode — fine, just don't remember */ }
  }

  // Visiting a variant page records the choice.
  var audience = document.body.getAttribute("data-audience");
  if (audience && PAGES[audience]) { set(audience); }

  // "Just show me everything" forgets the choice.
  var clears = document.querySelectorAll("[data-clear-audience]");
  for (var i = 0; i < clears.length; i++) {
    clears[i].addEventListener("click", function () { set(null); });
  }

  // Feature demos: hover/focus plays them via CSS; a tap (or Enter/Space)
  // toggles playback so touch-only and keyboard users get the same demos.
  var demoCards = document.querySelectorAll("[data-demo-card]");
  function toggleDemo() {
    var playing = this.classList.toggle("is-playing");
    this.setAttribute("aria-pressed", playing ? "true" : "false");
  }
  for (var d = 0; d < demoCards.length; d++) {
    demoCards[d].addEventListener("click", toggleDemo);
    demoCards[d].addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleDemo.call(this);
      }
    });
  }

  // Platform-aware download CTAs. Default markup is a plain .dmg link,
  // so no JS (or an unrecognised platform) keeps today's behavior.
  // On a non-Mac the primary becomes a hand-off to the visitor's Mac:
  // the share sheet where available (AirDrop / Messages / Mail), else
  // copy-link with a brief inline confirmation. Quiet "[data-dl-alt]"
  // links keep the raw .dmg reachable, and "[data-dl-note]" helper
  // text explains the two-device hand-off.
  var platform =
    (navigator.userAgentData && navigator.userAgentData.platform) ||
    navigator.platform || "";
  // On localhost, ?platform-preview=windows (or mac) shows the page the way that visitor gets it.
  var previewAs = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) &&
    /[?&]platform-preview=(\w+)/.exec(location.search);
  if (previewAs) { platform = previewAs[1]; }
  // Case-insensitive: Chromium reports "macOS", WebKit "MacIntel".
  // maxTouchPoints guard: iPads masquerade as "MacIntel".
  var isMac = platform.toLowerCase().indexOf("mac") === 0 &&
    navigator.maxTouchPoints <= 1;
  var canShare = typeof navigator.share === "function";
  var canCopy = !!(navigator.clipboard && navigator.clipboard.writeText);
  var dlCtas = document.querySelectorAll("[data-dl-cta]");
  // Hand-off copy in the page's language (pages set <html lang>).
  var DL_COPY = {
    en: ["Send it to your Mac", "Copy link for your Mac", "Link copied. Open it on your Mac", "You're on your iPhone. AirDrop or message this link to yourself, then open it on your Mac to download.", "Copy the link, then open it on your Mac to download the free app."],
    de: ["An deinen Mac senden", "Link für deinen Mac kopieren", "Link kopiert – öffne ihn auf deinem Mac", "Du bist auf deinem iPhone – schick dir diesen Link per AirDrop oder Nachricht und öffne ihn dann auf deinem Mac, um die App zu laden.", "Kopiere den Link und öffne ihn auf deinem Mac, um die kostenlose App zu laden."],
    fr: ["Envoyer à votre Mac", "Copier le lien pour votre Mac", "Lien copié. Ouvrez-le sur votre Mac", "Vous êtes sur votre iPhone. Envoyez-vous ce lien par AirDrop ou message, puis ouvrez-le sur votre Mac pour télécharger l’app.", "Copiez le lien, puis ouvrez-le sur votre Mac pour télécharger l’app gratuite."],
    it: ["Invialo al tuo Mac", "Copia il link per il tuo Mac", "Link copiato. Aprilo sul tuo Mac", "Sei su iPhone. Inviati questo link con AirDrop o in un messaggio, poi aprilo sul Mac per scaricare l’app.", "Copia il link, poi aprilo sul Mac per scaricare l’app gratuita."],
    es: ["Envíalo a tu Mac", "Copiar enlace para tu Mac", "Enlace copiado: ábrelo en tu Mac", "Estás en tu iPhone: envíate este enlace por AirDrop o mensaje y ábrelo en tu Mac para descargar la app.", "Copia el enlace y ábrelo en tu Mac para descargar la app gratuita."],
    pt: ["Envie para seu Mac", "Copiar link para seu Mac", "Link copiado. Abra no seu Mac", "Você está no iPhone. Envie este link para você por AirDrop ou mensagem e abra no seu Mac para baixar o app.", "Copie o link e abra no seu Mac para baixar o app gratuito."],
    nl: ["Stuur naar je Mac", "Kopieer link voor je Mac", "Link gekopieerd. Open hem op je Mac", "Je zit op je iPhone. Stuur jezelf deze link via AirDrop of een bericht en open hem op je Mac om te downloaden.", "Kopieer de link en open hem op je Mac om de gratis app te downloaden."],
    ja: ["Macに送る", "Mac用のリンクをコピー", "リンクをコピーしました。Macで開いてください", "iPhoneで表示しています。AirDropやメッセージでこのリンクを自分に送り、Macで開いてダウンロードしてください。", "リンクをコピーしてMacで開くと、無料アプリをダウンロードできます。"],
    zh: ["发送到你的 Mac", "复制 Mac 下载链接", "链接已复制，请在 Mac 上打开", "你正在使用 iPhone。通过隔空投送或信息把此链接发给自己，然后在 Mac 上打开以下载。", "复制链接，然后在 Mac 上打开以下载免费 App。"],
    ko: ["Mac으로 보내기", "Mac용 링크 복사", "링크가 복사되었습니다. Mac에서 여세요", "지금 iPhone에서 보고 있습니다. AirDrop이나 메시지로 이 링크를 자신에게 보낸 다음 Mac에서 열어 다운로드하세요.", "링크를 복사한 다음 Mac에서 열어 무료 앱을 다운로드하세요."],
    ru: ["Отправить на Mac", "Скопировать ссылку для Mac", "Ссылка скопирована. Откройте её на Mac", "Вы на iPhone. Отправьте себе эту ссылку через AirDrop или сообщение, затем откройте её на Mac, чтобы скачать приложение.", "Скопируйте ссылку и откройте её на Mac, чтобы скачать бесплатное приложение."],
    pl: ["Wyślij na Maca", "Kopiuj link dla Maca", "Link skopiowany. Otwórz go na Macu", "Jesteś na iPhonie. Wyślij sobie ten link przez AirDrop lub wiadomość, a potem otwórz go na Macu, aby pobrać aplikację.", "Skopiuj link, a potem otwórz go na Macu, aby pobrać darmową aplikację."],
    tr: ["Mac’ine gönder", "Mac’in için bağlantıyı kopyala", "Bağlantı kopyalandı. Mac’inde aç", "iPhone’dasın. Bu bağlantıyı AirDrop veya mesajla kendine gönder, sonra indirmek için Mac’inde aç.", "Bağlantıyı kopyala, sonra ücretsiz uygulamayı indirmek için Mac’inde aç."],
    "zh-hant": ["傳送到你的 Mac", "拷貝 Mac 下載連結", "已拷貝連結，請在 Mac 上打開", "你正在使用 iPhone：用 AirDrop 或訊息把這個連結傳給自己，然後在 Mac 上打開即可下載。", "拷貝連結，然後在 Mac 上打開，即可下載免費 App。"],
    uk: ["Надіслати на Mac", "Скопіювати посилання для Mac", "Посилання скопійовано. Відкрийте його на Mac", "Ви на iPhone. Надішліть собі це посилання через AirDrop або в повідомленні, а потім відкрийте його на Mac, щоб завантажити програму.", "Скопіюйте посилання, а потім відкрийте його на Mac, щоб завантажити безкоштовну програму."],
    sl: ["Pošljite na svoj Mac", "Kopirajte povezavo za svoj Mac", "Povezava je kopirana – odprite jo na Macu", "Ste na iPhonu – pošljite si to povezavo s funkcijo AirDrop ali v sporočilu in jo nato odprite na Macu, da prenesete aplikacijo.", "Kopirajte povezavo in jo nato odprite na Macu, da prenesete brezplačno aplikacijo."],
    cs: ["Poslat na Mac", "Zkopírovat odkaz pro Mac", "Odkaz zkopírován – otevřete ho na Macu", "Jste na iPhonu – pošlete si tento odkaz přes AirDrop nebo zprávou a pak ho otevřete na Macu, kde si aplikaci stáhnete.", "Zkopírujte odkaz a otevřete ho na Macu, kde si bezplatnou aplikaci stáhnete."],
    sk: ["Poslať do Macu", "Kopírovať odkaz pre Mac", "Odkaz je skopírovaný – otvorte ho na Macu", "Ste na iPhone – pošlite si tento odkaz cez AirDrop alebo správou a potom ho otvorte na Macu, kde si aplikáciu stiahnete.", "Skopírujte odkaz a potom ho otvorte na Macu, kde si bezplatnú aplikáciu stiahnete."],
    sv: ["Skicka den till din Mac", "Kopiera länken till din Mac", "Länken kopierades – öppna den på din Mac", "Du använder din iPhone. Skicka länken till dig själv med AirDrop eller ett meddelande och öppna den sedan på din Mac för att hämta appen.", "Kopiera länken och öppna den sedan på din Mac för att hämta den kostnadsfria appen."],
    no: ["Send den til Macen din", "Kopier lenken til Macen din", "Lenken er kopiert – åpne den på Macen din", "Du er på iPhone-en din – send lenken til deg selv med AirDrop eller melding, og åpne den på Macen din for å laste ned.", "Kopier lenken, og åpne den på Macen din for å laste ned den gratis appen."],
    da: ["Send det til din Mac", "Kopiér link til din Mac", "Link kopieret. Åbn det på din Mac", "Du er på din iPhone. Send dig selv linket med AirDrop eller en besked, og åbn det derefter på din Mac for at hente appen.", "Kopiér linket, og åbn det derefter på din Mac for at hente den gratis app."],
    fi: ["Lähetä se Macillesi", "Kopioi linkki Macillesi", "Linkki kopioitu – avaa se Macillasi", "Olet iPhonellasi – lähetä tämä linkki itsellesi AirDropilla tai viestinä ja avaa se sitten Macillasi ladataksesi sovelluksen.", "Kopioi linkki ja avaa se Macillasi ladataksesi ilmaisen sovelluksen."],
    hu: ["Küldje át a Macre", "Hivatkozás másolása a Machez", "A hivatkozás kimásolva – nyissa meg a Macen", "iPhone-on van – küldje el magának ezt a hivatkozást AirDroppal vagy üzenetben, majd nyissa meg a Macen a letöltéshez.", "Másolja ki a hivatkozást, majd nyissa meg a Macen az ingyenes app letöltéséhez."],
    ro: ["Trimiteți-l pe Mac", "Copiați linkul pentru Mac", "Link copiat – deschideți-l pe Mac", "Sunteți pe iPhone – trimiteți-vă linkul prin AirDrop sau printr-un mesaj, apoi deschideți-l pe Mac pentru a descărca.", "Copiați linkul, apoi deschideți-l pe Mac pentru a descărca aplicația gratuită."],
    el: ["Αποστολή στο Mac", "Αντιγραφή συνδέσμου για το Mac σας", "Ο σύνδεσμος αντιγράφηκε. Ανοίξτε τον στο Mac σας", "Βρίσκεστε στο iPhone σας. Στείλτε αυτόν τον σύνδεσμο στον εαυτό σας με AirDrop ή μήνυμα και ανοίξτε τον στο Mac σας για λήψη.", "Αντιγράψτε τον σύνδεσμο και ανοίξτε τον στο Mac σας για να κατεβάσετε τη δωρεάν εφαρμογή."]
  };
  // <html lang> is "pl", "pt-BR", "zh-Hans", "zh-Hant", ...: try the full tag, then its language part.
  var pageLang = (document.documentElement.lang || "en").toLowerCase();
  var dlCopy = DL_COPY[pageLang] || DL_COPY[pageLang === "nb" ? "no" : pageLang.split("-")[0]] || DL_COPY.en;

  function handoffClick(e) {
    e.preventDefault();
    var el = this;
    if (canShare) {
      navigator.share({
        title: "Control My Mac",
        url: DOWNLOAD_PAGE_URL
      }).catch(function () { /* visitor closed the sheet — fine */ });
    } else {
      navigator.clipboard.writeText(DOWNLOAD_PAGE_URL).then(function () {
        if (el.getAttribute("data-dl-copied")) { return; }
        el.setAttribute("data-dl-copied", "1");
        var label = el.innerHTML; // the stage's buttons carry an icon
        el.textContent = dlCopy[2];
        setTimeout(function () {
          el.innerHTML = label;
          el.removeAttribute("data-dl-copied");
        }, 2000);
      });
    }
  }

  // The visitor's device. iPadOS reports itself as a Mac, so a touch Mac counts as iOS.
  var ua = navigator.userAgent || "";
  var plat = platform.toLowerCase();
  var device = previewAs ? plat
    : /iPhone|iPad|iPod/.test(ua) || (plat.indexOf("mac") === 0 && navigator.maxTouchPoints > 1) ? "ios"
    : /Android/.test(ua) ? "android"
    : isMac ? "mac"
    : plat.indexOf("win") === 0 ? "windows"
    : /Mobi|Tablet/.test(ua) ? "phone" : "computer";
  // This device's own app in the download stage: the Windows download, or the Google Play badge.
  var pick = device === "windows" ? document.querySelector('.dl [data-dev="windows"] [data-dl-file]')
    : device === "android" ? document.querySelector('.dl [data-dev="android"] .store-badge') : null;

  if (device === "android" || device === "windows") {
    // Android and Windows have their own app: no "send it to your Mac". Where the page has that device's
    // store link (the download area), the Mac buttons outside the area become it, in the page's own words;
    // elsewhere the plain Mac download link stays as written.
    var own = pick;
    var ownLabel = own && ((own.textContent || "").trim() || own.getAttribute("aria-label"));
    for (var o = 0; own && ownLabel && o < dlCtas.length; o++) {
      if (dlCtas[o].closest(".get, .dl")) { continue; } // the download area already shows every app
      dlCtas[o].href = own.href;
      if (!dlCtas[o].hasAttribute("data-dl-label")) { dlCtas[o].textContent = ownLabel; } // the nav pill keeps "Download"
      var macNote = dlCtas[o].closest(".cta") && dlCtas[o].closest(".cta").nextElementSibling;
      if (macNote && macNote.hasAttribute("data-dl-note")) { macNote.hidden = true; } // "macOS 14+ ..." is not theirs
    }
  } else if (!isMac && (canShare || canCopy)) {
    var mainLabel = canShare ? dlCopy[0] : dlCopy[1];
    for (var k = 0; k < dlCtas.length; k++) {
      // The download stage's send buttons keep their own words and icon.
      if (!dlCtas[k].closest(".dl")) { dlCtas[k].textContent = dlCtas[k].getAttribute("data-dl-label") || mainLabel; }
      dlCtas[k].setAttribute("aria-live", "polite"); // announces "Link copied…"
      dlCtas[k].addEventListener("click", handoffClick);
    }
    var dlAlts = document.querySelectorAll("[data-dl-alt]");
    for (var a = 0; a < dlAlts.length; a++) { dlAlts[a].hidden = false; }
    var dlNotes = document.querySelectorAll("[data-dl-note]");
    // Only an iPhone or iPad is told "You're on your iPhone — AirDrop ...".
    var noteText = canShare && device === "ios"
      ? dlCopy[3]
      : dlCopy[4];
    for (var n = 0; n < dlNotes.length; n++) { dlNotes[n].textContent = noteText; }
  }

  // Phones and tablets (scripts/store-buttons.py, the "get" area): the main button follows the visitor's
  // device. The Mac download is the default (and the only one without JS); "[data-main=ios|android|windows]"
  // replaces it on that device.
  var mainPick = device !== "mac" && document.querySelector('[data-main="' + device + '"]');
  var mains = document.querySelectorAll("[data-main]");
  for (var mi = 0; mainPick && mi < mains.length; mi++) {
    var mainBox = mains[mi];
    if (mainBox === mainPick) { mainBox.hidden = false; }
    else if (mainBox.getAttribute("data-main") === "mac") {
      // Keep this box: assets/offer.js puts the gift link in it, under the Mac button. Hide only the button and its note.
      var macParts = mainBox.querySelectorAll(".cta, [data-dl-note]");
      for (var mp = 0; mp < macParts.length; mp++) { macParts[mp].style.display = "none"; }
      mainBox.parentNode.insertBefore(mainPick, mainBox);
    } else { mainBox.hidden = true; }
  }

  // Download stage for computers (look 3, scripts/store-buttons.py): every block shows the steps for this device. Without JS
  // it is the Mac view. A click on Download starts the file and turns the block into "what's next".
  var dlDev = device === "ios" || device === "windows" ? device : device === "android" || device === "phone" ? "android" : "mac";
  function dlShow(root, view) {
    var hand = dlDev === "ios" || dlDev === "android";
    if (root.classList) {
      root.classList.toggle("dl-handheld", hand);
      root.classList.toggle("dl-after", view === "download");
    }
    var parts = root.querySelectorAll("[data-dev],[data-view],[data-dl-dev]");
    for (var di = 0; di < parts.length; di++) {
      var d = parts[di].getAttribute("data-dev") || parts[di].getAttribute("data-dl-dev");
      var v = parts[di].getAttribute("data-view");
      if (root === document && parts[di].closest(".dl")) { continue; } // the blocks do their own
      parts[di].hidden = !!((d && d.split(" ").indexOf(dlDev) < 0) || (v && v !== view));
    }
  }
  if (device === "android" && (canShare || canCopy)) {
    for (var ac = 0; ac < dlCtas.length; ac++) {
      if (dlCtas[ac].closest(".dl")) { dlCtas[ac].addEventListener("click", handoffClick); }
    }
  }
  dlShow(document, "home");
  var stages = document.querySelectorAll(".dl");
  for (var si = 0; si < stages.length; si++) {
    (function (stage) {
      dlShow(stage, "home");
      stage.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest("[data-dl-file]")) {
          setTimeout(function () { dlShow(stage, "download"); }, 0); // the link itself starts the download
        }
      });
    })(stages[si]);
  }

  // On the selector page, offer a quiet way back to the stored choice.
  var resume = document.querySelector("[data-resume]");
  if (resume) {
    var stored = get();
    var page = stored && PAGES[stored];
    if (page) {
      var link = resume.querySelector("a");
      if (link) {
        // Use this page's own (translated, locale-prefixed) choice card.
        var choices = document.querySelectorAll("a.choice");
        var card = null;
        for (var c = 0; c < choices.length; c++) {
          var h = choices[c].getAttribute("href") || "";
          if (h.replace(/^\/[a-z]{2}(?:-[a-z]{4})?(?=\/)/, "") === page.href) { card = choices[c]; }
        }
        var go = card && card.querySelector(".go");
        link.href = card ? card.getAttribute("href") : page.href;
        link.textContent = go ? go.textContent.replace(/\s*[→›]\s*$/, "") : page.label;
        resume.classList.add("show");
      }
    }
  }

  // ------------------------------------------------------------
  // Donate seam. Buttons ship hidden with data-donate-url set to a
  // placeholder; once the attribute holds a real URL they appear.
  // Same pattern as the other unset-URL seams: no dead links, ever.
  // ------------------------------------------------------------
  var donateEls = document.querySelectorAll("[data-donate-url]");
  for (var dn = 0; dn < donateEls.length; dn++) {
    var donateUrl = donateEls[dn].getAttribute("data-donate-url") || "";
    if (/^https?:\/\//.test(donateUrl)) {
      donateEls[dn].setAttribute("href", donateUrl);
      donateEls[dn].setAttribute("target", "_blank");
      donateEls[dn].setAttribute("rel", "noopener");
      donateEls[dn].hidden = false;
    }
  }

  // ------------------------------------------------------------
  // Newsletter opt-in. Everything stays hidden unless GET
  // /api/subscribe says the provider env vars are configured —
  // no dead forms on an unconfigured deploy or local preview.
  // The download itself is never blocked or intercepted: clicking
  // a CTA downloads exactly as before, and a small card simply
  // appears nearby afterwards.
  // ------------------------------------------------------------
  var SUB_KEY = "cmm-subscribed";
  var CONSENT_TEXT = "Occasional emails about updates, deals, and new apps " +
    "from the same developer. No spam, unsubscribe anytime.";

  function hasSubscribed() {
    try { return localStorage.getItem(SUB_KEY) === "1"; } catch (e) { return false; }
  }
  function rememberSubscribed() {
    try { localStorage.setItem(SUB_KEY, "1"); } catch (e) { /* fine */ }
  }
  function looksLikeEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  // Builds one self-contained signup unit ("card" near a CTA, or the
  // quieter footer "row"). All wiring is local to the element.
  function createSignup(kind) {
    var box = document.createElement("div");
    box.className = "signup " + (kind === "card" ? "signup-card" : "signup-row");

    var title = document.createElement("p");
    title.className = "signup-title";
    if (kind === "card") {
      // On a non-Mac the CTA is a hand-off (share/copy), not a download.
      title.textContent = isMac
        ? "While it downloads, want updates?"
        : "While you're here, want updates?";
    } else {
      title.textContent = "Want occasional updates?";
    }
    box.appendChild(title);

    if (kind === "card") {
      var close = document.createElement("button");
      close.type = "button";
      close.className = "signup-close";
      close.setAttribute("aria-label", "Dismiss");
      close.innerHTML = "&times;";
      close.addEventListener("click", function () {
        if (box.parentNode) { box.parentNode.removeChild(box); }
      });
      box.appendChild(close);
    }

    var form = document.createElement("form");
    form.className = "signup-form";
    form.setAttribute("novalidate", "");

    var inputId = "nl-" + Math.random().toString(36).slice(2, 8);
    var label = document.createElement("label");
    label.className = "visually-hidden";
    label.setAttribute("for", inputId);
    label.textContent = "Email address";

    var input = document.createElement("input");
    input.type = "email";
    input.id = inputId;
    input.name = "email";
    input.required = true;
    input.autocomplete = "email";
    input.placeholder = "you@example.com";
    input.className = "signup-input";

    // Honeypot — visually removed, skipped by keyboard and screen
    // readers; only bots fill it. The API silently drops those.
    var pot = document.createElement("input");
    pot.type = "text";
    pot.name = "website";
    pot.tabIndex = -1;
    pot.autocomplete = "off";
    pot.setAttribute("aria-hidden", "true");
    pot.className = "signup-pot";

    var btn = document.createElement("button");
    btn.type = "submit";
    btn.className = "btn btn-primary signup-btn";
    btn.textContent = "Notify me";

    form.appendChild(label);
    form.appendChild(input);
    form.appendChild(pot);
    form.appendChild(btn);
    box.appendChild(form);

    var consent = document.createElement("p");
    consent.className = "signup-consent";
    consent.textContent = CONSENT_TEXT;
    box.appendChild(consent);

    var msg = document.createElement("p");
    msg.className = "signup-msg";
    msg.setAttribute("role", "status");
    msg.hidden = true;
    box.appendChild(msg);

    function showError(text) {
      msg.textContent = text;
      msg.classList.add("is-error");
      msg.hidden = false;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!looksLikeEmail(email)) {
        showError("Please enter a valid email address.");
        return;
      }
      btn.disabled = true;
      btn.textContent = "Adding…";
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, website: pot.value })
      }).then(function (r) {
        return r.json();
      }).then(function (data) {
        if (data && data.ok) {
          form.hidden = true;
          consent.hidden = true;
          msg.hidden = true;
          title.textContent = "You're on the list. Thanks!";
          rememberSubscribed();
        } else {
          showError((data && data.error) ||
            "Something went wrong. Please try again later.");
          btn.disabled = false;
          btn.textContent = "Notify me";
        }
      }).catch(function () {
        showError("Couldn't reach the signup service. Please try again later.");
        btn.disabled = false;
        btn.textContent = "Notify me";
      });
    });

    return box;
  }

  // Shows the post-download card near the clicked CTA. Never blocks
  // the click itself (no preventDefault here), shows at most one card.
  function showSignupCard(cta) {
    if (hasSubscribed()) { return; }
    if (document.querySelector(".signup-card")) { return; }
    var card = createSignup("card");
    var anchor;
    if (cta.closest && cta.closest(".nav")) {
      // Nav pill can't host a card; drop it just below the header.
      anchor = document.querySelector(".site-header") || cta;
    } else {
      anchor = (cta.closest && cta.closest(".cta")) || cta;
    }
    if (anchor.insertAdjacentElement) {
      anchor.insertAdjacentElement("afterend", card);
    }
  }

  // Footer row: fill the static slot when a page has one, otherwise
  // append to the footer — every page gets it from this one file.
  function enableSignupUI() {
    if (hasSubscribed()) { return; }
    var slot = document.querySelector("[data-signup-row]");
    if (slot) {
      slot.appendChild(createSignup("row"));
      slot.hidden = false;
    } else {
      var footWrap = document.querySelector(".site-footer .wrap");
      if (footWrap) { footWrap.appendChild(createSignup("row")); }
    }
    for (var c = 0; c < dlCtas.length; c++) {
      dlCtas[c].addEventListener("click", function () {
        showSignupCard(this);
      });
    }
  }

  /* Newsletter signup intentionally disabled for now (hidden everywhere). */
})();

/* Homepage video: the YouTube player loads only after a press on the cover. */
(function () {
  var boxes = document.querySelectorAll(".hero-video[data-yt], .dl-display[data-yt]");
  for (var i = 0; i < boxes.length; i++) {
    (function (box) {
      var btn = box.querySelector(".hv-play, .dl-play");
      if (!btn) { return; }
      btn.addEventListener("click", function () {
        var lang = (document.documentElement.lang || "en").toLowerCase();
        var hl = lang.indexOf("zh-hant") === 0 ? "zh-TW" : (lang.indexOf("zh") === 0 ? "zh-CN" : lang);
        var frame = document.createElement("iframe");
        frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(box.getAttribute("data-yt")) +
          "?autoplay=1&rel=0&playsinline=1&hl=" + encodeURIComponent(hl);
        frame.title = btn.getAttribute("aria-label") || "Control My Mac";
        frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.setAttribute("data-view", "home"); // the download stage swaps it for the pairing screen
        btn.replaceWith(frame);
      });
    })(boxes[i]);
  }

  // Feature rail: a side-scrolling row of slides. Native scroll + snap does the
  // moving; this only wires the buttons, marks the slide in view (its animation
  // plays, the others rest) and lets a mouse drag the row.
  var rails = document.querySelectorAll("[data-rail]");
  for (var r = 0; r < rails.length; r++) {
    (function (rail) {
      var track = rail.querySelector(".rail-track");
      var slides = rail.querySelectorAll(".slide");
      var dots = rail.querySelectorAll("[data-rail-to]");
      var prev = rail.querySelector("[data-rail-prev]");
      var next = rail.querySelector("[data-rail-next]");
      if (!track || !slides.length || !("IntersectionObserver" in window)) { return; }
      var active = 0;
      var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      rail.classList.add("rail-js");

      function mark(index) {
        active = index;
        for (var s = 0; s < slides.length; s++) {
          slides[s].classList.toggle("is-active", s === index);
          if (dots[s]) { dots[s].setAttribute("aria-current", s === index ? "true" : "false"); }
        }
        if (prev) { prev.disabled = index === 0; }
        if (next) { next.disabled = index === slides.length - 1; }
      }
      function go(index) {
        index = Math.max(0, Math.min(slides.length - 1, index));
        var slide = slides[index];
        track.scrollTo({
          left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
          behavior: calm ? "auto" : "smooth"
        });
      }
      mark(0);

      var seen = new IntersectionObserver(function (entries) {
        for (var e = 0; e < entries.length; e++) {
          if (entries[e].isIntersecting) {
            mark(Array.prototype.indexOf.call(slides, entries[e].target));
          }
        }
      }, { root: track, threshold: 0.6 });
      for (var s = 0; s < slides.length; s++) { seen.observe(slides[s]); }

      if (prev) { prev.addEventListener("click", function () { go(active - 1); }); }
      if (next) { next.addEventListener("click", function () { go(active + 1); }); }
      for (var d2 = 0; d2 < dots.length; d2++) {
        (function (index) {
          dots[index].addEventListener("click", function () { go(index); });
        })(d2);
      }
      track.addEventListener("keydown", function (e) {
        var back = getComputedStyle(track).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          go(active + (e.key === back ? -1 : 1));
        }
      });

      // Mouse drag (touch and trackpads already scroll natively).
      var dragX = null, dragLeft = 0, moved = false;
      track.addEventListener("pointerdown", function (e) {
        if (e.pointerType !== "mouse" || e.button !== 0) { return; }
        dragX = e.clientX; dragLeft = track.scrollLeft; moved = false;
      });
      window.addEventListener("pointermove", function (e) {
        if (dragX === null) { return; }
        var dx = e.clientX - dragX;
        if (!moved && Math.abs(dx) < 6) { return; }
        moved = true;
        track.classList.add("is-dragging");
        track.scrollLeft = dragLeft - dx;
      });
      window.addEventListener("pointerup", function (e) {
        if (dragX === null) { return; }
        var dx = e.clientX - dragX;
        dragX = null;
        if (!moved) { return; }
        track.classList.remove("is-dragging");
        go(active);
      });
      track.addEventListener("dragstart", function (e) { e.preventDefault(); });
    })(rails[r]);
  }
})();
