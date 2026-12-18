#!/usr/bin/env python3
"""Reading lists at /books/<slug>/ (owner, 5 Nov 2026: the SEO plan's best-return pages, one at a time, each better than
what ranks today). Each list is chosen by hand in tools/lists/<slug>.json from the books already on the shelf
(site/data/books.js): a short answer first, sections by when a student needs the book, the shelf's one-line reason for
each (or the list's own note), an FAQ. A shelf cover that shows the wrong book or edition is listed in hide_cover and
drawn as a plain title card. The page uses the guide's look (site/guide.css) and carries Article, ItemList
(of Books), FAQPage and BreadcrumbList data. A book id the shelf doesn't have stops the build, so a list never shows a
missing book.

    python3 tools/list_pages.py            # writes site/books/<slug>/index.html for every list, and site/books/index.html

Documentary lists (`"kind": "films"`, from 14 Dec 2026) work the same way from the films shelf (site/data/films.js) and
are written to site/documentaries/<slug>/: each film shows its poster, its sourced one-line summary, who made it, and
"free to stream" only where the shelf has a checked date. The ItemList holds Movies, with no rating. A film id the shelf
doesn't have stops the build. tools/film_pages.py keeps these folders when it tidies /documentaries/.
"""
import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_pages as bp

SRC = Path(__file__).resolve().parent / 'lists'
OUT = bp.SITE / 'books'
FOLDER = {'books': 'books', 'films': 'documentaries'}


def load():
    return [json.loads(f.read_text()) for f in sorted(SRC.glob('*.json'))]


def folder(g):
    """The site folder a list lives in: books/ for reading lists, documentaries/ for documentary lists."""
    return FOLDER[g.get('kind', 'books')]


def film_slugs():
    """Slugs of the documentary lists, so tools/film_pages.py leaves their folders alone."""
    return {g['slug'] for g in load() if g.get('kind') == 'films'}


COUNTRY = {'US': 'the US', 'GB': 'the UK', 'CA': 'Canada', 'AU': 'Australia', 'DE': 'Germany', 'FR': 'France', 'IN': 'India'}


def nice_date(d):
    import datetime
    x = datetime.date.fromisoformat(d)
    return f'{x.day} {x:%b %Y}'


def free_in(f):
    """Countries where the shelf lists the film as free to stream, only when the listing carries a checked date."""
    if not f.get('watch_checked'):
        return []
    return [c for c, v in (f.get('watch') or {}).items() if any('free' in (w.get('types') or []) for w in v)]


def poster(f, up):
    p = f.get('poster')
    if p and p.get('thumb'):
        return f'<img src="{up}{bp.e(p["thumb"])}" alt="Poster of {bp.e(f["title"])}" width="{p["w"]}" height="{p["h"]}" loading="lazy" decoding="async">'
    return f'<span class="standin" aria-hidden="true"><span class="tt">{bp.e(f["title"])}</span><span class="au">{bp.e(str(f.get("year") or ""))}</span></span>'


def made_by(f):
    bits = []
    if f.get('director'):
        bits.append(', '.join(f['director']))
    if f.get('year'):
        bits.append(str(f['year']))
    if f.get('kind') == 'series':
        bits.append('series')
    elif f.get('runtime_min'):
        bits.append(f'{f["runtime_min"]} min')
    return ' · '.join(bits)


def film_row(f, note, up):
    e = bp.e
    links = [f'<a href="{up}documentaries/{e(f["slug"])}/">About the film →</a>']
    # Only for films about an architect or one building, and only the first name (later ones are people it also shows).
    a = (f.get('architects') or [''])[0] if {'Portrait of an architect', 'Building story'} & set(f.get('genres') or []) else ''
    slug = bp.ARCH.get(a) if getattr(bp, 'ARCH', None) else None
    if slug:
        links.append(f'<a href="{up}architects/{e(slug)}/">{e(a)} →</a>')
    free = free_in(f)
    free_line = (f'<p class="free">Free to stream in {e(", ".join(COUNTRY.get(c, c) for c in free))} '
                 f'(checked {e(nice_date(f["watch_checked"]))})</p>' if free else '')
    return (f'<li class="book film" id="{e(f["id"])}"><div class="cv">{poster(f, up)}</div><div class="tx">'
            f'<h3>{e(f["title"])}</h3><p class="by">{e(made_by(f))}</p>'
            f'<p class="why">{e(note or f["summary"])}</p>{free_line}<p class="go">{" ".join(links)}</p></div></li>')


