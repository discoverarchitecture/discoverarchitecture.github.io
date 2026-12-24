"""One static page per architect: findgreatarchitecture.com/architects/<slug>/ (v24, option B, approved 16 Oct 2026).

Left pane: portrait, name, the write-up, links about the whole body of work, books, similar architects.
Right pane: every one of their buildings on the wall, in two columns, with a row of idea keywords above.
Plain HTML and CSS (site/architect.css) plus a small script that sorts and filters the tiles.

Inputs (nothing is typed per architect here):
  tools/architect_bios/results/bios_*.json   write-ups and checked links, made by the Opus writer chat
  site/data/wall data (buildings.js, links.js), names.js (one name per architect), architects.js (portraits), books.js

An architect gets a page when a write-up for them exists and is not skipped. Adding the next batch of write-ups
and running tools/build_pages.py is all it takes. Called from build_pages.main(); `bp` is the build_pages module.
"""
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import names_py

ROOT = Path(__file__).resolve().parent.parent
RESULTS = ROOT / 'tools' / 'architect_bios' / 'results'
LOGOS = {'wikipedia': 'wikipedia.png', 'archdaily': 'archdaily.png', 'dezeen': 'dezeen.png', 'divisare': 'divisare.png',
         'wikiarquitectura': 'wikiarquitectura.svg', 'archinform': 'archinform.png'}
LOGO_NAMES = {'wikipedia': 'Wikipedia', 'archdaily': 'ArchDaily', 'dezeen': 'Dezeen', 'divisare': 'Divisare',
              'wikiarquitectura': 'WikiArquitectura', 'archinform': 'archINFORM'}
OWN_SITE = re.compile(r'foundation|fundação|fondation|fondazione|stiftung|studio|partners|architects|workshop|projects|oma\b|office', re.I)
IDEA_CHIPS = 9


LETTERS = str.maketrans({'ø': 'o', 'Ø': 'O', 'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'ß': 'ss', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'ð': 'd', 'þ': 'th',
                         '(': '', ')': ''})  # letters NFKD can't split, so "Jørn" doesn't become "jrn"; "Himmelb(l)au" stays one word


