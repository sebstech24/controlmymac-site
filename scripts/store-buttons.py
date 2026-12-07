#!/usr/bin/env python3
"""Builds the download area on every homepage and every Mac download page, in all 25 languages:
  * one main button for the visitor's device (assets/site.js picks it): Mac = the .dmg download as before (also the
    choice without JavaScript), iPhone and iPad = App Store, Android = Google Play, Windows = Microsoft Store;
  * under it every app in two groups, "On your phone" (App Store, Google Play) and "On your computer" (Mac, Windows);
  * on computers only, a QR code (assets/qr-app.svg) that opens /app on the phone, which sends it to its own store.
The Mac download page gets the groups and the QR code under its own Mac button.

    python3 scripts/store-buttons.py            # rewrite the pages
    python3 scripts/store-buttons.py --check    # write nothing; exit 1 if a page is out of step with the settings

Everything it reads is in scripts/store-buttons.json:
  * live.windows and live.android: the one-line switch per store. false = a "Coming soon" pill that opens the
    waiting list, or nothing at all (until_a_link_exists: "soon" or "hidden");
  * links and tracking: the store links and each store's install tracking (App Store pt/ct, Google Play referrer
    UTM, Microsoft cid), added to every store link here;
  * app_name: what the Windows and Android apps are called;
  * copy: the words, per language. "Notify me" comes from scripts/waitlist-i18n.json, the same words as the form.

Official badge artwork only, never drawn here:
  * assets/badges/app-store/<folder>.svg     Apple's "Download on the App Store" badge (black)
  * assets/badges/google-play/<folder>.png   Google's "Get it on Google Play" badge (or .svg)
  * assets/badges/microsoft-store/<folder>.svg  Microsoft's "Get it from Microsoft" badge (dark), the same file
    get.microsoft.com serves; served from this site so visitors' browsers don't contact Microsoft. A language
    without its own file shows en.svg.
<folder> is the language folder name, "en" for English. Without Apple's file the page keeps the site's own App Store
button. Without Google's file that button refuses to go live.

--remote-badges is for a local look only (never commit its output): it points the badges at Apple's, Google's and
Microsoft's own servers.
"""
import json
import os
import re
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONF = json.load(open(os.path.join(ROOT, "scripts", "store-buttons.json"), encoding="utf-8"))
WAITLIST = json.load(open(os.path.join(ROOT, "scripts", "waitlist-i18n.json"), encoding="utf-8"))
LANGS = list(CONF["copy"])  # "en" first, then the language folders
REMOTE = "--remote-badges" in sys.argv

START = "<!-- get:start (built by scripts/store-buttons.py; change scripts/store-buttons.json, not this block) -->"
END = "<!-- get:end -->"
TM_START, TM_END = "<!-- tm:start -->", "<!-- tm:end -->"
WAITLIST_JS = '<script src="/assets/waitlist.js" defer></script>'
BADGE_H = 44  # px on screen; Apple asks for 40 or more, Google for the same size as the badge next to it

# Device icons in the site's line style (24 grid, 1.8 stroke, round ends). Plain device shapes on purpose: Apple's and
# Google's brand rules do not allow their logos, or drawings of their products, outside the official badges.
_SVG = ('<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>')
ICON = {
    "mac": _SVG % '<rect x="4" y="4.5" width="16" height="11" rx="2"/><path d="M2 19.5h20"/>',
    "windows": _SVG % '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    "phones": _SVG % ('<path d="M15 7.5V5.5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.5"/>'
                      '<rect x="13" y="10" width="8" height="10.5" rx="1.8"/>'),
    "android": _SVG % '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 5.8h.01"/>',
}
# The site's own App Store button, used until Apple's badge artwork is in assets/badges/app-store/.
APPLE_GLYPH = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 '
               '1.57-2.987 1.5-.12-1.08.42-2.22 1.05-2.95.71-.85 1.99-1.47 2.93-1.51.1.14.18.29.19.38zM17.16 9.16c-1.65-.02'
               '-3.03.96-3.82.96-.79 0-1.99-.94-3.28-.92-1.69.02-3.25.98-4.11 2.49-1.75 3.03-.45 7.51 1.25 9.97.83 1.2 1.82 '
               '2.55 3.12 2.5 1.25-.05 1.72-.81 3.24-.81 1.51 0 1.94.81 3.27.78 1.35-.02 2.2-1.22 3.03-2.43.95-1.39 1.34'
               '-2.74 1.36-2.81-.03-.01-2.61-1-2.64-3.97-.02-2.48 2.03-3.67 2.12-3.73-1.16-1.71-2.96-1.9-3.6-1.94z"/></svg>')