def film_ld(f, url):
    x = {'@type': 'Movie', 'name': f['title'], 'url': f'{url}#{f["id"]}'}
    if f.get('year'):
        x['dateCreated'] = str(f['year'])
    if f.get('director'):
        x['director'] = [{'@type': 'Person', 'name': d} for d in f['director']]
    if f.get('summary'):
        x['description'] = f['summary']
    if f.get('poster', {}).get('thumb'):
        x['image'] = bp.BASE + f['poster']['thumb']
    return x


def cover(b, up, hide=False):
    c = None if hide else b.get('cover')
    if c:
        return f'<img src="{up}{bp.e(c["thumb"])}" alt="Cover of {bp.e(b["title"])}" width="{c["w"]}" height="{c["h"]}" loading="lazy" decoding="async">'
    return f'<span class="standin" aria-hidden="true"><span class="tt">{bp.e(b["title"])}</span><span class="au">{bp.e(b["by"])}</span></span>'


def book_row(b, note, up, hide=False):
    e = bp.e
    links = [f'<a href="{up}#book:{e(b["id"])}">On the shelf →</a>']
    if b.get('ol'):
        links.append(f'<a href="https://openlibrary.org/works/{e(b["ol"])}" rel="noopener">Find a copy →</a>')
    return (f'<li class="book" id="{e(b["id"])}"><div class="cv">{cover(b, up, hide)}</div><div class="tx">'
            f'<h3>{e(b["title"])}</h3><p class="by">{e(b["by"])} · {e(b["year"])}</p>'
            f'<p class="why">{e(note or b["why"])}</p><p class="go">{" ".join(links)}</p></div></li>')


def anchor(h):
    return ''.join(ch if ch.isalnum() else '-' for ch in h.lower().split(':')[0]).strip('-')


def page(g, books):
    up, e = '../../', bp.e
    films = g.get('kind') == 'films'
    url = f'{bp.BASE}{folder(g)}/{g["slug"]}/'
    notes, hidden = g.get('notes', {}), set(g.get('hide_cover', []))
    chosen = [books[i] for s in g['sections'] for i in s['books']]
    row = (lambda i: film_row(books[i], notes.get(i), up)) if films else (lambda i: book_row(books[i], notes.get(i), up, i in hidden))
    nav = ''.join(f'<a href="#{anchor(s["h"])}">{e(s["h"].split(":")[0])}</a>' for s in g['sections'])
    secs = ''.join(f'<section class="shelf" id="{anchor(s["h"])}"><h2>{e(s["h"])}</h2><p>{e(s["p"])}</p><ol class="books">'
                   + ''.join(row(i) for i in s['books']) + '</ol></section>' for s in g['sections'])
    faq = ('<section class="faq"><h2>Questions students ask</h2>' +
           ''.join(f'<details><summary>{e(f["q"])}</summary><p>{e(f["a"])}</p></details>' for f in g['faq']) + '</section>')
    if films:
        first_cover = next((bp.BASE + b['poster']['thumb'] for b in chosen if b.get('poster', {}).get('thumb')), None)
    else:
        first_cover = next((b['cover']['src'] for b in chosen if b.get('cover') and b['id'] not in hidden), None)

    def book_ld(b):
        x = {'@type': 'Book', 'name': b['title'], 'author': {'@type': 'Person', 'name': b['by']}, 'url': f'{url}#{b["id"]}'}
        if str(b.get('y', '')).lstrip('-').isdigit() and b['y'] > 0:
            x['datePublished'] = str(b['y'])
        if b.get('isbn'):
            x['isbn'] = b['isbn']
        return x
    ld = [{'@context': 'https://schema.org', '@type': 'Article', 'headline': g['title'], 'description': g['description'], 'url': url,
           'datePublished': g['published'], 'dateModified': g.get('updated', g['published']),
           'author': {'@type': 'Person', 'name': g['author'], 'jobTitle': 'Architect', 'alumniOf': 'CEPT University'},
           'publisher': {'@type': 'Organization', 'name': bp.NAME, 'url': bp.BASE, 'logo': bp.BASE + 'icon-512.png'},
           'image': first_cover or bp.BASE + 'og.jpg'},
          {'@context': 'https://schema.org', '@type': 'ItemList', 'name': g['title'], 'numberOfItems': len(chosen),
           'itemListElement': [{'@type': 'ListItem', 'position': n + 1, 'item': film_ld(b, url) if films else book_ld(b)} for n, b in enumerate(chosen)]},
          {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
              {'@type': 'Question', 'name': f['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': f['a']}} for f in g['faq']]},
          {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
              {'@type': 'ListItem', 'position': 1, 'name': bp.NAME, 'item': bp.BASE},
              {'@type': 'ListItem', 'position': 2, 'name': 'Documentaries' if films else 'Reading lists', 'item': f'{bp.BASE}{folder(g)}/'},
              {'@type': 'ListItem', 'position': 3, 'name': g['title'], 'item': url}]}]
    extra = (f'<link rel="stylesheet" href="{up}guide.css?v={bp.fingerprint(bp.SITE / "guide.css")}">\n'
             + '\n'.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld))
    head = bp.HEAD.format(title=e(g['seo_title']), desc=e(g['description']), url=e(url), site=bp.NAME, ogtype='article',
                          ogtitle=e(g['title']), image=e(first_cover or bp.BASE + 'og.jpg'), up=up,
                          wallhash='', extra=extra, total=bp.TOTAL, css_v=bp.CSS_V)
    body = (f'<main class="guide reading"><article>'
            f'<p class="kicker">{e(g["kicker"])}</p><h1>{e(g["title"])}</h1>'
            f'<p class="byline">Chosen by {e(g["author"])} · {e(g["author_note"])}</p>'
            f'<div class="answer"><p class="label">The short answer</p><p>{e(g["answer"])}</p></div>'
            f'<nav class="jump" aria-label="Sections">{nav}</nav>'
            f'{secs}<p class="how">{e(g["how"])}</p>'
            + (('<p class="how">Related: ' + ' · '.join(f'<a href="{e(r["href"] if r["href"].startswith("https://") else up + r["href"])}">{e(r["text"])}</a>' for r in g['related']) + '</p>') if g.get('related') else '')
            + f''
            + (f'<aside class="cta-card"><h2>The whole shelf</h2><p>Every documentary on the site, sorted by kind, each linked to the architects and buildings it shows.</p>'
               f'<a class="cta-go" href="{up}documentaries/">Browse the documentaries →</a></aside>' if films else
               f'<aside class="cta-card"><h2>The whole shelf</h2><p>Every book on the site, filtered by shelf, idea or architect, each linked to the buildings it covers.</p>'
               f'<a class="cta-go" href="{up}#books">Browse the books →</a></aside>')
            + f'{faq}</article></main>\n')
    return head + body + bp.FOOT.format(up=up)


