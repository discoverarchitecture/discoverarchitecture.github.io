# Google indexing diagnosis, 17 Dec 2026

Written by the "reel ideas" chat (SEO option 1) from `search_console/` on the `analytics-data` branch and the built
pages in `site/`. Read this before the next SEO decision.

## Baseline (17 Dec 2026)

| Measure | Now | For comparison |
|---|---|---|
| Sitemap pages in Google | **199 of 2,778 (7.2%)** | 2,442 "Crawled – currently not indexed", 116 never seen, 21 "noindex" |
| Google search, last 28 days | **112 impressions, 5 clicks** | 18–24 Oct: 2,100–3,050 impressions and 37–45 clicks **a day** |
| Pages Google last read in October | **2,635 of 2,778 (95%)** | 25 read in November, 2 in December |

## What happened

1. **25 Oct, overnight:** impressions fell from 2,581 to 189, then to single digits. Clicks went to zero and stayed
   there. (No manual action: checked by the owner, 17 Dec 2026.) A whole site falling in one day is what a site-wide judgement looks like
   ("scaled content" from a new domain that put up ~2,400 generated pages in two weeks). It is not what thin
   pages look like: those fade gradually. Nothing deployed on 24–25 Oct changed `robots.txt`, canonicals or noindex.
2. **Since then Google has not come back.** The write-ups (Nov), sitemap `<lastmod>` dates, hub introductions
   and guides were meant to make Google re-judge the site. But Google's last visit to 95% of pages is still the
   October one, so it has not seen any of that work.
3. **Today's pages are not thin.** Indexed and not-indexed building pages are almost the same: median 662 vs 643
   words, 479 vs 457 words unique to the page, 12 vs 11 internal links. No duplicate titles, descriptions or
   wrong canonicals. Google's verdict describes the October site, not this one.
4. **The best pages are unseen.** All 3 guides and 4 reading lists are "URL is unknown to Google". 21 hub pages
   (Brutalism, Libraries, Chicago…) were noindex when Google last looked, before they had introductions.
   49 of the 50 pages in `request_indexing.md` still show their October crawl, so the requests never happened.

## Fix list, in order

| # | Fix | Who | Effort | Expected effect |
|---|---|---|---|---|
| 1 | ~~Search Console → Manual actions~~ **Checked 17 Dec 2026: no manual action.** So the drop is Google's own algorithm (a new domain's early ranking ending, plus ~2,400 generated pages judged at once). There is no appeal; recovery comes from fixes 3, 5 and 6, which now matter most. Next owner check: Settings → **Crawl stats** (how many pages Googlebot asks for a day). | Owner | Done | No penalty to lift |
| 2 | Search Console → Sitemaps: submit `sitemap.xml` again. | Owner | 1 min | Prompts Google to re-read the dated sitemap |
| 3 | Request indexing, 10 a day, from the list below (guides, Studio, hubs, reading lists first). Tick each one off here. | Owner | 5 min a day, 8 days | Only direct way to make Google re-read a page |
| 4 | Save Google's sitemap record daily (`sitemaps.json`: when Google last read the sitemap). This pull request. | Claude | Done | Shows whether Google is reading the sitemap at all |
| 5 | Take the 443 building pages with no write-up and not in Google out of the sitemap, with Google-only noindex (the October rule, tightened). Keep the 38 such pages Google already indexes. Median 299 unique words vs 474 with a write-up. | Owner decides, Claude builds | S | Google's sample of the site is only pages with their own text |
| 6 | Earn links from real sites. A two-month-old domain with few links gets crawled rarely. Library outreach already runs; founder stories (reel idea 2) would come next. | Owner + Claude | M | More crawling, more trust |
| 7 | Each new daily SEO page goes to the top of the request list the day it is published (otherwise it sits "unknown"). | SEO strategy chat | S | New pages seen within days, not months |
| 8 | Check Bing and Brave: search `site:findgreatarchitecture.com` on bing.com and search.brave.com. ChatGPT search and Copilot read Bing; Claude's web search has used Brave since 2025. | Owner | 2 min | AI search visibility, independent of Google |

Not now: GEO or "AI-readiness" audits and page-speed tools. They improve pages Google is not reading yet. Revisit
when more than 30% of the sitemap is indexed.

## How we will know (check 14 Jan 2027)

- Pages with a `last_crawl` after 17 Dec (now 2) and the indexed share (now 7.2%) in `indexing.json`.
- Weekly impressions (now ~28 a week) in `daily.csv`.
- `sitemaps.json`: Google's last read of the sitemap.

## Request indexing: order from 17 Dec 2026