def slugify(name):
    s = unicodedata.normalize('NFKD', name.translate(LETTERS)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', '-', s.replace('&', ' and ')).strip('-')
    return s or 'architect'


def load_bios():
    """name -> write-up record, from every results file; a later file wins."""
    out = {}
    for f in sorted(RESULTS.glob('bios_*.json')) if RESULTS.exists() else []:
        for r in json.loads(f.read_text()):
            if r.get('skip') or not (r.get('bio') or '').strip():
                continue
            out[r['name']] = r
    return out


def sentences(text):
    return re.split(r'(?<=[.!?])\s+(?=[A-Z“"])', text.strip())


def first_sentence(text, limit=120):
    s = sentences(text)[0]
    if len(s) <= limit:
        return s
    cut = s[:limit].rsplit(' ', 1)[0].rstrip(',;:')
    return cut + '…'


def plan(items):
    """Which architects get a page: {name: record with slug and buildings}. Runs before any page is written, so building
    pages and the wall's data can link to them."""
    nm = names_py.Names(items)
    by = defaultdict(list)
    for b in items:
        for n in nm.list(b['by']):
            by[n].append(b)
    out = {}
    for name, rec in load_bios().items():
        key = nm.canon(name)
        if key not in by:
            continue
        out[key] = {**rec, 'name': key, 'slug': slugify(key), 'buildings': sorted(by[key], key=lambda b: (b.get('y') or 0, b['name']))}
    return nm, out


def ratio_of(b):
    im = (b.get('images') or [None])[0]
    return max(2 / 3, min(1.5, im['h'] / im['w'])) if im and im.get('w') else 0.75


MAXD = 6


def dots_html(n, k=0):
    """The photo dots under a tile, as on the wall: sunset red for the photo showing; past six photos the last dot shrinks."""
    shown = min(n, MAXD)
    at = min(k, shown - 1)
    return '<span class="dots" aria-hidden="true">' + ''.join(
        f'<i class="{"on" if j == at else ""}{" sm" if n > MAXD and j == shown - 1 and at < shown - 1 else ""}"></i>' for j in range(shown)) + '</span>'


def tile_height(b, swipe):
    return ratio_of(b) + 0.06 + (0.08 if swipe and len(b.get('images') or []) > 1 else 0)


def tile(bp, b, up, swipe=False):
    """One building, as on the wall: tap opens the building's popup (the wall, with it open); two or more photos get hover
    arrows and a sideways swipe; buildings 'worth the swipe' also get dots. The link is the building's own page for crawlers."""
    ims = b.get('images') or []
    im = ims[0] if ims else None
    n = len(ims)
    sw = swipe and n > 1
    city = b['place'].split(',')[0]
    ideas = '|'.join(b.get('concepts') or [])
    r = ratio_of(b)
    img = (f'<img src="{bp.e(bp.at(up, im["thumb"]))}" width="{im["w"]}" height="{im["h"]}" loading="lazy" decoding="async" alt="{bp.e(b["name"])}, {bp.e(city)}">'
           if im else '<span class="slot">No free photos yet</span>')
    label = f'{b["name"]}, {b["by"]}, {b["year"]}, {city}'
    flips = ('<button type="button" class="flip prev" aria-label="Previous photo"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
             '<button type="button" class="flip next" aria-label="Next photo"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>') if n > 1 else ''
    th = '|'.join(i['thumb'] for i in ims) if n > 1 else ''
    return (f'<div class="t{" sw" if sw else ""}{" sx" if n > 1 else ""}" data-id="{b["id"]}" data-y="{b.get("y") or 0}" data-n="{bp.e(b["name"])}" data-c="{bp.e(city)}" '
            f'data-i="{bp.e(ideas)}" data-r="{r:.3f}" data-th="{bp.e(th)}" style="aspect-ratio:1/{r:.3f}">'
            f'<a class="open" href="{up}buildings/{b["id"]}/" aria-label="{bp.e(label)}">{img}</a>{flips}{dots_html(n) if sw else ""}'
            f'<span class="cap" aria-hidden="true"><b>{bp.e(b["name"])}</b><span class="r2">{bp.e(b["year"])} · {bp.e(city)}</span></span></div>')


def deal(tiles, heights_of, ncols=2):
    heights, cols = [0.0] * ncols, [[] for _ in range(ncols)]
    for t, hgt in zip(tiles, heights_of):
        i = heights.index(min(heights))
        cols[i].append(t)
        heights[i] += hgt
    return ''.join(f'<div class="col">{"".join(c)}</div>' for c in cols)


def portrait_for(rec, people, nm, founders=None):
    """The best free portrait for this name from architects.js, or None. A firm with no portrait of its own shows
    its first founder who has one (tools/portraits_founders.json, the owner's choice), marked with `founder`."""
    want = nm.canon(rec['name'])
    best = people.get(rec.get('qid') or '')
    if best and best.get('thumb'):
        return best
    for p in people.values():
        if p.get('thumb') and nm.canon(p.get('name', '')) == want:
            return p
    for firm, names in (founders or {}).items():
        if nm.canon(firm) == want:
            for f in names:
                p = portrait_for({'name': f}, people, nm)
                if p:
                    return dict(p, founder=f, role='co-founder' if len(names) > 1 else 'founder')
    return None


def link_logo(bp, lk, name, up):
    site = (lk.get('site') or '').lower()
    for k, f in LOGOS.items():
        if k in site:
            return f'<img src="{up}images/logos/c/{f}" alt="{LOGO_NAMES.get(k, k)} logo" aria-hidden="true" width="22" height="22">'
    if OWN_SITE.search(lk.get('site') or '') or name.split()[-1].lower() in site:
        return ('<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9"/>'
                '<path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/></svg>')
    letter = (lk.get('site') or '?')[:1].upper()
    return f'<span class="mono" aria-hidden="true">{bp.e(letter)}</span>'


def usable_links(rec):
    """Only links the checker did not reject. (A link with no check recorded yet is kept off the page.)"""
    return [l for l in rec.get('overview_links') or [] if l.get('url') and l.get('ok') is not False and l.get('checked')]


READING = ROOT / 'tools' / 'reading'
SHOWN_LINKS = 6


def load_reading():
    """key -> links, from tools/reading/*.json (hubs.json, architects_0N.json): 10 to 15 checked reading links per page.
    Keys are 'hub:<kind>:<slug>' and 'architect:<name>'. A later file wins; a page with no entry keeps its current links."""
    out = {}
    for f in sorted(READING.glob('*.json')) if READING.exists() else []:
        if f.name == 'todo.json':
            continue
        data = json.loads(f.read_text())
        for r in data if isinstance(data, list) else []:
            if r.get('key') and r.get('links'):
                out[r['key']] = r['links']
    return out


def _same(url):
    return re.sub(r'^https?://(www\.)?|[#?].*$|/$', '', (url or '').strip().lower())


MAX_LINKS = 15  # the owner asked for 10 to 15 links per page
KIND_ORDER = ('overview', 'profile', 'essay', 'guide', 'interview', 'video', 'museum', 'obituary', 'news')


def merge_links(reading, current):
    """The reading file's links plus any current link not already among them, ordered for a student (only the first six show
    before "See all"): one link of each kind in KIND_ORDER, then another round, keeping file order within a kind, until all are
    placed. Links with no kind (the page's current ones, a kind not listed) go last in file order, so they are what falls off
    when the list is cut to MAX_LINKS."""
    out, seen = [], set()
    for l in list(reading or []) + list(current or []):
        k = _same(l.get('url'))
        if l.get('url') and k not in seen:
            seen.add(k)
            out.append(l)
    by = {k: [l for l in out if l.get('kind') == k] for k in KIND_ORDER}
    ordered = []
    while any(by.values()):
        for k in KIND_ORDER:
            if by[k]:
                ordered.append(by[k].pop(0))
    return (ordered + [l for l in out if l.get('kind') not in KIND_ORDER])[:MAX_LINKS]


def links_block(bp, heading, links, name, up):
    """"Read about ...": the first six with the site's logo (or its first letter), the title and a "Subscription" mark on paid
    links; the rest open in place under "See all N", the way "Go deeper" does on building pages."""
    if not links:
        return ''
    def row(l):
        t = (l.get('title') or l.get('why') or '').strip()
        same = not t or t.lower() == l['site'].lower() or l['site'].lower().startswith(t.lower())
        paid = '<small class="paid">Subscription</small>' if l.get('paid') else ''
        return (f'<a href="{bp.e(l["url"])}" rel="noopener">{link_logo(bp, l, name, up)}<span class="lt"><b>{bp.e(l["site"])}</b>'
                f'{"" if same else "<span> · " + bp.e(t) + "</span>"}{paid}</span><span class="go" aria-hidden="true">\u2197</span></a>')
    rest = links[SHOWN_LINKS:]
    more = (f'<details class="more-rows"><summary>See all {len(links)}</summary><div class="rows">{"".join(row(l) for l in rest)}</div></details>' if rest else '')
    return f'<section class="blk"><h2>{bp.e(heading)}</h2><div class="rows">{"".join(row(l) for l in links[:SHOWN_LINKS])}</div>{more}</section>'


def books_for(bp, key, nm, books):
    mine = [b for b in books if key in {nm.canon(a) for a in b.get('architects') or []}]
    surname = key.split()[-1].lower()
    mine.sort(key=lambda b: (surname not in b['title'].lower(), b.get('y') or 0))  # books named for them first
    return mine[:6]


def films_for(bp, key, nm, films):
    """Documentaries about this architect: the ones naming them first, then the rest, newest first."""
    mine = [f for f in films if key in {nm.canon(a) for a in f.get('architects') or []}]
    surname = key.split()[-1].lower()
    mine.sort(key=lambda f: (surname not in f['title'].lower(), -(f.get('y') or 0)))
    return mine[:6]


def title_for(bp, name, drawings):
    what = 'photos, plans & key works' if drawings else 'photos & key works'
    for o in (f'{name} buildings: {what} · {bp.NAME}', f'{name} buildings: {what}', f'{name} buildings and projects', f'{name} buildings', name):
        if len(o) <= bp.TITLE_MAX:
            return o
    return name


def desc_for(bp, rec, n):
    """The write-up's first sentence (up to the length Google shows), plus how many buildings when there is room."""
    head = first_sentence(rec['bio'], bp.DESC_MAX)
    tail = f' {n} buildings with free photos.'
    return head + tail if len(head) + len(tail) <= bp.DESC_MAX else head


def similar(plans, key, n=4):
    """Architects with pages whose buildings share the most ideas with this one's (cosine on idea counts)."""
    vec = {k: Counter(c for b in p['buildings'] for c in b.get('concepts') or []) for k, p in plans.items()}
    norm = {k: sum(v * v for v in c.values()) ** 0.5 or 1 for k, c in vec.items()}
    a = vec[key]
    scored = [(sum(v * vec[k][c] for c, v in a.items()) / (norm[key] * norm[k]), k) for k in plans if k != key]
    return [k for s, k in sorted(scored, reverse=True) if s > 0][:n]


SCRIPT = """<script>
(function () {
  var cols = [].slice.call(document.querySelectorAll('.wallpane .col')), tiles = [].slice.call(document.querySelectorAll('.wallpane .t'));
  var count = document.getElementById('shown'), st = { sort: 'y', idea: '' }, swiped = false, MAXD = 6;
  var by = { y: function (a, b) { return a.dataset.y - b.dataset.y || a.dataset.n.localeCompare(b.dataset.n); },
             n: function (a, b) { return a.dataset.n.localeCompare(b.dataset.n); },
             c: function (a, b) { return a.dataset.c.localeCompare(b.dataset.c) || a.dataset.y - b.dataset.y; } };
  function tall(t) { return parseFloat(t.dataset.r) + 0.06 + (t.classList.contains('sw') ? 0.08 : 0); }
  function order() { return tiles.filter(function (t) { return !st.idea || t.dataset.i.split('|').indexOf(st.idea) > -1; }).sort(by[st.sort]); }
  fgaPopup.list = function () { return order().map(function (t) { return t.dataset.id; }); };
  function deal() {
    var list = order();
    var h = cols.map(function () { return 0; });
    cols.forEach(function (c) { while (c.firstChild) c.removeChild(c.firstChild); });
    list.forEach(function (t) { var k = h.indexOf(Math.min.apply(null, h)); cols[k].appendChild(t); h[k] += tall(t); });
    if (count) count.textContent = list.length;
  }
  [].forEach.call(document.querySelectorAll('[data-sort]'), function (b) {
    b.addEventListener('click', function () {
      st.sort = b.dataset.sort;
      [].forEach.call(document.querySelectorAll('[data-sort]'), function (x) { x.setAttribute('aria-pressed', x === b); });
      deal();
    });
  });
  [].forEach.call(document.querySelectorAll('[data-idea]'), function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') === 'true';
      [].forEach.call(document.querySelectorAll('[data-idea]'), function (x) { x.setAttribute('aria-pressed', 'false'); });
      st.idea = on ? '' : b.dataset.idea;
      if (!on) b.setAttribute('aria-pressed', 'true');
      deal();
    });
  });
  // Photos: arrows on hover (a computer) and a sideways swipe (a phone) show the next photo, as on the wall; dots on the tiles worth swiping.
  function dots(n, k) {
    var shown = Math.min(n, MAXD), at = Math.min(k, shown - 1), out = '';
    for (var j = 0; j < shown; j++) out += '<i class="' + (j === at ? 'on' : '') + (n > MAXD && j === shown - 1 && at < shown - 1 ? ' sm' : '') + '"></i>';
    return '<span class="dots" aria-hidden="true">' + out + '</span>';
  }
  function flip(t, dir) {
    var th = t.dataset.th.split('|'), n = th.length, k = ((+t.dataset.k || 0) + dir + n) % n, s = th[k], d = t.querySelector('.dots');
    t.dataset.k = k;
    t.querySelector('.open img').src = /^https?:/.test(s) ? s : '../../' + s;
    if (d) d.outerHTML = dots(n, k);
  }
  // A sideways swipe moves the photo with the finger and brings the next one in beside it, as on the wall; letting go past
  // about a third of the tile (or a quick flick) slides it home, a short drag springs back. The arrows slide the same way.
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function mv(el, x, ms) { el.style.transition = ms ? 'transform ' + ms + 'ms ease-out' : 'none'; el.style.transform = x ? 'translateX(' + x + 'px)' : ''; }
  function peekIn(t, url, dir) {
    var o = t.querySelector('.open'), p = o.querySelector('img.peek');
    if (!p) { p = document.createElement('img'); p.className = 'peek'; p.alt = ''; p.draggable = false; o.appendChild(p); }
    if (p.getAttribute('src') !== url) p.src = url;
    p.setAttribute('data-dir', dir);
    return p;
  }
  function drop(p) { if (p && p.parentNode) p.parentNode.removeChild(p); }
  function glide(t, dir, from, url, commit) {
    var img = t.querySelector('.open img:not(.peek)'), w = t.clientWidth, p;
    if (still || !img || t.gliding) { drop(t.querySelector('.open img.peek')); if (img) mv(img, 0, 0); if (!t.gliding) commit(); return; }
    t.gliding = true; p = peekIn(t, url, dir);
    mv(p, dir * w + from, 0); p.getBoundingClientRect();
    mv(img, -dir * w, 250); mv(p, 0, 250);
    setTimeout(function () { commit(); mv(img, 0, 0); requestAnimationFrame(function () { drop(p); }); t.gliding = false; }, 260);
  }
  function springBack(t) {
    var img = t.querySelector('.open img:not(.peek)'), p = t.querySelector('.open img.peek');
    if (img) mv(img, 0, 200);
    if (p) { mv(p, +p.getAttribute('data-dir') * t.clientWidth, 200); setTimeout(function () { drop(p); }, 210); }
  }
  // drag: follow the finger on tile t; next(t, dir) gives the neighbouring photo's address, flip(t, dir) shows it
  var drag = null;
  function dragStart(t, e) { if (e.pointerType === 'mouse' || !t || t.gliding) return; drag = { t: t, x0: e.clientX, y0: e.clientY, t0: Date.now(), dx: 0, side: false }; }
  function dragMove(e, next) {
    if (!drag) return;
    var d = drag, t = d.t, img = t.querySelector('.open img:not(.peek)'), dir;
    d.dx = e.clientX - d.x0;
    if (!d.side && Math.abs(d.dx) > 8 && Math.abs(d.dx) > Math.abs(e.clientY - d.y0)) d.side = true;
    if (!d.side || !img) return;
    dir = d.dx < 0 ? 1 : -1;
    mv(img, d.dx, 0); mv(peekIn(t, next(t, dir), dir), dir * t.clientWidth + d.dx, 0);
  }
  function dragEnd(e, next, flip) {
    if (!drag) return;
    var d = drag, dir; drag = null;
    if (d.side) d.dx = e.clientX - d.x0; // where the finger left the glass
    dir = d.dx < 0 ? 1 : -1;
    if (!d.side) return;
    swiped = true; setTimeout(function () { swiped = false; }, 400);
    if ((Math.abs(d.dx) > 25 && Date.now() - d.t0 < 250) || Math.abs(d.dx) > Math.min(90, d.t.clientWidth * 0.3)) glide(d.t, dir, d.dx, next(d.t, dir), function () { flip(d.t, dir); });
    else springBack(d.t);
  }
  function nextSrc(t, dir) {
    var th = t.dataset.th.split('|'), n = th.length, s = th[((+t.dataset.k || 0) + dir + n) % n];
    return /^https?:/.test(s) ? s : '../../' + s;
  }
  tiles.forEach(function (t) {
    var open = t.querySelector('.open');
    // A tap opens the building in the wall's popup over this page (popup.js); Previous and Next follow this page's list.
    open.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      if (swiped) return;
      fgaPopup.open(t.dataset.id);
    });
    if (!t.dataset.th) return;
    [].forEach.call(t.querySelectorAll('.flip'), function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); var dir = b.classList.contains('next') ? 1 : -1; glide(t, dir, 0, nextSrc(t, dir), function () { flip(t, dir); }); });
    });
    t.addEventListener('pointerdown', function (e) { dragStart(t, e); });
    t.addEventListener('pointermove', function (e) { dragMove(e, nextSrc); });
    t.addEventListener('pointerup', function (e) { dragEnd(e, nextSrc, flip); });
    t.addEventListener('pointercancel', function () { if (drag && drag.side) springBack(drag.t); drag = null; });
  });
})();
</script>"""


def page(bp, plans, key, ctx):
    rec, up = plans[key], '../../'
    name, bs = rec['name'], rec['buildings']
    url = f'{bp.BASE}architects/{rec["slug"]}/'
    n = len(bs)
    drawings = any(bp.has_drawings(b) for b in bs)
    title, desc = title_for(bp, name, drawings), desc_for(bp, rec, n)
    port = portrait_for(rec, ctx['people'], ctx['nm'], ctx['founders'])
    paras = [p.strip() for p in re.split(r'\n\s*\n', rec['bio'].strip()) if p.strip()]
    facts = ' · '.join(x for x in (rec.get('born_died') and rec['born_died'][:1].upper() + rec['born_died'][1:],
                                    rec.get('country') and rec['country'][:1].upper() + rec['country'][1:],
                                    f'{n} buildings on the wall') if x)
    # portrait (always black and white, credited, linked to its source)
    fig = ''
    if port:
        big = port['thumb'].replace('/250px-', '/500px-')
        cred = ' · '.join(x for x in (port.get('credit'), port.get('license')) if x)
        src = f' · <a href="{bp.e(port["source"])}" rel="noopener">source</a>' if port.get('source') else ''
        who = f'{port["founder"]}, {port["role"]} of {name}' if port.get('founder') else name
        fig = (f'<figure class="portrait"><img src="{bp.e(big)}" alt="{bp.e(who)}" width="500" height="640" '
               f'onerror="this.onerror=null;this.src=this.dataset.fallback" data-fallback="{bp.e(port["thumb"])}">'
               f'<figcaption>{bp.e(port["founder"] + " · ") if port.get("founder") else ""}{bp.e(cred)}{src}</figcaption></figure>')
    more = (f'<details class="more"><summary><span class="m">Read more</span><span class="l">Show less</span></summary>{"".join(f"<p>{bp.e(p)}</p>" for p in paras[1:])}</details>' if len(paras) > 1 else '')
    links = links_block(bp, 'Read about the work', merge_links(ctx['reading'].get(f'architect:{key}'), usable_links(rec)), name, up)
    bks = books_for(bp, key, ctx['nm'], ctx['books'])
    bk = ''.join(
        f'<a class="bk" href="{up}#book:{bp.e(b["id"])}"><span class="cv">' +
        (f'<img src="{bp.e(bp.at(up, b["cover"]["thumb"]))}" alt="Cover of {bp.e(b["title"])}" aria-hidden="true" loading="lazy" width="78" height="117">' if b.get('cover') and b['cover'].get('thumb')
         else f'<span class="standin">{bp.e(b["title"].split(":")[0])}</span>') +
        f'</span><span class="bt">{bp.e(b["title"])}<small>{bp.e(b["by"])}, {bp.e(b["year"])}</small></span></a>' for b in bks)
    books = f'<section class="blk"><h2>Books to read</h2><div class="books">{bk}</div></section>' if bk else ''
    # Documentaries about this architect. Set in type, because a film's poster is somebody's copyright and the
    # shelf has no licensed one; hidden when nothing matches, as the books block is.
    fls = films_for(bp, key, ctx['nm'], ctx.get('films') or [])
    fl = ''.join(
        f'<a class="fk" href="{up}documentaries/{bp.e(f["slug"])}/"><span class="g">{bp.e((f.get("genres") or [""])[0])}</span>'
        f'<b>{bp.e(f["title"])}</b><small>{bp.e(", ".join(f.get("director") or []))}{(" · " + bp.e(str(f["year"]))) if f.get("year") else ""}</small></a>'
        for f in fls)
    films = f'<section class="blk"><h2>Documentaries</h2><div class="films">{fl}</div></section>' if fl else ''
    sim = similar(plans, key) if len(plans) > 1 else []
    simh = (f'<section class="blk"><h2>Similar architects</h2><p class="sim">' +
            ' · '.join(f'<a href="{up}architects/{plans[k]["slug"]}/">{bp.e(k)}</a>' for k in sim) +
            '</p><p class="hint">Picked by the ideas their buildings share.</p></section>') if sim else ''
    ideas = Counter(c for b in bs for c in b.get('concepts') or [])
    chips = ''.join(f'<button type="button" class="chip" data-idea="{bp.e(c)}" aria-pressed="false">{bp.e(c)} <span>{k}</span></button>'
                    for c, k in ideas.most_common(IDEA_CHIPS) if k >= 2)
    kw = f'<div class="ideas" role="group" aria-label="Narrow by idea">{chips}</div>' if chips else ''
    tiles = [tile(bp, b, up, b['id'] in ctx['swipe']) for b in bs]
    grid = deal(tiles, [tile_height(b, b['id'] in ctx['swipe']) for b in bs])
    sorts = ''.join(f'<button type="button" class="chip" data-sort="{k}" aria-pressed="{str(k == "y").lower()}">{t}</button>' for k, t in (('y', 'Year'), ('n', 'A to Z'), ('c', 'Place')))
    kind = 'Organization' if rec.get('kind') == 'practice' else 'Person'
    ld = [{'@context': 'https://schema.org', '@type': kind, 'name': name, 'url': url, 'description': first_sentence(rec['bio'], 300),
           **({'image': port['thumb']} if port else {}),
           'sameAs': [l['url'] for l in usable_links(rec)],
           'knowsAbout': [c for c, _ in ideas.most_common(5)]},
          {'@context': 'https://schema.org', '@type': 'ItemList', 'name': f'{name} buildings',
           'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': f'{bp.BASE}buildings/{b["id"]}/', 'name': b['name']} for i, b in enumerate(bs)]},
          {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
              {'@type': 'ListItem', 'position': 1, 'name': 'Architects', 'item': bp.BASE + 'architects/'},
              {'@type': 'ListItem', 'position': 2, 'name': name, 'item': url}]}]
    extra = (('' if bp.architect_indexable(plans[key]['slug']) else bp.HIDE_FROM_GOOGLE)
             + f'<link rel="stylesheet" href="{up}architect.css?v={bp.fingerprint(bp.SITE / "architect.css")}">\n'
             + '\n'.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld))
    og = bp.at(bp.BASE, bs[0]['images'][0]['thumb']) if bs and bs[0].get('images') else bp.BASE + 'og.jpg'
    head = bp.HEAD.format(title=bp.e(title), desc=bp.e(desc), url=bp.e(url), site=bp.NAME, ogtype='profile', ogtitle=bp.e(f'{name} buildings'),
                          image=bp.e(og), up=up, wallhash='', extra=extra, total=bp.TOTAL, css_v=bp.CSS_V)
    body = (
        f'<main class="arch">\n'
        f'<aside class="rail{"" if fig else " noport"}">{fig}<p class="kicker">{"Practice" if kind == "Organization" else "Architect"}</p>'
        f'<h1>{bp.e(name)}</h1><p class="facts">{bp.e(facts)}</p>'
        f'<div class="bio"><p>{bp.e(paras[0])}</p>{more}</div>'
        f'<a class="cta" href="#buildings">See the {n} buildings ↓</a>'
        f'{links}{books}{films}{simh}{bp.study_guides_blk(up)}</aside>\n'
        f'<section class="wallpane" id="buildings"><div class="whead"><h2>{bp.e(name)} buildings <span><span id="shown">{n}</span></span></h2>'
        f'<div class="sorts"><span>Sort</span>{sorts}</div></div>{kw}'
        f'<div class="cols">{grid}</div>'
        f'<footer class="foot" data-nosnippet><p>Photos are public domain or Creative Commons, credited under each photo and sourced from Wikimedia Commons.</p>'
        f'<p><a href="{up}">Find Great Architecture</a> · <a href="{up}architects/">Architects</a> · <a href="{up}buildings/">All buildings</a></p>{bp.legal_foot(up)}</footer></section>\n'
        f'</main>\n'
        f'{bp.DOCK.format(up=up)}\n'
        f'<script src="{up}popup.js?v={bp.CSS_V}"></script>\n{SCRIPT}\n</body>\n</html>\n')
    return head + body