def index(lists):
    lists = [g for g in lists if g.get('kind', 'books') == 'books']
    up, e = '../', bp.e
    items = ''.join(f'<li><a href="{g["slug"]}/"><b>{e(g["title"])}</b><span>{e(g["description"])}</span></a></li>' for g in lists)
    head = bp.HEAD.format(title=f'Architecture reading lists · {bp.NAME}', desc='Reading lists for architecture students, chosen by an architect from the books on the site.',
                          url=bp.BASE + 'books/', site=bp.NAME, ogtype='website', ogtitle='Architecture reading lists',
                          image=bp.BASE + 'og.jpg', up=up, wallhash='',
                          extra=f'<link rel="stylesheet" href="{up}guide.css?v={bp.fingerprint(bp.SITE / "guide.css")}">', total=bp.TOTAL, css_v=bp.CSS_V)
    return head + f'<main class="guide"><h1>Reading lists</h1><ul class="guide-list">{items}</ul></main>\n' + bp.FOOT.format(up=up)


def build(mod=None):
    """Called by build_pages.main() with its own module, so the pages share its fingerprints and footer."""
    global bp
    if mod is not None:
        bp = mod
    shelves = {'books': {b['id']: b for b in bp.read_js('books.js', 'BOOKS') or []},
               'films': {f['id']: f for f in bp.read_js('films.js', 'FILMS') or []}}
    lists = load()
    for g in lists:
        shelf = shelves[g.get('kind', 'books')]
        missing = [i for s in g['sections'] for i in s['books'] if i not in shelf]
        if missing:
            sys.exit(f'{g["slug"]}: not on the shelf: {", ".join(missing)}')
        out = bp.SITE / folder(g) / g['slug']
        out.mkdir(parents=True, exist_ok=True)
        (out / 'index.html').write_text(page(g, shelf))
    if any(g.get('kind', 'books') == 'books' for g in lists):
        (OUT / 'index.html').write_text(index(lists))
    return lists


if __name__ == '__main__':
    bp.CSS_V = bp.fingerprint_all(bp.SITE / 'pages.css', bp.SITE / 'theme.css', bp.SITE / 'theme.js', bp.SITE / 'rows.js', bp.SITE / 'popup.js', bp.SITE / 'ai.css', bp.SITE / 'ai.js', bp.SITE / 'share.css', bp.SITE / 'share.js')
    print(len(build()), 'reading lists written')