# Language folder -> the code Apple and Google use for the same language (only for --remote-badges).
APPLE_LOCALE = {"en": "en-us", "cs": "cs-cz", "da": "da-dk", "de": "de-de", "el": "el-gr", "es": "es-es", "fi": "fi-fi",
                "fr": "fr-fr", "hu": "hu-hu", "it": "it-it", "ja": "ja-jp", "ko": "ko-kr", "nl": "nl-nl", "no": "no-no",
                "pl": "pl-pl", "pt": "pt-br", "ro": "ro-ro", "ru": "ru-ru", "sk": "sk-sk", "sl": "sl-si", "sv": "sv-se",
                "tr": "tr-tr", "uk": "uk-ua", "zh": "zh-cn", "zh-hant": "zh-tw"}
GOOGLE_LOCALE = {"pt": "pt-br", "uk": "ua", "zh": "zh-cn", "zh-hant": "zh-tw"}
MICROSOFT_LOCALE = {"en": "en-us", "pt": "pt-br", "zh": "zh-cn", "zh-hant": "zh-tw", "no": "en-us"}
# Google's web badge PNG carries its own clear space: 646 x 250 with the badge itself 564 x 168 in the middle.
PLAY_PNG = (646, 250, 564, 168)


TRACK = CONF["tracking"]
MAIN_H = 54  # the main button's badge is a size up; the groups use BADGE_H


def live(platform):
    return CONF["live"][platform] is True


def shown(platform):
    return live(platform) or CONF["until_a_link_exists"] == "soon"


def esc(text):
    return text.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")


def home(lang):
    return "/" if lang == "en" else "/" + lang


def page_file(lang, name):
    return os.path.join(ROOT, name) if lang == "en" else os.path.join(ROOT, lang, name)


def badge_file(store, lang):
    for ext in ("svg", "png"):
        rel = f"assets/badges/{store}/{lang}.{ext}"
        if os.path.exists(os.path.join(ROOT, rel)):
            return rel
    return None


def svg_size(path):
    head = open(path, encoding="utf-8").read(2000)
    box = re.search(r'viewBox="([\d.\s-]+)"', head)
    if box:
        _, _, w, h = (float(n) for n in box.group(1).split())
        return w, h
    return (float(re.search(r'\bwidth="([\d.]+)', head).group(1)), float(re.search(r'\bheight="([\d.]+)', head).group(1)))


def png_size(path):
    with open(path, "rb") as f:
        head = f.read(24)
    return int.from_bytes(head[16:20], "big"), int.from_bytes(head[20:24], "big")


# Store links with each store's own install tracking, so its dashboard shows installs that came from this site.
def apple_href(base, ct):
    return f'{base}?pt={TRACK["apple_pt"]}&ct={ct}&mt=8'


def play_href(medium):
    ref = quote(f'utm_source={TRACK["play_source"]}&utm_medium={medium}&utm_campaign={TRACK["play_campaign"]}', safe="")
    return f'{CONF["links"]["android"]}&referrer={ref}'


def ms_href():
    return f'{CONF["links"]["windows_store"]}?cid={TRACK["ms_cid"]}'


def app_store_button(lang, href, label, h=BADGE_H):
    """Apple's badge when its artwork is here, otherwise the site's own App Store button."""
    rel = badge_file("app-store", lang)
    href = esc(href)
    if REMOTE:
        src, width = f"https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/{APPLE_LOCALE[lang]}", ""
    elif rel:
        w, bh = svg_size(os.path.join(ROOT, rel))
        src, width = "/" + rel, f' width="{round(h * w / bh)}"'
    else:
        return (f'<a class="btn btn-appstore" href="{href}" aria-label="{label}">{APPLE_GLYPH}'
                '<span class="as-txt"><small>Download on the</small><b>App&nbsp;Store</b></span></a>')
    return f'<a class="store-badge" href="{href}" aria-label="{label}"><img src="{src}" alt=""{width} height="{h}"></a>'