Paste each address into the search bar at the top of Search Console, wait, press **Request indexing**. Ten a
day (Google's limit). Architect pages and the write-up buildings in `request_indexing.md` come after these.

New pages (the daily SEO page goes on top of this list the day it is published; request these first):
- [ ] https://findgreatarchitecture.com/documentaries/about-architects/ (watch list, 23 Dec)
- [ ] https://findgreatarchitecture.com/books/brutalism/ (reading list, 22 Dec)
- [ ] https://findgreatarchitecture.com/books/architecture-theory-books/ (reading list, 17 Dec)
- [ ] https://findgreatarchitecture.com/books/louis-kahn/ (reading list, 16 Dec)
- [ ] https://findgreatarchitecture.com/books/le-corbusier/ (reading list, 15 Dec)

Day 1:
- [ ] https://findgreatarchitecture.com/guides/a1-presentation-board/ (guide, never seen by Google)
- [ ] https://findgreatarchitecture.com/guides/precedent-study/ (guide, never seen by Google)
- [ ] https://findgreatarchitecture.com/guides/ (guide, never seen by Google)
- [ ] https://findgreatarchitecture.com/studio/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-lay-out-an-a1-architecture-board/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-jury-presentation-tips/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-concept-diagram-ideas/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-present-architectural-plans-and-sections/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-jury-presentation-slides/ (Studio FGA page or guide)

Day 2:
- [ ] https://findgreatarchitecture.com/studio/guides/a1-sheet-layout-ideas/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/what-architecture-jurors-look-for/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-present-site-analysis/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-jury-preparation-48-hours/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-jury-presentation-ideas/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-presentation-fonts-and-colours/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-sheet-sizes-a1-a0-24x36/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-develop-an-architecture-concept/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-presentation-board-templates/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-photograph-architecture-models/ (Studio FGA page or guide)

Day 3:
- [ ] https://findgreatarchitecture.com/studio/guides/architectural-scales-explained/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/architecture-portfolio-vs-jury-board/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-choose-an-architecture-thesis-topic/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-draw-a-section-perspective/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-read-an-architecture-design-brief/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-write-an-architecture-project-statement/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/ai-tools-for-architecture-students/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/hand-sketching-for-architecture-students/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-draw-an-exploded-axonometric/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-make-an-architecture-model/ (Studio FGA page or guide)

Day 4:
- [ ] https://findgreatarchitecture.com/studio/guides/how-to-make-an-architecture-portfolio/ (Studio FGA page or guide)
- [ ] https://findgreatarchitecture.com/styles/contemporary/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/styles/regionalism/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/styles/art-deco/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/styles/art-nouveau/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/styles/high-tech/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/styles/deconstructivism/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/types/religious-buildings/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/types/schools-and-campuses/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/types/libraries/ (hub: noindex when Google last looked, has its introduction now)

Day 5:
- [ ] https://findgreatarchitecture.com/types/memorials/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/types/pavilions/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/cities/berlin/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/cities/paris/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/cities/new-york/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/cities/chicago/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/cities/los-angeles/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/ideas/courtyard/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/ideas/timber/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/ideas/cantilever/ (hub: noindex when Google last looked, has its introduction now)

Day 6:
- [ ] https://findgreatarchitecture.com/ideas/brise-soleil/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/ideas/tensile-structures/ (hub: noindex when Google last looked, has its introduction now)
- [ ] https://findgreatarchitecture.com/books/best-architecture-books-for-students/ (reading list, never seen by Google)
- [ ] https://findgreatarchitecture.com/books/le-corbusier/ (reading list, never seen by Google)
- [ ] https://findgreatarchitecture.com/books/louis-kahn/ (reading list, never seen by Google)
- [ ] https://findgreatarchitecture.com/books/ (reading list, never seen by Google)
- [ ] https://findgreatarchitecture.com/styles/modernism/ (hub page)
- [ ] https://findgreatarchitecture.com/styles/brutalism/ (hub page)
- [ ] https://findgreatarchitecture.com/styles/postmodernism/ (hub page)
- [ ] https://findgreatarchitecture.com/styles/parametric/ (hub page)

Day 7:
- [ ] https://findgreatarchitecture.com/styles/ (hub page)
- [ ] https://findgreatarchitecture.com/types/museums/ (hub page)
- [ ] https://findgreatarchitecture.com/types/houses/ (hub page)
- [ ] https://findgreatarchitecture.com/types/housing/ (hub page)
- [ ] https://findgreatarchitecture.com/types/ (hub page)
- [ ] https://findgreatarchitecture.com/cities/london/ (hub page)
- [ ] https://findgreatarchitecture.com/cities/tokyo/ (hub page)
- [ ] https://findgreatarchitecture.com/cities/barcelona/ (hub page)
- [ ] https://findgreatarchitecture.com/cities/ (hub page)
- [ ] https://findgreatarchitecture.com/ideas/adaptive-reuse/ (hub page)

Day 8:
- [ ] https://findgreatarchitecture.com/ideas/ (hub page)

## 24 Dec 2026: Google sees only the strongest 477 pages (owner's decision)

| | Before | Now |
|---|---|---|
| Building pages open to Google | 1,956 | 317 |
| Architect pages open to Google | 253 | 58 |
| Hubs, guides, reading lists, films and the rest | 102 | 102 |
| Sitemap | 2,311 | **477** |

- Why: on 23 Dec Google had indexed 195 of 2,312 pages and set 1,992 aside as "Crawled - currently not indexed".
- The hidden pages carry a Google-only `noindex, follow`. Bing, ChatGPT and DuckDuckGo may still index all of them.
- The rules are at the top of `index_keep.txt` and `index_keep_architects.txt`. To undo, restore the list from
  `c8d482eacc`, delete the architects list, and run `python3 tools/build_pages.py`.
- The weekday SEO page is paused as well.
- Check in March 2027, and change nothing before May 2027: the share of the sitemap Google has indexed, how many pages
  it has read since 24 Dec, weekly impressions, and that Bing and ChatGPT visits held steady.