def index_page(bp, plans):
    up = '../'
    url = bp.BASE + 'architects/'
    desc = 'Architects whose buildings are on Find Great Architecture: a short write-up, links, books and every building of theirs with free photos.'
    head = bp.HEAD.format(title=f'Architects A–Z · {bp.NAME}', desc=bp.e(desc), url=url, site=bp.NAME, ogtype='website', ogtitle='Architects A–Z',
                          image=bp.BASE + 'og.jpg', up=up, wallhash='', extra='', total=bp.TOTAL, css_v=bp.CSS_V)
    rows = ''.join(f'<a href="{p["slug"]}/"><b>{bp.e(k)}</b><small>{len(p["buildings"])} buildings</small></a>' for k, p in sorted(plans.items(), key=lambda kv: names_py.fold(kv[0])))
    body = f'<main class="index"><h1>Architects</h1><p class="lede">{bp.e(desc)}</p><div class="names">{rows}</div></main>\n'
    return head + body + bp.FOOT.format(up=up, total=bp.TOTAL, css_v=bp.CSS_V)


def build(bp, items):
    """Write site/architects/ and return {name: slug}. Pages left over from earlier runs are removed."""
    nm, plans = plan(items)
    out = bp.SITE / 'architects'
    out.mkdir(exist_ok=True)
    if not plans:
        return nm, plans
    import worth_swipe
    ctx = {'swipe': set(worth_swipe.chosen()), 'nm': nm, 'books': bp.read_js('books.js', 'BOOKS') or [],
           'films': bp.read_js('films.js', 'FILMS') or [],
           'people': (bp.read_js('architects.js', 'ARCHITECTS') or {}).get('people', {}), 'reading': load_reading(),
           'founders': {k: v for k, v in json.loads((ROOT / 'tools' / 'portraits_founders.json').read_text(encoding='utf-8')).items() if not k.startswith('_')}}
    keep = set()
    for key, p in plans.items():
        d = out / p['slug']
        d.mkdir(exist_ok=True)
        (d / 'index.html').write_text(bp.outward(page(bp, plans, key, ctx)))
        keep.add(p['slug'])
    (out / 'index.html').write_text(bp.outward(index_page(bp, plans)))
    for d in out.iterdir():
        if d.is_dir() and d.name not in keep:
            for f in d.iterdir():
                f.unlink()
            d.rmdir()
    return nm, plans