def google_play_button(lang, h=BADGE_H):
    label = esc(CONF["copy"][lang]["play_aria"].replace("{name}", CONF["app_name"]["android"]))
    rel = badge_file("google-play", lang)
    href = esc(play_href("website"))
    if REMOTE:
        code = GOOGLE_LOCALE.get(lang, lang)
        src, size = f"https://play.google.com/intl/en_us/badges/static/images/badges/{code}_badge_web_generic.png", PLAY_PNG
    elif not rel:
        sys.exit(f"Google Play is set to live, but assets/badges/google-play/{lang}.png (or .svg) is missing. "
                 "Google's official badge has to be in the repository first.")
    elif rel.endswith(".svg"):
        w, bh = svg_size(os.path.join(ROOT, rel))
        return (f'<a class="store-badge" href="{href}" aria-label="{label}">'
                f'<img src="/{rel}" alt="" width="{round(h * w / bh)}" height="{h}"></a>')
    else:
        src, size = "/" + rel, PLAY_PNG
        if png_size(os.path.join(ROOT, rel)) != PLAY_PNG[:2]:
            sys.exit(f"{rel} is not Google's 646 x 250 web badge; check the file before going live.")
    # The PNG's own clear space is pulled back in with negative margins, so the badge itself is h tall.
    full_w, full_h, badge_w, badge_h = size
    k = h / badge_h
    mx, my = (full_w - badge_w) / 2 * k, (full_h - badge_h) / 2 * k
    return (f'<a class="store-badge" href="{href}" aria-label="{label}">'
            f'<img src="{src}" alt="" width="{full_w * k:.1f}" height="{full_h * k:.1f}" '
            f'style="width:{full_w * k:.1f}px;height:{full_h * k:.1f}px;margin:-{my:.1f}px -{mx:.1f}px"></a>')


def windows_body(lang, h=BADGE_H):
    """Microsoft's badge (its own artwork, served from this site), then the installer as a small link."""
    words = CONF["copy"][lang]
    label = esc(words["ms_aria"].replace("{name}", CONF["app_name"]["windows"]))
    if REMOTE:
        src = f"https://get.microsoft.com/images/{MICROSOFT_LOCALE.get(lang, lang)}%20dark.svg"
    else:
        src = "/" + (badge_file("microsoft-store", lang) or badge_file("microsoft-store", "en"))
    note = f'<a href="{esc(CONF["links"]["windows"])}">{esc(words["win_btn"])}</a> · {esc(CONF["windows_needs"])}'
    return (f'<a class="store-badge store-badge-ms" href="{esc(ms_href())}" aria-label="{label}">'
            f'<img src="{src}" alt="" height="{h}" style="height:{h}px"></a>\n'
            f'          <p class="cta-note">{note}</p>')


def caption(icon, name, platform=None):
    """Device icon plus name; a differently named Windows or Android app shows its own name underneath."""
    other = CONF["app_name"].get(platform, CONF["app_name"]["site"]) if platform else CONF["app_name"]["site"]
    extra = f'<small>{esc(other)}</small>' if other != CONF["app_name"]["site"] else ""
    return f'<p class="get-cap">{ICON[icon]}<span>{name}{extra}</span></p>'


def soon_pill(platform, name, lang, waitlist_href):
    words = CONF["copy"][lang]
    return (f'          <a class="get-soon" data-waitlist-href="{waitlist_href}">{ICON[platform]}<b>{name}</b>'
            f'<span>{esc(words["soon"])}</span>'
            f'<span class="get-notify" data-waitlist-link hidden>{esc(WAITLIST[lang]["submit"])}</span></a>\n')


def tile(icon, name, body, platform=None):
    return ('          <div class="get-tile">\n'
            f'            {caption(icon, name, platform)}\n'
            f'            {body}\n'
            '          </div>\n')


def group(head, items):
    if not items:
        return ""
    return ('      <div class="get-group">\n'
            f'        <p class="get-head">{esc(head)}</p>\n'
            f'        <div class="get-row">\n{items}        </div>\n'
            '      </div>\n')


