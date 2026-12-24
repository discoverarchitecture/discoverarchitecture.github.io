# SEO pages, every weekday (owner, 10 Dec 2026)

> **Paused 24 Dec 2026 (owner).** The routine is switched off while Google re-judges a smaller site (see
> `INDEXING_2026-12.md`). Don't publish from this queue without the owner's word.

The owner asked for the SEO pages to be worked on automatically, **one new page every weekday, published without
asking** (like the weekly Studio guides), with a short note in the SEO strategy chat each time. A routine (`trig_01LaT6CfdKPBvDwUmPvUcMUT`, 11:13 UTC
weekdays) wakes the SEO strategy chat each weekday and it follows this file (moved there on 15 Dec 2026: the
fresh-session runs had no access to the repository). The weekly Studio guides stopped on 24 Dec 2026: Archi Studio's guides are written by its own site's bot.

Google cut most of the site on 25 Oct 2026 for thin, auto-made pages, so speed never beats quality: **a day with no page
that passes the checks publishes nothing**, and the note says why. Never bulk-add building pages (CLAUDE.md).

## Each run

1. **Pick** the first open row in the queue below. Skip a row whose data can't support a page better than what ranks
   today (say why in its Status cell) and take the next.
2. **Build** it:
   - Reading lists (`kind: books`): a JSON file in `tools/lists/`, built by `tools/list_pages.py`, in the same shape as
     `best-architecture-books-for-students.json`. Only books already on the shelf (`site/data/books.js`). At least 8
     books for an architect or theme list; fewer means skip the row. Look at every cover by eye; a wrong book or
     edition goes in `hide_cover`.
   - Documentary lists: the first one teaches `tools/list_pages.py` a `kind: films` (films from `site/data/films.js`,
     ItemList of Movie, the same look, a film id the shelf lacks stops the build). Only facts in the films seed; no
     ratings; free-to-watch only where the seed has a checked date.
   - Every page: a short boxed answer that answers the search in three or four sentences, one line on how it was
     chosen, sections by when or why a student needs each item, an FAQ of three real questions, links to the related
     guides, hub and architect pages. No invented facts, quotes or numbers. Global, Western-first wording (CLAUDE.md).
3. **Check:** `python3 tools/build_pages.py` (it calls `list_pages.py` and updates the sitemap); `seo_title` ≤ 60
   characters, description ≤ 160; screenshots at 390 px and desktop, day and night: no sideways scroll, every cover
   loads, no script errors. Read it once as a student would and cut what doesn't help.
4. **Publish:** a branch `claude/seo-page-<slug>`, a pull request, merge it, wait for the "Deploy site" run to succeed.
   Mark the row Done with the date. Put the page's address at the top of "New pages" in
   `tools/seo/INDEXING_2026-12.md` (the owner requests indexing for it in Search Console) in the same pull request.
5. **Tell the owner** in the SEO strategy chat:
   "Published: [title](live link): one line on what it gives students." If nothing was published, one line saying why.
6. **Keep the queue full:** when fewer than three rows are open, add new ones from Search Console queries
   (`search_console/latest.json` on `analytics-data`), the wall's found-nothing searches (`events.csv`, `search/none/…`)
   and the books and films shelves, each passing the owner's test: would a student working on a project be glad to
   find it? Say in the note that the queue was topped up.

## Queue

| # | Page | Address | Status |
|---|---|---|---|
| 1 | The best architecture books for students | /books/best-architecture-books-for-students/ | Done 1 Dec 2026 |
| 2 | The best architecture documentaries | /documentaries/best-architecture-documentaries/ | Done 14 Dec 2026 |
| 3 | Books on Le Corbusier | /books/le-corbusier/ | Done 15 Dec 2026 |
| 4 | Books on Louis Kahn | /books/louis-kahn/ | Done 16 Dec 2026 |
| 5 | Books on Zaha Hadid | /books/zaha-hadid/ | Skipped 17 Dec 2026: only 6 books on the shelf (needs 8); retry when the books chat adds more |
| 6 | Books on Tadao Ando | /books/tadao-ando/ | Skipped 17 Dec 2026: only 4 books on the shelf (needs 8); retry when the books chat adds more |
| 7 | Architecture theory books | /books/architecture-theory-books/ | Done 17 Dec 2026 |
| 8 | Books on brutalism | /books/brutalism/ | Done 22 Dec 2026 |
| 9 | Documentaries about famous architects | /documentaries/about-architects/ | Done 23 Dec 2026 |
| 10 | Architecture documentaries you can watch free | /documentaries/free-architecture-documentaries/ | Only with at least 6 free films with checked dates |
| 11 | Books on Frank Lloyd Wright | /books/frank-lloyd-wright/ | |
| 12 | Books on Mies van der Rohe | /books/mies-van-der-rohe/ | |
| 13 | Books on Alvar Aalto | /books/alvar-aalto/ | |

Not now: documentaries on Netflix and Prime (needs the TMDB key for checked streaming data); more building write-ups
(Wikipedia has no more articles for the indexable pages; `tools/writeups/BRIEF.md`).