def groups(lang, apple_base, apple_label, waitlist_href, mac_tile=""):
    """Every app, in two groups, so it is clear a phone app and a computer app go together. App Store first."""
    words = CONF["copy"][lang]
    phone = tile("phones", esc(words["phones"]), app_store_button(lang, apple_href(apple_base, TRACK["apple_ct"]), apple_label))
    if live("android"):
        phone += tile("android", "Android", google_play_button(lang), "android")
    elif shown("android"):
        phone += soon_pill("android", "Android", lang, waitlist_href)
    computer = mac_tile
    if live("windows"):
        computer += tile("windows", "Windows", windows_body(lang), "windows")
    elif shown("windows"):
        computer += soon_pill("windows", "Windows", lang, waitlist_href)
    return ('    <div class="get-groups">\n' + group(words["phone_head"], phone) + group(words["computer_head"], computer)
            + f'      <p class="pair-note">{esc(words["both"])}</p>\n    </div>\n')


def qr_block(lang):
    """Shown on computers only (assets/site.js): the phone camera opens /app, which sends it to its own store."""
    return ('    <div class="get-qr" data-get-qr hidden>\n'
            '      <img src="/assets/qr-app.svg" alt="" width="112" height="112">\n'
            f'      <p>{esc(CONF["copy"][lang]["qr"])}</p>\n'
            '    </div>\n')


def find(pattern, text, what, path):
    m = re.search(pattern, text, flags=re.S)
    if not m:
        sys.exit(f"{path}: could not find {what}. The page changed shape; update scripts/store-buttons.py.")
    return m


APPLE_RE = r'<a class="(?:btn btn-appstore|store-badge)" href="(https://apps\.apple\.com/[^"?]*)[^"]*" aria-label="([^"]*)"'
VIDEO_RE = (r'data-yt="([\w-]+)">\s*<button class="(?:hv|dl)-play" type="button"(?: data-view="home")? aria-label="([^"]*)">.*?'
            r'<span class="(?:hv|dl)-cap" aria-hidden="true"><span[^>]*>(.*?)</span><span[^>]*>(.*?)</span></span>')
DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg>'
SHARE = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 '
         '2-2v-6"/></svg>')
# The same made-up pairing code on the drawn Mac screen and in the drawn phone camera.
CODE = ('<span class="dl-code"><svg viewBox="0 0 11 11"><path fill-rule="evenodd" d="M0 0h3v3H0zM1 1v1h1V1zM8 0h3v3H8zM9 '
        '1v1h1V1zM0 8h3v3H0zM1 9v1h1V9zM4 0h1v1H4zM6 1h1v1H6zM4 2h1v2H4zM0 4h2v1H0zM5 4h2v1H5zM9 4h2v1H9zM2 6h1v1H2zM4 '
        '6h2v1H4zM7 6h1v2H7zM9 7h2v1H9zM4 8h1v2H4zM6 9h2v1H6zM9 9h1v2H9zM5 10h1v1H5z"/></svg></span>')
MAC_FILE = "/download.dmg"


def marked(text, tag):
    """[x] in the copy -> <a href=...>x</a>, <b>x</b> or <span class="grad">x</span>."""
    a, b = text.index("["), text.index("]")
    close = "</" + tag.split()[0].lstrip("<").rstrip(">") + ">"
    return esc(text[:a]) + tag + esc(text[a + 1:b]) + close + esc(text[b + 1:])


def link(text, href, icon=""):
    a, b = text.index("["), text.index("]")
    return f'{esc(text[:a])}<a href="{esc(href)}">{esc(text[a + 1:b])}{icon}</a>{esc(text[b + 1:])}'


def step(dev, body, title="", view=None):
    attrs = f' data-dev="{dev}"' + (f' data-view="{view}"' if view else "") + ("" if dev.startswith("mac") and view != "download" else " hidden")
    return (f'      <div class="dl-step"{attrs}>\n{title}'
            f'        <div class="dl-step-body">\n{body}        </div>\n      </div>\n')


def title(num, text, view=None, hidden=False):
    v = f' data-view="{view}"' if view else ""
    n = f'<span class="dl-num">{num}</span>' if num else ""
    return f'        <h2 class="dl-step-title"{v}{" hidden" if hidden else ""}>{n}{esc(text)}</h2>\n'


def todo(words, os_):
    items = "".join(f'<li><div><b>{esc(words[k])}</b><span>{esc(words[k + "_" + os_] if k != "todo_scan" else words["todo_scan_line"])}</span></div></li>'
                    for k in ("todo_open", "todo_allow", "todo_scan"))
    return f'          <ol class="dl-todo">{items}</ol>\n'


def art(lang, video):
    yt, label, cap1, cap2 = video
    pc = CONF["app_name"]["android"]
    return (
        '    <div class="dl-art dl-cols">\n'
        '      <div class="dl-computer">\n'
        f'        <div class="dl-lid"><div class="dl-display" data-yt="{yt}">\n'
        f'          <button class="dl-play" type="button" data-view="home" aria-label="{label}">\n'
        '            <img src="/assets/video-cover.webp" srcset="/assets/video-cover-800.webp 800w, /assets/video-cover.webp 1280w" '
        'sizes="(max-width: 720px) 70vw, 440px" alt="" width="1280" height="720" fetchpriority="high" decoding="async">\n'
        f'            <span class="dl-cap" aria-hidden="true"><span>{cap1}</span><span>{cap2}</span></span>\n'
        '            <span class="dl-play-btn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>\n'
        '          </button>\n'
        '          <div class="dl-desk" data-view="download" aria-hidden="true" hidden>\n'
        '            <div class="dl-pair"><span class="dl-pair-head"><img src="/assets/control-my-mac-icon.png" alt="" width="180" height="180"><i></i></span>'
        f'{CODE}<i></i></div>\n'
        '          </div>\n'
        '        </div></div>\n'
        '        <div class="dl-base"></div>\n'
        '        <span class="dl-link" aria-hidden="true"></span>\n'
        '      </div>\n'
        '      <div class="dl-phone" aria-hidden="true">\n'
        '        <div class="dl-handset"><div class="dl-handset-screen">\n'
        '          <div class="dl-logo-screen" data-view="home" data-dev="mac windows ios"><span class="dl-logo-glow"></span>'
        f'<img class="dl-logo" src="/assets/icon-512.png" alt="" width="512" height="512"><span class="dl-logo-name">{esc(CONF["app_name"]["site"])}</span></div>\n'
        '          <div class="dl-logo-screen" data-view="home" data-dev="android" hidden><span class="dl-logo-glow"></span>'
        f'<img class="dl-logo" src="/assets/control-my-pc-icon-512.png" alt="" width="512" height="512" loading="lazy"><span class="dl-logo-name">{esc(pc)}</span></div>\n'
        f'          <div class="dl-cam" data-view="download" hidden><div class="dl-cam-frame">{CODE}</div><i></i></div>\n'
        '        </div></div>\n'
        '      </div>\n'
        '    </div>\n')


def stage(lang, apple_base, apple_label, video=None, offer=False):
    """The download stage (look 3, 7 Dec 2026), for computers only: phones and tablets keep the "get" area
    (Sebastian, 7 Dec 2026: "Today's phone page"); assets/site.css swaps the two (.for-computer / .for-touch). Every device's steps are in the page; assets/site.js shows the
    visitor's (data-dev) and, after a click on the Mac or Windows download, the next steps (data-view). Without
    JavaScript it is the Mac's."""
    w = CONF["copy"][lang]
    apple = apple_href(apple_base, TRACK["apple_ct"])
    win_file = CONF["links"]["windows"]
    meta = f'macOS 14+ · {esc(w["free"])} · {esc(w["no_account"])}'
    win_meta = f'{esc(CONF["windows_needs"])} · {link(w["win_also"], ms_href())}<br>{esc(w["win_named"])}'
    steps = (
        step("ios", f'          {app_store_button(lang, apple, apple_label, 56)}\n')
        + step("android", f'          {google_play_button(lang, 56)}\n          <p class="dl-caption">{esc(w["play_named"])}</p>\n')
        + step("mac", f'          <a class="btn btn-primary dl-btn" data-dl-file href="{MAC_FILE}"><span>{DOWN}{esc(w["mac_btn"])}</span></a>\n'
                      f'          <p class="dl-meta">{meta}</p>\n'
                      f'          <p class="dl-alt">{link(w["mac_alt"], win_file, DOWN)}</p>\n',
               title(1, w["mac_step"]), "home")
        + step("windows", f'          <a class="btn btn-primary dl-btn" data-dl-file href="{esc(win_file)}"><span>{DOWN}{esc(w["win_btn"])}</span></a>\n'
                          f'          <p class="dl-meta">{win_meta}</p>\n'
                          f'          <p class="dl-alt">{link(w["win_alt"], MAC_FILE)}</p>\n',
               title(1, w["win_step"]), "home")
        + step("mac", todo(w, "mac") + f'          <p class="dl-alt">{link(w["again"], MAC_FILE)}</p>\n', view="download")
        + step("windows", todo(w, "win") + f'          <p class="dl-alt">{link(w["again"], win_file)}</p>\n', view="download")
        + step("mac windows",
               '          <div class="dl-get">\n'
               f'            <span class="dl-qr"><img src="/assets/qr-app.svg" alt="{esc(w["qr_alt"])}" width="88" height="88"></span>\n'
               f'            <div class="dl-badges">{app_store_button(lang, apple, apple_label, 40)}{google_play_button(lang, 40)}</div>\n'
               '          </div>\n'
               f'          <p class="dl-caption">{esc(w["qr_caption"])}</p>\n',
               title(2, w["phone_step"], "home") + title(0, w["no_app"], "download", True))
        + step("ios", f'          <a class="btn btn-primary dl-btn dl-btn-wide" data-dl-cta href="/download"><span>{SHARE}{esc(w["ios_send"])}</span></a>\n'
                      f'          <p class="dl-note">{marked(w["ios_note"], "<b>")}</p>\n')
        + step("android", f'          <a class="btn btn-primary dl-btn dl-btn-wide" data-dl-cta href="/download"><span>{SHARE}{esc(w["and_send"])}</span></a>\n'
                          f'          <p class="dl-note">{marked(w["and_note"], "<b>")}</p>\n'))
    after = (f'    <h2 class="dl-after-title" data-view="download" hidden>{esc(w["after_title"])}</h2>\n'
             f'    <p class="dl-status" data-view="download" data-dev="mac" role="status" hidden>{esc(w["after_mac"])}</p>\n'
             f'    <p class="dl-status" data-view="download" data-dev="windows" role="status" hidden>{esc(w["after_win"])}</p>\n')
    return (f'<div class="dl for-computer"><div class="dl-stage">\n{after}{art(lang, video) if video else ""}'
            f'    <div class="dl-steps dl-cols">\n{steps}    </div>\n'
            + ('    <div class="cta dl-offer"></div>\n' if offer else "")  # assets/offer.js puts the gift link after it
            + f'    <p class="dl-any">{esc(w["any"])}</p>\n  </div></div>')


def homepage_block(lang, old, path):
    """One main button for the visitor's device (assets/site.js picks it; without JS it is the Mac download, as
    before), every app in two groups under it, and the QR code for computers. Keeps the page's own Mac button,
    notes and App Store label as they are."""
    mac_cta = find(r'<a class="btn btn-primary" data-dl-cta href="[^"]*">.*?</a>', old, "the Mac button", path).group(0)
    mac_alt = find(r'<a class="btn btn-quiet" data-dl-alt hidden href="[^"]*">.*?</a>', old, "the .dmg link", path).group(0)
    mac_note = find(r'<p class="cta-note" data-dl-note>.*?</p>', old, "the Mac note", path).group(0)
    store = find(APPLE_RE, old, "the App Store button", path)
    apple_base, apple_label = store.group(1), store.group(2)
    main = ('    <div class="get-main" data-main="mac">\n'
            f'      <div class="cta">\n        {mac_cta}\n        {mac_alt}\n      </div>\n'
            f'      {mac_note}\n    </div>\n'
            '    <div class="get-main" data-main="ios" hidden>\n'
            f'      {app_store_button(lang, apple_href(apple_base, TRACK["apple_ct"]), apple_label, MAIN_H)}\n    </div>\n')
    if live("android"):
        main += f'    <div class="get-main" data-main="android" hidden>\n      {google_play_button(lang, MAIN_H)}\n    </div>\n'
    if live("windows"):
        main += f'    <div class="get-main" data-main="windows" hidden>\n      {windows_body(lang, MAIN_H)}\n    </div>\n'
    mac_tile = tile("mac", "Mac", f'<a class="btn btn-quiet" data-dl-cta href="/download">{esc(CONF["copy"][lang]["mac_btn"])}</a>')
    return (f'{START}\n    <div class="get for-touch">\n{main}'
            f'{groups(lang, apple_base, apple_label, "#platforms", mac_tile)}{qr_block(lang)}'
            f'    </div>\n    {END}')


def download_block(lang, apple_base, apple_label):
    """Under the Mac download: the phone apps, the other computer, and the QR code."""
    return (f'{START}\n    <div class="get get-other for-touch">\n'
            f'{groups(lang, apple_base, apple_label, home(lang) + "#platforms")}{qr_block(lang)}'
            f'    </div>\n    {END}')


def trademark_line(lang, is_home):
    """Credit lines the brand rules ask for, for the names and badges the page shows."""
    words = CONF["copy"][lang]
    parts = [words["tm_apple"]]
    if live("android"):
        parts.append(words["tm_play"])
    if shown("android") or is_home:  # the homepage's waiting list names both anyway
        parts.append(words["tm_android"])
    if shown("windows") or is_home:
        parts.append(words["tm_windows"])
    return f'  {TM_START}<p class="fmade ftm">{esc(" ".join(parts))}</p>{TM_END}\n'


def with_trademarks(page, lang, is_home, path):
    line = trademark_line(lang, is_home)
    if TM_START in page:
        return re.sub(r"[ \t]*" + re.escape(TM_START) + ".*?" + re.escape(TM_END) + r"\n", lambda _: line, page, flags=re.S)
    tail = "</div>\n</footer>"
    if page.count(tail) != 1:
        sys.exit(f"{path}: the footer changed shape; update scripts/store-buttons.py.")
    return page.replace(tail, line + tail)


# The computer stage (7 Dec 2026) sits next to the phone area; assets/site.css shows one of the two.
DL_START = "<!-- dl:start (computers; built by scripts/store-buttons.py) -->"
DL_END = "<!-- dl:end -->"
START2 = "<!-- get2:start (computers; built by scripts/store-buttons.py) -->"
END2 = "<!-- get2:end -->"
GRAD = '<span class="grad">'
WIN_H1_RE = r'<h1 class="for-computer" data-dl-dev="windows" hidden>.*?</h1>'
NOT_WIN = ' data-dl-dev="mac ios android"'  # Mac lines that a Windows visitor does not see


def put(page, a_mark, b_mark, block):
    a, b = page.index(a_mark), page.index(b_mark) + len(b_mark)
    return page[:a] + a_mark + "\n  " + block + "\n  " + b_mark + page[b:]


def mark(page, old, new, start, path):
    """One-time edit of the page as it was on 7 Dec 2026, from position start on."""
    i = page.find(old, start)
    if i < 0:
        sys.exit(f"{path}: could not find {old!r}. The page changed shape; update scripts/store-buttons.py.")
    return page[:i] + new + page[i + len(old):]


def build_home(lang):
    path = page_file(lang, "index.html")
    page = open(path, encoding="utf-8").read()
    if START in page:
        a, b = page.index(START), page.index(END) + len(END)
    else:  # first run: the two-button block of 9 Oct 2026
        a = page.index('<div class="hero-get">')
        b = page.index("<!-- featured:start -->")
        b = len(page[:b].rstrip())
    page = page[:a] + homepage_block(lang, page[a:b], path) + page[b:]
    if DL_START not in page:  # first run of the computer stage: today's phone parts get .for-touch
        hero = page.index('<section class="hero wrap hero-v">')
        page = mark(page, '<div class="hero-video"', '<div class="hero-video for-touch"', hero, path)
        page = mark(page, '<p class="eyebrow">', '<p class="eyebrow for-touch">', hero, path)
        page = mark(page, END, f"{END}\n    {DL_START}\n  {DL_END}", hero, path)
        final = page.index('<div class="final">')
        page = mark(page, '<div class="cta">', '<div class="cta for-touch">', final, path)
        note = '<p class="cta-note" data-dl-note>'
        page = mark(page, note, '<p class="cta-note for-touch" data-dl-note>', final, path)
        page = page[:page.index("</p>", final) + 4] + f"\n        {START2}\n  {END2}" + page[page.index("</p>", final) + 4:]
    store = find(APPLE_RE, page, "the App Store button", path)
    video = find(VIDEO_RE, page, "the video", path).groups()
    page = put(page, DL_START, DL_END, stage(lang, store.group(1), store.group(2), video, offer=True))
    page = put(page, START2, END2, stage(lang, store.group(1), store.group(2)))
    return path, with_trademarks(page, lang, True, path)


def build_download(lang):
    path = page_file(lang, "download.html")
    page = open(path, encoding="utf-8").read()
    home_page = open(page_file(lang, "index.html"), encoding="utf-8").read()
    store = find(APPLE_RE, home_page, "the App Store button", page_file(lang, "index.html"))
    video = find(VIDEO_RE, home_page, "the video", page_file(lang, "index.html")).groups()
    block = download_block(lang, store.group(1), store.group(2))
    if START in page:
        a, b = page.index(START), page.index(END) + len(END)
        page = page[:a] + block + page[b:]
    else:
        hero = page.index('class="hero wrap download-hero"')
        end = page.index("  </section>", hero)
        page = page[:end] + "    " + block + "\n" + page[end:]
    if DL_START not in page:  # first run of the computer stage
        hero = page.index('<section class="hero wrap download-hero">')
        page = mark(page, '<p class="pill">', f'<p class="pill"{NOT_WIN}>', hero, path)
        page = mark(page, "<h1>", f'<h1{NOT_WIN}>', hero, path)
        i = page.index("</h1>", hero) + 5
        page = page[:i] + '\n    <h1 class="for-computer" data-dl-dev="windows" hidden></h1>' + page[i:]
        page = mark(page, '<p class="sub">', f'<p class="sub"{NOT_WIN}>', hero, path)
        i = page.index("</p>", page.index('<p class="sub"', hero)) + 4
        page = page[:i] + f"\n    {DL_START}\n  {DL_END}" + page[i:]
        page = mark(page, '<div class="cta download-actions">', '<div class="cta download-actions for-touch">', hero, path)
        for _ in range(2):
            page = mark(page, '<p class="cta-note">', f'<p class="cta-note"{NOT_WIN} data-n>', hero, path)
        page = page.replace(" data-n>", ">")
        page = mark(page, '<p class="sub" style=', '<p class="sub for-touch" style=', hero, path)
    win_h1 = f'<h1 class="for-computer" data-dl-dev="windows" hidden>{marked(CONF["copy"][lang]["win_h1"], GRAD)}</h1>'
    page = re.sub(WIN_H1_RE, lambda _: win_h1, page, count=1, flags=re.S)
    page = put(page, DL_START, DL_END, stage(lang, store.group(1), store.group(2), video, offer=True))
    # The "Coming soon" pills become links through the waiting-list script.
    if WAITLIST_JS not in page:
        site_js = '<script src="/assets/site.js" defer></script>\n'
        if page.count(site_js) != 1:
            sys.exit(f"{path}: could not find the site script tag.")
        page = page.replace(site_js, site_js + WAITLIST_JS + "\n")
    return path, with_trademarks(page, lang, False, path)


def main():
    check = "--check" in sys.argv
    if CONF["until_a_link_exists"] not in ("soon", "hidden"):
        sys.exit('until_a_link_exists must be "soon" or "hidden".')
    for platform, link in CONF["links"].items():
        if not link.startswith("https://"):
            sys.exit(f"links.{platform} must start with https://")
    if any(v not in (True, False) for v in CONF["live"].values()):
        sys.exit("live.windows and live.android must be true or false.")
    if not (live("windows") and live("android")):  # shortcut: the computer stage (7 Dec 2026) has no "Coming soon" state; add one if a store is ever pulled
        sys.exit("The download stage shows both stores; switching one off needs a change in scripts/store-buttons.py.")
    stale = 0
    for lang in LANGS:
        for path, new in (build_home(lang), build_download(lang)):
            if new != open(path, encoding="utf-8").read():
                stale += 1
                print(("would update " if check else "updated ") + os.path.relpath(path, ROOT))
                if not check:
                    open(path, "w", encoding="utf-8").write(new)
    state = ", ".join(f"{p}: {'LIVE' if live(p) else CONF['until_a_link_exists']}" for p in ("windows", "android"))
    print(f"{stale} page(s) {'would change' if check else 'changed'} ({state})")
    if check and stale:
        sys.exit(1)


if __name__ == "__main__":
    main()
