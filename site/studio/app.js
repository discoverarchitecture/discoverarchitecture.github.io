/* Studio FGA: the student's journey, screen by screen (findgreatarchitecture.com/studio).
   upload -> questions (what you are making, an optional email, the title block, how far AI goes, the concept) -> [free preview]
   -> price -> Dodo checkout -> making -> result -> editor -> files -> rate.
   The flow (config.js STUDIO_FLOW, owner 10 Nov 2026, studio D108): "paywall" goes from the last question straight to the
   price (the server plans after payment, in the making step); "preview" keeps the free preview, every screen of it, as before.
   Every step talks to the Studio API (api.js; its address is in config.js). ?demo=1 runs the same screens offline
   on the sample project, as the approved prototype did, so the page works before the backend is live. */
(function () {
  'use strict';
  const F = window.FGA, X = window.FGAExport, SAMPLE = window.SAMPLE, API = window.StudioAPI, LAY = window.FGALayout;
  const app = document.getElementById('app');
  /* Studio FGA in plain words (how it works, what you get, pricing, FAQ, guides): written into index.html so search
     engines and visitors read it before any script runs (owner, 10 Nov 2026, after Google left /studio/ out of its
     index). The landing shows it after Pricing, where its own FAQ used to be; the app's other screens (upload, questions, editor…) leave it out. */
  const STEXT = document.getElementById('studio-text');
  const DEMO = new URLSearchParams(location.search).get('demo') === '1';
  /* the flow switch (config.js); ?flow=preview|paywall overrides it in the demo only, to walk both flows locally */
  const FLOW = (() => { const q = DEMO && new URLSearchParams(location.search).get('flow'); const f = q || window.STUDIO_FLOW;
    return f === 'preview' ? 'preview' : 'paywall'; })();
  const PAYWALL = FLOW === 'paywall';
  /* the demo's read of the sheets (D116): ?read=fail | none | slow | off walk the fallback to the three questions */
  const READMODE = DEMO ? new URLSearchParams(location.search).get('read') : null;
  /* the prices (config.js), and "$6.49" as the page writes them */
  const PRICE = Object.assign({ nice: 6.49, great: 9.34 }, window.STUDIO_PRICES || {});
  const usd = (v) => '$' + (Math.round(v * 100) % 100 ? Number(v).toFixed(2) : String(Math.round(v)));
  const FROM = usd(Math.min(PRICE.nice, PRICE.great));
  const GUARANTEE = 'Not jury-ready? One free redo, or your money back within 7 days.';
  const PAY_CTA = ['Start · from ' + FROM, 'Pay once · free redo or money back'];   // the landing's button in the paywall flow
  /* the email step's wording (owner, 10 Nov 2026), kept on the job as email_terms so we know who agreed to what */
  const EMAIL_TERMS = '2026-11-10-v2';
  /* Owner view (owner, 6 Nov 2026): #view=<job>&exp=<unix>&sig=<hmac>, from "View their preview" on the admin page.
     It opens a student's job read-only: the status is read with the server's signature in place of the job token,
     this browser's storage is never read or written (the owner's own saved project stays as it was), and every
     action that would change the job is off ("View only"). The server refuses every write without the job token. */
  const VIEW = (() => {
    if (DEMO) return null;
    const g = (k) => (new RegExp('(?:^|[#&])' + k + '=([A-Za-z0-9_-]+)').exec(location.hash) || [])[1];
    const id = g('view'), exp = g('exp'), sig = g('sig');
    return id && exp && sig ? { id, exp, sig } : null;
  })();
  const KS = DEMO ? 'studio-fga-demo-flow-v1' : 'studio-fga-flow-v1', KP = 'studio-fga-demo-project-v1';
  const VERSION = 3, SV = 5;
  const store = VIEW ? { get() { return null; }, set() { return true; }, del() { /* owner view: storage is never touched */ } } : {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage off */ } }
  };
  if (VIEW) {
    if (API) API.readOnly = true;   // api.js refuses every call but a read
    /* the owner's looks are not a student's steps: keep them out of the visit counts */
    try { if (window.goatcounter) window.goatcounter.no_onload = true; window.fgaEvent = undefined; } catch (e) { /* counting is optional */ }
  }
  const esc = F.esc;
  /* Share button (top right) and the footer's Instagram / YouTube row, the same markup as every other page (tools/share_html.py);
     ../share.js wires them by event delegation, ../share.css styles them */
  const SHAREBTN = '<button type="button" class="fga-share" aria-haspopup="dialog" aria-expanded="false" aria-label="Share this page"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/></svg><span class="fga-share-t">Share</span></button>';
  const SOCIALROW = '<p class="fga-social" data-nosnippet><a href="https://www.instagram.com/findgreatarchitecture/" target="_blank" rel="noopener" data-social="instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8v.1"/></svg>Instagram</a><a href="https://www.youtube.com/@findgreatarchitecture" target="_blank" rel="noopener" data-social="youtube"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9.2 5 2.8-5 2.8z"/></svg>YouTube</a></p>';
  /* ---------- loading (owner, 13 Nov 2026: "jury boards shuffling"). Four A1 sheets shuffle like a deck of cards, pure CSS (app.css,
     .shuf). Wherever a board, slide or big picture loads, a box of its final shape holds the place (so nothing jumps) with
     the sheets shuffling over it, until the picture is there. */
  const SHUF = (cls) => '<span class="shuf' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  const LDOV = (cls) => '<span class="ldov" aria-hidden="true">' + SHUF(cls) + '</span>';
  /* a `.ldwrap` is ready (the shuffle fades) once half of its pictures have loaded, or failed, or 6 s have passed (a picture that is
     still pending then is told to load now, lazy or not). Three rules that keep a preview from ever sitting blank (owner, 15 Nov
     2026: "where are the pages???"):
       - the wrapper itself counts, not only the wrappers inside `root` (a thumbnail drawn later is its own `.ldwrap`);
       - a box that is only reserved (data-rsv: no sheet drawn yet) is NOT ready, it keeps its shuffle until drawMini draws it;
       - a picture that fails to load (404) is replaced by a plain neutral box with its title, never an endless shuffle. */
  const LDWAIT = 6000;
  function watchLoad(root) {
    const r = root || document, ws = [...r.querySelectorAll('.ldwrap:not(.ready)')];
    if (r.matches && r.matches('.ldwrap:not(.ready)')) ws.unshift(r);
    ws.forEach((w) => {
      if (w._ld || w.hasAttribute('data-rsv')) return;
      w._ld = 1;
      const imgs = [...w.querySelectorAll('img')], need = Math.max(1, Math.ceil(imgs.length / 2));
      let have = 0, bad = 0, off = null;
      const ready = () => { clearTimeout(off); w.classList.add('ready'); };
      const ok = () => { if (++have >= need) ready(); };
      const failed = () => {
        if (++bad === imgs.length && !w.querySelector(':scope > .ldfail')) {
          const t = w.dataset.ttl || (imgs[0] && imgs[0].alt) || 'Preview';
          w.insertAdjacentHTML('beforeend', '<span class="ldfail" role="img" aria-label="' + esc(t) + '"><b>' + esc(t) + '</b></span>');
        }
        ok();
      };
      if (!imgs.length) { ready(); return; }
      imgs.forEach((im) => {
        if (im.complete && im.naturalWidth) ok();
        else if (im.complete && im.currentSrc) failed();   // finished without a picture: a 404
        else { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', failed, { once: true }); }
      });
      /* after 6 s: show what there is, and tell pictures still pending to load now. A box far below the screen waits (its lazy pictures
         load when it nears the screen), so it does not drop its shuffle for a white sheet nobody is looking at yet. */
      let far = 0;
      const give = () => {
        const r = w.getBoundingClientRect(), vh = window.innerHeight;
        if ((r.bottom < -vh * 2 || r.top > vh * 3) && ++far < 40) { off = setTimeout(give, 1500); return; }
        imgs.forEach((im) => { if (!im.complete) im.loading = 'eager'; });
        ready();
      };
      if (!w.classList.contains('ready')) off = setTimeout(give, LDWAIT);
    });
  }

  /* ---------------------------------------------------------- state */
  function freshP() {
    const P = F.clone(SAMPLE);
    Object.assign(P, { v: VERSION, ts: 'A', base: 'sample/', slug: 'law-garden', slideOrder: P.slides.map((s) => s.n), slideOff: [] });
    return F.prepare(P);
  }
  function freshS() { return { v: SV, screen: 'home', q: 1, ans: {}, oth: {}, card: {}, tier: null, email: '', fromHeard: false, extra: [], job: null, files: [] }; }
  /* HP: the sample project, always (the landing page's before and after). P: the project in the editor (the demo: the
     sample; live: the paid build, read from its layout.json). PV: the free preview's sketch (live only). ST: the last
     job status from the API. */
  const HP = freshP();
  let P = null, restored = false, PV = null, ST = null, ORIG = null;
  if (DEMO) { P = store.get(KP); restored = true; if (!P || P.v !== VERSION || P.built !== SAMPLE.built) { P = freshP(); restored = false; } ORIG = freshP(); }
  let S = store.get(KS); if (!S || S.v !== SV) S = freshS();
  const editKey = () => DEMO ? KP : 'studio-fga-edit-' + (S.job ? S.job.id : 'none');
  const Q = () => DEMO ? P : PV;   // the model the preview and price screens show
  const libOf = (M) => { const seen = {}, out = []; if (!M) return out; const add = (pg) => Object.values(pg.contents).forEach((c) => { if (!seen[c.src]) { seen[c.src] = 1; out.push(c); } });
    add(M.board); M.slides.forEach(add); return out; };
  let LIB = libOf(ORIG);
  /* a picture's address outside the sheets: sample paths in the demo, full or blob: addresses live */
  const pic = (M, s) => /^(blob:|data:|https?:)/.test(s || '') ? s : F.srcOf(M || HP, s);
  const paid = () => !DEMO && !!(ST && ST.paid);
  /* GoatCounter events (site/analytics.js), live app only and never with personal data: studio/flow/<paywall|preview> (the
     flow this visit saw, once per visit, so conversion can be compared before and after the switch), studio/preview (a free
     preview asked for), studio/checkout (Pay pressed), studio/paid/<polish|transform> (back from Dodo, paid; once per job),
     studio/making/<jury|review|site|precedent|portfolio|client> (question 1's answer, each time it is picked) */
  const track = (path, title) => { if (!DEMO && !VIEW && typeof window.fgaEvent === 'function') try { window.fgaEvent(path, title); } catch (e) { /* counting never breaks the app */ } };
  (function countFlow() {
    let seen = false;
    try { seen = sessionStorage.getItem('studio-fga-flow-counted') === FLOW; sessionStorage.setItem('studio-fga-flow-counted', FLOW); } catch (e) { /* storage off: count it */ }
    if (!seen) track('studio/flow/' + FLOW, 'Studio: flow ' + FLOW);
  })();
  function trackPaid() {
    if (!ST || !ST.paid || !S.job || !S.payStarted || S.paidCounted === S.job.id) return;
    S.paidCounted = S.job.id; saveS();
    const t = (ST.tier || S.tier) === 'nice' ? 'polish' : 'transform';
    track('studio/paid/' + t, 'Studio: paid (' + t + ')');
  }

  let hist = [JSON.stringify(P)], hi = 0, lastSoft = false, saveT = null;
  function resetHist() { hist = [JSON.stringify(P)]; hi = 0; lastSoft = false; }
  function setP(np, label, soft) {
    P = np;
    const snap = JSON.stringify(P);
    if (snap === hist[hi]) return;
    if (lastSoft) hist[hi] = snap;
    else { hist = hist.slice(0, hi + 1); hist.push(snap); if (hist.length > 150) hist.shift(); hi = hist.length - 1; }
    lastSoft = !!soft;
    scheduleSave();
    bar();
  }
  function scheduleSave() {
    clearTimeout(saveT);
    const el = document.getElementById('saved');
    if (el) el.textContent = 'Saving…';
    saveT = setTimeout(() => {
      const ok = store.set(editKey(), P);
      const e2 = document.getElementById('saved');
      if (e2) e2.textContent = ok ? 'Saved on this device' : 'Not saved: browser storage is off';
    }, 400);
  }
  const saveS = () => store.set(KS, S);

  /* ---------------------------------------------------------- the 10 questions (prompts/INTAKE_QUESTIONS.md) */
  const ICO = {
    'Jury pin-up': '<rect x="4" y="6" width="16" height="13" rx="1"/><path d="M12 2v5M10 3h4M7 10h6M7 13h10M7 16h8"/>',
    'Design review': '<path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/>',
    'Portfolio': '<path d="M3 7h6l2 2h10v10H3z"/>',
    'Competition entry': '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
    'Instagram / showcase': '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/><circle cx="16.8" cy="7.2" r=".6"/>',
    '“Beautiful”': '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/>',
    '“Clever”': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    '“Brave”': '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5.5 1-8.5z"/>',
    '“Thoughtful”': '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
    'My studio tutor': '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',
    'External jury': '<circle cx="12" cy="8" r="3"/><circle cx="5.5" cy="10" r="2.3"/><circle cx="18.5" cy="10" r="2.3"/><path d="M7 19c.7-3 2.7-4.5 5-4.5s4.3 1.5 5 4.5M2 18c.4-2 1.6-3 3.5-3M22 18c-.4-2-1.6-3-3.5-3"/>',
    'A firm / recruiter': '<rect x="3" y="8" width="18" height="12" rx="1.5"/><path d="M9 8V5h6v3M3 13h18"/>',
    'Classmates & Instagram': '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    '“Concept isn’t clear”': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
    '“Too much, no story”': '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    '“Presentation is weak”': '<path d="M3 6l6 6 4-4 8 8"/><path d="M15 16h6v-6"/>',
    '“Good, just polish it”': '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9"/>',
    'The big idea': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    'Form & structure': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    'Site & context': '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.3"/>',
    'People & life': '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.8-4 3-6 5.5-6s4.7 2 5.5 6M14 19.5c.5-2.7 1.8-4 3.5-4s3 1.3 3.5 4"/>',
    'Poetic': '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    'Rational': '<rect x="4" y="4" width="16" height="16"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
    'Bold': '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    'Rooted': '<path d="M12 21v-8M12 13c-4 0-6-2.5-6-5.5S8.5 2 12 2s6 2.5 6 5.5-2 5.5-6 5.5zM12 17l-3 3M12 17l3 3"/>',
    'Keep my design, polish it': '<path d="M16 3l5 5-9 9-5-5z"/><path d="M7 12l-4 4 5 5h7"/>',
    'Polish them': '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5L9 9M15 15l2.5 2.5M17.5 6.5L15 9M9 15l-2.5 2.5"/>',
    'Transform them': '<path d="M4 20L15 9M15 9l2-2M17 3v2M21 7h-2M19.5 4.5L18 6M9 4h.01M20 13h.01"/>',
    'Surprise me': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".9"/><circle cx="15" cy="15" r=".9"/><circle cx="15" cy="9" r=".9"/><circle cx="9" cy="15" r=".9"/><circle cx="12" cy="12" r=".9"/>',
    'Maximum drawings, limited text': '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    'Captions + 3 ideas': '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    'Elaborate writing': '<path d="M4 5c3-1 5.5-1 8 1 2.5-2 5-2 8-1v14c-3-1-5.5-1-8 1-2.5-2-5-2-8-1z"/><path d="M12 6v14"/>',
    'AI decides': '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
    'A lot, it’s the story': '<path d="M3 17c3-4 5 2 8-2s4-6 7-3M15 4l5 5M20 4l-4 4"/>',
    'A slice': '<path d="M12 3v9h9A9 9 0 1 1 12 3z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    'Final only': '<rect x="3" y="3" width="18" height="18"/><rect x="7" y="7" width="10" height="10"/>',
    'Student': '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5M22 9v6"/>',
    'Jury board': '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M7 7h10v6H7zM7 16h4M13 16h4"/>',
    'Design review': '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3M4 20h16"/>',
    'Site analysis': '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    'Precedent / case study': '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6M8 12V9l2.5-2L13 9v3"/>',
    'Portfolio page': '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8.5" r="1.4"/>',
    'Professional / firm': '<path d="M4 21V5l8-3v19M12 9h8v12M2 21h20M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"/>',
    '1st–2nd': '<path d="M3 20h18M3 20v-5h6v5"/>',
    '3rd': '<path d="M3 20h18M3 20v-5h6v-5h6v10"/>',
    '4th–5th / thesis': '<path d="M3 20h18M3 20v-5h6v-5h6v-5h6v15"/>',
    'Masters': '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M7 8h10M7 11h6"/><circle cx="16" cy="16" r="2.5"/><path d="M15 18.5l-1 3M17 18.5l1 3"/>',
    'Client presentation': '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 21h8M7 12l3-3 3 2 4-4"/>',
    'Approval / planning submission': '<path d="M9 3h6v6l3 3v3H6v-3l3-3z"/><path d="M4 20h16"/>',
    'Website & portfolio': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M6 6.5h.01M8.5 6.5h.01"/>',
    'Awards entry': '<circle cx="12" cy="15" r="5"/><path d="M8 3l2.5 7M16 3l-2.5 7M12 13v4"/>',
    'Concept': '<path d="M3 18c3-6 6-9 9-9s3 4 6 4 3-3 3-3"/><circle cx="6" cy="6" r="2"/>',
    'Schematic': '<rect x="3" y="10" width="8" height="10"/><rect x="11" y="5" width="10" height="15"/>',
    'Design development': '<path d="M4 20V4l16 16z"/><path d="M8 16v-4l4 4z"/>',
    'Built / completed': '<path d="M4 21V9l8-5 8 5v12M2 21h20M10 21v-6h4v6"/>',
    'Client (not an architect)': '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',
    'Authority / planners': '<path d="M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18"/>',
    'Peers & press': '<rect x="3" y="5" width="15" height="14" rx="1"/><path d="M18 9h3v8a2 2 0 0 1-2 2M6 9h9M6 12h9M6 15h6"/>',
    'Firm name in the title block': '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 15h18M12 15v5M6 17.5h3"/>',
    'Unbranded': '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  };
  ICO['Competition jury'] = ICO['External jury'];
  ICO['Keep our design, polish it'] = ICO['Keep my design, polish it'];
  const ico = t => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICO[t] || '<circle cx="12" cy="12" r="7"/>') + '</svg>';
  /* Question bank (prompts/INTAKE_QUESTIONS.md v2, D80). The ten v1 questions keep their wording and order;
     the professional path reuses six of them with "ours" wording. */
  const QB = {
    /* question 1 since 10 Nov 2026 (the studio project's D109): what the board and deck are for. Client presentation is the
       practice's path (firm name, "our design"); the others are a student's. The key is what the API takes as `making`. */
    making: { k: 'Making', q: 'What are you making?', sub: 'So the layout and the words fit where it’s shown.', subs: true, noOther: true,
      o: [['Jury board', 'A final studio jury or pin-up', null, 'jury'], ['Design review', 'Work in progress for your tutor or professor', null, 'review'],
        ['Site analysis', 'Your site, mapped layer by layer', null, 'site'], ['Precedent / case study', 'Of an existing building', null, 'precedent'],
        ['Portfolio page', 'One clean page for your portfolio', null, 'portfolio'], ['Client presentation', 'A practice presenting to a client', null, 'client']] },
    year: { k: 'Year', q: 'Which year are you in?', sub: 'Sets the vocabulary. A thesis gets a fuller story.', o: [['1st–2nd', 'Simple words, a clear story'], ['3rd', 'Studio vocabulary, a confident story'], ['4th–5th / thesis', 'A fuller story, research up front'], ['Masters', 'Precise language, the argument first']] },
    where: { k: 'Where', q: 'Where will this be shown?', sub: 'Sets how polished it gets.', o: [['Jury pin-up', 'Jury-ready finish, board and deck'], ['Design review', 'Lighter finish; your working story stays visible'], ['Portfolio', 'Tight edit, sized for a portfolio page'], ['Competition entry', 'One bold board with one strong hero'], ['Instagram / showcase', 'A punchy hero that crops to a square']] },
    word: { k: 'The one word', q: 'What one word do you want the jury to say?', sub: 'AI Studio leans the whole board that way.', o: [['“Beautiful”', 'Atmosphere first: big hero, mood renders'], ['“Clever”', 'Idea first: diagrams up front'], ['“Brave”', 'Gesture first: scale, contrast, few words'], ['“Thoughtful”', 'Site, people and process up front']] },
    aud: { k: 'Audience', q: 'Who do you need to impress?', sub: 'Sets the voice of every caption.', o: [['My studio tutor', 'Captions pick up from your last crit'], ['External jury', 'The story is explained from zero'], ['A firm / recruiter', 'Crisp captions that show your skills'], ['Classmates & Instagram', 'Short, punchy lines']] },
    crit: { k: 'Last crit', q: 'What did your tutor say last?', sub: 'AI Studio fixes this first.', o: [['“Concept isn’t clear”', 'Fix first: idea diagrams'], ['“Too much, no story”', 'Fix first: cut and sequence'], ['“Presentation is weak”', 'Fix first: graphics and renders'], ['“Good, just polish it”', 'Fix first: finish only']] },
    hero: { k: 'Hero', q: 'What’s the hero of your project?', sub: 'Decides which diagrams AI Studio proposes.', o: [['The big idea', 'Leads with a concept diagram'], ['Form & structure', 'Leads with an axonometric and a section'], ['Site & context', 'Leads with the site plan and context'], ['People & life', 'Leads with views full of people']] },
    proud: { k: 'Proudest', q: 'Which drawing are you proudest of?', sub: 'AI Studio found these in your files. Your pick gets the biggest slot.', thumbs: true, o: null },
    pers: { k: 'Personality', q: 'Your project’s personality?', sub: 'Pre-picks a style. You can change it later.', o: [['Poetic', 'Pastel Collage style, soft light'], ['Rational', 'Minimal style, crisp grid'], ['Bold', 'Crisp style, strong contrast'], ['Rooted', 'Warm Editorial style, earthy tones']] },
    /* D119 (owner, 12 Nov 2026): the building program is a tap list. The label is sent as the program; "Something else"
       sends "Other" (AI Studio reads it from the drawings, and the title block keeps an editable placeholder). */
    prog: { k: 'Program', q: 'Building program?', sub: 'What the building is for.', noOther: true,
      o: [['Housing', 'Homes, flats, student or social housing', null, 'Housing'], ['Cultural / museum', 'Museum, gallery, theatre, library', null, 'Cultural / museum'],
        ['Education', 'School, college, studios', null, 'Education'], ['Community centre', 'A place for a neighbourhood to meet', null, 'Community centre'],
        ['Office / commercial', 'Workplace, shops, market', null, 'Office / commercial'], ['Hospitality', 'Hotel, restaurant, hostel', null, 'Hospitality'],
        ['Health', 'Clinic, hospital, care home', null, 'Health'], ['Mixed use', 'Several uses in one building', null, 'Mixed use'],
        ['Public space', 'Square, park, landscape, pavilion', null, 'Public space'], ['Something else', 'AI Studio reads it from your drawings', null, 'Other']] },
    ai: { k: 'How much AI', q: 'How far should AI go with your drawings?', sub: 'This also picks Polish or Transform.', noOther: true, o: [['Keep my design, polish it', 'Polish: your drawings cleaned up, lit and polished'], ['Transform them', 'Transform: the hero view is re-rendered'], ['Surprise me', 'Transform: AI Studio picks what to re-render']] },   // one Polish choice (owner, 10 Nov 2026)
    words: { k: 'How many words', q: 'How much should your board talk?', sub: 'Sets the word budget.', o: [['Maximum drawings, limited text', 'Titles and labels only'], ['Captions + 3 ideas', 'Captions plus your 3 key ideas'], ['Elaborate writing', 'The full story, on board and deck'], ['AI decides', 'AI Studio picks the right amount for your project']] },
    proc: { k: 'Process', q: 'How much process to show?', sub: 'Adds a process strip, or not.', o: [['A lot, it’s the story', 'Process strip on the board, plus process slides'], ['A slice', 'One small process strip'], ['Final only', 'Final drawings only']] },
    pwhere: { k: 'Where', q: 'Where will this be shown?', sub: 'Sets the template and the polish.', o: [['Client presentation', 'The deck leads, the board backs it up'], ['Competition entry', 'One bold board, unbranded'], ['Approval / planning submission', 'Clear, factual sheets, drawings first'], ['Website & portfolio', 'Tight edit, sized for screens'], ['Awards entry', 'The strongest images, a short story']] },
    stage: { k: 'Stage', q: 'What stage is the project?', sub: 'Sets how real the renders look.', o: [['Concept', 'Diagram-led, soft renders'], ['Schematic', 'Plans and massing, light renders'], ['Design development', 'Detailed drawings, realistic renders'], ['Built / completed', 'Photo-led, drawings support']] },
    room: { k: 'Audience', q: 'Who’s in the room?', sub: 'Sets the voice of every caption.', o: [['Client (not an architect)', 'Plain language, no jargon'], ['Competition jury', 'The idea first, few words'], ['Authority / planners', 'Plain and factual'], ['Peers & press', 'Confident, design-led lines']] },
    firm: { k: 'Title block', q: 'Your firm on the sheet?', sub: 'Most competitions are anonymous, so entries stay unbranded.', o: [['Firm name in the title block', 'Your name or firm in the title block'], ['Unbranded', 'No name on the sheets']] }
  };
  /* "Which drawing are you proudest of?" is built from the uploads: the sample's drawings in the demo, the
     student's own drawings live (their pictures shown from this device; the answer sent is the file's name) */
  const PLACE = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23EDE4D3%22/%3E%3C/svg%3E';
  const THUMBS = {};
  const nice = (n) => { const l = String(n || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim(); return l.charAt(0).toUpperCase() + l.slice(1); };
  const drawings = () => (S.files || []).filter((f) => f.kind !== 'brief');
  function proudOpts() {
    if (DEMO) return HP.found.map((f) => { const l = f.label.replace(/^\d\s\s/, '').replace(/^Process \d: /, ''); const L = l.charAt(0).toUpperCase() + l.slice(1); return [L, L + ' gets the biggest slot', f.src]; });
    return drawings().map((f) => { const L = nice(f.original || f.name); return [L, L + ' gets the biggest slot', THUMBS[f.name] || PLACE, f.original || f.name]; });
  }
  QB.proud.o = proudOpts();
  const PRO = { hero: { q: 'What’s the hero of the project?' }, pers: { q: 'The project’s personality?' }, ai: { q: 'How far should AI go with the drawings?', o0: 'Keep our design, polish it' }, words: { q: 'How much should the board talk?' } };
  /* The short flow (owner, 6 Nov 2026), the same for students and practices: what you are making (question 1 since 10 Nov
     2026, replacing "who is presenting"; a client presentation is the practice's path), an optional email, the title block,
     how far AI goes (it pre-picks Polish or Transform) and the concept. The other questions are no longer asked: the
     server sends them to the pipeline as "AI decides", and AI Studio picks the hero drawing itself. */
  /* D118-D121 (owner, 12 Nov 2026: "only have mcqs"): every question before payment is a tap, except the optional email.
     The name is typed in the editor after payment; the title and location come only from the read of the sheets (the card,
     shown only when a title was read); the program and the concept are tap lists. */
  const PATHS = { student: ['making', 'email', 'ccard', 'prog', 'ai', 'concept'],
    pro: ['making', 'email', 'ccard', 'prog', 'ai', 'concept'] };
  /* the title block, one fact per screen (owner, 28 Oct): field, question, example */
  const CARD = { cname: ['name', () => isPro() ? 'Your name or firm' : 'Your name', () => isPro() ? 'e.g. Morgan & Lee Architects' : 'e.g. Alex Morgan'],
    ctitle: ['title', () => 'Project title?', () => 'e.g. A Community Centre for Market Vendors'],
    cloc: ['loc', () => 'Location?', () => 'e.g. Law Garden, Ahmedabad'],
    cprog: ['prog', () => 'Building program?', () => 'e.g. Community centre with workshops and a stage'] };
  /* Typed text is corrected, never reworded (owner, 28 Oct: "architecture is a clear language").
     The live app runs a spelling and grammar pass; this stand-in fixes spacing and capitals. Names stay as typed. */
  const SMALL = /^(a|an|the|and|or|of|for|in|on|at|to|by|with)$/i;
  const cap1 = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  function tidy(f, v) {
    v = String(v || '').replace(/\s+/g, ' ').trim().replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])(?=\S)/g, '$1 ');
    if (!v || f === 'name') return v;
    if (f === 'title') return v.replace(/\.+$/, '').split(' ').map((w, i) => i && SMALL.test(w) ? w.toLowerCase() : w === w.toLowerCase() ? cap1(w) : w).join(' ');
    if (f === 'loc') return v.split(' ').map((w) => w === w.toLowerCase() && !SMALL.test(w) ? cap1(w) : w).join(' ');
    return cap1(v);
  }
  const FIXNOTE = 'We correct spelling and grammar, never the meaning.';
  /* what the student is making (question 1): its API key, or null before it is answered */
  const MAKING = QB.making.o.map((o) => o[3]);
  const making = () => typeof S.ans.making === 'number' ? MAKING[S.ans.making] || null : null;
  const isPro = () => making() === 'client';
  /* D116 (owner, 12 Nov 2026): the title, location and program read from the sheets. The read starts when the student
     presses Next on the upload screen (POST /jobs/{id}/read-card) and runs while they answer questions 1 and 2. When it
     found at least a title, questions 4-6 become one card ("We read this from your sheets. Right?"); when it failed, found
     nothing, is switched off, or is still running about 8 s after it started when they reach that step, the three
     questions stay as they were. S.cardMode: undefined (not decided yet), 'card' or 'questions'. */
  const READ_WAIT_MS = 8000;
  let RD = null;   // {sig, t0, res}: the read for these drawings; res is the server's answer, null while it runs
  /* the card step is in the path once the read found a title, and while it may still (so the counter reads "n / 6");
     without a title the path is five steps */
  const path = () => { const p = PATHS[isPro() ? 'pro' : 'student'];
    const card = S.cardMode ? S.cardMode === 'card' : !(readDone() && !readTitle()) && !!RD;
    return card ? p : p.filter((k) => k !== 'ccard'); };
  function startRead() {
    const sig = DEMO ? 'demo' : fileSig();
    if (RD && RD.sig === sig) return;
    RD = { sig, t0: Date.now(), res: null };
    if (!S.fromHeard) S.cardMode = undefined;   // new drawings: decide again (a cached read on the server costs nothing)
    const mine = RD;
    if (DEMO) {   // the demo simulates a read of the sample's sheets: a title and a location, no program written
      if (READMODE === 'off') { mine.res = { status: 'off' }; return; }
      setTimeout(() => { mine.res = READMODE === 'fail' ? { status: 'failed' } : READMODE === 'none' ? { status: 'empty', values: {} }
        : { status: 'done', values: { project_title: SAMPLE.name, location: 'Law Garden, Ahmedabad', program: null } }; }, READMODE === 'slow' ? 30000 : 1200);
      return;
    }
    if (!S.job || !API.readCard || VIEW) { mine.res = { status: 'off' }; return; }
    API.readCard(S.job).then((r) => { mine.res = r.ok && r.data ? r.data : { status: 'failed' }; });
  }
  const readDone = () => !!(RD && RD.res);
  const readTitle = () => readDone() && RD.res.status === 'done' && RD.res.values && RD.res.values.project_title ? RD.res.values : null;
  /* decide card or questions now (the read is back, or ran past its time); fills only the fields still empty */
  function settleCard() {
    if (S.cardMode) return;
    const v = readTitle();
    S.cardMode = v ? 'card' : 'questions';
    S.read = v ? { title: v.project_title || '', loc: v.location || '', prog: v.program || '' } : null;
    S.cardOk = null;   // [Yes] or [Not quite], once answered
    const pj = v && v.program ? progFromText(v.program) : -1;   // D119: a program read on the sheets pre-selects its option
    if (pj >= 0 && S.ans.prog === undefined) S.ans.prog = pj;
    track('studio/readcard/' + S.cardMode, 'Studio: title block ' + (v ? 'read from the sheets' : 'asked'));
    saveS();
  }
  /* the tap option a program read on the sheets matches (keywords), or -1 */
  const PROG_WORDS = [/hous|home|flat|apartment|residen|dwelling|dorm|hostel|vivienda|habita|logement|konut/i, /museum|gallery|theat|cultur|library|librar|exhibit|museo|museu|musée|müze|kütüphane|biblio/i,
    /school|college|universit|educat|campus|kindergarten|escuela|escola|école|okul/i, /communit|civic|neighbo|social cent|comunit|toplum/i,
    /office|commerc|retail|shop|market|workplace|mercado|bureau|ofis|çarşı/i, /hotel|restaurant|café|cafe|hospitality|resort|hostería|otel/i,
    /health|clinic|hospital|care|medical|salud|saúde|santé|sağlık/i, /mixed|multi-?use|uso mixto|uso misto|karma/i, /park|square|plaza|landscape|pavilion|public space|praça|meydan/i];
  const progFromText = (t) => PROG_WORDS.findIndex((re) => re.test(String(t || '')));
  const progLabel = () => { const a = ans('prog'); return typeof a === 'number' && QB.prog.o[a] ? QB.prog.o[a][3] : ''; };
  const workingTitle = () => { const m = making(); if (m === 'site') return 'Site analysis'; if (m === 'precedent') return 'Precedent study'; if (m === 'portfolio') return 'Portfolio page';
    const l = progLabel(); return !l || l === 'Other' ? 'Architecture project' : l === 'Community centre' ? 'Community centre' : l.split(' / ')[0].replace('Mixed use', 'Mixed-use') + ' project'; };
  /* on leaving the email step: wait for the read up to about 8 s from its start, then decide and go on */
  function decideCard(done) {
    if (S.cardMode) { done(); return; }
    if (RD && !RD.res && Date.now() - RD.t0 < READ_WAIT_MS) {
      const b = document.querySelector('[data-act="qnext"]');
      if (b) { b.disabled = true; b.textContent = 'Reading your sheets…'; }
      setTimeout(() => decideCard(done), 250);
      return;
    }
    settleCard();
    done();
  }
  const curKey = () => path()[S.q - 1];
  function qd(k) {
    const b = QB[k], o = isPro() && PRO[k];
    return o ? Object.assign({}, b, { q: o.q }, o.o0 ? { o: [[o.o0, b.o[0][1]]].concat(b.o.slice(1)) } : {}) : b;
  }
  const ans = (k) => S.ans[k] === undefined ? null : S.ans[k];
  /* C8 (D101): anyone can leave their name off the board (the tick on the name step, both paths); "where it is shown"
     and the firm question are no longer asked, so nothing ticks it for them */
  const unbranded = () => S.noName === true;
  /* the optional email step: the same address the payment step asks for (S.email), and the "about my board" tick */
  const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]{1,190}\.[A-Za-z]{2,}$/;
  const qEmail = () => String(S.email || '').trim().toLowerCase();
  const cardOk = () => ['name', 'title', 'loc', 'prog'].every((f) => (S.card[f] || '').trim());
  /* D82: the concept is the student's own words, used exactly as typed (or none: Studio plans from the drawings) */
  const concept = () => '';   // D120: no typed concept before payment any more (tapped idea chips instead; a brief file still counts)
  const briefs = () => DEMO ? (S.briefs || []) : (S.files || []).filter((f) => f.kind === 'brief').map((f) => f.original || f.name);
  /* the last question's button: on to the preview, or (paywall) on to pick a finish and pay */
  const LASTLABEL = () => PAYWALL ? 'Pick my finish' : 'See my preview';
  const conceptLabel = () => S.fromHeard ? (paid() ? 'Save my answers' : PAYWALL ? 'Back to pay' : 'Back to preview') : PAYWALL ? 'Pick my finish' : 'See my preview';
  /* D122 (owner, 17 Nov 2026): the last question has two groups of taps, up to five in all: themes (language.CHIPS, hints for
     the writer) and how to present it (making.FOCUS, each a real lever on the plan, the budgets, the board and the deck); then
     one of three ways to answer: AI decides (the default), your own words (printed as typed), or the brief / concept note */
  const CHIPS = ['Light', 'Landscape', 'Gathering', 'Heritage', 'Structure / material', 'Climate', 'Movement',
    'Community', 'Sustainability', 'Water', 'Craft', 'Context / site', 'Threshold', 'Memory'];   // D120, D122 (language.CHIPS)
  const OLD_CHIPS = CHIPS.slice(0, 7);   // what a server from before D122 takes (at most two)
  const FOCUS = [['diagrams', 'Focus on diagrams'], ['captions', 'Focus on captions'], ['text_heavy', 'Text-heavy'],
    ['image_led', 'Image-led, few words'], ['technical', 'Technical detail']];   // D122 (making.FOCUS)
  const IDEAS_MAX = 5, OWN_MAX = 200;
  const focusList = () => FOCUS.filter(([k]) => !(k === 'text_heavy' && making() === 'portfolio'));   // a portfolio page is few words
  const focusOn = () => (S.focus || []).filter((k) => focusList().some(([f]) => f === k));
  const themesOn = () => (S.chips || []).filter((c) => CHIPS.includes(c));
  const ideasN = () => themesOn().length + focusOn().length;
  const cmode = () => S.cmode || 'ai';   // nothing picked: AI decides
  const ownWords = () => String(S.own || '').replace(/\s+/g, ' ').trim();
  const norm = (s) => String(s).toLowerCase().replace(/[“”"’']/g, '').trim();
  /* older answers (the sample's, a saved intake) use older labels: D84 renamed "Re-render to Great", D102 "Keep mine / ours, clean up" */
  const RENAMED = { 're-render to great': 'transform them', 'keep mine, clean up': 'keep my design, polish it', 'keep ours, clean up': 'keep our design, polish it' };
  const normA = (s) => { const n = norm(s); return RENAMED[n] || n; };
  const V1 = ['where', 'word', 'aud', 'crit', 'hero', 'proud', 'pers', 'ai', 'words', 'proc'];
  function studentAnswers() {
    S.ans = { making: 0 }; S.oth = {};
    Object.values(P.intake).forEach((v, i) => { const k = V1[i], j = QB[k].o.findIndex((o) => norm(o[0]) === normA(v) || norm(o[0]).startsWith(normA(v))); if (j >= 0) S.ans[k] = j; });
    S.chips = ['Gathering', 'Heritage'];
    S.ans.prog = QB.prog.o.findIndex((o) => o[3] === 'Community centre');
    S.read = { title: SAMPLE.name, loc: 'Law Garden, Ahmedabad', prog: '' }; S.cardMode = 'card'; S.cardOk = true;
  }
  const said = (k) => { const a = ans(k); return a === null ? 'skipped' : a === 'other' ? '“' + S.oth[k] + '”' : qd(k).o[a][0]; };
  const heard = (k, fb) => { const a = ans(k); return a === null ? fb : a === 'other' ? 'Your words: “' + S.oth[k] + '”' : qd(k).o[a][1]; };
  const planImg = (k) => {
    if (!DEMO) {   // live: the student's own drawings, by how the plan uses them
      const pics = ((S.edit || {}).pictures || []).filter((p) => p.thumb), hero = pics.find((p) => p.id === (S.edit || {}).hero) || pics[0];
      const want = { crit: ['site', 'render'], room: ['site', 'render'], word: ['model', 'render'], stage: ['model', 'render'], words: ['concept', 'process'], proc: ['process', 'concept'] }[k] || [];
      const p = k === 'proud' ? hero : pics.find((x) => want.includes(x.use)) || hero;
      return p ? p.thumb : PLACE;
    }
    return k === 'proud' ? (ans('proud') !== null && ans('proud') !== 'other' && QB.proud.o[ans('proud')] ? QB.proud.o[ans('proud')][2] : 'board/hero.webp')
      : ({ crit: 'board/street.webp', room: 'board/street.webp', word: 'board/model-roof.webp', stage: 'board/model-roof.webp', words: 'board/fabric.webp', proc: 'board/sk1.webp' })[k] || 'board/hero.webp';
  };
  const tierFromAnswers = () => ans('ai') === 0 ? 'nice' : 'great';   // one Polish choice since 10 Nov 2026

  /* The answers as the API takes them (server/core/intake.py; prompts/INTAKE_QUESTIONS.md v2): the option's own words,
     {"other": text} for an Other box, nothing for a skipped question. */
  const AKEY = { student: { ai: 'q8_ai_rework' }, pro: { ai: 'q8_ai_rework' } };
  const plain = (s) => String(s).replace(/[“”"]/g, '').trim();
  function intakeBody() {
    const pro = isPro(), answers = {};
    QB.proud.o = proudOpts();
    Object.entries(AKEY[pro ? 'pro' : 'student']).forEach(([k, key]) => {
      const a = ans(k);
      if (a === null) return;
      if (a === 'other') { const t = (S.oth[k] || '').trim(); if (t) answers[key] = { other: t.slice(0, 300) }; return; }
      const o = qd(k).o[a];
      if (o) answers[key] = k === 'proud' ? (o[3] || o[0]) : plain(o[0]);
    });
    /* D118-D121: no name (typed in the editor after payment); the title and location only when the read's card was accepted;
       the program is the tapped label ("Other" for "Something else"); the concept is up to two tapped idea chips */
    const card = { program: progLabel() || 'Other' };
    if (S.cardOk === true && S.read) { if (S.read.title) card.project_title = S.read.title; if (S.read.loc) card.project_location = S.read.loc; }
    const body = { path: pro ? 'professional' : 'student', answers, card };
    if (making()) body.making = making();   // question 1 (D109): the server checks it against the path
    const th = themesOn().slice(0, IDEAS_MAX);   // D122: up to five taps in all, themes and focus together
    body.concept_chips = th;
    body.focus_chips = focusOn().slice(0, IDEAS_MAX - th.length);
    body.concept_mode = cmode();
    if (cmode() === 'own') body.concept_text = ownWords().slice(0, OWN_MAX);   // printed as typed; never an instruction
    if (EMAIL_RE.test(qEmail())) { body.email = qEmail(); body.email_optin = !!S.optin; body.email_terms = EMAIL_TERMS; }
    body.card_read = S.cardMode === 'card' ? 'card' : 'questions';   // D116: which the page showed; the server records what came from the read
    body.language = boardLang();   // D117: the board's language (the site and the emails stay in English)
    return body;
  }
  /* D117 (owner, 12 Nov 2026): the board's language, picked on the concept step ("Board in: English ▾"). Until the student
     picks, it is guessed from the words read on their sheets (title, location, program), then the browser's language, else English. */
  const LANGS = [['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['tr', 'Türkçe'], ['fr', 'Français']];
  const wordsRe = (words) => new RegExp('(?<!\\p{L})(?:' + words + ')(?!\\p{L})', 'giu');   // whole words, accents included
  const LANG_HINTS = {
    tr: [/[ğışİŞĞ]/gu, wordsRe('ve|bir|için|merkezi|evi|yurdu|kültür|okulu|kütüphanesi|kütüphane|konutları|konut|meydanı|meydan|camii|cami|müzesi|müze|parkı|mahallesi')],
    pt: [/[ãõ]|ção|ções/giu, wordsRe('do|da|dos|das|um|uma|com|centro|casa|escola|moradia|biblioteca|habitação|bairro|praça|cultural')],
    es: [/[ñ¿¡]|ción|ciones/giu, wordsRe('del|el|los|las|un|una|con|centro|casa|escuela|vivienda|biblioteca|barrio|plaza|cultural')],
    fr: [/[èêëœàùâ]/giu, wordsRe('du|des|le|les|un|une|avec|au|aux|centre|maison|école|logement|logements|bibliothèque|médiathèque|quartier|place')],
    en: [wordsRe('the|of|and|for|with|a|an|centre|center|house|school|library|housing|community|museum|market|hall|pavilion|park')] };
  function guessLang() {
    const r = S.read || (readTitle() ? { title: RD.res.values.project_title, loc: RD.res.values.location, prog: RD.res.values.program } : {});
    const t = [r.title, r.loc, r.prog].filter(Boolean).join(' ');   // what the read found on the sheets (nothing is typed now)
    const sc = {};
    Object.keys(LANG_HINTS).forEach((k) => { sc[k] = LANG_HINTS[k].reduce((n, re) => n + (t.match(re) || []).length, 0); });
    const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
    const best = Math.max(...Object.values(sc));
    if (best >= 2) {
      const top = Object.keys(sc).filter((k) => sc[k] === best);
      return top.includes(nav) ? nav : top[0];
    }
    return LANGS.some(([c]) => c === nav) ? nav : 'en';
  }
  const boardLang = () => S.lang || guessLang();
  const langPick = () => { const cur = boardLang();
    return '<div class="langpick"><label for="lang">Board in:</label><span class="langsel-wrap"><select id="lang" class="langsel" aria-label="Language of your board and deck">' +
      LANGS.map(([c, n]) => '<option value="' + c + '"' + (c === cur ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></span></div>'; };
  /* the other way: a saved intake (status "intake") back into the screens, e.g. on a new device from the receipt link */
  function fromIntake(it) {
    if (!it) return;
    /* an intake from before question 1 had no `making`: a practice's reads as a client presentation, a student's as a jury board */
    const mk = MAKING.indexOf(it.making || (it.path === 'professional' ? 'client' : 'jury'));
    S.ans = { making: mk >= 0 ? mk : 0 }; S.oth = {};
    QB.proud.o = proudOpts();
    Object.entries(AKEY[it.path === 'professional' ? 'pro' : 'student']).forEach(([k, key]) => {
      const v = it[key];
      if (v === undefined || v === null || v === '') return;
      if (typeof v === 'object') { S.ans[k] = 'other'; S.oth[k] = v.other || v.text || ''; return; }
      const j = qd(k).o.findIndex((o) => norm(o[3] || o[0]) === norm(v) || norm(o[0]) === normA(v));
      if (j >= 0) S.ans[k] = j; else { S.ans[k] = 'other'; S.oth[k] = v; }
    });
    const c = it.card || {};
    S.card = { name: c.name || '', title: c.project_title || '', loc: c.project_location || '', prog: c.program || '' };
    const pj = QB.prog.o.findIndex((o) => o[3] === c.program);
    if (pj >= 0) S.ans.prog = pj; else if (c.program) { const g = progFromText(c.program); S.ans.prog = g >= 0 ? g : QB.prog.o.length - 1; }
    S.chips = (it.concept_chips || []).filter((c) => CHIPS.includes(c)).slice(0, IDEAS_MAX);
    S.focus = (it.focus_chips || []).filter((k) => FOCUS.some(([f]) => f === k));   // D122
    S.cmode = it.concept_mode || (it.concept_text ? 'own' : null); S.own = it.concept_text || '';
    if (c.project_title) { S.read = { title: c.project_title, loc: c.project_location || '', prog: '' }; S.cardOk = true; }
    if (typeof it.no_name === 'boolean') S.noName = it.no_name;
    if (it.language) S.lang = it.language;   // D117
    if (it.card_source && it.card_source.shown) S.cardMode = it.card_source.shown === 'card' ? 'card' : 'questions';   // D116
  }

  /* Demo only: put the typed title block and the chosen concept onto the sample board and deck (live, the build
     does this). Only the four typed facts show in the title block; unbranded entries drop the name. */
  function applyIntake() {
    const np = F.clone(P), c = S.card, pages = [np.board].concat(np.slides), orig = freshP();
    const T = (pg, pred) => pg.texts.find(pred);
    /* D118-D121: the name is a red [Your name] placeholder until the editor; an unaccepted read leaves a working title */
    const acc = S.cardOk === true && S.read, PHC = '#D33A2C';
    const ph = (v, p) => v ? [v, false] : ['[' + p + ']', true];
    {
      const [title, tph] = ph(acc ? S.read.title : '', workingTitle()), old = np.tbTitle || SAMPLE.name;
      if (title !== old) pages.forEach((pg) => pg.texts.forEach((t) => (t.paras || []).forEach((p) => p.runs.forEach((r) => { r.t = r.t.split(old).join(title).split(old.toUpperCase()).join(title.toUpperCase()); }))));
      np.tbTitle = title;
      const pl = progLabel(), prog = pl && pl !== 'Other' ? pl : '';
      const rows = [[isPro() ? 'Architect' : 'Student'].concat(ph('', isPro() ? 'Your name or firm' : 'Your name')), ['Project', title, tph],
        ['Location'].concat(ph(acc ? S.read.loc : '', 'Project location')), ['Program'].concat(ph(prog, 'Program'))].filter((r, i) => i || !unbranded());
      const info = T(np.board, (t) => t.kind === 'info');
      if (info) info.rows = rows.map(([k, v, isPh]) => ({ k, v, ph: !!isPh }));
      np.slides.forEach((sl) => {
        const fr = sl.texts.filter((t) => t.name === 'info' && t.paras);
        if (fr.length === 2) {
          const kp = fr[0].paras[0], vp = fr[1].paras.find((p) => p.runs[0].c !== '#D33A2C') || fr[1].paras[0];
          fr[0].paras = rows.map(([k]) => Object.assign({}, kp, { runs: [Object.assign({}, kp.runs[0], { t: k.toUpperCase() })] }));
          fr[1].paras = rows.map(([, v, isPh]) => Object.assign({}, vp, { runs: [Object.assign({}, vp.runs[0], { t: v, c: isPh ? PHC : '#1D1D1B' })] }));
        }
        sl.texts.filter((t) => t.name === 'credits').forEach((t) => {
          const r0 = t.paras[0].runs[0], sep = t.paras[0].runs.find((r) => r.t.trim() === '·') || r0;
          const parts = rows.filter(([k]) => k !== 'Project').map(([, v]) => v);
          t.paras = [Object.assign({}, t.paras[0], { runs: [].concat(...parts.map((v, i) => (i ? [Object.assign({}, sep)] : []).concat([Object.assign({}, r0, { t: v, c: '#1D1D1B' })]))) })];
        });
      });
    }
    /* the concept heads the board's concept text and the deck's concept slide */
    const cs = np.slides.find((sl) => sl.texts.some((t) => t.name === 'section' && /CONCEPT/.test(t.paras[0].runs.map((r) => r.t).join(''))));
    const spots = [[np.board, T(np.board, (t) => t.name === 'concept'), 1]].concat(cs ? [[cs, T(cs, (t) => t.name === 'lead'), 0]] : []);
    spots.forEach(([pg, t, pi]) => {
      if (!t) return;
      const o = (pg.kind === 'board' ? orig.board : orig.slides.find((x) => x.n === pg.n)).texts.find((x) => x.id === t.id);
      const txt = concept() || o.paras[pi].runs.map((r) => r.t).join('');
      t.paras[pi] = Object.assign({}, t.paras[pi], { runs: [Object.assign({}, t.paras[pi].runs[0], { t: txt })] });
    });
    setP(np, 'Title block and concept');
  }

  /* ---------------------------------------------------------- routing */
  const SCREENS = ['home', 'upload', 'q', 'heard', 'planning', 'plan', 'price', 'making', 'result', 'edit', 'files', 'share'];
  const LEGAL = ['terms', 'privacy', 'refund'];
  function go(screen, quiet) {
    if (ed && ed.editing) ed.stopEdit();
    const before = STEP[S.screen];
    S.screen = screen; saveS();
    if (!VIEW) try { history.replaceState(null, '', location.pathname + (DEMO ? '?demo=1' : '') + '#' + screen); } catch (e) { /* sandboxed */ }
    render();
    window.scrollTo(0, 0);
    if (STEP[screen] > before && !quiet) {
      const chip = document.querySelectorAll('.steps span.done')[before];
      if (chip) chip.classList.add('justdone');
      confetti();
    }
  }
  function confetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cs = getComputedStyle(document.documentElement);
    const cols = ['--coral', '--lime', '--sun', '--lilac', '--ink'].map((v) => cs.getPropertyValue(v).trim() || '#FF5A36');
    const c = document.createElement('canvas'), dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr; c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const bits = Array.from({ length: 110 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.32, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4,
      r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35, s: 6 + Math.random() * 7, k: Math.floor(Math.random() * 3), col: cols[Math.floor(Math.random() * cols.length)] }));
    const t0 = performance.now();
    (function frame(t) {
      const age = t - t0; g.clearRect(0, 0, W, H); g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1100) / 600);
      for (const b of bits) {
        b.vy += 0.42; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.col; g.strokeStyle = cs.getPropertyValue('--line').trim() || '#1B1A17'; g.lineWidth = 1.2;
        g.beginPath();
        if (b.k === 0) g.rect(-b.s / 2, -b.s / 2, b.s, b.s);
        else if (b.k === 1) { g.moveTo(0, -b.s / 1.6); g.lineTo(b.s / 1.8, b.s / 2.2); g.lineTo(-b.s / 1.8, b.s / 2.2); g.closePath(); }
        else { g.moveTo(-b.s / 2, b.s / 2); g.lineTo(-b.s / 2, 0); g.arc(0, 0, b.s / 2, Math.PI, 0); g.lineTo(b.s / 2, b.s / 2); g.closePath(); }
        g.fill(); g.stroke(); g.restore();
      }
      if (age < 1700) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }
  const STEP = PAYWALL ? { home: -1, upload: 0, q: 1, heard: 1, planning: 2, plan: 2, price: 2, making: 2, result: 3, edit: 3, files: 4, share: 5 }
    : { home: -1, upload: 0, q: 1, heard: 1, planning: 2, plan: 2, price: 3, making: 3, result: 4, edit: 4, files: 5, share: 6 };
  const PAYAT = STEP.price;   // the step number of the pay screen (3 with a preview, 2 without)
  function top() {
    const n = STEP[S.screen], back = (i) => i < n && n <= PAYAT && !paid() && (i < 2 || DEMO || PV);
    const steps = (PAYWALL ? ['Upload', 'Questions', 'Pay', 'Edit', 'Download', 'Share'] : ['Upload', 'Questions', 'Preview', 'Pay', 'Edit', 'Download', 'Share']).map((t, i) => '<span class="' + (i < n ? 'done' : i === n ? 'now' : '') + (back(i) ? ' back' : '') + '"' + (back(i) ? ' data-act="go" data-s="' + ['upload', 'q', 'plan'][i] + '" role="button" tabindex="0" title="Go back to ' + t + '"' : '') + '>' + (i < n ? '✓ ' : '') + t + '</span>').join('');
    return '<header class="top"><a class="logo" href="#home" data-act="home"><i aria-hidden="true">✦</i>Studio FGA</a><nav class="steps hide-phone" aria-label="Steps">' + steps +
      '</nav><span class="spacer"></span>' + (DEMO ? '<span class="chip sun">DEMO · SAMPLE PROJECT</span>' : '') + SHAREBTN + '</header>';
  }

  /* ---------------------------------------------------------- shared parts (landing and app use the same pieces) */
  const SPARK = '<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>';
  const shiny = (act, title, small, extra) => '<button class="btn shiny' + (extra ? ' ' + extra : '') + '" data-act="' + act + '">' + SPARK + '<span class="cta"><b>' + title + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</span><span class="arrow" aria-hidden="true">→</span></button>';
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  /* part: 'key' = only the magic part, 'rest' = only the six tiles, none = all */
  function getsData(tier, nSl) {
    const ai = tier === 'great' ? ['Up to 15 new images', 'Hero view, plans, sections and diagrams, redrawn by AI']
      : tier === 'nice' ? ['Up to 10 new images', 'Your key views, plan, section and elevation rendered by AI, the rest cleaned up']
      : ['Up to 15 new images', 'Hero view, plans, sections and diagrams, redrawn by AI (up to 10 with Polish)'];
    const gets = [[ai[0], ai[1], 'key'], ['A1 board, print-ready', '594 × 841 mm on a clean grid'], ['Jury deck, ' + (nSl || 13) + ' slides', 'Contents first, one idea per slide'],
      ['Story and captions written', 'From your answers, checked against your drawings'], ['Labels, scale bars and north', 'Titles and drawing labels done for you'],
      ['Files you can keep editing', 'PDF, PowerPoint and InDesign'], [PAYWALL ? 'Ready in about 5–7 minutes' : tier === 'nice' ? 'Ready in under 10 minutes' : tier === 'great' ? 'Ready in about 5 minutes' : 'Ready in minutes', 'Free redo or money back within 7 days']];
    return gets.map((g, i) => [g[0], g[1], g[2] || '', ['spark', 'board', 'deck', 'text', 'north', 'files', 'clock'][i]]);
  }
  function getsList(tier, nSl, part) {
    const gets = getsData(tier, nSl);
    const pick = part === 'key' ? gets.slice(0, 1) : part === 'rest' ? gets.slice(1) : gets;
    return '<ul class="gets">' + pick.map((g) => '<li' + (g[2] ? ' class="key"' : '') + '>' + TICK + '<div>' + (g[2] ? '<em class="keytag">✦ The magic part</em>' : '') + '<b>' + g[0] + '</b><span>' + g[1] + '</span></div></li>').join('') + '</ul>';
  }
  /* line icons for the buying panel */
  const DI = { spark: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
    board: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7h8M8 10.5h4M13.5 10.5H16v5h-2.5zM8 14h4M8 17.5h8"/>', deck: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M7 9h6M7 12h4M12 17v4M8 21h8"/>',
    text: '<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>', north: '<path d="M3 18h12M3 16v4M7.5 16.5v3M11 16v4M15 16v4"/><path d="M18.5 3l2.5 7-2.5-1.6L16 10z"/>',
    files: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 19h3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    noacct: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/><path d="M3 3l18 18"/>', redo: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' };
  const dic = (k) => '<svg class="dic" viewBox="0 0 24 24" aria-hidden="true">' + DI[k] + '</svg>';
  const TRUST = () => '<ul class="trust"><li>' + dic('noacct') + 'No account needed</li><li>' + dic('redo') + 'Free redo or money back</li><li>' + dic('lock') + 'Secure checkout · Dodo Payments</li></ul>';
  /* board and deck side by side at equal weight (owner: "Deck & board both are important") */
  /* m: which model the thumbnails draw ('h' the sample, 'v' the preview, '' the project) */
  function sheets(nShow, extra, m) {
    const M = modelOf(m), mm = m ? ' data-m="' + m + '"' : '';
    const sl = F.visibleSlides(M), show = nShow ? sl.slice(0, nShow) : sl;
    return '<div class="sheets"><figure class="sbox"><figcaption class="kicker">A1 board</figcaption><div class="sth" data-mini="board"' + mm + ' data-w="340" data-fit="1"></div>' + (extra || '') + '</figure>' +
      '<figure class="sbox"><figcaption class="kicker">Jury deck · ' + sl.length + ' slides</figcaption><div class="sgrid' + (nShow ? ' wide' : '') + '">' +
      show.map((x) => '<div><div class="sth" data-mini="slide:' + x.n + '"' + mm + ' data-w="170" data-fit="1" data-min="60"></div></div>').join('') + '</div></figure></div>';
  }
  const modelOf = (m) => m === 'h' ? HP : m === 'v' ? Q() : P;
  const didCards = () => '<div class="didgrid">' + DID.map(([b, a, t, d]) => '<figure class="pair"><div class="pimgs"><div class="ldwrap"><img src="' + HP.base + b + '" alt="Before: ' + esc(t) + '" width="4" height="3" loading="lazy" decoding="async">' + LDOV('xs') + '<em>Before</em></div><span class="parrow" aria-hidden="true">→</span><div class="ldwrap"><img src="' + HP.base + a + '" alt="After: ' + esc(t) + '" width="4" height="3" loading="lazy" decoding="async">' + LDOV('xs') + '<em class="after">After</em></div></div><figcaption><b>' + t + '</b><span>' + d + '</span></figcaption></figure>').join('') + '</div>';
  /* "about ₹950" beside a dollar price, in the visitor's own currency (owner, 5 Nov 2026). The country comes from
     the time zone first (many Indian students run en-US browsers), then the browser language. Rates: config.js. */
  const FX = (() => {
    try {
      const rates = (window.STUDIO_FX || {}).perUSD || {};
      const TZC = { 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Zurich': 'CH',
        'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ',
        'Europe/Budapest': 'HU', 'Europe/Bucharest': 'RO', 'Europe/Istanbul': 'TR', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA',
        'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM', 'Asia/Amman': 'JO', 'Africa/Cairo': 'EG',
        'Africa/Casablanca': 'MA', 'Asia/Karachi': 'PK', 'Asia/Dhaka': 'BD', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP',
        'Asia/Colombo': 'LK', 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Jakarta': 'ID', 'Asia/Bangkok': 'TH',
        'Asia/Manila': 'PH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW',
        'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Africa/Lagos': 'NG', 'Africa/Nairobi': 'KE', 'Africa/Johannesburg': 'ZA',
        'America/Mexico_City': 'MX', 'America/Sao_Paulo': 'BR', 'America/Bogota': 'CO', 'America/Santiago': 'CL',
        'America/Argentina/Buenos_Aires': 'AR', 'America/Lima': 'PE', 'Pacific/Auckland': 'NZ' };
      const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
      const CUR = { IN: 'INR', GB: 'GBP', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON',
        TR: 'TRY', AU: 'AUD', NZ: 'NZD', CA: 'CAD', MX: 'MXN', BR: 'BRL', CO: 'COP', CL: 'CLP', AR: 'ARS', PE: 'PEN', SG: 'SGD',
        MY: 'MYR', ID: 'IDR', TH: 'THB', PH: 'PHP', VN: 'VND', CN: 'CNY', HK: 'HKD', TW: 'TWD', JP: 'JPY', KR: 'KRW', AE: 'AED',
        SA: 'SAR', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR', JO: 'JOD', EG: 'EGP', MA: 'MAD', PK: 'PKR', BD: 'BDT', NP: 'NPR',
        LK: 'LKR', NG: 'NGN', KE: 'KES', ZA: 'ZAR' };
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
      const fromLang = langs.map((l) => (/^[a-z]{2,3}[-_]([A-Z]{2})\b/.exec(l) || [])[1]).find(Boolean);
      let cc = TZC[tz] || (/^Australia\//.test(tz) ? 'AU' : '');
      if (!cc && /^Europe\//.test(tz) && fromLang && EURO.includes(fromLang)) cc = fromLang;
      if (!cc && /^Europe\//.test(tz) && !fromLang) cc = 'DE';   // a euro-zone time zone with no region in the language
      if (!cc && !/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage)|^Pacific\/Honolulu/.test(tz)) cc = fromLang || '';
      if (cc === 'CA' && !/^America\//.test(tz)) cc = '';
      const cur = EURO.includes(cc) ? 'EUR' : CUR[cc];
      const rate = cur && rates[cur];
      if (!rate) return null;
      const loc = 'en-' + (cur === 'EUR' && !EURO.includes(cc) ? 'IE' : cc);   // English page, local symbol, Latin digits
      const nf = new Intl.NumberFormat(loc, { style: 'currency', currency: cur, maximumFractionDigits: 0, minimumFractionDigits: 0 });
      const friendly = (v) => { const step = v < 100 ? 1 : v < 500 ? 10 : v < 5000 ? 50 : v < 50000 ? 100 : 1000; return Math.max(step, Math.round(v / step) * step); };
      return { cur, fmt: (v) => nf.format(v), about: (usd) => nf.format(friendly(usd * rate)) };
    } catch (e) { return null; }
  })();
  /* a country with its own price in Dodo (window.STUDIO_LOCAL_PRICES) shows that exact price; others show "about" */
  const LOCALP = window.STUDIO_LOCAL_PRICES || {};
  const LOCALTAX = window.STUDIO_LOCAL_TAX || {};
  const aboutLocal = (usd) => {
    if (!FX) return '';
    const tier = usd === PRICE.nice ? 'nice' : usd === PRICE.great ? 'great' : null, fixed = tier && LOCALP[FX.cur] && LOCALP[FX.cur][tier];
    const tx = LOCALTAX[FX.cur];
    if (fixed && tx) return '<span class="fx">' + FX.fmt(Math.round(fixed * (1 + tx.rate))) + ' incl. ' + tx.label + '</span>';   // what Dodo's checkout totals, so no surprise
    return fixed ? '<span class="fx">' + FX.fmt(fixed) + ' in ' + (FX.cur === 'INR' ? 'India' : 'your country') + '</span>' : '<span class="fx">about ' + FX.about(usd) + '</span>';
  };
  const taxNote = () => FX && LOCALTAX[FX.cur] && LOCALP[FX.cur] ? LOCALTAX[FX.cur].label + ' is included in the price shown.' : 'Local tax is added at checkout where it applies.';
  const TIERS = { nice: ['Polish', PRICE.nice], great: ['Transform', PRICE.great] };

  /* ---------- the pricing card (owner, 17 Nov 2026: detail that shows what the money pays for). One design for the landing's
     Pricing and the pay screen. HONESTY: every line is what the studio pipeline does today (studio repo, read 17 Nov 2026):
     the AI image counts (config.TIER_NEW_IMAGES), the models (config.FAL_ENDPOINTS, IMAGE_JOBS, HAIKU / SONNET), the ladder
     (basics.treatment: Polish never re-renders plans or sections), upscaling (build.gate_upscale, SeedVR2), the deck length
     (config.DECK_SLIDES; making.py portfolio 5-8), 6 images at once (config.FAL_PARALLEL), best of up to 3 (config.BEST_OF,
     degraded by spend.py when an order runs short, hence "up to"), the art director (config.ART_DIRECTOR_ROUNDS), 5-7 minutes
     (DECISIONS D108), the guarantee (legal/refund.md). Change a line only when the pipeline changes. No costs, caps or
     margins here, no "most popular" (there are no sales to rank), no testimonials. */
  const LADDER = [['Clean up', 'lime'], ['Re-render views', 'sun'], ['Re-render plans & sections', 'coral']];
  const TCARD = {
    nice: { promise: 'Your own drawings, cleaned up and finished.', amt: 'Up to 10 new AI images', reach: 2,
      amtSub: 'Missing drawings, new views and your renders, polished',
      rows: [['A1 board, print-ready', '594 × 841 mm'], ['Jury deck, 10–15 slides', '5–8 for a portfolio page'],
        ['Missing plan or section drawn from your files', 'Building projects; not for a site analysis or precedent study', 'hl'], ['Story, captions, labels, scale bars and north'],
        ['Small pictures upscaled for print', 'SeedVR2, 2–4×'], ['Board in English, Spanish, Portuguese, Turkish or French'],
        ['Edit in your browser', 'PDF and PowerPoint, plus an InDesign file']],
      speed: [['Ready in about 5–7 minutes'], ['Up to 6 images made at once'], ['Hero and key views: best of up to 3 tries'],
        ['An AI art director checks the board and deck']] },
    great: { tag: 'Most new images', promise: 'Your drawings re-rendered, plus more new ones.', amt: 'Up to 15 new AI images', reach: 3,
      amtSub: '5 more than Polish, for re-renders, new views and diagrams',
      note: 'Plans and sections are re-rendered when you answer “Transform them” or “Surprise me” (not for a site analysis or precedent study).',
      plus: 'Only in Transform:',
      incl: ['A1 board', 'Jury deck', 'Missing plan or section drawn', 'Story, captions and labels', 'Upscaled for print', '5 board languages', 'Editor, PDF, PowerPoint', 'Ready in 5–7 min'],
      rows: [['Your hero, plans, sections and model photos re-rendered', '', 'hl'], ['New diagrams in the same family'],
        ['More analysis diagrams for a precedent study']] }
  };
  const tcRow = ([b, s, hl]) => '<li' + (hl ? ' class="tc-hl"' : '') + '>' + TICK + '<span><b>' + b + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></li>';
  /* mode 'land': a Start button that pre-picks the tier; 'pay': the card picks the tier (data-act="tier") */
  function tierCard(k, mode, sel) {
    const c = TCARD[k], [name, price] = TIERS[k], other = TIERS.nice[0];
    const ladder = '<div class="tc-blk"><p class="tc-lab">How far it goes</p><div class="tc-chips">' + LADDER.map(([t, col], i) => '<span class="lchip ' + (i < c.reach ? col : 'off') + '">' + t + (i < c.reach ? '' : '<span class="sr"> (not in ' + name + ')</span>') + '</span>').join('') + '</div>' +
      (c.note ? '<p class="tc-note">' + c.note + '</p>' : '') + '</div>';
    const models = '<div class="tc-blk"><p class="tc-lab">Image models</p><div class="tc-chips"><span class="mchip sun">Nano Banana 2</span><span class="mchip lilac">Seedream 4.5</span><span class="mchip lime">Qwen Image Edit</span></div>' +
      '<p class="tc-lab">Reads your sheets and writes</p><div class="tc-chips"><span class="mchip coral">Claude Sonnet 5.5</span><span class="mchip coral">Claude Haiku 5.5</span></div></div>';
    const btn = mode === 'pay' ? '<button class="btn tc-btn' + (sel ? ' on' : '') + '" data-act="tier" data-t="' + k + '" aria-pressed="' + !!sel + '">' + (sel ? TICK + name + ' picked' : 'Pick ' + name) + '</button>'
      : '<button class="btn tc-btn" data-act="start" data-t="' + k + '">Start with ' + name + '</button>';
    return '<div class="tc' + (sel ? ' sel' : '') + (mode === 'land' && c.tag ? ' feat' : '') + '"' + (mode === 'pay' ? ' data-act="tier" data-t="' + k + '"' : '') + '>' + (c.tag ? '<span class="tc-tag">' + c.tag + '</span>' : '') +
      '<div class="tc-head"><span class="kicker">' + name + '</span><span class="price">' + usd(price) + '</span>' + aboutLocal(price) +
      '<p class="tc-promise">' + c.promise + '</p></div>' +
      '<div class="tc-body">' +
      /* owner, 17 Nov 2026: make it obvious that Transform's price includes all of Polish */
      (c.incl ? '<div class="tc-incl"><p class="tc-incl-h">' + TICK + 'Everything in ' + other + ', included</p><p class="tc-incl-s">' + c.incl.join(' · ') + '</p></div>' : '') +
      '<div class="tc-amt"><b>' + SPARK + c.amt + '</b><small>' + c.amtSub + '</small></div>' + models + ladder +
      (c.plus ? '<p class="tc-plus">' + c.plus + '</p>' : '') +
      '<ul class="tc-rows">' + c.rows.map(tcRow).join('') + '</ul>' +
      (c.speed ? '<p class="tc-lab">How it’s made</p><ul class="tc-rows">' + c.speed.map(tcRow).join('') + '</ul>' : '') +
      '<div class="tc-foot"><p class="tc-guar">' + dic('redo') + 'One free redo, or money back within 7 days</p>' + btn + '</div></div></div>';
  }

  /* ---------- composition preview (rule 26, D85; owner picked option 2 on 28 Oct, prototype b6c744c..d9a1f66).
     The final layout: slots from the student's drawings are shown faded with a bold label and an AI mark, slots
     AI Studio will create are grey "· new" boxes, text slots are placeholder lines. Live data: the status's
     preview.composition (server/README.md, "The composition"); x, y, w, h are fractions of the page. The demo uses
     the prototype's mock on the sample sheets (`crop` is a demo-only extra so one sheet can show the right part). */
  let COMP = null, COMPSRC = null;
  const CONCEPT_NOTE = () => concept() || (DEMO ? (P.board.texts.find((x) => x.id === 'b-concept') || { paras: [{ runs: [] }, { runs: [] }] }).paras[1].runs.map((r) => r.t).join('') : '');
  const noteOf = (sd) => typeof sd.note === 'string' ? sd.note : sd.note ? CONCEPT_NOTE() : '';
  function composition() {
    if (DEMO) return COMP || (COMP = demoComposition());
    const c = ST && ST.preview && ST.preview.composition;
    if (c && c.board && c.deck) {
      if (COMPSRC !== c) {
        COMPSRC = c;
        const dw = c.deck.w_mm || 338.667, dh = c.deck.h_mm || 190.5;
        COMP = { board: { slots: c.board.slots || [], ratio: (c.board.w_mm || 594) / (c.board.h_mm || 841), h_mm: c.board.h_mm || 841 },
          deck: { ratio: dw / dh, h_mm: dh, slides: (c.deck.slides || []).map((x, i) => ({ n: x.n || i + 1, title: x.title || '', kind: x.kind || '', contents: x.contents || [], note: x.note || null, slots: x.slots || [] })) },
          basics: c.basics || [] };
      }
      return COMP;
    }
    return compFromSketch();
  }
  /* an older server without `composition`: the same picture made from the plan's sketch */
  function compFromSketch() {
    const M = PV;
    if (!M) return { board: { slots: [], ratio: 594 / 841, h_mm: 841 }, deck: { ratio: 16 / 9, h_mm: 190.5, slides: [] } };
    const of = (pg) => pg.slots.map((sl) => { const c = pg.contents[sl.content]; return { label: c.alt || 'Drawing', role: '', source: 'student', image_url: c.src, x: sl.x / pg.w, y: sl.y / pg.h, w: sl.w / pg.w, h: sl.h / pg.h }; })
      .concat(pg.texts.map((t) => ({ label: NAMES[t.name] || 'Text', role: t.name === 'title' ? 'title' : 'text', source: 'text', image_url: null, x: t.x / pg.w, y: t.y / pg.h, w: t.w / pg.w, h: (t.maxH || 10) / pg.h })));
    return { board: { slots: of(M.board), ratio: 594 / 841, h_mm: 841 }, deck: { ratio: 16 / 9, h_mm: 190.5, slides: M.slides.map((pg) => { const m = (M.slideMeta || {})[pg.n]; return { n: pg.n, title: m ? m.label : 'Cover', kind: m ? m.role : 'cover', contents: [], note: null, slots: of(pg) }; }) } };
  }
  function demoComposition() {
    const BW = P.board.w, BH = P.board.h, raw = (f) => P.base + 'raw/' + f;
    const at = (o) => ({ x: o.x / BW, y: o.y / BH, w: o.w / BW, h: (o.h || o.maxH) / BH });
    const img = (id, label, role, source, file, crop) => Object.assign(at(P.board.slots.find((x) => x.id === id)), { label, role, source, image_url: file ? raw(file) : null, crop });
    const txt = (id, label, role) => Object.assign(at(P.board.texts.find((x) => x.id === id)), { label, role, source: 'text', image_url: null });
    const board = { ratio: BW / BH, h_mm: BH, slots: [txt('b-title', 'Title', 'title'), txt('b-info', 'Title block', 'info'), img('b-hero', 'Hero render', 'render', 'create'),
      txt('b-concept', 'Concept', 'concept'), txt('b-story', 'Story', 'text'), txt('b-ideas', 'Three ideas', 'text'),
      img('b-sk1', 'Sketch', 'process', 'student', 'sheet-3.webp', [.228, .036, .474, .338]), img('b-sk2', 'Sketch', 'process', 'student', 'sheet-3.webp', [.228, .36, .474, .66]),
      img('b-sk3', 'Sketch', 'process', 'student', 'sheet-3.webp', [.228, .68, .474, .98]), img('b-fabric', 'Concept diagram', 'concept', 'student', 'sheet-3.webp', [.609, .07, .987, .25]),
      img('b-elev', 'Elevation', 'elevation', 'create'), img('b-model-court', 'Model photo', 'model', 'student', 'sheet-3.webp', [.609, .507, .987, .74]),
      img('b-model-fabric', 'Model photo', 'model', 'student', 'sheet-3.webp', [.609, .75, .987, .99]), img('b-model-roof', 'Model photo', 'model', 'student', 'sheet-5.webp', [.176, .548, .647, .99]),
      img('b-site', 'Site plan', 'site', 'student', 'sheet-1.webp', [.15, .225, .578, .97]), img('b-plan', 'Plan', 'plan', 'student', 'sheet-6.webp'),
      img('b-section', 'Section', 'section', 'student', 'sheet-5.webp', [.005, .028, .995, .524]), img('b-street', 'Section perspective', 'view', 'create')] };
    const S_ = (label, role, source, x, y, w, h, file, crop) => ({ label, role, source, x, y, w, h, image_url: file ? raw(file) : null, crop });
    const T_ = (label, x, y, w, h, role) => S_(label, role || 'text', 'text', x, y, w, h);
    const head = T_('Title', .04, .07, .5, .14, 'heading');
    const slides = [
      ['Cover', 'cover', ['Hero render · new', 'Project title and title block'], [S_('Hero render', 'render', 'create', .04, .08, .56, .84), T_('Title', .64, .1, .32, .26, 'title'), T_('Title block', .64, .7, .32, .18, 'info')]],
      ['Contents', 'contents', ['The sections, numbered'], [T_('Contents', .06, .1, .88, .78)]],
      ['Brief & program', 'brief', ['Brief note', '1 brief sheet'], [head, T_('Brief', .04, .3, .38, .55), S_('Brief sheet', 'brief', 'student', .48, .3, .48, .55, 'sheet-2.webp')]],
      ['Site & context', 'site', ['1 site plan', 'Site note'], [head, S_('Site plan', 'site', 'student', .36, .24, .6, .7, 'sheet-1.webp', [.15, .225, .578, .97]), T_('About the site', .04, .62, .28, .28)]],
      ['Concept', 'concept', ['Concept note', '1 concept diagram'], [head, S_('Concept diagram', 'concept', 'student', .36, .26, .6, .5, 'sheet-3.webp', [.609, .07, .987, .25]), T_('Concept', .04, .3, .28, .4, 'concept')]],
      ['Process', 'process', ['2 sketches', '1 model photo'], [head, S_('Sketch', 'process', 'student', .04, .32, .29, .5, 'sheet-3.webp', [.228, .036, .474, .338]), S_('Sketch', 'process', 'student', .355, .32, .29, .5, 'sheet-3.webp', [.228, .36, .474, .66]), S_('Model photo', 'model', 'student', .67, .32, .29, .5, 'sheet-3.webp', [.609, .507, .987, .74])]],
      ['Plans', 'plan', ['1 plan', 'Plan note'], [head, S_('Plan', 'plan', 'student', .36, .1, .6, .84, 'sheet-6.webp'), T_('About the plan', .04, .62, .28, .28)]],
      ['Sections', 'section', ['1 section', 'Section note'], [head, S_('Section', 'section', 'student', .04, .27, .92, .5, 'sheet-5.webp', [.005, .028, .995, .524]), T_('About the section', .04, .82, .5, .1)]],
      ['Elevations', 'elevation', ['1 elevation · new'], [head, S_('Elevation', 'elevation', 'create', .04, .3, .92, .48), T_('About the elevation', .04, .82, .5, .1)]],
      ['Views', 'views', ['1 entrance view', '1 model photo', '1 interior view · new'], [S_('Entrance view', 'render', 'student', .04, .08, .6, .84, 'sheet-4.webp'), S_('Model photo', 'model', 'student', .68, .08, .28, .4, 'sheet-5.webp', [.176, .548, .647, .99]), S_('Interior view', 'render', 'create', .68, .52, .28, .4)]],
      ['Axonometric', 'axonometric', ['1 axonometric · new', 'Structure note'], [head, S_('Axonometric', 'axonometric', 'create', .36, .1, .6, .84), T_('How it stands', .04, .62, .28, .28)]],
      ['Closing', 'closing', ['Hero render', 'The three ideas'], [S_('Hero render', 'render', 'create', 0, 0, 1, 1), T_('Three ideas', .05, .58, .5, .32)]]
    ].map(([title, kind, contents, slots], i) => ({ n: i + 1, title, kind, contents, note: kind === 'concept', slots }));
    return { board, deck: { ratio: 16 / 9, h_mm: 190.5, slides } };
  }
  /* the deck's order and left-out slides. Demo: kept here. Live: a slide that matches one of the plan's slides is left
     out through the plan (PUT /jobs/{id}/plan), so the build follows it; the others (cover, contents, new basics) stay. */
  function editOf(sd) {
    if (DEMO || !PV || !PV.slideMeta) return null;
    const metas = Object.values(PV.slideMeta), norm2 = (x) => String(x || '').toLowerCase();
    const m = metas.find((x) => norm2(x.role) === norm2(sd.kind)) || metas.find((x) => norm2(x.label) === norm2(sd.title) || norm2(x.title) === norm2(sd.title));
    return m || null;
  }
  const isOff = (sd) => { if (DEMO) return (S.pvOff || []).includes(sd.n); const m = editOf(sd); return !!(m && PV.slideOff.includes(m.n)); };
  const pvSlides = () => { const all = composition().deck.slides, ord = (S.pvOrder && S.pvOrder.length === all.length && all.every((x) => S.pvOrder.includes(x.n))) ? S.pvOrder : all.map((x) => x.n);
    return ord.map((n) => all.find((x) => x.n === n)); };
  const pvOn = () => pvSlides().filter((x) => !isOff(x));
  function compCounts(c) {
    const yours = {}, made = {}, byTier = { polish: {}, transform: {} };
    [c.board.slots].concat(c.deck.slides.map((x) => x.slots)).forEach((list) => list.forEach((sl) => {
      if (sl.source === 'student') yours[sl.image_url ? String(sl.image_url).split('?')[0] + (sl.crop || '') : sl.label] = 1;
      else if (sl.source === 'create') { made[sl.label] = 1; if (sl.tier === 'polish' || sl.tier === 'transform') byTier[sl.tier][sl.label] = 1; } }));
    const np = Object.keys(byTier.polish).length, nt = Object.keys(byTier.transform).length;
    return [Object.keys(yours).length, Object.keys(made).length, np + nt ? [np, np + nt] : null];
  }
  const cropCSS = (cr) => !cr ? 'background-size:cover;background-position:center' : (() => { const w = cr[2] - cr[0], h = cr[3] - cr[1], bp = (a, sp) => sp >= 1 ? '0' : (a / (1 - sp) * 100).toFixed(1) + '%';
    return 'background-size:' + (100 / w).toFixed(1) + '% ' + (100 / h).toFixed(1) + '%;background-position:' + bp(cr[0], w) + ' ' + bp(cr[1], h); })();
  const MINISPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/></svg>';
  const projTitle = () => (S.cardOk === true && S.read ? S.read.title : '') || (ST && ST.intake && ST.intake.card ? ST.intake.card.project_title : '') || (DEMO ? SAMPLE.name : 'Your project');
  function compSlot(sl, p, i) {
    const pos = 'left:' + (sl.x * 100).toFixed(2) + '%;top:' + (sl.y * 100).toFixed(2) + '%;width:' + (sl.w * 100).toFixed(2) + '%;height:' + (sl.h * 100).toFixed(2) + '%';
    const sel = S.pvSel && S.pvSel[0] === p && S.pvSel[1] === i ? ' sel' : '';
    if (sl.source === 'text') {
      if (sl.role === 'title') return '<div class="cs ctitle" style="' + pos + '"><b>' + esc(projTitle()) + '</b><i></i><i></i></div>';
      return textSlot(sl, p, i, pos, sel);
    }
    const src = sl.source === 'create' ? 'create' : 'student';
    const im = src === 'student' && sl.image_url ? '<b class="ci" style="background-image:url(&quot;' + esc(sl.image_url) + '&quot;);' + cropCSS(sl.crop) + '"></b>' : '';
    const lab = String(sl.label || '').replace(/\s*·\s*new$/i, ''), fit = pillFit(sl, p, lab, src);
    const inner = fit.mark ? (src === 'create' ? MINISPARK + 'new' : '<em class="aim">' + MINISPARK + 'AI</em>')
      : (src === 'create' ? MINISPARK : '') + esc(fit.text) + (src === 'create' ? ' · new' : '<em class="aim" aria-hidden="true">' + MINISPARK + 'AI</em>');
    const full = lab + (src === 'create' ? ' · new by AI Studio' : ', from your drawings, retouched by AI Studio');
    return '<button class="cs ' + src + sel + '" data-act="slotInfo" data-p="' + p + '" data-i="' + i + '" style="' + pos + '" title="' + esc(full) + '" aria-label="' + esc(full) + '">' + im +
      '<span class="cl' + (fit.mark ? ' mark' : fit.size < 3.1 ? ' compact' : '') + '" style="font-size:min(15px,' + fit.size.toFixed(2) + 'cqw)">' + inner + '</span></button>';
  }
  /* Labels always fit their cell (owner, 29 Oct): the full label if it fits, else a smaller single-line pill with a
     short form ("Concept", "Axo · new"), else just the ✦ AI / ✦ new mark (the full label is on tap and hover).
     Sizes are in cqw, so the check holds at every width the page is drawn at; a pill never leaves its cell. */
  const SHORT = { axonometric: 'Axo', elevation: 'Elev.', perspective: 'View', interior: 'Interior', exterior: 'Exterior', photograph: 'Photo', diagram: 'Diagram', isometric: 'Iso' };
  function shortLabel(lab) {
    const first = String(lab).split(/\s*[·:,(]\s*/)[0].trim(), w = first.split(/\s+/);
    if (/^(model|site|concept|process|section|plan|render|sketch|street)/i.test(first) && w.length > 1)
      return /^process sketch$/i.test(first) ? 'Sketch' : /^model photo$/i.test(first) ? 'Model' : /^site plan$/i.test(first) ? 'Site' : w[0];
    const k = w[0].toLowerCase();
    return SHORT[k] || (w.length > 1 && first.length > 10 ? w[0] : first);
  }
  function pillFit(sl, p, lab, src) {
    const c = composition(), ratio = p === 0 ? c.board.ratio : c.deck.ratio;
    const wcq = (sl.w || 0) * 100 * 0.9, hcq = (sl.h || 0) * 100 / ratio * 0.86;
    const mark = src === 'create' ? 3.6 : 2.5;   // the "✦ … · new" or "✦ AI" parts, in em
    const fits = (text, f) => ((String(text).length * 0.62 + 1.2 + mark) * f <= wcq) && (f * 1.75 <= hcq);
    const short = shortLabel(lab);
    for (const [text, f] of [[lab, 3.1], [lab, 2.4], [short, 2.4], [short, 1.9], [short, 1.6]]) if (fits(text, f)) return { text, size: f, mark: false };
    const f = Math.max(0.8, Math.min(2.4, hcq / 1.75, wcq / ((src === 'create' ? 3.2 : 2.5) + 0.9)));
    return { text: '', size: f, mark: true };
  }
  /* Captions in dense image rows are not drawn in the preview (owner, 29 Oct): only text with its own area shows
     (the title block, the concept, story and ideas column, slide headlines and main text blocks). */
  const KEEP_TEXT = /^(title|info|concept|story|ideas|heading|headline|contents|lead|text-main|notes|brief|program|programme)$/;
  function isCaption(sl, slots, hPage) {
    if (sl.source !== 'text') return false;
    if (/caption/i.test(sl.role || '') || /^caption$/i.test(sl.label || '')) return true;
    if (KEEP_TEXT.test(sl.role || '')) return false;
    const hmm = (sl.h || 0) * hPage, small = typeof sl.lines === 'number' ? sl.lines <= 3 : hmm < (hPage > 400 ? 20 : 14);
    if (!small) return false;
    return slots.some((o) => o !== sl && o.source !== 'text' && Math.min(sl.x + sl.w, o.x + o.w) - Math.max(sl.x, o.x) > sl.w * 0.5 && sl.y >= o.y - 0.01 && sl.y <= o.y + o.h + 0.04);
  }
  /* A text slot drawn the way its text will sit (owner, 28 Oct): a tiny kicker if it fits, a short heading bar, then
     body lines at the real line spacing for the slot's size (the server's `lines` when it sends one, else estimated
     from the slot's height in millimetres), the last line shorter. Headings are drawn as heading bars only. */
  function textSlot(sl, p, i, pos, sel) {
    const c = composition(), board = p === 0, hmm = (sl.h || 0) * (board ? c.board.h_mm || 841 : c.deck.h_mm || 190.5);
    const pitch = board ? 5.6 : 5.3, headPitch = board ? 8.5 : 7.5, kick = board ? 3.4 : 3.2;
    const heading = /^(heading|headline|title)$/.test(sl.role || '');
    const showKick = !heading && hmm > kick + headPitch + pitch * 1.5;
    let n;
    if (heading) n = Math.max(1, Math.min(4, Math.round(hmm / (board ? 22 : 12))));
    else if (typeof sl.lines === 'number' && sl.lines > 0) n = Math.min(60, Math.round(sl.lines));
    else n = Math.max(1, Math.min(60, Math.floor((hmm - (showKick ? kick : 0) - headPitch) / pitch)));
    const rows = heading ? 'repeat(' + n + ',1fr)' : '1.5fr repeat(' + n + ',1fr)';
    const widths = [100, 96, 99, 93, 98];
    const bars = heading ? Array.from({ length: n }, (_, k) => '<i class="th" style="width:' + (k === n - 1 && n > 1 ? 62 : 92) + '%"></i>').join('')
      : '<i class="th"></i>' + Array.from({ length: n }, (_, k) => '<i' + (k === n - 1 && n > 1 ? ' class="last"' : '') + ' style="width:' + (k === n - 1 && n > 1 ? 58 : widths[k % 5]) + '%"></i>').join('');
    return '<button class="cs text tx2' + sel + '" data-act="slotInfo" data-p="' + p + '" data-i="' + i + '" style="' + pos + '" aria-label="' + esc(sl.label) + ', text">' +
      (showKick ? '<span class="tk">' + esc(sl.label) + '</span>' : '') + '<span class="tl" style="grid-template-rows:' + rows + '" aria-hidden="true">' + bars + '</span></button>';
  }
  const compPage = (slots, ratio, p) => { const c = composition(), hPage = p === 0 ? c.board.h_mm || 841 : c.deck.h_mm || 190.5;
    return '<div class="comp show-' + (S.pvShow || 'all') + '" style="aspect-ratio:' + ratio.toFixed(4) + '">' + slots.map((sl, i) => isCaption(sl, slots, hPage) ? '' : compSlot(sl, p, i)).join('') + '</div>'; };
  const compBoard = () => compPage(composition().board.slots, composition().board.ratio, 0);
  const compSlide = (sd) => compPage(sd.slots, composition().deck.ratio, sd.n);
  function slotWhat(sl) {
    if (!sl) return ['Tap any box', 'See what each part of your board and deck will become.'];
    const lab = String(sl.label || '').replace(/\s*·\s*new$/i, '');
    const made = sl.tier === 'transform' ? ' Made with Transform.' : sl.tier === 'polish' ? ' Made with Polish and Transform.' : '';
    /* C1 (D101): a schematic drawing is drawn from the building model, so its numbers are estimates, and it says so */
    if (sl.source === 'create' && /^schematic/i.test(lab)) return [lab + ' · new by AI Studio', 'Drawn by AI Studio from your other drawings and your program, in the same style as the rest.' + made, 'Schematic: dimensions and support rooms are estimates. Check before you present.'];
    if (sl.source === 'create') return [lab + ' · new by AI Studio', 'Drawn by AI Studio from your plans, sections and views, in the same style as the rest. Nothing is made up: it shows only what your drawings show.' + made];
    if (sl.source === 'text') return [lab + ' · written by AI Studio', 'Written from your answers and drawings. You can change every word in the editor.'];
    const tech = /plan|section|site|elevation/.test(sl.role || '') ? ', scale bar and north arrow' : '';
    return [lab + ' · from your drawings, retouched by AI', 'Your own drawing, cleaned up and reworked by AI to match the board, with its caption' + tech + '.'];
  }
  const selSlot = () => { if (!S.pvSel) return null; const c = composition(); const list = S.pvSel[0] === 0 ? c.board.slots : (c.deck.slides.find((x) => x.n === S.pvSel[0]) || { slots: [] }).slots; return list[S.pvSel[1]] || null; };
  const slotInfoHTML = () => { const sl = selSlot(), w = slotWhat(sl);
    return '<div class="sinfo' + (sl ? ' on ' + (sl.source === 'create' ? 'create' : sl.source) : '') + '" id="slotinfo" aria-live="polite"><b>' + esc(w[0]) + '</b><span>' + esc(w[1]) + '</span>' + (w[2] ? '<small class="est">' + esc(w[2]) + '</small>' : '') + '</div>'; };
  /* No tier is chosen here (owner, 28 Oct): the "how far should AI go" answer is about moving away from the design,
     not about quality, so the card shows the starting price and both tiers; the student picks on the next page. */
  function orderCard(nSl, tiers) {
    const key = getsData(null, nSl)[0];
    return '<aside class="order"><div class="ohead"><p class="kicker">Your order</p></div>' +
      '<h2 class="mid">Your board and deck</h2><p class="osub">A1 board · ' + nSl + '-slide jury deck · ready in minutes</p>' +
      '<p class="oprice"><small>from</small><b>' + FROM + '</b><span>Polish ' + usd(PRICE.nice) + ' · Transform ' + usd(PRICE.great) + ' · one payment, no subscription</span></p>' +
      (tiers ? '<p class="osub" style="margin:0">Polish adds ' + tiers[0] + ' new · Transform adds ' + tiers[1] + ' new</p>' : '') +
      '<div class="magic">' + dic('spark') + '<div><em class="keytag">✦ The magic part</em><b>' + key[0] + '</b><span>' + key[1] + '</span></div></div>' +
      '<div id="maincta">' + shiny('toPrice', 'Make my board and deck', 'Pick Polish or Transform next') + '</div>' + TRUST() + '</aside>';
  }
  const includedCards = (nSl) => '<div class="ifull"><p class="kicker">What’s included</p><ul class="icards">' + getsData(null, nSl).slice(1).map((r) => '<li>' + dic(r[3]) + '<b>' + r[0] + '</b><span>' + r[1] + '</span></li>').join('') + '</ul></div>';
  const capOf = (sd) => '<figcaption><b>' + esc(sd.title) + '</b><span>' + esc((sd.contents || []).join(' · ')) + '</span></figcaption>';
  /* D91's one-tap building check: "We read: 2 blocks · 2 floors · floating slabs. Right?" (server: GET /jobs/{id} `building`,
     PUT /jobs/{id}/building). Yes, or a quick fix that redraws the schematic drawings in code. Never blocks the order. */
  const BC = { fix: false, draft: {}, busy: false, err: '' };
  /* the paywall flow skips the check (owner, 10 Nov 2026): the AI decides */
  const bldg = () => (!PAYWALL && !DEMO && ST && ST.building && ST.building.fields && !paid()) ? ST.building : null;
  const BQ = [['floors', 'Floors', (f) => [1, 2, 3].concat(f.floors > 3 ? [f.floors] : []).map((n) => [n, String(n)])],
    ['roof', 'Roof', (f) => ['flat', 'pitched'].concat(f.roof === 'tensile' ? ['tensile'] : []).map((r) => [r, r.charAt(0).toUpperCase() + r.slice(1)])],
    ['raised', 'Raised off the ground', () => [[true, 'Yes'], [false, 'No']]],
    ['blocks', 'Blocks', (f) => [1, 2, 3, 4].concat(f.blocks > 4 ? [f.blocks] : []).map((n) => [n, String(n)])]];
  function buildingCard() {
    const b = bldg();
    if (!b) return '';
    const err = BC.err ? '<p class="err" role="alert" style="margin:0">' + esc(BC.err) + '</p>' : '';
    if (b.confirmed && !BC.fix) return '<section class="bcheck done" aria-label="Your building"><p class="bq">' + dic('spark') + '<span><b>Building checked:</b> ' + esc(b.summary) + '</span></p>' +
      '<button class="link" data-act="bFix">Change</button></section>';
    const head = '<p class="bq"><span><b>We read:</b> ' + esc(b.summary) + '. <b>Right?</b></span></p>';
    if (!BC.fix) return '<section class="bcheck" aria-label="Check your building">' + head + '<div class="bopts">' +
      '<button class="bopt yes" data-act="bYes"' + (BC.busy ? ' disabled' : '') + '>' + (BC.busy ? 'Saving…' : 'Yes') + '</button><button class="bopt" data-act="bFix">Fix it</button></div>' +
      '<p class="hint" style="margin:0">Used for the schematic drawings. Skip it if you like.</p>' + err + '</section>';
    const d = BC.draft;
    const groups = BQ.map(([k, lab, opts]) => '<div class="bgroup" role="group" aria-label="' + lab + '"><span class="kicker">' + lab + '</span><div class="bopts">' +
      opts(b.fields).map(([v, t]) => '<button class="bopt' + (d[k] === v ? ' sel' : '') + '" data-act="bPick" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (d[k] === v) + '"' + (k === 'raised' && v && d.floors === 1 ? ' disabled title="Needs 2 floors or more"' : '') + '>' + t + '</button>').join('') + '</div></div>').join('');
    const changed = BQ.some(([k]) => d[k] !== b.fields[k]);
    return '<section class="bcheck open" aria-label="Fix your building">' + head + '<div class="bgroups">' + groups + '</div>' + err +
      '<div class="row"><button class="btn small' + (changed ? ' primary' : '') + '" data-act="bSend"' + (BC.busy ? ' disabled' : '') + '>' + (BC.busy ? 'Updating…' : 'Update preview') + '</button><button class="link" data-act="bCancel">Cancel</button></div></section>';
  }
  async function sendBuilding(body) {
    BC.busy = true; BC.err = ''; render();
    const r = await API.building(S.job, body);
    BC.busy = false;
    if (r.ok) {
      BC.fix = false;
      if (r.data.redrawn) { const st = await API.status(S.job); if (st.ok) { ST = st.data; await buildPV(); } toast('Preview updated: ' + r.data.building.summary + '.'); }
      else ST = Object.assign({}, ST, { building: r.data.building });
      track('studio/building/' + (r.data.redrawn ? 'fix' : 'yes'), 'Studio: building check');
    } else if (r.status === 404 || r.status === 405) { ST = Object.assign({}, ST, { building: null }); }   // a server without the check
    else BC.err = r.status === 0 ? offline : (r.data.error || 'That could not be saved. Try again.');
    render();
  }
  function previewPanel() {
    const c = composition(), nSl = pvOn().length, [ny, nn, tiers] = compCounts(c), sh = S.pvShow || 'all';
    const legend = '<div class="legend"><span class="lg yours"><i></i>' + ny + ' from your drawings, retouched by AI</span><span class="lg new"><i></i>' + nn + ' new by AI Studio</span><span class="lg txt"><i></i>Text written for you</span></div>';
    const showSeg = '<div class="seg pvseg" role="group" aria-label="Show">' + [['all', 'Everything'], ['yours', 'Your drawings <small class="airew">(AI reworks)</small>'], ['new', 'What AI Studio adds']].map(([v, l]) => '<button data-act="pvShow" data-v="' + v + '" class="' + (sh === v ? 'on' : '') + '" aria-pressed="' + (sh === v) + '">' + l + '</button>').join('') + '</div>';
    const ctabar = '<div class="ctabar" id="ctabar"><div><b>Your board + ' + nSl + '-slide deck</b><span>' + ny + ' of your drawings · ' + nn + ' new · from ' + FROM + '</span></div><button class="btn primary" data-act="toPrice">Make it</button></div>';
    const head = '<div class="pvhead"><div><p class="kicker">Step 3 · free preview</p><h1 class="mid">This is your board and deck</h1></div></div>';
    const tab = S.pvTab === 'deck' ? 'deck' : 'board';
    const tabs = '<div class="seg pvtabs" role="tablist" aria-label="Sheet">' + [['board', 'A1 board'], ['deck', 'Jury deck · ' + nSl]].map(([v, l]) => '<button role="tab" data-act="pvTab" data-v="' + v + '" class="' + (tab === v ? 'on' : '') + '" aria-selected="' + (tab === v) + '">' + l + '</button>').join('') + '</div>';
    const stage = tab === 'board' ? '<div class="pvstage board">' + compBoard() + '</div>'
      : '<div class="pvstage deck"><div class="dgrid">' + pvOn().map((sd) => '<figure class="dslide">' + compSlide(sd) + capOf(sd) + '</figure>').join('') + '</div></div>';
    return '<section class="deal dealx pv2">' + head + buildingCard() + '<div class="pvtop"><div class="pvmain"><div class="pvtools">' + tabs + showSeg + '</div>' + legend + stage + '</div>' +
      '<div class="pvrail">' + slotInfoHTML() + orderCard(nSl, tiers) + '</div></div>' + includedCards(nSl) + ctabar + '</section>';
  }
  function pvList() {
    const all = pvSlides();
    return '<ol class="dlist">' + all.map((sd, k) => {
      const o = isOff(sd), pos = all.slice(0, k + 1).filter((x) => !isOff(x)).length, m = editOf(sd), note = noteOf(sd);
      const locked = !DEMO && (!m || (m.required && !o)), why = !DEMO && !m ? ' title="AI Studio keeps this slide"' : !DEMO && m && m.required ? ' title="Needed for your drawings"' : '';
      return '<li class="drow' + (o ? ' off' : '') + '"><span class="dnum" aria-hidden="true">' + (o ? '–' : String(pos).padStart(2, '0')) + '</span><div class="dcard"><div class="dthumb">' + compSlide(sd) + '</div>' +
        '<div class="dtxt"><b>' + esc(sd.title) + '</b><ul class="dcont">' + (sd.contents || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (note ? '<p class="dnote">“' + esc(note) + '”</p>' : '') + (o ? '<p class="hint">Left out of the deck</p>' : '') + '</div>' +
        '<div class="dctl"><button data-act="pvMove" data-k="' + k + '" data-d="-1" aria-label="Move ' + esc(sd.title) + ' up"' + (k <= 1 ? ' disabled' : '') + '>↑</button><button data-act="pvMove" data-k="' + k + '" data-d="1" aria-label="Move ' + esc(sd.title) + ' down"' + (k === 0 || k === all.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button data-act="pvLeave" data-n="' + sd.n + '"' + (k === 0 || locked ? ' disabled' : '') + why + '>' + (o ? 'Put back' : 'Leave out') + '</button></div></div></li>'; }).join('') + '</ol>';
  }

  /* ---------------------------------------------------------- screens */
  const V = {};
  const nFiles = () => DEMO ? P.raw.length - (S.rmRaw || []).length + S.extra.length : (S.files || []).length;
  const RM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  /* live upload: the student's files on the server, plus the ones still on their way or refused (UP). A file gets
     its slot the moment it is dropped or picked: its picture (or a PDF tag), a spinner and a progress bar; it
     becomes a normal thumbnail when the server has it, or shows why it failed (owner's test note 1). */
  let UP = [], upSeq = 0, upErr = '', UC = null;
  /* upload checks (server/core/checks.py): a note under each thumbnail, amber for a warning, and one nudge above
     Next when no plan or section shows yet (UC, the job's upload_checks). Advice only: nothing here blocks. */
  const NOTE_ICO = { warning: '<path d="M12 3.5 22 20.5H2z"/><path d="M12 10v4.5M12 17.6v.1"/>', info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.4v.1"/>' };
  const noteIco = (lv) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (NOTE_ICO[lv] || NOTE_ICO.info) + '</svg>';
  const fnotes = (f) => (f.checks || []).map((c) => '<p class="fnote' + (c.level === 'warning' ? ' warn' : '') + '">' + noteIco(c.level) + '<span><b>' + esc(c.text) + '</b> ' + esc(c.tip || '') + '</span></p>').join('');
  const nudge = () => UC && UC.ask && drawings().length && !upBusy() && !paid()
    ? '<div class="nudge" role="status">' + noteIco('info') + '<span>' + esc(UC.ask) + '</span><button class="btn small" data-act="add">Add files</button></div>' : '';
  const upBusy = () => UP.filter((u) => !u.err).length;
  const upCard = (u) => {
    const pc = Math.round(u.pct * 100), img = '<img src="' + (u.thumb || PLACE) + '" alt="">' + (u.thumb ? '' : '<span class="fkind">' + esc((u.name.split('.').pop() || 'file').toUpperCase()) + '</span>');
    if (u.err) return '<div class="file err">' + img + '<span>' + esc(u.name) + '</span><span class="ferr" role="alert">' + esc(u.err) + '</span>' +
      '<button class="rm" data-act="dropUp" data-k="' + u.k + '" aria-label="Dismiss ' + esc(u.name) + '">' + RM + '</button>' + (u.retry ? '<button class="link" data-act="retryUp" data-k="' + u.k + '" style="min-height:32px;align-self:flex-start">Try again</button>' : '') + '</div>';
    return '<div class="file up">' + img + '<i class="spin" aria-hidden="true"></i><span>' + esc(u.name) + ' · ' + (u.pct > 0 ? (pc >= 100 ? 'finishing…' : pc + '%') : 'starting…') + '</span>' +
      '<div class="bar upbar" role="progressbar" aria-label="Uploading ' + esc(u.name) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pc + '"><i id="up-' + u.k + '" style="width:' + pc + '%"></i></div></div>';
  };
  const kb = (b) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  V.upload = () => DEMO ? V.uploadDemo() : '<main class="wrap"><p class="kicker">' + (paid() ? 'Before your free redo' : PAYWALL ? 'Step 1' : 'Step 1 · free') + '</p><h1 class="big">Add your drawings. 5–10 works best.</h1>' +
    '<section class="drop" id="drop" aria-label="Your files">' + DZMSG + '<div class="row"><span class="chip lime">' + drawings().length + ' FILES</span>' + (upBusy() ? '<span class="chip">UPLOADING ' + upBusy() + '</span>' : '') + '</div>' +
    '<div class="files">' + drawings().map((f) => '<div class="file"><img src="' + (THUMBS[f.name] || PLACE) + '" alt="' + esc(f.original || f.name) + '">' + (THUMBS[f.name] ? '' : '<span class="fkind">' + esc(String(f.type || 'file').toUpperCase()) + '</span>') + '<span>' + esc(f.original || f.name) + ' · ' + (f.pages ? f.pages + ' page' + (f.pages === 1 ? '' : 's') + ' · ' : '') + kb(f.bytes || 0) + '</span>' + fnotes(f) + '<button class="rm" data-act="rmFile" data-name="' + esc(f.name) + '" aria-label="Remove ' + esc(f.original || f.name) + '">' + RM + '</button></div>').join('') +
    UP.filter((u) => u.kind !== 'brief').map(upCard).join('') + '</div>' +
    (drawings().length || UP.length ? '' : '<p class="status">Plans, sections, sketches, model photos, renders, or screenshots of your sheets.</p>') +
    '<div class="row"><button class="btn small" data-act="add">Add files</button><input id="add" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf,.pdf,.png,.jpg,.jpeg,.webp" hidden><span class="status">or drag them here · PNG, JPG, WebP or PDF, up to 25 MB each</span></div>' +
    '<p class="err" id="upErr" role="alert">' + esc(upErr) + '</p>' +
    '<div class="row"><button class="link" data-act="addBrief">Brief or concept note? Add it here (optional)</button>' + (S.files || []).filter((f) => f.kind === 'brief').map((f) => '<span class="chip sun">BRIEF · ' + esc(f.original || f.name) + ' <button class="link" data-act="rmFile" data-name="' + esc(f.name) + '" aria-label="Remove ' + esc(f.original || f.name) + '">✕</button></span>').join('') +
    UP.filter((u) => u.kind === 'brief').map((u) => u.err ? '<span class="chip">BRIEF · ' + esc(u.name) + ' · not added <button class="link" data-act="dropUp" data-k="' + u.k + '" aria-label="Dismiss">✕</button></span>' : '<span class="chip">BRIEF · ' + esc(u.name) + ' · uploading</span>').join('') +
    UP.filter((u) => u.kind === 'brief' && u.err).map((u) => '<p class="err" role="alert" style="flex-basis:100%">' + esc(u.err) + '</p>').join('') + '</div></section>' + nudge() +
    '<div class="row">' + (paid() ? '<button class="btn primary" data-act="toResult">Back to my board</button><span class="status">Your free redo uses these drawings.</span>' : '<button class="btn primary" data-act="toQ">Next</button><span class="status">No account needed.</span>') + '</div>' +
    (S.job && (S.files || []).length ? '<button class="link" data-act="newJob" style="align-self:flex-start">' + (S.newArm ? 'Click again: this clears these files from this page' : 'Start a new project instead') + '</button>' : '') + '</main>';
  V.uploadDemo = () => '<main class="wrap"><p class="kicker">' + (PAYWALL ? 'Step 1' : 'Step 1 · free') + '</p><h1 class="big">Add your drawings. 5–10 works best.</h1>' +
    '<section class="drop" id="drop" aria-label="Your files">' + DZMSG + '<div class="row"><span class="chip lime">' + nFiles() + ' FILES</span><span class="chip">Sample: Law Garden community centre</span></div>' +
    '<div class="files">' + P.raw.map((r, i) => (S.rmRaw || []).includes(i) ? '' : '<div class="file"><img src="' + P.base + r.src + '" alt="' + esc(r.name) + '"><span>' + esc(r.name) + ' · ' + r.kb + ' KB</span><button class="rm" data-act="rmFile" data-k="raw" data-i="' + i + '" aria-label="Remove ' + esc(r.name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>').join('') +
    S.extra.map((n, i) => '<div class="file"><button class="rm" data-act="rmFile" data-k="extra" data-i="' + i + '" aria-label="Remove ' + esc(n) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><img src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23EDE4D3%22/%3E%3C/svg%3E" alt=""><span>' + esc(n) + '</span></div>').join('') + '</div>' +
    '<div class="row"><button class="btn small" data-act="add">Add files</button><input id="add" type="file" multiple accept="image/*,.pdf" hidden><span class="status">or drag them here</span></div>' +
    '<div class="row"><button class="link" data-act="addBrief">Brief or concept note? Add it here (optional)</button>' + briefs().map((n, i) => '<span class="chip sun">BRIEF · ' + esc(n) + ' <button class="link" data-act="rmFile" data-k="brief" data-i="' + i + '" aria-label="Remove ' + esc(n) + '">✕</button></span>').join('') + '</div></section>' +
    '<div class="row"><button class="btn primary" data-act="toQ">Next</button><span class="status">No account needed.</span></div></main>';

  /* One screen per step of the path: a tap question, the typed title-block card, or the optional concept box (D80, D82). */
  /* shows the corrected text under the box when it differs from what was typed */
  const nameNote = () => unbranded() ? (isPro() ? 'Kept off the sheets: this entry is unbranded.' : 'Kept off the board and deck. We use it only for your receipt.') : 'Goes on the sheet exactly as you type it.';
  const onSheet = (f, v) => '<p class="hint fixed" id="fixed" style="margin:0">' + (tidy(f, v) && tidy(f, v) !== String(v || '').trim() ? 'On the sheet: <b>' + esc(tidy(f, v)) + '</b>' : '') + '</p>';
  /* D122: the brief line under "It's in my concept note", and the last question's taps repainted in place (no re-render: the
     page keeps its scroll and the text box its focus) */
  const briefNote = () => { const b = briefs();
    return b.length ? 'Reading: ' + esc(b.join(', ')) + '.' : 'No concept note in your files yet. <button class="link" data-act="toBrief">Add it to your files</button>'; };
  function paintIdeas() {
    const full = ideasN() >= IDEAS_MAX, th = themesOn(), fo = focusOn();
    document.querySelectorAll('.chipbtn').forEach((b) => {
      const sel = b.dataset.act === 'focus' ? fo.includes(b.dataset.c) : th.includes(b.dataset.c);
      b.classList.toggle('sel', sel); b.setAttribute('aria-pressed', String(sel)); b.disabled = !sel && full;
    });
    const n = document.getElementById('chipcount'); if (n) { n.textContent = ideasN() + ' of ' + IDEAS_MAX; n.classList.toggle('full', full); }
    document.querySelectorAll('.way').forEach((w) => { const on = w.dataset.m === cmode(); w.classList.toggle('sel', on);
      const b = w.querySelector('.waybtn'); if (b) b.setAttribute('aria-checked', String(on)); });
    const ob = document.querySelector('.ownbox'); if (ob) ob.hidden = cmode() !== 'own';
    const bn = document.getElementById('briefnote'); if (bn) bn.hidden = cmode() !== 'brief';
  }
  V.q = () => {
    QB.proud.o = proudOpts();
    const pth = path(), n = pth.length, k = curKey(), last = S.q === n;
    const head = '<main class="wrap narrow"><div class="qtop"><button class="round" data-act="qback" aria-label="Back"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + S.q + '"><i style="width:' + (S.q / n * 100).toFixed(1) + '%"></i></div><span class="kicker">' + S.q + ' / ' + n + '</span></div>';
    const helper = DEMO ? '<button class="link" data-act="student">Fill in the student’s real answers</button>' : '';
    const other = (ph) => '<div class="field"><label for="other">Other</label><input id="other" class="input' + (ans(k) === 'other' ? ' filled' : '') + '" type="text" maxlength="300" placeholder="' + ph + '" value="' + esc(S.oth[k] || '') + '"></div>';
    const fresh = !PAYWALL && !DEMO && S.fromHeard && !paid() ? '<p class="hint">Changing an answer makes a fresh preview. You get 2 free previews a day.</p>' : '';
    const back2 = paid() ? 'Save my answers' : PAYWALL ? 'Back to pay' : 'Back to preview';
    const next = (label, on) => fresh + '<p class="err" id="qErr" role="alert"></p><div class="row"><button class="btn ' + (on ? 'primary' : '') + '" data-act="qnext">' + (S.fromHeard ? back2 : label) + '</button>' + helper + '</div></main>';
    if (CARD[k]) {
      const [f, q, ph] = CARD[k], v = S.card[f] || '', tb = pth.filter((x) => CARD[x] || x === 'ccard'), idx = tb.indexOf(k) + 1;
      const note = f === 'name' ? nameNote() : FIXNOTE;
      const tick = f === 'name' ? '<label class="tick"><input type="checkbox" id="noname"' + (unbranded() ? ' checked' : '') + '><span>' +
        (isPro() ? 'Leave our name off the sheets (unbranded)' : 'Leave my name off the board (anonymous)') + '</span></label>' : '';
      return head + '<p class="kicker">Title block' + (f === 'name' && !S.cardMode ? '' : ' · ' + idx + ' of ' + tb.length) + '</p><h1 class="mid">' + esc(q()) + '</h1><p class="lede" id="cardNote">' + note + '</p>' +
        '<div class="field"><input id="cardin" data-card="' + f + '" class="input" type="text" required maxlength="' + (f === 'prog' ? 200 : 120) + '" aria-label="' + esc(q()) + '" value="' + esc(v) + '" placeholder="' + esc(ph()) + '">' + onSheet(f, v) + '</div>' + tick + '<p class="err" id="cardErr"></p>' +
        next(last ? LASTLABEL() : 'Continue', !!v.trim()).replace('</main>', '') + studentProof('question') + '</main>';
    }
    if (k === 'ccard') {   // D116 / D121: what the read found on the sheets, to accept or drop; nothing is typed here
      const R = S.read || {}, rows = [['Title', R.title], ['Location', R.loc]].filter(([, v]) => v);
      const pj = R.prog ? progFromText(R.prog) : -1;
      if (pj >= 0) rows.push(['Program', QB.prog.o[pj][0]]);
      const line = '<p class="rc-line">' + rows.map(([l, v]) => '<span class="rc-item"><span class="rc-k">' + l + ':</span> <b>' + esc(v) + '</b></span>').join('<span class="rc-sep" aria-hidden="true"> · </span>') + '</p>';
      const tb = [];
      if (!R.loc) tb.push('the location');
      return head + '<p class="kicker">From your sheets</p><h1 class="mid">We read this from your sheets. Right?</h1>' +
        '<p class="lede">' + (tb.length ? 'You can add ' + tb.join(' and ') + ' and your name in the editor after payment.' : 'You add your name in the editor after payment.') + '</p>' +
        '<div class="card readcard">' + line + '</div>' + fresh +
        '<div class="row"><button class="btn' + (S.cardOk !== false ? ' primary' : '') + '" data-act="rcYes">Yes, that’s right</button><button class="btn' + (S.cardOk === false ? ' primary' : '') + '" data-act="rcNo">Not quite</button>' + helper + '</div>' + studentProof('question') + '</main>';
    }
    if (k === 'email') {
      const v = S.email || '';
      /* the wording (owner, 10 Nov 2026) is version EMAIL_TERMS, sent with the answers and kept on the job */
      return head + '<p class="kicker">Optional</p><h1 class="mid">Your email</h1><p class="lede">Your email: we’ll send you the link to your project, and ask you one quick question about how it went.</p>' +
        '<div class="field"><input id="qemail" class="input" type="email" inputmode="email" autocomplete="email" maxlength="254" aria-label="Your email" placeholder="you@school.edu" value="' + esc(v) + '"></div>' +
        '<label class="tick"><input type="checkbox" id="optin"' + (S.optin ? ' checked' : '') + '><span>Tell me about price drops and offers for my board</span></label>' +
        '<p class="hint" style="margin:0">One short follow-up at most. Unsubscribe any time. <a class="link" href="privacy/" target="_blank" rel="noopener">Privacy</a></p>' +
        fresh + '<p class="err" id="qErr" role="alert"></p><div class="row"><button class="btn' + (v.trim() ? ' primary' : '') + '" data-act="qnext">' + (S.fromHeard ? back2 : 'Continue') + '</button>' +
        '<button class="link" data-act="qskip">Skip</button>' + helper + '</div>' + studentProof('question') + '</main>';
    }
    if (k === 'concept') {   // D120, D122: up to five taps in two groups, then one of three ways to answer
      const full = ideasN() >= IDEAS_MAX;
      const chip = (act, val, label, sel) => '<button class="chipbtn' + (sel ? ' sel' : '') + '" data-act="' + act + '" data-c="' + esc(val) + '" aria-pressed="' + sel + '"' + (!sel && full ? ' disabled' : '') + '>' + esc(label) + '</button>';
      const group = (id, title, html) => '<section class="chipgrp" aria-labelledby="' + id + '"><h2 class="chiphead" id="' + id + '">' + title + '</h2><div class="chips" role="group" aria-labelledby="' + id + '">' + html + '</div></section>';
      const way = (m, title, sub, extra) => '<div class="way' + (cmode() === m ? ' sel' : '') + '" data-m="' + m + '"><button class="waybtn" role="radio" aria-checked="' + (cmode() === m) + '" data-act="cmode" data-m="' + m + '"><span class="waydot" aria-hidden="true"></span><span class="wayt"><b>' + title + '</b><small>' + sub + '</small></span></button>' + (extra || '') + '</div>';
      const own = '<div class="ownbox"' + (cmode() === 'own' ? '' : ' hidden') + '><label class="sr" for="ownwords">Your concept, in a few words</label><textarea id="ownwords" class="input" rows="3" maxlength="' + OWN_MAX + '" placeholder="A market that becomes a garden at night">' + esc(S.own || '') + '</textarea><span class="owncount" id="owncount">' + String(S.own || '').length + ' / ' + OWN_MAX + '</span></div>';
      return head + '<p class="kicker">Optional</p><h1 class="mid">What is your project about?</h1>' +
        '<div class="chipbar"><p class="lede">Tap up to 5, or none.</p><span class="chipcount" id="chipcount" aria-live="polite">' + ideasN() + ' of ' + IDEAS_MAX + '</span></div>' +
        group('grp-about', 'What it’s about', CHIPS.map((c) => chip('chip', c, c, themesOn().includes(c))).join('')) +
        group('grp-how', 'How to present it', focusList().map(([f, l]) => chip('focus', f, l, focusOn().includes(f))).join('')) +
        '<section class="chipgrp" aria-labelledby="grp-way"><h2 class="chiphead" id="grp-way">Your concept</h2><div class="ways" role="radiogroup" aria-labelledby="grp-way">' +
        way('ai', 'Let AI decide', 'AI decides from the work you’ve uploaded.') +
        way('own', 'Write it yourself', 'A line or two in your words. We print it as you write it.', own) +
        way('brief', 'It’s in my concept note', 'We’ll read the brief or concept note in your files.', '<p class="hint waynote" id="briefnote"' + (cmode() === 'brief' ? '' : ' hidden') + '>' + briefNote() + '</p>') +
        '</div></section>' +
        langPick() + next(conceptLabel(), true).replace('</main>', '') + studentProof('question') + '</main>';
    }
    const q = qd(k), a = ans(k), sel = a;
    const opts = q.thumbs
      ? '<div class="thumbs">' + q.o.map((o, j) => '<button class="thumb' + (sel === j ? ' sel' : '') + '" data-act="pick" data-j="' + j + '" aria-pressed="' + (sel === j) + '"><img src="' + pic(HP, o[2]) + '" alt=""><span>' + esc(o[0]) + '</span></button>').join('') + '</div>'
      : '<div class="opts">' + q.o.map((o, j) => '<button class="opt' + (sel === j ? ' sel' : '') + '" data-act="pick" data-j="' + j + '" aria-pressed="' + (sel === j) + '"><b class="ico">' + ico(o[0]) + '</b>' +
        (q.subs ? '<span class="ot"><span>' + esc(o[0]) + '</span><small>' + esc(o[1]) + '</small></span>' : esc(o[0])) + '</button>').join('') + '</div>';
    return head + '<p class="kicker">' + esc(q.k) + '</p><h1 class="mid">' + esc(q.q) + '</h1><p class="lede">' + esc(q.sub) + '</p>' + opts +
      /* owner, 12 Nov 2026: no typed "Other" box on a tap step; the email is the only typed box before payment */
      /* one tap picks and moves on (owner, 6 Nov 2026); the button shows only for a typed "Other" answer, or when
         changing an answer from the preview */
      '<div id="qgo"' + (S.fromHeard || a === 'other' ? '' : ' hidden') + '>' + next(last ? LASTLABEL() : 'Continue', true).replace('</main>', '') + '</div>' + (S.fromHeard || a === 'other' ? '' : helper ? '<div class="row">' + helper + '</div>' : '') + studentProof('question') + '</main>';
  };


  const backbar = (items) => '<nav class="backbar" aria-label="Go back">' + items.map(([t, sc]) => '<button class="link" data-act="go" data-s="' + sc + '">' + t + '</button>').join('') + '</nav>';
  V.heard = () => { const ks = path().filter((k) => QB[k]);
    return '<main class="wrap">' + backbar([['← Back to the questions', 'q'], ['Add or remove drawings', 'upload']]) + '<span class="chip sun" style="align-self:flex-start">ALL ' + nFiles() + ' DRAWINGS CLEANED</span><h1 class="big">Here’s what we heard</h1>' +
    '<p class="lede">Each answer, turned into what AI Studio will do. Tap a line to change it.</p><div class="heard">' +
    ks.map((k) => '<button data-act="editq" data-k="' + k + '"><small>Q' + (path().indexOf(k) + 1) + ' · ' + esc(QB[k].k.toUpperCase()) + ' · you said ' + esc(said(k)) + '</small><strong>' + esc(heard(k, 'AI Studio decides')) + '</strong></button>').join('') +
    '</div><div class="row"><button class="btn primary" data-act="toPlan">See my preview</button></div></main>'; };

  /* A 3-4 word job for each slide, so the flow is clear in the plan. */
  function slideRole(s) {
    const sec = s.texts.find((x) => x.name === 'section'), meta = (Q().slideMeta || {})[s.n];
    const lab = meta ? (meta.role + ' ' + meta.label).toUpperCase() : sec ? sec.paras.map((p) => p.runs.map((r) => r.t).join('')).join(' ').toUpperCase() : '';
    const order = Q().slideOrder, last = order[order.length - 1];
    if (s.n === order[0]) return 'Your first impression';
    if (s.texts.some((x) => x.name === 'contents')) return 'Shows the running order';
    if (s.n === last && !sec) return 'Ends on your ideas';
    if (!sec) return 'Lets the view speak';
    const R = [['INTENT', 'States the brief, ideas'], ['BRIEF', 'States the brief, ideas'], ['SETTING', 'Places it on site'], ['SITE', 'Places it on site'], ['CONTEXT', 'Places it on site'],
      ['PROCESS', 'Shows how it began'], ['CONCEPT', 'Explains the core idea'], ['MODEL', 'Shows the form evolving'], ['FORM', 'Shows the form evolving'], ['PLAN', 'Walks through the plan'],
      ['SECTION', 'Cuts through the building'], ['ELEVATION', 'Shows the faces'], ['STRUCTURE', 'Explains how it stands'], ['AXONOMETRIC', 'Shows how it fits together'], ['DIAGRAM', 'Shows life inside'], ['PRECEDENT', 'Shows what inspired you'], ['RENDER', 'Lets the view speak'], ['VIEW', 'Lets the view speak'], ['DETAIL', 'Zooms into the details'], ['IDEA', 'Explains the core idea']];
    const hit = R.find(([k]) => lab.includes(k));
    return hit ? hit[1] : 'Adds to the story';
  }
  function slideTitle(s) {
    const t = s.texts.find((x) => x.name === 'headline') || s.texts.find((x) => x.name === 'title');
    if (t) return t.paras[0].runs.map((r) => r.t).join('');
    const c = s.slots[0] && s.contents[s.slots[0].content];
    return c && c.cap ? c.cap[0].runs[0].t + ' (full picture)' : 'Slide ' + s.n;
  }
  V.plan = () => {
    const M = Q();
    if (!M) return '<main class="wrap narrow"><p class="kicker">Step 3 · free</p><h1 class="mid">Opening your preview…</h1></main>';
    const on = M.ideas.filter((i) => i.on).length, minOn = DEMO ? 1 : 2;
    const ideas = M.ideas.map((idea, i) => {
      const pos = M.ideas.slice(0, i + 1).filter((x) => x.on).length;
      const alts = S.swapOpen === i ? '<div class="alts"><p class="kicker">Swap for another idea from your files</p>' + M.altIdeas.map((al, j) =>
        '<div class="item"><div class="txt"><strong>' + esc(al.title) + '</strong><span>' + esc(al.text) + '</span><span class="tag">' + esc(al.why) + '</span></div><div class="ctl"><button data-act="useAlt" data-i="' + i + '" data-j="' + j + '">Use this</button></div></div>').join('') + '</div>' : '';
      return '<div class="item' + (idea.on ? '' : ' off') + '"><span class="num">' + (idea.on ? pos : '–') + '</span><div class="txt"><strong>' + esc(idea.title) + '</strong><span>' + esc(idea.text) + '</span></div><div class="ctl">' +
        '<button data-act="ideaUp" data-i="' + i + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button><button data-act="ideaDown" data-i="' + i + '" aria-label="Move down"' + (i === M.ideas.length - 1 ? ' disabled' : '') + '>↓</button>' +
        (M.altIdeas.length ? '<button data-act="ideaSwap" data-i="' + i + '">Swap</button>' : '') + '<button data-act="ideaOn" data-i="' + i + '"' + (idea.on && on <= minOn ? ' disabled title="Keep at least ' + minOn + ' ideas"' : '') + '>' + (idea.on ? 'Turn off' : 'Turn on') + '</button></div></div>' + alts;
    }).join('');
    const slides = pvList();
    const cline = concept() ? '<section class="cline card"><p class="kicker">Your concept</p><p class="ctext">' + esc(concept()) + '</p><div class="row"><span class="tag">Your words, spelling checked</span><button class="link" data-act="editq" data-k="concept">Change</button></div></section>'
      : '<p class="hint">No concept typed' + (briefs().length ? ': AI Studio takes it from your brief.' : ': AI Studio plans the story from your drawings.') + ' <button class="link" data-act="editq" data-k="concept">Add your concept</button></p>';
    /* first view: the composition preview with the order card; payment stays on the next page */
    const deal = previewPanel();
    const notes = DEMO ? '' : '<p class="status" id="planSaved" aria-live="polite">' + esc(planSaved) + '</p>' + (S.planNotes && S.planNotes.length ? '<div class="card"><p class="kicker">Notes from AI Studio</p>' + S.planNotes.map((x) => '<p class="hint" style="margin:4px 0 0">' + esc(x) + '</p>').join('') + '</div>' : '');
    const stale = !DEMO && ST && ST.preview && ST.preview.stale ? '<div class="card stale" role="status"><p class="lede" style="color:var(--on-accent)"><b>We’ve improved Studio since this preview.</b> Refresh it (free): it doesn’t count towards your 2 free previews.</p><div class="row"><button class="btn primary" data-act="preview">Refresh my preview</button></div></div>' : '';
    return '<main class="wrap pvwrap">' + backbar([['← Change your answers', 'q'], ['Add or remove drawings', 'upload']]) + (DEMO ? '' : '<div class="row" style="margin-top:-6px">' + newJobLink() + '</div>') + stale + deal + '<h2 class="mid" style="margin-top:28px">Change anything first</h2><p class="lede">Built from your answers and your drawings. Move, swap or remove anything until it tells your project the way you would at the pin-up.</p>' + cline +
      notes + '<div class="two"><div class="list"><h2 class="mid">The three ideas</h2><p class="lede">The spine of your board and deck. Reorder, swap or turn one off; the board preview updates as you go.</p>' + ideas +
      '<h2 class="mid" style="margin-top:18px">The jury deck</h2><p class="lede">' + pvOn().length + ' slides, in the order a jury reads them. Move one or leave it out; the cover stays first.</p>' + slides + '</div>' +
      '<aside class="list" style="position:sticky;top:90px"><p class="kicker">Your A1 board</p>' + compBoard() +
      '<button class="btn shiny small-shiny" data-act="toPrice">' + SPARK + '<span class="cta"><b>Make it now</b><small>Board + deck · from ' + FROM + '</small></span><span class="arrow" aria-hidden="true">→</span></button></aside></div></main>';
  };

  /* Trust cues around the Pay button (owner, 13 Nov 2026): the order, the guarantee, who takes the payment, and where to ask.
     Plain text and simple line icons only: no logos, badges, ratings or counts. */
  const aboutLocalInline = (v) => { const h = aboutLocal(v); return h ? h.replace('<span class="fx">', '<span class="fxi">').replace('</span>', '</span>') : ''; };
  const CARDICON = '<svg class="dic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M6.5 14.5h4"/></svg>';
  function payTrust(t) {
    return '<section class="paytrust" aria-label="Your order and payment">' +
      '<p class="oline"><b>' + TIERS[t][0] + '</b> · A1 board + jury deck · PDF, PowerPoint, InDesign</p>' +
      '<p class="oamt"><b>' + usd(TIERS[t][1]) + '</b>' + aboutLocalInline(TIERS[t][1]) + '</p><p class="onote">One payment, no subscription. ' + taxNote() + '</p>' +
      '<ul class="trust"><li>' + dic('redo') + 'Free redo or money back within 7 days</li>' +
      '<li>' + dic('lock') + 'Secure payment by Dodo Payments · cards, UPI and more</li></ul>' +
      '<p class="hint">' + CARDICON + '<span>Your card or UPI details go to Dodo Payments, not to us. <a class="link" href="refund/">Refund policy</a> · <a class="link" href="mailto:hello@findgreatarchitecture.com">hello@findgreatarchitecture.com</a></span></p></section>';
  }

  /* ---------- the Dodo overlay checkout (owner, 13 Nov 2026): the payment opens over our own page instead of leaving it.
     Dodo's official SDK (dodopayments-checkout, pinned, loaded from jsDelivr only on the pay screen). The full-page redirect stays as
     the fallback and as the way back from a bank page: the return link (#job=…&t=…?payment_id=…) is handled exactly as before.
     config.js STUDIO_OVERLAY = false switches the overlay off (everyone gets the redirect). Events counted, numbers only:
     studio/checkout/overlay-open, overlay-closed, overlay-fallback. */
  const DODO_SDK = { src: 'https://cdn.jsdelivr.net/npm/dodopayments-checkout@1.9.9/dist/index.js', integrity: 'sha384-H3xQrq3FWZky4TIOdapnx0RrlbUu42WVDeKVnFI5ESWP3rEijoYHP7YyK5hklN3b' };
  const OVERLAY_ON = window.STUDIO_OVERLAY !== false;
  let dodoLoad = null, OV = null;
  const dodoApi = () => window.DodoPaymentsCheckout && window.DodoPaymentsCheckout.DodoPayments;
  /* the script is fetched once, the first time the pay screen draws (never on the landing); a failure is remembered for this visit */
  function loadDodo() {
    if (dodoApi()) return Promise.resolve(dodoApi());
    if (!dodoLoad) dodoLoad = new Promise((resolve, reject) => {
      const sc = document.createElement('script'), t = setTimeout(() => reject(new Error('sdk timeout')), 8000);
      sc.src = DODO_SDK.src; sc.integrity = DODO_SDK.integrity; sc.crossOrigin = 'anonymous'; sc.async = true;
      sc.onload = () => { clearTimeout(t); dodoApi() ? resolve(dodoApi()) : reject(new Error('sdk missing')); };
      sc.onerror = () => { clearTimeout(t); reject(new Error('sdk blocked')); };
      document.head.appendChild(sc);
    });
    return dodoLoad;
  }
  const warmDodo = () => { if (OVERLAY_ON && !DEMO && !VIEW) loadDodo().catch(() => { /* the redirect will be used */ }); };
  const payLabel = () => 'Pay ' + usd(TIERS[S.tier || 'great'][1]);
  function payUi(busy, label, note) {
    const b = document.getElementById('payBtn'), st = document.getElementById('payStatus');
    if (b) { b.disabled = !!busy; b.textContent = label || payLabel(); }
    if (st && note !== undefined) st.textContent = note;
  }
  /* the page behind the overlay is inert, so the keyboard and screen readers stay inside the checkout */
  const holdPage = (on) => { try { if (on) app.setAttribute('inert', ''); else app.removeAttribute('inert'); } catch (e) { /* old browser */ } };
  function endOverlay() { if (OV) { clearTimeout(OV.t); OV = null; } holdPage(false); }
  /* the full-page redirect: the way it always worked, and the fallback for anything the overlay can't do */
  function redirectTo(url, counted) {
    if (counted) track('studio/checkout/overlay-fallback', 'Studio: checkout overlay fallback (redirect)');
    endOverlay();
    try { const d = dodoApi(); if (d && d.Checkout.isOpen()) d.Checkout.close(); } catch (e) { /* closing is best effort */ }
    setTimeout(() => { location.href = url; }, counted ? 300 : 0);
  }
  function backToPay(note) {
    endOverlay();
    S.payStarted = null; S.payDeadline = null; if (note !== undefined) S.payNote = note; saveS();
    if (note && S.screen === 'price') { render(); }
    else payUi(false, null, '');
    const b = document.getElementById('payBtn'); if (b) b.focus({ preventScroll: true });
  }
  /* paid: the same place the redirect return goes (the making screen, waiting for Dodo's confirmation) */
  function overlayPaid() {
    if (!OV || OV.done) return;
    OV.done = true; endOverlay();
    try { const d = dodoApi(); if (d.Checkout.isOpen()) d.Checkout.close(); } catch (e) { /* ignore */ }
    S.payStarted = S.payStarted || Date.now(); saveS();
    refresh(true);
  }
  async function overlayClosed() {
    const o = OV; if (!o || o.done) return;
    await new Promise((r) => setTimeout(r, 700));   // a redirect (success, or a bank page) may follow the close at once: leave it alone
    if (OV !== o || o.redirecting || o.done) return;
    track('studio/checkout/overlay-closed', 'Studio: checkout overlay closed');
    const r = S.job ? await API.status(S.job) : null;   // closed after paying? then go on as if it had returned
    if (OV !== o || o.redirecting || o.done) return;
    if (r && r.ok && r.data.paid) { ST = r.data; overlayPaid(); return; }
    backToPay();
  }
  function onDodoEvent(ev) {
    const o = OV, d = (ev && ev.data) || {}, type = ev && ev.event_type;
    if (!o) return;
    if (type === 'checkout.opened' || type === 'checkout.form_ready') {
      if (!o.opened) { o.opened = true; clearTimeout(o.t); track('studio/checkout/overlay-open', 'Studio: checkout overlay opened'); payUi(true, 'Checkout is open', 'The secure checkout is open. Close it to come back here.'); }
    } else if (type === 'checkout.closed') overlayClosed();
    else if (type === 'checkout.redirect') {
      /* SDK is about to leave the page (a bank page, or back to our return link). A return to our own link only changes the #…, so also move on here */
      const to = String((d.message && d.message.redirect_to) || '');
      o.redirecting = true;
      if (S.job && to.indexOf('job=' + S.job.id) !== -1) setTimeout(() => {
        if (OV !== o) return;
        if (/[?&]status=(failed|cancel+ed)/i.test(to)) { o.done = true; backToPay('unconfirmed'); return; }
        S.payDeadline = Date.now() + 120000; overlayPaid();
      }, 400);
    } else if (type === 'checkout.status') {
      const st = String(d.status || (d.message && d.message.status) || '').toLowerCase();
      if (st === 'succeeded' || st === 'paid') { S.payDeadline = Date.now() + 120000; overlayPaid(); }
      else if (/^(failed|cancel+ed)$/.test(st)) {   // the same friendly note the return from a failed payment gives
        o.done = true; try { dodoApi().Checkout.close(); } catch (e) { /* ignore */ }
        track('studio/checkout/overlay-closed', 'Studio: checkout overlay closed');
        backToPay('unconfirmed');
      }
    } else if (type === 'checkout.error' && !o.opened) redirectTo(o.url, true);   // it never got going: the full page instead
  }
  /* opens the session in the overlay; anything that goes wrong falls back to the redirect, so nobody is ever blocked */
  async function openCheckout(url) {
    if (!OVERLAY_ON) { redirectTo(url, false); return; }
    let d;
    try { d = await loadDodo(); } catch (e) { redirectTo(url, true); return; }
    try {
      const u = new URL(url);
      if (!/(^|\.)checkout\.dodopayments\.com$/.test(u.hostname)) throw new Error('not a Dodo session');
      /* the mode is the one the server made the session in: its address says which (test.checkout… is test mode) */
      d.Initialize({ mode: u.hostname === 'test.checkout.dodopayments.com' ? 'test' : 'live', displayType: 'overlay', onEvent: onDodoEvent });
      const o = OV = { url, opened: false, done: false, redirecting: false };
      o.t = setTimeout(() => { if (OV === o && !o.opened) redirectTo(url, true); }, 12000);   // never opened: the full page
      holdPage(true);
      d.Checkout.open({ checkoutUrl: url });
    } catch (e) { redirectTo(url, true); }
  }

  /* Pay page (owner comments, 28 Oct): Transform selected until the student changes it; the landing's taped
     before/after instead of a blurred board; a clear "Write your email" label; the Pay button floats at the bottom. */
  V.price = () => {
    const t = S.tier || 'great';
    const note = S.payNote === 'cancelled' ? '<div class="card"><p class="kicker">Payment cancelled</p><p class="lede">Nothing was charged. Pick your finish and try again when you are ready.</p></div>'
      : S.payNote === 'unconfirmed' ? '<div class="card"><p class="kicker">Payment not confirmed yet</p><p class="lede">If you paid, it can take a minute: we email your receipt as soon as it is confirmed. If you cancelled, nothing was charged.</p><div class="row"><button class="btn small" data-act="recheck">Check again</button></div></div>' : '';
    const back = PAYWALL ? backbar([['← Change your answers', 'q'], ['Add or remove drawings', 'upload']])
      : backbar([['← Back to your preview', 'plan'], ['Change your answers', 'q'], ['Add or remove drawings', 'upload']]);
    return '<main class="wrap narrow paywrap">' + back + note + '<p class="kicker">' + (PAYWALL ? 'Step 3' : 'Step 4') + '</p><h1 class="big">Pick your finish</h1><p class="lede">Both give you the A1 board and the jury deck, as PDF and PowerPoint, with an editor to fix anything. Pay once. No subscription.' +
      (PAYWALL ? ' Ready in about 5–7 minutes after you pay.' : '') + '</p>' +
      '<div class="tiers">' + tierCard('nice', 'pay', t === 'nice') + tierCard('great', 'pay', t === 'great') + '</div>' +
      '<section class="paywow"><p class="kicker">What AI Studio does</p>' + heroArt() + '</section>' + studentProof('payment') +
      '<div class="field"><label for="email" class="biglabel">Write your email</label><p class="hint" style="margin:0 0 6px">For your receipt and a link back to your files.</p><input id="email" class="input" type="email" autocomplete="email" placeholder="you@school.edu" value="' + esc(S.email) + '"></div><p class="err" id="emailErr" role="alert"></p>' +
      payTrust(t) +
      '<div class="ctabar paybar"><div><b>' + TIERS[t][0] + '\u00a0·\u00a0' + usd(TIERS[t][1]) + aboutLocalInline(TIERS[t][1]) + '</b><span>A1 board + jury deck · free redo or money back in 7 days</span>' +
      '<span class="bsec">' + dic('lock') + 'Secure payment · Dodo Payments</span></div>' +
      '<button class="btn primary" data-act="pay" id="payBtn">Pay ' + usd(TIERS[t][1]) + '</button></div>' +
      (DEMO ? '<p class="status">Demo: no card and no charge. The live app opens the Dodo Payments checkout here.</p>' : '<p class="status" id="payStatus" role="status" aria-live="polite"></p>') +
      '<p class="hint">' + LEGALLINKS + '</p>' + '</main>';
  };

  /* the waiting screens: the sheets shuffle above the progress steps (outside #mkzone, which is redrawn at every poll, so it never restarts) */
  const WAITSHUF = '<div class="mkshuf">' + SHUF('l') + '</div>';
  const isGreat = () => (S.tier || 'great') === 'great';
  const MAKE = () => ['Drawings cleaned and placed on the grid', 'Plan, section and site set to scale, scale bars and north drawn']
    .concat(isGreat() ? ['Re-rendering the entrance view', 'Redrawing the plan and section: tones, shadows, trees', 'Drawing new diagrams in the same family'] : ['Rendering the plan, section and elevation', 'Polishing your drawings, with up to 10 AI images'])
    .concat(['Writing the story and captions from your answers', 'Checking every sentence against your sheets', 'Laying out the A1 board', 'Building the ' + F.visibleSlides(P).length + '-slide jury deck']);
  /* live: the build's own stages (server/core/progress.py BUILD_STAGES), ticked off as the status reports them */
  /* The step list follows the server's own stage (owner's test note 2). The running step carries a moving bar and the
     time it has been running (the server's step_elapsed_s when it sends one, else counted here from when this page
     first saw the step), so it never looks stuck; a step not yet started shows "Waiting to start". */
  const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let clk = { key: null, base: 0, at: 0 };
  function clockFrom(st) {
    const key = (st.stage || '') + '|' + (st.step || '') + '|' + ((st.preview || {}).status || '') + '|' + ((st.build || {}).status || ''), now = Date.now();
    if (typeof st.step_elapsed_s === 'number') clk = { key, base: st.step_elapsed_s, at: now };
    else if (key !== clk.key) clk = { key, base: 0, at: now };
  }
  const clockNow = () => clk.base + (Date.now() - clk.at) / 1000;
  setInterval(() => { const el = document.getElementById('mkt'); if (el) el.textContent = mmss(clockNow()); const tt = document.getElementById('mktt'); if (tt && typeof (ST || {}).elapsed_s === 'number') tt.textContent = mmss(ST.elapsed_s + (Date.now() - clk.got) / 1000) + ' SO FAR'; }, 1000);
  function stepList(labels, at, running) {
    return labels.map((m, i) => {
      const s = !running ? (i === 0 ? 'now' : 'todo') : i < at ? 'done' : i === at ? 'now' : 'todo';
      return '<div class="mk ' + s + '"><i aria-hidden="true">' + (s === 'done' ? '✓' : '') + '</i>' + esc(!running && i === 0 ? 'Waiting to start' : m) +
        (s === 'now' ? '<span class="mkt" id="mkt" aria-label="Time on this step">' + mmss(clockNow()) + '</span>' : '') + '</div>';
    }).join('');
  }
  const totalChip = () => typeof (ST || {}).elapsed_s === 'number' ? '<span class="chip" id="mktt">' + mmss(ST.elapsed_s) + ' SO FAR</span>' : '';
  const BUILD = ['Reading your files', 'Finding every drawing', 'Reading your concept', 'Planning the story', 'Making the pictures', 'Labelling the drawings',
    'Laying out the board and deck', 'Filling every slot', 'Building the files', 'Final checks'];
  V.makingLive = () => {
    const st = ST || {}, b = st.build || {}, g = (st.tier || S.tier) === 'great', mail = esc(st.email || S.email || 'you');
    if (!st.paid) return '<main class="wrap narrow">' + WAITSHUF + '<p class="kicker">Step 4</p><h1 class="big">Confirming your payment</h1><div class="making"><div class="mk now"><i aria-hidden="true"></i>Waiting for Dodo Payments to confirm</div></div>' +
      '<p class="lede">This usually takes a few seconds. Keep this page open; it moves on by itself.</p></main>';
    if (st.stage === 'failed') return '<main class="wrap narrow"><p class="kicker">Paid · receipt sent to ' + mail + '</p><h1 class="big">Something went wrong on our side</h1>' +
      '<div class="card"><p class="lede">We are rerunning it for free. You will get an email at <b>' + mail + '</b> as soon as your board and deck are ready, with a link back here.</p></div>' +
      '<p class="hint">Nothing to do on your side. Questions: hello@findgreatarchitecture.com</p></main>';
    return '<main class="wrap narrow">' + WAITSHUF + '<div id="mkzone">' + makingZone() + '</div>' + waitFeedback() + '</main>';
  };
  function makingZone() {
    const st = ST || {}, b = st.build || {}, g = (st.tier || S.tier) === 'great', mail = esc(st.email || S.email || 'you');
    const at = stepAt(BUILD_KEYS, BUILD, b.stage || st.step_key, b.label || st.step), held = b.status === 'held';
    return '<p class="kicker">Paid · receipt sent to ' + mail + '</p><h1 class="big">Making your board and deck</h1>' +
      '<div class="row"><span class="chip ink">' + (PAYWALL ? (g ? 'TRANSFORM' : 'POLISH') + ' · ABOUT 5–7 MINUTES' : g ? 'TRANSFORM · ABOUT 5 MINUTES' : 'POLISH · UNDER 10 MINUTES') + '</span><span class="chip">' + (held || b.status === 'queued' || b.status === 'none' ? 'IN THE QUEUE' : 'STEP ' + (at + 1) + ' OF ' + BUILD.length) + '</span>' + (typeof st.progress === 'number' ? '<span class="chip">' + st.progress + '%</span>' : '') + totalChip() + '</div>' +
      (held ? '<div class="card"><p class="lede">It is a busy day, so your build waits in a short queue. We will email you when it starts and when it is ready.</p></div>' : '') +
      '<div class="making" id="mk">' + stepList(BUILD, at, b.status === 'running') + '</div>' +
      '<p class="lede">You can close this tab. We will email <b>' + mail + '</b> when it is ready, with a link back to your board.</p>';
  }
  /* "How was your experience so far?" while the build runs (owner's note 5): stars and an optional note, sent with
     POST /jobs/{id}/feedback and stage "waiting" (the note says so too, for a server that doesn't know the field yet) */
  function waitFeedback() {
    if (S.waitFbSent) return '<section class="card waitfb" id="waitfb"><p class="kicker">Your feedback</p><p class="lede">Thank you. We read every note.</p></section>';
    const r = S.waitRate || 0;
    return '<section class="card waitfb" id="waitfb"><h2 class="mid">How was your experience so far?</h2><p class="hint" style="margin:0">One tap while you wait. Optional.</p>' +
      '<fieldset class="rstars"><legend class="sr">Your rating, 1 to 5 stars</legend>' + RATE.map((t, i) => '<input type="radio" name="wfr" id="wfr' + (i + 1) + '" value="' + (i + 1) + '"' + (r === i + 1 ? ' checked' : '') + '><label for="wfr' + (i + 1) + '" title="' + t + '"' + (i < r ? ' class="on"' : '') + '>' + STAR + '<span class="sr">' + (i + 1) + (i ? ' stars, ' : ' star, ') + t + '</span></label>').join('') + '</fieldset>' +
      '<div class="field"><label for="wfnote">Anything to tell us? (optional)</label><textarea id="wfnote" class="input" rows="2" placeholder="The questions were quick…">' + esc(S.waitNote || '') + '</textarea></div>' +
      '<p class="err" id="wfErr" role="alert"></p><div class="row"><button class="btn small" data-act="sendWaitFb">Send</button></div></section>';
  }
  /* live: the free preview being planned (server/core/progress.py PREVIEW_STAGES), or why it stopped */
  const PLANS = ['Reading your files', 'Finding every drawing', 'Reading your concept', 'Planning the story', 'Laying out your board and deck'];
  /* the server's step keys (server/README.md, "Progress"); the label is the fallback for an older server */
  const PLAN_KEYS = ['ingest', 'read_sheets', 'concept', 'story', 'composition'];
  const BUILD_KEYS = ['ingest', 'read_sheets', 'concept', 'story', 'pictures', 'labels', 'layout', 'fill_slots', 'build', 'checks'];
  const stepAt = (keys, labels, key, label) => Math.max(0, keys.indexOf(key) >= 0 ? keys.indexOf(key) : labels.indexOf(label));
  V.planning = () => {
    const st = ST || {}, pv = st.preview || {}, back = backbar([['← Change your answers', 'q'], ['Add or remove drawings', 'upload']]);
    if (S.limit) return '<main class="wrap narrow">' + back + '<p class="kicker">Step 3 · free</p><h1 class="big">That’s today’s free previews</h1>' +
      '<div class="card"><p class="lede">You get 2 free previews a day, and today’s are used. Your drawings and answers are saved, so come back tomorrow and press the button below.</p></div>' +
      '<div class="row"><button class="btn primary" data-act="preview">Make my preview</button></div></main>';
    if (S.pvErr || pv.status === 'failed') return '<main class="wrap narrow">' + back + '<p class="kicker">Step 3 · free</p><h1 class="big">The preview didn’t work this time</h1>' +
      '<div class="card"><p class="lede">' + esc(S.pvErr || pv.error || 'The preview could not be made this time. Try again in a minute.') + '</p></div>' +
      '<div class="row"><button class="btn primary" data-act="preview">Try again</button><button class="btn" data-act="go" data-s="upload">Add or change drawings</button></div></main>';
    const at = stepAt(PLAN_KEYS, PLANS, pv.stage || st.step_key, pv.label || st.step), running = pv.status === 'running';
    return '<main class="wrap narrow">' + WAITSHUF + '<p class="kicker">Step 3 · free</p><h1 class="big">Planning your board and deck</h1>' +
      '<div class="row"><span class="chip ink">FREE PREVIEW</span><span class="chip">' + (running ? 'STEP ' + (at + 1) + ' OF ' + PLANS.length : 'STARTING') + '</span>' + totalChip() + '</div>' +
      '<div class="making" id="mk">' + stepList(PLANS, at, running) + '</div>' +
      '<p class="lede">AI Studio is reading every sheet and planning the story from your answers. It opens here by itself, usually in a minute or two.</p></main>';
  };
  const demoSteps = () => MAKE().map((m, i) => '<div class="mk ' + (i < S.mk ? 'done' : i === S.mk ? 'now' : 'todo') + '"><i aria-hidden="true">' + (i < S.mk ? '✓' : '') + '</i>' + esc(m) + '</div>').join('');
  V.making = () => {
    if (!DEMO) return V.makingLive();
    const g = isGreat(), n = MAKE().length, k = Math.min(S.mk || 0, n - 1) + 1;
    return '<main class="wrap narrow">' + WAITSHUF + '<p class="kicker">Paid · receipt sent to ' + esc(S.email || 'your email') + '</p><h1 class="big">Making your board and deck</h1>' +
      '<div class="row"><span class="chip ink">' + (PAYWALL ? (g ? 'TRANSFORM' : 'POLISH') + ' · ABOUT 5–7 MINUTES' : g ? 'TRANSFORM · ABOUT 5 MINUTES' : 'POLISH · UNDER 10 MINUTES') + '</span><span class="chip" id="mkstep">STEP ' + k + ' OF ' + n + '</span><span class="chip sun">DEMO: SPED UP</span></div>' +
      '<div class="making" id="mk">' + demoSteps() + '</div>' +
      '<p class="lede">' + (g ? 'You can close this tab. We will email <b>' + esc(S.email || 'you') + '</b> when it is ready, with a link back to your board.' : 'You can stay on this page. It opens on its own when it is done.') + '</p>' +
      '<p class="status">In this demo nothing is being generated: the steps are shown sped up.</p><button class="link" data-act="toResult">Skip ahead</button></main>';
  };

  const DID = [['raw/sheet-4.webp', 'board/hero.webp', 'Sketch to hero render', 'Your entrance sketch, rendered in light and material.'],
    ['raw/sheet-6.webp', 'board/plan.webp', 'Plan, cleaned and coloured', 'Walls in poché, rooms labelled, greenery, north and scale.'],
    ['raw/sheet-5.webp', 'board/section.webp', 'Section, redrawn', 'Clear cut, terracotta street, trees for context.'],
    ['raw/sheet-1.webp', 'board/site.webp', 'Site map to site plan', 'The garden in colour, the site marked, labels aligned.'],
    ['raw/sheet-3.webp', 'board/sk1.webp', 'Sketches, sharpened', 'Paper whitened, charcoal kept, each one captioned.']];
  const date = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
  let redoArm = false;
  function redoCard() {
    const st = ST || {};
    if (st.redo_available) return '<section class="card"><p class="kicker">One free redo</p><h2 class="mid">Not quite right?</h2><p class="lede">Redo it free, once, until ' + esc(date(st.redo_until)) + '. Change your answers or drawings first if you like; the redo uses them. Or ask for your money back: email hello@findgreatarchitecture.com with your order number.</p>' +
      '<div class="row"><button class="btn primary" data-act="redoJob">' + (redoArm ? 'Click again to start the redo' : 'Redo it free') + '</button><button class="btn" data-act="redoQ">Change answers</button><button class="btn" data-act="go" data-s="upload">Change drawings</button></div></section>';
    return st.redo_used ? '<p class="hint">Your free redo has been used. Something still wrong? Email hello@findgreatarchitecture.com.</p>' : '';
  }
  const outputsList = () => '<div class="list">' + ((ST || {}).outputs || []).filter((o) => !/layout\.json$/.test(o.name)).map((o) => '<div class="dl"><div class="txt"><strong>' + esc(o.label || o.name) + '</strong><span>' + kb(o.bytes || 0) + '</span></div><a class="btn" href="' + esc(o.url) + '" download>Download</a></div>').join('') + '</div>';
  V.result = () => !P ? V.resultFiles() : '<main class="wrap"><span class="chip lime" style="align-self:flex-start">READY</span><h1 class="big">Your board and deck are ready</h1><p class="lede">Check every word before the jury does. Open the editor to swap pictures, crop them, fix text or switch the text style.</p>' +
    '<div class="result"><div class="list"><p class="rlabel"><b class="chip lime">Board · A1</b> ' + Math.round(P.board.w) + ' × ' + Math.round(P.board.h) + ' mm, portrait</p><div class="ewrap"><div class="sth" data-mini="board" data-w="360"></div><button class="editbtn" data-act="editAt" data-v="board" aria-label="Edit the board">'+'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>'+'Edit</button></div></div><div class="list"><p class="rlabel"><b class="chip lime">Deck · ' + F.visibleSlides(P).length + ' slides</b> 16:9 widescreen</p><div class="strip">' +
    F.visibleSlides(P).map((s, i) => '<div class="ewrap"><div class="sth" data-mini="slide:' + s.n + '" data-w="150"></div><button class="editbtn" data-act="editAt" data-v="deck" data-n="' + s.n + '" aria-label="Edit slide ' + (i + 1) + '">'+'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>'+'Edit</button></div>').join('') + '</div>' +
    '<div class="row"><button class="btn shiny dlall2" data-act="dlAll"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span class="cta"><span><b>Download all</b></span><small>Board PDF + JPG · Deck PDF + PowerPoint</small></span><span class="arrow" aria-hidden="true">↓</span></button>' +
    '<button class="btn" data-act="toEdit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>Open the editor</button></div></div></div>' +
    (DEMO ? '<section class="did"><p class="kicker">Scroll: what AI Studio did with your drawings</p><h2 class="mid">From your sheets to a jury board</h2>' + didCards() +
    '<div class="row"><button class="btn primary big" data-act="toShare">Love it? Rate and share</button></div></section>' : filesSection() + beforeAfter() + redoCard() + '<div class="row"><button class="btn primary big" data-act="toShare">Love it? Rate and share</button></div>' +
    '<button class="link" data-act="newJob" style="align-self:flex-start">' + (S.newArm ? 'Click again to start a new project (this one stays on your receipt link)' : 'Start a new project') + '</button>') + '</main>';
  /* ---------- the result without the editor (no layout.json in this build): the same approved page. The board is
     shown from board.png (or the first page of board.pdf), the deck as a strip of slides (slide PNGs when the build
     has them, else drawn from deck.pdf pages in the browser), a big "Download all", the files, the before/after,
     the rating. Never an error sentence for the student (owner, 29 Oct). */
  const outFiles = () => ((ST || {}).outputs || []).filter((o) => !/layout\.json$/.test(o.name) && !/^deck\/slides\//.test(o.name));
  const outOf = (name) => ((ST || {}).outputs || []).find((o) => o.name === name);
  const FMT = (n) => /\.pdf$/i.test(n) ? 'PDF' : /\.pptx$/i.test(n) ? 'PPTX' : /\.png$/i.test(n) ? 'PNG' : /\.jpe?g$/i.test(n) ? 'JPG' : /\.zip$/i.test(n) ? 'IDML' : 'FILE';
  const NICE_OUT = { 'board/board.pdf': ['Board · A1 PDF', 'For printing at the pin-up. 594 × 841 mm, sharp vector.'], 'board/board.png': ['Board · A1 picture', 'For Instagram, WhatsApp or a quick look.'],
    'deck/deck.pdf': ['Jury deck · PDF', '16:9, ready to present.'], 'deck/deck.pptx': ['Jury deck · PowerPoint', 'Every word stays editable. Opens in Keynote, Google Slides and Canva too.'] };
  const outLabel = (o) => NICE_OUT[o.name] || (/^indesign\//.test(o.name) ? ['Board · InDesign', 'An .idml package: opens in InDesign with every frame editable.'] : [o.label || o.name, '']);
  function filesSection() {
    const files = outFiles();
    if (!files.length) return '';
    return '<section class="rfiles"><p class="kicker">Your files</p><div class="list">' + files.map((o) => { const [t, d] = outLabel(o);
      return '<div class="dl"><span class="fmt">' + FMT(o.name) + '</span><div class="txt"><strong>' + esc(t) + '</strong><span>' + esc(d ? d + ' · ' + kb(o.bytes || 0) : kb(o.bytes || 0)) + '</span><span class="status" id="st-' + esc(o.name.replace(/[^a-z0-9]/gi, '-')) + '"></span></div>' +
        '<button class="btn" data-act="dlOne" data-name="' + esc(o.name) + '">Download</button></div>'; }).join('') + '</div></section>';
  }
  /* before: the student's own drawings (pictures on this device, else the preview's crops of their sheets); after: the board */
  function beforeAfter() {
    const local = drawings().map((f) => THUMBS[f.name]).filter(Boolean);
    const crops = local.length ? local : (((ST || {}).plan || {}).panels || []).map((x) => x.thumb).filter(Boolean);
    const board = (outOf('board/board.png') || {}).url;
    if (!crops.length || !(board || P)) return '';
    const before = crops.slice(0, 6).map((u, k) => '<div class="crop c' + k + '" role="img" aria-label="One of your drawings, as uploaded" style="aspect-ratio:4/3;background-image:url(&quot;' + esc(u) + '&quot;);background-size:cover;background-position:center"></div>').join('');
    const after = P ? '<div class="sth" data-mini="board" data-w="480" data-fit="1"></div>' : '<img class="rboardimg" src="' + esc(board) + '" alt="Your finished A1 board">';
    return '<section class="did"><p class="kicker">What AI Studio did with your drawings</p><h2 class="mid">From your sheets to a jury board</h2>' +
      '<div class="lart rba"><div class="before"><div class="crops">' + before + '</div><span class="ptag">Before · your drawings</span></div><div class="arrowcol"><span class="atag">✦ AI Studio</span>' + GARROW + '</div>' +
      '<div class="after">' + after + '<span class="ptag lime">After · your A1 board</span></div></div></section>';
  }
  const EDITSVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>';
  V.resultFiles = () => {
    const board = outOf('board/board.png'), slides = ((ST || {}).outputs || []).filter((o) => /^deck\/slides\/.+\.png$/i.test(o.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const cache = PDFIMG[pdfKey()] || {}, deckImgs = slides.length ? slides.map((o) => o.url) : cache.deck || [];
    const nSl = deckImgs.length || cache.deckN || 0, hasPptx = !!outOf('deck/deck.pptx');
    const boardHTML = board ? '<img class="rboardimg" src="' + esc(board.url) + '" alt="Your A1 board">' : cache.board ? '<img class="rboardimg" src="' + cache.board + '" alt="Your A1 board">' : '<div class="rboardimg ph" id="rboard" role="img" aria-label="Your A1 board, loading">' + SHUF('m') + '</div>';
    const strip = deckImgs.length ? deckImgs.map((u, k) => '<div class="ewrap"><img class="rslide" src="' + esc(u) + '" alt="Slide ' + (k + 1) + '" loading="lazy"></div>').join('')
      : outOf('deck/deck.pdf') ? Array.from({ length: 6 }, () => '<div class="ewrap"><div class="rslide ph">' + SHUF('s') + '</div></div>').join('') : '';
    const editNote = '<div class="card rguide"><h3 class="h3">Keep editing</h3><p class="lede" style="margin:0">' + (hasPptx ? 'Open the PowerPoint in PowerPoint, Keynote or Google Slides, or in Canva: Upload, then Import. Every word stays editable.' : 'Open the PDF in any editor you like.') + '</p></div>';
    return '<main class="wrap"><span class="chip lime" style="align-self:flex-start">READY</span><h1 class="big">Your board and deck are ready</h1><p class="lede">Check every word before the jury does, then download everything at once.</p>' +
      '<div class="result"><div class="list"><p class="rlabel"><b class="chip lime">Board · A1</b> 594 × 841 mm, portrait</p><div class="ewrap">' + boardHTML + '</div></div>' +
      '<div class="list"><p class="rlabel"><b class="chip lime" id="rdeckn">Deck' + (nSl ? ' · ' + nSl + ' slides' : '') + '</b> 16:9 widescreen</p><div class="strip" id="rstrip">' + strip + '</div>' +
      '<div class="row"><button class="btn shiny dlall2" data-act="dlAllFiles"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span class="cta"><span><b>Download all</b></span><small>' + esc(outFiles().map((o) => outLabel(o)[0].replace(/^Jury deck · |^Board · /, '')).join(' · ')) + '</small></span><span class="arrow" aria-hidden="true">↓</span></button></div>' +
      editNote + '</div></div>' + filesSection() + beforeAfter() + redoCard() + '<div class="row"><button class="btn primary big" data-act="toShare">Love it? Rate and share</button></div>' +
      '<button class="link" data-act="newJob" style="align-self:flex-start">' + (S.newArm ? 'Click again to start a new project (this one stays on your receipt link)' : 'Start a new project') + '</button></main>';
  };
  /* board and deck pictures drawn from the PDFs in the browser (pdf.js), when the build has no PNGs */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', PDFWORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const PDFIMG = {};
  const pdfKey = () => (S.job ? S.job.id : '') + ':' + (((ST || {}).build || {}).attempt || 0) + ':' + ((ST || {}).redo_used ? 'r' : '');
  let pdfLib = null, pdfBusy = null;
  const loadPdfLib = () => pdfLib || (pdfLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = PDFJS; sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFWORKER; res(window.pdfjsLib); }; sc.onerror = rej; document.head.appendChild(sc); }));
  async function pdfImages(url, width, max, onPage) {
    const lib = await loadPdfLib(), doc = await lib.getDocument({ url, disableRange: true, disableStream: true }).promise, out = [];
    for (let i = 1; i <= Math.min(doc.numPages, max); i++) {
      const pg = await doc.getPage(i), v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: width / v.width });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      out.push(cv.toDataURL('image/jpeg', 0.84));
      if (onPage) onPage(out, doc.numPages);
    }
    return [out, doc.numPages];
  }
  function fillResultArt() {
    const key = pdfKey(), cache = PDFIMG[key] = PDFIMG[key] || {};
    if (pdfBusy === key) return;
    const needBoard = !outOf('board/board.png') && !cache.board && outOf('board/board.pdf');
    const needDeck = !((ST || {}).outputs || []).some((o) => /^deck\/slides\//.test(o.name)) && !cache.deck && outOf('deck/deck.pdf');
    if (!needBoard && !needDeck) return;
    pdfBusy = key;
    (async () => {
      try {
        if (needBoard) { const [im] = await pdfImages(outOf('board/board.pdf').url, 900, 1); cache.board = im[0]; const el = document.getElementById('rboard'); if (el) el.outerHTML = '<img class="rboardimg" src="' + im[0] + '" alt="Your A1 board">'; }
        if (needDeck) {
          const [imgs, n] = await pdfImages(outOf('deck/deck.pdf').url, 320, 15, (imgs, n) => { cache.deckN = n; const dn = document.getElementById('rdeckn'); if (dn) dn.textContent = 'Deck · ' + n + ' slides'; const st = document.getElementById('rstrip');
            if (st) st.innerHTML = imgs.map((u, k) => '<div class="ewrap"><img class="rslide" src="' + u + '" alt="Slide ' + (k + 1) + '"></div>').join('') + Array.from({ length: Math.max(0, n - imgs.length) }, () => '<div class="ewrap"><div class="rslide ph">' + SHUF('s') + '</div></div>').join(''); });
          cache.deck = imgs; cache.deckN = n;
        }
      } catch (e) { console.warn('preview pictures', e); }
      pdfBusy = null;
      if (S.screen === 'result' && !P) render();
    })();
  }
  /* the build's own files, saved through a fetch so a cross-site link still downloads instead of opening */
  async function downloadFiles(el, only) {
    const files = outFiles().filter((o) => !only || o.name === only), lab = el.querySelector('b') || el, sub = el.querySelector('small');
    el.disabled = true;
    let ok = 0;
    for (const o of files) {
      if (!only) lab.textContent = 'Saving ' + (ok + 1) + ' of ' + files.length; else el.textContent = 'Saving…';
      try {
        const r = await fetch(o.url); if (!r.ok) throw new Error(r.status);
        const b = await r.blob(), a = document.createElement('a');
        a.href = URL.createObjectURL(b); a.download = (o.name.split('/').pop() || 'file').replace(/^(board|deck)\./, ((P && P.slug) || 'studio-fga') + '-$1.');
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        ok++;
      } catch (e) { console.warn('download', o.name, e); }
    }
    el.disabled = false;
    if (only) el.textContent = ok ? 'Saved' : 'Try again';
    else { lab.textContent = ok === files.length ? 'All ' + ok + ' files saved' : ok + ' of ' + files.length + ' saved'; if (sub) sub.textContent = ok === files.length ? 'Next: rate and share' : 'Press again to try the rest'; }
    if (ok) { askRating(); if (!only && ok === files.length) confetti(); }
  }

  const DL = () => [
    ['boardPDF', 'Board · A1 PDF', 'For printing at the pin-up. ' + Math.round(P.board.w) + ' × ' + Math.round(P.board.h) + ' mm.'],
    ['boardJPG', 'Board · A1 picture (JPG)', 'For Instagram, WhatsApp or a quick look.'],
    ['deckPDF', 'Jury deck · PDF', F.visibleSlides(P).length + ' slides, 16:9.'],
    ['deckPPTX', 'Jury deck · PowerPoint', 'Every word stays editable. Fonts are named, not embedded.']
  ];
  V.files = () => !P ? V.resultFiles() : '<main class="wrap narrow"><p class="kicker">Step 6</p><h1 class="big">Download</h1><p class="lede">These include every edit you made, in text style ' + P.ts + ' · ' + F.TS[P.ts].name + '.</p><div class="list">' +
    DL().map((d) => '<div class="dl"><div class="txt"><strong>' + d[1] + '</strong><span>' + d[2] + '</span><span class="status" id="st-' + d[0] + '"></span></div><button class="btn" data-act="exp" data-k="' + d[0] + '">Download</button></div>').join('') +
    '</div><p class="status">The PDF and JPG with your edits are high-resolution pictures of each sheet.' + (DEMO ? ' The live app also gives the sharp vector originals.' : ' The originals below are sharp vector files.') + '</p>' +
    (DEMO ? '' : '<h2 class="mid">As AI Studio first made them</h2><p class="lede">Before your edits, straight from the layout engine.</p>' + outputsList()) +
    exportExtras() + '<div class="row"><button class="btn primary" data-act="toShare">Next: rate and share</button><button class="btn" data-act="toEdit">Back to the editor</button></div></main>';


  function exportExtras() {
    const fonts = P.ts === 'C' ? 'Archivo Narrow, IBM Plex Sans and IBM Plex Mono' : 'Inter and Inter Tight';
    const idml = ((ST || {}).outputs || []).find((o) => /^indesign\//.test(o.name));
    return '<h2 class="mid">More ways to open it</h2><div class="list">' +
      '<div class="dl"><span class="fmt">IDML</span><div class="txt"><strong>Board · InDesign</strong><span>An .idml file: opens in InDesign with every frame editable.</span>' + (idml ? '' : '<span class="status">' + (DEMO ? 'In the live app. This demo makes PDF, JPG and PowerPoint.' : 'Not part of this build.') + '</span>') + '</div>' +
      (idml ? '<a class="btn" href="' + esc(idml.url) + '" download>Download</a>' : '<button class="btn" disabled>Download</button>') + '</div>' +
      '<div class="dl"><span class="fmt">CANVA</span><div class="txt"><strong>Open in Canva</strong><span>Download the PowerPoint, then in Canva choose Upload, then Import. Text stays editable.</span></div><button class="btn" data-act="exp" data-k="deckPPTX">Get the PowerPoint</button></div>' +
      '<div class="dl"><span class="fmt">FONTS</span><div class="txt"><strong>Using PowerPoint or Keynote?</strong><span>Install the free fonts first, or they get swapped: ' + fonts + ' (Google Fonts). Google Slides and the PDF need nothing.</span></div><a class="btn" href="https://fonts.google.com" target="_blank" rel="noopener">Google Fonts</a></div></div>' +
      '<div class="card"><h3 class="h3">Printing the A1 at a shop</h3><ul class="tips"><li>Send the PDF, not the PowerPoint.</li><li>Ask for 100% scale, no “fit to page”.</li><li>Matt paper, 120–170 gsm, keeps drawings crisp.</li></ul></div>';
  }

  /* Step 7: rate and share. Ask at the happiest moment (just after the files are saved).
     4-5 stars: ask for a share and a testimonial (no referral reward, D79). 1-3 stars: ask privately what to fix, no share prompt. */
  V.share = () => {
    const r = S.rate || 0, code = 'FRIEND-' + (P.short || 'STUDIO').replace(/[^A-Za-z]/g, '').slice(0, 6).toUpperCase();
    const link = 'findgreatarchitecture.com/studio';
    const stars = [1, 2, 3, 4, 5].map((n) => '<button class="star' + (n <= r ? ' on' : '') + '" data-act="rate" data-r="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '" aria-pressed="' + (n === r) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg></button>').join('');
    let body = '';
    if (r && r <= 3) {
      body = S.fbSent
        ? '<div class="card"><h2 class="mid">Thank you</h2><p class="lede">We read every note. You will hear back by email, and your next redo is on us.</p></div>'
        : '<div class="card"><h2 class="mid">What should we fix?</h2><p class="lede">Only we see this. One line is enough.</p><div class="field"><label for="fb">Your note</label><textarea id="fb" class="input" rows="3" placeholder="The plan came out too small…"></textarea></div><div class="row"><button class="btn primary" data-act="sendFb">Send to the team</button></div></div>';
    } else if (r >= 4) {
      const first = drawings().find((f) => THUMBS[f.name]);
      const before = DEMO ? (P.raw && P.raw[0] ? '<img src="' + P.base + P.raw[0].src + '" alt="Before: the original sheet">' : '') : first ? '<img src="' + THUMBS[first.name] + '" alt="Before: your original sheet">' : '';
      body =
        '<div class="sharecard"><div class="ba"><figure>' + before + '<figcaption>Before</figcaption></figure><figure><div class="sth" data-mini="board" data-w="200"></div><figcaption>After · Studio FGA</figcaption></figure></div>' +
        '<div class="sharetxt"><h2 class="mid">Show your friends</h2><p class="lede">Post your before and after. Tag <b>@findgreatarchitecture</b> and we may feature your board.</p>' +
        '<div class="row"><a class="btn primary" href="https://wa.me/?text=' + encodeURIComponent('Made my jury board with Studio FGA: ' + link) + '" target="_blank" rel="noopener">Send on WhatsApp</a>' +
        '<button class="btn" data-act="copyTxt" data-t="' + link + '" data-f="lnk">Copy link</button></div><input id="lnk" class="input" readonly value="' + link + '"></div></div>' +
        '<div class="sharetwo"><div class="card"><h2 class="mid">Can we show your board as an example?</h2><p class="lede">On the Studio FGA website and @findgreatarchitecture, with your first name. Only if you say yes, and you can ask us to take it down any time at hello@findgreatarchitecture.com.</p>' +
        '<label class="check"><input type="checkbox" data-act="feature" data-v="' + (S.feature ? 'no' : 'yes') + '"' + (S.feature ? ' checked' : '') + '> Yes, you can show my board and first name</label>' +
        (S.feature ? (S.quoteSent ? '<p class="lede">Thank you! It may take a few days to appear.</p>'
          : '<div class="field"><label for="quote">One line for other students (optional, shown with your board)</label><textarea id="quote" class="input" rows="2" maxlength="200" placeholder="Saved me the night before jury…"></textarea></div><div class="row"><button class="btn primary" data-act="sendQuote">Add my line</button></div>') : '') +
        '</div></div>';
    }
    return '<main class="wrap narrow"><span class="chip lime" style="align-self:flex-start">YOU MADE IT</span><h1 class="big">How did Studio do?</h1><p class="lede">One tap. It helps us make the next board better.</p><div class="stars" role="group" aria-label="Rating">' + stars + '</div>' + body + '</main>';
  };
  V.edit = () => '<div class="ed" id="ed"><div class="edbar"><button class="btn small" data-act="toResult" aria-label="Back to results">←</button>' +
    '<div class="seg" role="group" aria-label="Sheet"><button data-act="view" data-v="board" class="' + (S.edView !== 'deck' ? 'on' : '') + '">Board</button><button data-act="view" data-v="deck" class="' + (S.edView === 'deck' ? 'on' : '') + '">Deck</button></div>' +
    '<div class="seg" role="group" aria-label="History"><button data-act="undo" id="undo" title="Undo (Ctrl or Cmd + Z)" aria-label="Undo">↶<span class="hide-phone"> Undo</span></button><button data-act="redo" id="redo" title="Redo (Shift + Ctrl or Cmd + Z)" aria-label="Redo">↷<span class="hide-phone"> Redo</span></button></div>' +
    '<div class="seg" role="group" aria-label="Text style"><button data-act="ts" data-v="A" class="' + (P.ts === 'A' ? 'on' : '') + '">A<span class="hide-phone"> · Swiss Bold</span></button><button data-act="ts" data-v="C" class="' + (P.ts === 'C' ? 'on' : '') + '">C<span class="hide-phone"> · Drawing Sheet</span></button></div>' +
    '<div class="seg hide-phone" role="group" aria-label="View zoom"><button data-act="vz" data-v="-1" aria-label="Zoom out">−</button><button data-act="vz" data-v="0">Fit</button><button data-act="vz" data-v="1" aria-label="Zoom in">+</button></div>' +
    /* D118: the name is typed here, in the title block (click the red [Your name]); or left off for an anonymous entry */
    '<button class="btn small" data-act="noNameEd" title="Leave your name off the board and deck (anonymous)">No name</button>' +
    '<span class="spacer"></span><span class="saved hide-phone" id="saved">Saved on this device</span><button class="btn small dlall" data-act="dlAll" id="dlall"><span>Download all</span><small>Board PDF + JPG · Deck PDF + PowerPoint</small></button></div>' +
    '<div class="edbody ' + (S.edView === 'deck' ? 'deck' : 'board') + '"><nav class="rail" id="rail" aria-label="Slides"></nav><div class="viewport" id="vp"></div><aside class="panel" id="panel" aria-label="Edit panel"></aside></div></div>';

  /* Student-approved Studio FGA stories: each exact quote stays paired with its original board ID.
     Locations reflect the owner's recollection and remain anonymous until student names are restored. */
  const STUDENT_STORIES = [["P-038", "P-038_deck_038.webp", "I had two submissions due and rough drawings everywhere. I wasn’t sure AI would understand what I meant, but it helped me turn them into a board that felt calm and clear.", "New York, United States", "🇺🇸"], ["P-089", "P-089_deck_089.webp", "I was worried AI would make my work look generic. It kept my idea at the centre and gave the drawings a clear order.", "Boston, United States", "🇺🇸"], ["P-014", "P-014_deck_014.webp", "I already had the renders and plans; I just couldn’t make them sit together. This gave me a cleaner layout without another night moving things around.", "Chicago, United States", "🇺🇸"], ["P-034", "P-034_deck_034.webp", "I kept adding diagrams because I was afraid the jury wouldn’t get it. The board was crowded. This helped me say more with less.", "Mumbai, India", "🇮🇳"], ["P-039", "P-039_deck_039.webp", "My plans were messy, and I wasn’t sure the tool could read them. It gave me a clean starting point while keeping the project colours consistent.", "Delhi, India", "🇮🇳"], ["A-028", "A-028_deck_028.webp", "With several submissions due, I didn’t have time to try a dozen layouts. I found a clear focal point and moved on.", "London, United Kingdom", "🇬🇧"], ["A-099", "A-099_deck_099.webp", "I thought the result would look like generic AI. The drawings still felt like my project, just clearer and more put together.", "Paris, France", "🇫🇷"], ["P-042", "P-042_deck_042.webp", "I had lots to explain and didn’t know what to show first. This helped me put the site and section in an order that made sense.", "Berlin, Germany", "🇩🇪"], ["P-091", "P-091_deck_091.webp", "I wanted it to look professional without losing my design. The restrained colour and layout made it feel polished and still mine.", "Amsterdam, Netherlands", "🇳🇱"], ["A-033", "A-033_deck_033.webp", "I had too many environmental diagrams and not much time. This helped group them into one clear story rather than a crowded sheet.", "Almaty, Kazakhstan", "🇰🇿"]];
  function studentProof(kind) {
    const full = kind === 'landing';
    if (!full) return '<section class="student-proof student-proof-optional" aria-label="Optional boards from previous customers"><div class="student-proof-head"><h2 class="student-proof-title">From previous Studio FGA customers</h2><div class="student-proof-controls" aria-label="Board controls"><button type="button" data-story-dir="prev" aria-label="Previous boards">←</button><button type="button" data-story-dir="next" aria-label="Next boards">→</button></div></div>' +
      '<div class="student-proof-rail" data-story-rail tabindex="0" role="region" aria-label="Swipe through student boards">' + STUDENT_STORIES.map((s, i) => '<article class="student-story" data-story-card>' +
        '<img src="student-boards/' + s[1] + '" alt="Board by a previous Studio FGA customer" ' + (i === 0 ? 'loading="eager"' : 'loading="lazy"') + ' decoding="async"></article>').join('') + '</div></section>';
    return '<section class="student-proof student-proof-full" aria-label="Boards and testimonials from previous customers">' +
      '<div class="student-proof-head"><h2 class="student-proof-title">From our previous customers</h2>' +
      '<div class="student-proof-controls" aria-label="Testimonial controls"><button type="button" data-story-dir="prev" aria-label="Previous testimonial">←</button><button type="button" data-story-dir="next" aria-label="Next testimonial">→</button></div></div>' +
      '<div class="student-proof-rail" data-story-rail tabindex="0" role="region" aria-label="Student boards and testimonials">' + STUDENT_STORIES.map((s, i) => '<article class="student-story" data-story-card>' +
        '<img src="student-boards/' + s[1] + '" alt="Architecture student work" ' + (i === 0 ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"') + ' decoding="async">' +
        '<div class="student-story-copy"><blockquote>“' + esc(s[2]) + '”</blockquote><p class="student-story-location"><span aria-hidden="true">' + s[4] + '</span> ' + esc(s[3]) + '</p></div></article>').join('') + '</div>' +
      '<p class="student-proof-invite">Made your board with Studio FGA? <a href="mailto:hello@findgreatarchitecture.com?subject=I%20would%20like%20my%20Studio%20FGA%20board%20featured">Let us know if you’d like to be featured</a>. We’ll always ask before sharing.</p></section>';
  }
  function bindStudentProof() {
    app.querySelectorAll('.student-proof').forEach((section) => {
      const rail = section.querySelector('[data-story-rail]');
      if (!rail) return;
      const cards = [...rail.querySelectorAll('[data-story-card]')];
      let paused = false, frame = 0, lastFrame = 0, visible = true;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const current = () => {
        const mid = rail.scrollLeft + rail.clientWidth / 2;
        let idx = 0, best = Infinity;
        cards.forEach((card, i) => { const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid); if (d < best) { idx = i; best = d; } });
        return idx;
      };
      const move = (dir) => {
        const i = current(), next = (i + dir + cards.length) % cards.length;
        rail.scrollTo({ left: cards[next].offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
      };
      section.querySelectorAll('[data-story-dir]').forEach((button) => button.addEventListener('click', () => move(button.dataset.storyDir === 'next' ? 1 : -1)));
      section.addEventListener('mouseenter', () => { paused = true; });
      section.addEventListener('mouseleave', () => { paused = false; });
      section.addEventListener('focusin', () => { paused = true; });
      section.addEventListener('focusout', (e) => { if (!section.contains(e.relatedTarget)) paused = false; });
      rail.addEventListener('touchstart', () => { paused = true; }, { passive: true });
      rail.addEventListener('touchend', () => { paused = false; }, { passive: true });
      if (section.classList.contains('student-proof-full') && matchMedia('(min-width: 761px)').matches && !reduced) {
        cards.forEach((card) => {
          const clone = card.cloneNode(true);
          clone.removeAttribute('data-story-card');
          clone.setAttribute('aria-hidden', 'true');
          const img = clone.querySelector('img'); if (img) img.alt = '';
          rail.appendChild(clone);
        });
        const loopAt = cards[cards.length - 1].offsetLeft + cards[cards.length - 1].offsetWidth + (parseFloat(getComputedStyle(rail).columnGap) || 0);
        const tick = (now) => {
          if (!section.isConnected) { cancelAnimationFrame(frame); return; }
          if (!lastFrame) lastFrame = now;
          const elapsed = Math.min(now - lastFrame, 48); lastFrame = now;
          if (!paused && visible && !document.hidden) {
            rail.scrollLeft += elapsed * 0.024;
            if (rail.scrollLeft >= loopAt) rail.scrollLeft -= loopAt;
          }
          frame = requestAnimationFrame(tick);
        };
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        observer.observe(section);
        frame = requestAnimationFrame(tick);
      }
    });
  }

  /* ---------------------------------------------------------- landing page: findgreatarchitecture.com/studio */
  function lnav() {
    return '<header class="top lnav"><a class="logo" href="#home" data-act="home"><i aria-hidden="true">✦</i>Studio FGA</a><nav class="llinks hide-phone" aria-label="Page">' +
      [['how', 'How it works'], ['get', 'What you get'], ['pricing', 'Pricing'], ['faq', 'FAQ']].map(([id, t]) => '<a href="#' + id + '" data-act="sec" data-id="' + id + '">' + t + '</a>').join('') + '</nav><span class="spacer"></span>' +
      '<button class="btn small on" data-act="start">' + (PAYWALL ? 'Start' : 'Start free') + '</button>' + SHAREBTN + '</header>';
  }
  const PH = (t) => '<span class="ph">[' + t + ']</span>';
  /* Hero before/after (prototype commit 3ed209a, option B, owner picked 28 Oct): six small crops of the student's real
     sheets (three rough: sketches and a model photo; three decent: plan, section, site map) -> green arrow -> the
     finished A1 board. Crops are CSS windows on the original files: [file, x0, y0, x1, y1 as fractions, label, rough]. */
  const RAWSZ = { 'raw/sheet-1.webp': [900, 609], 'raw/sheet-3.webp': [900, 503], 'raw/sheet-5.webp': [900, 611], 'raw/sheet-6.webp': [806, 576] };
  const CROPS = [['raw/sheet-6.webp', 0, 0, 1, 1, 'Plan', 0], ['raw/sheet-3.webp', .228, .036, .474, .338, 'Sketch', 1], ['raw/sheet-5.webp', .10, .03, .75, .52, 'Section', 0],
    ['raw/sheet-3.webp', .609, .507, .987, .740, 'Model photo', 1], ['raw/sheet-1.webp', .15, .225, .578, .97, 'Site map', 0], ['raw/sheet-3.webp', .609, .258, .987, .497, 'Elevation sketch', 1]];
  function cropEl([src, x0, y0, x1, y1, lab, rough], i) {
    const [W, H] = RAWSZ[src], w = x1 - x0, h = y1 - y0, bp = (a, span) => span >= 1 ? '0' : (a / (1 - span) * 100).toFixed(2) + '%';
    return '<div class="crop c' + i + (rough ? ' rough' : '') + '" role="img" aria-label="' + lab + ', as uploaded" style="aspect-ratio:' + (w * W / (h * H)).toFixed(3) +
      ';background-image:url(' + HP.base + src + ');background-size:' + (100 / w).toFixed(2) + '% ' + (100 / h).toFixed(2) + '%;background-position:' + bp(x0, w) + ' ' + bp(y0, h) + '"></div>';
  }
  const GARROW = '<svg class="garrow" viewBox="0 0 72 44" aria-hidden="true"><path d="M3 15h40V4l26 18-26 18V29H3z"/></svg>';
  function heroArt() {
    return '<div class="lart" aria-label="Before and after: six rough sketches, photos and drawings become one finished A1 board">' +
      '<div class="before"><div class="crops">' + CROPS.map(cropEl).join('') + '</div><span class="ptag">Before · 6 files</span></div>' +
      '<div class="arrowcol"><span class="atag">✦ AI Studio</span>' + GARROW + '</div>' +
      '<div class="after"><div class="sth" data-mini="board" data-m="h" data-w="480" data-fit="1"></div><span class="ptag lime">After · your A1 board</span></div></div>';
  }
  /* The upload box sits in the hero, so a visitor starts by dropping their sheets, not by finding a button (owner,
     5 Nov 2026, after MagicSlides). The chips answer "will my files work?" before anyone asks. */
  /* Pressed, focused, hovered by a drag or opened for file choice, the box grows (taller, a bigger icon and bigger words:
     owner, 13 Nov 2026, "more surface area"). It grows over a wrapper that keeps its resting height, so nothing below moves. */
  const DROPICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>';
  /* the upload panel's own version: a cover that appears over the whole files panel while files are dragged or chosen */
  const DZMSG = '<div class="dzmsg" aria-hidden="true">' + DROPICO + '<b>Drop your sheets anywhere here</b><span>PNG, JPG, WebP or PDF</span></div>';
  const heroDrop = () => '<div class="hdwrap" id="hdwrap"><div class="hdrop" id="hdrop" data-act="hpick" role="button" tabindex="0" aria-label="Choose or drop your drawings to start' + (PAYWALL ? '' : ' a free preview') + '">' + DROPICO +
    '<div class="hdt"><b><span class="hd-a">Drop your sheets here</span><span class="hd-b" aria-hidden="true">Drop your sheets anywhere here</span></b><span class="hd-sub"><u>or choose files</u> · ' + (PAYWALL ? 'pay once, from ' + FROM : 'PDF, JPG, PNG · free, no login') + '</span></div>' +
    '<input id="hadd" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf,.pdf,.png,.jpg,.jpeg,.webp" hidden></div></div>';
  /* "What you download" (owner, 7 Nov 2026: "this is the main deliverable", seen right away): one tile per file,
     each saying what it holds and which apps open it. File-type icons, not app logos: Microsoft and Adobe don't
     allow their logos without permission, and the app names say it plainly. */
  const DOCICO = (fmt, c) => '<svg class="docico" viewBox="0 0 48 60" aria-hidden="true"><path d="M4 3h28l12 12v42H4z" fill="' + c + '"/><path d="M32 3v12h12" fill="#FFFFFF"/>' +
    '<path d="M4 3h28l12 12v42H4zM32 3v12h12" fill="none" stroke="var(--line)" stroke-width="2.5" stroke-linejoin="round"/><text x="24" y="46" text-anchor="middle">' + fmt + '</text></svg>';
  const OUTS = [['PDF', '#FF5A36', 'PDF', 'Board + deck, to print at A1 and present'],
    ['PPTX', '#FFD84D', 'PowerPoint', 'Jury deck, every word editable. Also opens in Keynote, Google Slides, Canva'],
    ['IDML', '#E4DAFF', 'InDesign', 'A1 board, every frame editable']];
  const outsStrip = () => '<section class="wrap louts" aria-labelledby="louts-h"><h2 class="kicker" id="louts-h">What you download</h2><ul class="outs">' +
    OUTS.map(([f, c, t, d]) => '<li>' + DOCICO(f, c) + '<div><b>' + t + '</b><span>' + d + '</span></div></li>').join('') + '</ul></section>';
  /* files dropped or chosen in the hero go straight onto the upload screen */
  function heroFiles(list) {
    if (!list || !list.length) return;
    if (!DEMO && !API.ready) { location.href = location.pathname + '?demo=1#upload'; return; }
    if (!DEMO && S.job) { toast('You have a saved project. Continue it, or start a new one first.'); return; }
    go('upload'); asBrief = false; addFiles(list);
  }
  /* a drag only counts when it carries files (not a dragged word or link) */
  const hasFiles = (e) => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  /* While a file is dragged anywhere over `zone`, `box` gets the class `hot` (it grows). A counter, because dragenter and
     dragleave also fire for every child the pointer crosses. */
  function dragZone(zone, box, onDrop) {
    let n = 0;
    zone.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); n++; box.classList.add('hot'); });
    zone.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); box.classList.add('hot'); });
    zone.addEventListener('dragleave', () => { n = Math.max(0, n - 1); if (!n) box.classList.remove('hot'); });
    zone.addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); n = 0; box.classList.remove('hot'); onDrop(e.dataTransfer.files); });
  }
  /* "opened for file choice": the box stays grown while the system's file window is up, until a choice, a cancel or the window coming back */
  function whileChoosing(box, inp) {
    const done = () => box.classList.remove('open');
    inp.addEventListener('change', done); inp.addEventListener('cancel', done);
    return () => { box.classList.add('open'); window.addEventListener('focus', () => setTimeout(done, 400), { once: true }); };
  }
  function bindHeroDrop() {
    const d = document.getElementById('hdrop'), inp = document.getElementById('hadd'), wrap = document.getElementById('hdwrap');
    if (!d || !inp) return;
    const opened = whileChoosing(d, inp);
    /* the whole top of the page takes a drop, not only the box */
    dragZone(document.querySelector('.lhero') || d, d, heroFiles);
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); opened(); } });
    d.addEventListener('click', () => { if (!(!DEMO && S.job)) opened(); });
    inp.addEventListener('click', (e) => e.stopPropagation());
    inp.addEventListener('change', (e) => { const f = [...e.target.files]; e.target.value = ''; heroFiles(f); });
    /* reserve the resting height, so the box can grow over what is below it without pushing it */
    if (!wrap) return;
    const fit = () => {
      if (d.matches(':active, :focus-visible, .hot, .open')) return;
      wrap.classList.remove('on'); wrap.style.setProperty('--hd0', d.offsetHeight + 'px'); wrap.classList.add('on');
    };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    let rt = null;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
  }
  /* "Not one slide. The whole deck." (owner, 5 Nov 2026, after MagicSlides): every slide of the sample deck as cards
     to swipe or arrow through. Each slide draws only when it nears the screen. */
  const deckFlip = () => {
    const sl = F.visibleSlides(HP);
    return '<section class="wrap" id="deck"><h2 class="kicker">The whole deck</h2><p class="big hd">Not one slide. The whole deck.</p>' +
      '<p class="lede">All ' + sl.length + ' slides, from the same six files as the board.</p>' +
      '<div class="flip"><button class="farr" data-act="flip" data-v="prev" aria-label="Previous slide" disabled>←</button>' +
      '<div class="ftrack" id="ftrack" tabindex="0" role="region" aria-label="Sample deck, ' + sl.length + ' slides">' +
      sl.map((x, i) => '<div class="fcard" data-i="' + i + '" aria-label="Slide ' + (i + 1) + ' of ' + sl.length + '"><div class="sth" data-lmini="slide:' + x.n + '" data-m="h" data-w="620" data-fit="1" data-ttl="' + esc(slideTitle(x)) + '"></div>' + LDOV('m') + '</div>').join('') +
      '</div><button class="farr" data-act="flip" data-v="next" aria-label="Next slide">→</button></div>' +
      '<p class="fcount" aria-live="polite"><b id="fnum">1</b> / ' + sl.length + ' · <span id="ftitle">' + esc(slideTitle(sl[0])) + '</span></p></section>';
  };
  function bindFlip() {
    const tr = document.getElementById('ftrack');
    if (!tr) return;
    const cards = [...tr.querySelectorAll('.fcard')], sl = F.visibleSlides(HP);
    const draw = (c) => idle(() => drawCard(c));
    armSweep();   // whatever the observers do, every card is drawn soon after the page has loaded
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { draw(e.target); io.unobserve(e.target); } }), { root: tr, rootMargin: '0px 120% 0px 120%' });
      const outer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { cards.forEach((c) => io.observe(c)); outer.disconnect(); } }, { rootMargin: '300px 0px' });
      outer.observe(tr);
    } else cards.forEach(draw);
    const [prev, next] = tr.parentElement.querySelectorAll('.farr');
    let at = -1;
    const onScroll = () => {
      const mid = tr.scrollLeft + tr.clientWidth / 2;
      let i = 0, best = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft - tr.offsetLeft + c.offsetWidth / 2 - mid); if (d < best) { best = d; i = k; } });
      if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4) i = cards.length - 1;
      if (i === at) return;
      at = i;
      document.getElementById('fnum').textContent = i + 1;
      document.getElementById('ftitle').textContent = slideTitle(sl[i]);
      prev.disabled = i === 0; next.disabled = i === cards.length - 1;
    };
    tr.addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
    tr.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); flipBy(e.key === 'ArrowRight' ? 1 : -1); } });
    onScroll();
  }
  function flipBy(d) {
    const tr = document.getElementById('ftrack'), c = tr && tr.querySelector('.fcard');
    if (!c) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    tr.scrollBy({ left: d * (c.offsetWidth + parseFloat(getComputedStyle(tr).columnGap || 0)), behavior: reduce ? 'auto' : 'smooth' });
  }
  /* "What your free preview looks like" (owner, 5 Nov 2026): the demo's real preview screen (preview-shot.webp, the
     Law Garden sample at ?demo=1#plan) with numbered callouts, so visitors know what they get before uploading. The
     building check only appears on a live job, so it is drawn here as a still copy of that card. */
  const PVCALL = [[13.5, 42, 'Your drawings, placed', 'Retouched by AI and labelled.'],
    [17, 33, 'Striped boxes: what AI Studio makes', 'New pictures, shown where they will go.'],
    [0, 0, 'A quick check of your building', ''],
    [70.5, 9, 'Change anything before you pay', 'Move, swap, reorder or remove.']];
  const previewShow = () => '<section class="wrap" id="preview"><h2 class="kicker">Your free preview</h2><p class="big hd">What your free preview looks like</p>' +
    '<div class="pvshow"><figure class="pvshot ldwrap">' +
    '<img src="preview-shot.webp" width="1400" height="986" loading="lazy" decoding="async" alt="Studio FGA\'s layout screen: an A1 board laid out with the student\'s drawings, striped boxes for new AI images, and the order card">' +
    PVCALL.map(([x, y], i) => x ? '<span class="pvpin" style="left:' + x + '%;top:' + y + '%" aria-hidden="true">' + (i + 1) + '</span>' : '').join('') + LDOV('l') + '</figure>' +
    '<ol class="pvlist">' + PVCALL.map(([, , t, d], i) => '<li><span class="pvpin" aria-hidden="true">' + (i + 1) + '</span><div><b>' + t + '</b>' +
      (i === 2 ? '<span>One tap to confirm what Studio read.</span><div class="bcheck pvbc" aria-hidden="true"><p class="bq"><span><b>We read:</b> 1 block · tensile roof. <b>Right?</b></span></p><div class="bopts"><span class="bopt yes">Yes</span><span class="bopt">Fix it</span></div></div>' : '<span>' + d + '</span>') +
      '</div></li>').join('') + '</ol></div></section>';
  /* the paywall flow has no free preview, so its spot points to the real boards and the walkthrough instead (owner, 10 Nov 2026) */
  const seeFirst = () => '<section class="wrap" id="seefirst"><h2 class="kicker">See it first</h2><p class="big hd">Real boards, before you pay</p>' +
    '<p class="lede">Look through boards made with Studio FGA, or watch one project go from sheets to a jury board.</p><div class="row">' +
    '<button class="btn" data-act="sec" data-id="boards">Boards made with Studio FGA</button><button class="btn" data-act="sec" data-id="watch">Watch it work · 2:43</button></div></section>';
  /* "Watch it work" (owner, 6 Nov 2026): the 2:43 walkthrough of the Law Garden sample, captions burned in. Nothing
     downloads until play (preload="none"); the poster is one frame from the video. */
  const watch = () => '<section class="wrap" id="watch"><h2 class="kicker">Watch it work</h2><p class="big hd">One real project, start to finish</p>' +
    '<p class="lede">Under three minutes, captions on.</p>' +
    '<figure class="wvid"><video controls playsinline preload="none" poster="video/poster.webp" width="1920" height="1080" aria-label="Studio FGA walkthrough: a student’s sheets to a jury-ready A1 board and deck">' +
    '<source src="video/studio-fga-walkthrough.mp4" type="video/mp4"></video></figure></section>';
  /* "Boards made with Studio FGA" (owner, 5 Nov 2026): five boards from our own pipeline. k5 is the real student
     project (shown with the student's permission); k1-k4 are test projects we ran on famous buildings, never called
     student work. Photo credits load from sample/gallery/credits.json; an empty one reads "Credits being added".
     [key, student?, title line, files, extra, thumb w, thumb h, alt] */
  const GAL = [['k5', 1, 'Community Centre for Law Garden Vendors', 6, '', 600, 849, 'community centre for the cloth vendors of Law Garden, Ahmedabad, under one floating fabric roof'],
    ['k1', 0, 'Based on the Farnsworth House · Mies van der Rohe', 3, '', 600, 849, 'River Pavilion, a glass weekend house lifted above a meadow on white steel columns'],
    ['k2', 0, 'Based on the Austrian Postal Savings Bank, Vienna · Otto Wagner', 5, '', 600, 900, 'Savings Hall, a public banking hall under a glass roof on the corner of a city block'],
    ['k3', 0, 'Based on the Sydney Opera House · Jørn Utzon', 7, '', 600, 424, 'Harbour Arts Centre, a cluster of shell roofs on a stepped platform by the water'],
    ['k4', 0, 'Based on the Farnsworth House · Mies van der Rohe', 10, 'Drawing Sheet text style', 600, 849, 'River Pavilion again, from more files, in the Drawing Sheet text style']];
  const GBASE = 'sample/gallery/';
  function studentBoardOpen(i) {
    const s = STUDENT_STORIES[Number(i)];
    if (!s || !window.HTMLDialogElement) return;
    const back = document.activeElement, d = document.createElement('dialog');
    d.className = 'glight student-board-lightbox'; d.setAttribute('aria-label', 'Student board example');
    d.innerHTML = '<div class="glbar"><b>Student board example</b><span class="spacer"></span><a class="link" href="student-boards/' + encodeURIComponent(s[1]) + '" target="_blank" rel="noopener">Full size ↗</a><button class="gx" aria-label="Close" autofocus>×</button></div><div class="glimg"><img src="student-boards/' + encodeURIComponent(s[1]) + '" decoding="async" alt="Architecture student board example"></div>';
    document.body.appendChild(d);
    d.addEventListener('close', () => { d.remove(); if (back && back.focus) back.focus({ preventScroll: true }); });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.classList.contains('glimg') || e.target.closest('.gx')) d.close(); else if (e.target.tagName === 'IMG') e.target.closest('.glimg').classList.toggle('zoom'); });
    d.showModal();
  }
  let galCredits = null;
  const galTag = (stu) => '<span class="chip' + (stu ? ' lime' : '') + '">' + (stu ? 'Student project' : 'Test project') + '</span>';
  /* licence names in a credit become links; "CC BY-SA 3.0 AT" (the Austrian port) and CC0 stay plain text */
  const GLIC = [['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'], ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'], ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/']];
  const licLinks = (h) => GLIC.reduce((s, [n, u]) => s.replace(new RegExp(n.replace(/\./g, '\\.') + '(?! AT)', 'g'), '<a class="link" href="' + u + '" target="_blank" rel="noopener license">' + n + '</a>'), h);
  const galCredit = (k) => {
    const c = galCredits && typeof galCredits[k] === 'string' ? galCredits[k].trim() : '';
    const src = galCredits && galCredits.sources && /^https:\/\/commons\.wikimedia\.org\//.test(galCredits.sources[k] || '') ? galCredits.sources[k] : '';
    return (c ? licLinks(esc(c)) : 'Credits being added') + (c && src ? ' <a class="link" href="' + esc(src) + '" target="_blank" rel="noopener">(sources)</a>' : '');
  };
  const galCreditLine = () => GAL.map(([k, stu, t, n]) =>
    '<p><b>' + (stu ? 'Law Garden student project' : esc(t.replace(/ · .*$/, '')) + ' (' + n + ' files)') + ':</b> ' + galCredit(k) + '</p>').join('') +
    (galCredits && typeof galCredits.note === 'string' && galCredits.note.trim() ? '<p class="gnote">' + licLinks(esc(galCredits.note.trim())) + '</p>' : '');
  const gallery = () => '<section class="wrap" id="boards"><h2 class="kicker">Examples</h2><p class="big hd">Boards made with Studio FGA</p>' +
    '<p class="lede">One student project and four tests on famous buildings.</p><div class="ggrid">' +
    GAL.map(([k, stu, t, n, extra, w, h, alt]) => '<button class="gcard" data-act="gopen" data-k="' + k + '" aria-haspopup="dialog">' +
      '<span class="gimg ldwrap"><img src="' + GBASE + k + '-thumb.webp" width="' + w + '" height="' + h + '" loading="lazy" decoding="async" alt="A1 board: ' + esc(alt) + '">' + LDOV('s') + '</span>' +
      '<span class="gtxt">' + galTag(stu) + '<b>' + esc(t) + '</b><span class="gmeta">From ' + n + ' files' + (extra ? ' · ' + esc(extra) : '') + '</span></span></button>').join('') + '</div>' +
    '<div class="student-gallery"><h3 class="kicker">Student board examples</h3><div class="student-gallery-grid">' + STUDENT_STORIES.map((s, i) => '<button class="student-gallery-card" data-act="studentBoard" data-i="' + i + '" aria-haspopup="dialog" aria-label="Open student board example ' + (i + 1) + '"><img src="student-boards/' + s[1] + '" loading="lazy" decoding="async" alt="Architecture student board example"></button>').join('') + '</div></div>' +
    '<details class="gcredw"><summary>Photo credits</summary><div class="gcred" id="gcred">' + galCreditLine() + '</div></details></section>';
  function bindGallery() {
    if (galCredits || !document.getElementById('gcred')) return;
    fetch(GBASE + 'credits.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((j) => {
      galCredits = j && typeof j === 'object' ? j : {};
      const el = document.getElementById('gcred');
      if (el) el.innerHTML = galCreditLine();
    });
  }
  /* the lightbox is a native <dialog>: Esc closes it, focus stays inside and returns to the card afterwards */
  function galOpen(k) {
    const g = GAL.find((x) => x[0] === k);
    if (!g || !window.HTMLDialogElement) return;
    const [, stu, t, n, , w, h, alt] = g, back = document.activeElement, d = document.createElement('dialog');
    d.className = 'glight'; d.setAttribute('aria-label', (stu ? 'Student project: ' : 'Test project: ') + t);
    d.innerHTML = '<div class="glbar">' + galTag(stu) + '<b>' + esc(t) + '</b><span class="gmeta">From ' + n + ' files</span><span class="spacer"></span>' +
      '<a class="link" href="' + GBASE + k + '-large.webp" target="_blank" rel="noopener">Full size ↗</a><button class="gx" aria-label="Close" autofocus>×</button></div>' +
      '<div class="glimg"><div class="glbox ldwrap" style="--ar:' + w + ' / ' + h + ';--arn:' + (w / h).toFixed(4) + '"><img src="' + GBASE + k + '-large.webp" width="1600" height="' + Math.round(h * 1600 / w) + '" decoding="async" alt="A1 board: ' + esc(alt) + '">' + LDOV('l') + '</div></div>' +
      '<p class="glcred"><b>Photo credits:</b> ' + galCredit(k) + '</p>';
    document.body.appendChild(d);
    d.addEventListener('close', () => { d.remove(); if (back && back.focus) back.focus({ preventScroll: true }); });
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.classList.contains('glimg') || e.target.closest('.gx')) d.close();
      else if (e.target.tagName === 'IMG') e.target.closest('.glimg').classList.toggle('zoom'); /* tap the board to read it at full width */
    });
    d.showModal();
    watchLoad(d);
  }
  /* a saved job is offered on the landing, never opened by itself (owner's live test, 28 Oct) */
  const newJobLink = () => '<button class="link" data-act="newJob">' + (S.newArm ? 'Click again: this clears your saved project from this browser' : 'Start a new project') + '</button>';
  const savedJobRow = () => !DEMO && S.job ? '<div class="row savedjob"><button class="chip lime" data-act="resume">Continue your project →</button>' + newJobLink() + '</div>' : '';
  V.home = () => {
    const steps = PAYWALL ? [['Upload', 'Plans, sections, sketches, model photos. 5 to 10 is best.', 'up'],
      ['Answer a few questions', 'Your title block, how far AI goes, your concept.', 'q'],
      ['Pay once', 'Polish ' + usd(PRICE.nice) + ' or Transform ' + usd(PRICE.great) + '. Ready in about 5–7 minutes.', 'plan'],
      ['Edit and download', 'Fix anything in the editor. Not jury-ready? Free redo or money back.', 'dl']]
      : [['Upload', 'Plans, sections, sketches, model photos. 5 to 10 is best.', 'up'],
      ['Answer a few questions', 'Your title block, how far AI goes, your concept.', 'q'],
      ['Preview free', 'See every page. Move, swap or remove anything.', 'plan'],
      ['Pay once, download', 'Fix anything in the editor, then download.', 'dl']];
    const sico = { up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', q: '<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .8-1 1.6M12 17h.01"/><circle cx="12" cy="12" r="9"/>', plan: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="19" cy="16" r="3"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>' };
    return '<main class="land">' +
      '<section class="lhero wrap"><div class="lcopy">' +
      /* one H1 that names the product for search (owner, 29 Oct 2026): the small line plus the big headline, same look */
      '<h1 class="lh1"><span class="kicker">AI architecture presentation generator · for students and studios<span class="sr">: </span></span><span class="huge">Messy drawings. <span class="hl">Jury-ready board.</span></span></h1>' +
      '<p class="lede">Upload your plans, sections and sketches. Get an A1 board and a matching jury deck, written and laid out, still editable.</p>' +
      heroDrop() + savedJobRow() + '</div>' +
      heroArt() + '</section>' + studentProof('landing') + outsStrip() +
      '<section class="wrap" id="how"><h2 class="kicker">How it works</h2><p class="big hd">' + (PAYWALL ? 'Four steps. Pay once, from ' + FROM + '.' : 'Four steps. The first three are free.') + '</p><div class="lsteps">' +
      steps.map((t, i) => '<div class="lstep card"><span class="lnum">' + (i + 1) + '</span><svg viewBox="0 0 24 24" aria-hidden="true">' + sico[t[2]] + '</svg><h3 class="h3">' + t[0] + '</h3><p>' + t[1] + '</p></div>').join('') + '</div></section>' +
      watch() + (PAYWALL ? seeFirst() : previewShow()) +
      '<section class="band"><div class="wrap bandin"><p class="big hd">' + (PAYWALL ? 'Jury-ready, or your money back.' : 'See it before you pay.') + '</p>' + (PAYWALL ? shiny('start', PAY_CTA[0], PAY_CTA[1]) : shiny('start', 'Start free', 'No login · preview free')) + '</div></section>' +
      '<section class="wrap" id="get"><h2 class="kicker">What you get</h2><p class="big hd">Everything a jury expects, done for you</p><div class="deal deal2">' + sheets(8, '', 'h') +
      '<div class="dealtxt">' + getsList(null, F.visibleSlides(HP).length) + '</div></div></section>' +
      deckFlip() + gallery() +
      '<section class="wrap" id="examples"><h2 class="kicker">Before and after</h2><p class="big hd">From your sheets to a jury board</p>' + didCards() + '</section>' +
      '<section class="wrap" id="pricing"><h2 class="kicker">Pricing</h2><p class="big hd">Pay once per project. No subscription.</p><div class="tiers">' +
      tierCard('nice', 'land') + tierCard('great', 'land') +
      '</div><p class="lede">Both make an A1 board and a jury deck. ' + GUARANTEE + ' Charged in your currency.</p>' + (PAYWALL ? '' : shiny('start', 'Start free', 'Preview free before you pay')) + '</section>' +
      '<section class="band dark"><div class="wrap bandin"><p class="big hd">Your jury is closer than you think.</p>' + (PAYWALL ? shiny('start', PAY_CTA[0], PAY_CTA[1]) : shiny('start', 'Start free', 'No login · preview free')) + '</div></section>' +
      lfoot() + '</main>';
  };

  /* the legal pages are real pages (terms/, privacy/, refund/), made from studio/legal/*.md */
  const LEGALLINKS = '<a class="link" href="terms/">Terms</a> · <a class="link" href="privacy/">Privacy</a> · <a class="link" href="refund/">Refund policy</a> · <a class="link" href="../pricing/">Pricing</a> · <a class="link" href="guides/">Guides</a>';
  const FOOTLINE = 'Studio FGA is run by Akshat Pagaria · 302, Shantinath Residency, Beawar, Rajasthan, India · hello@findgreatarchitecture.com · Payments handled by Dodo Payments, our merchant of record';
  const lfoot = () => '<footer class="lfoot wrap"><a class="logo" href="#home" data-act="home"><i aria-hidden="true">✦</i>Studio FGA</a><p>' + FOOTLINE + '</p><p class="row">' + LEGALLINKS + '</p>' +
    '<p>Part of <a class="link" href="/">Find Great Architecture</a> · findgreatarchitecture.com/studio · @findgreatarchitecture</p>' + SOCIALROW + (DEMO ? '' : '<a class="link" href="?demo=1#home">Try the demo with a sample project</a>') + '</footer>';

  /* ---------------------------------------------------------- render */
  let ed = null;
  function render() {
    let sc = S.screen;
    document.body.classList.toggle('editing', sc === 'edit');
    document.body.dataset.screen = sc;
    if (sc !== 'edit') ed = null;
    if ((sc === 'edit' && !P) || (sc === 'plan' && !Q())) { S.screen = sc = (sc === 'edit' ? 'result' : 'upload'); }
    app.innerHTML = (VIEW ? viewBanner() : '') + (sc === 'edit' ? '' : (STEP[sc] === -1) ? lnav() : top()) + V[sc]();
    if (STEXT) { if (sc === 'home') { const f = app.querySelector('.land > .band.dark') || app.querySelector('.land > .lfoot'); if (f) f.before(STEXT); else app.appendChild(STEXT); } else STEXT.remove(); }
    fillMinis(app, sc === 'home');
    bindStudentProof();
    watchLoad(app);
    if (sc === 'edit') startEditor();
    if (sc === 'making' && DEMO) runMaking();
    if (sc === 'result' && !P && !DEMO) fillResultArt();
    if (VIEW) { viewOnlyMarks(); return; }   // no drop zones, no focus in a box
    if (sc === 'price') warmDodo();   // the checkout's script loads here, not on the landing
    if (sc === 'upload') bindDrop();
    if (sc === 'home') { bindHeroDrop(); bindFlip(); bindGallery(); }
    if (sc === 'q') { const ci = document.getElementById('cardin'); if (ci) ci.focus(); }
  }
  /* ---------- owner view: what may be pressed (looking, switching tabs, opening files) and what is off */
  const VIEW_OK = ['pvShow', 'pvTab', 'slotInfo', 'toPlan', 'toPrice', 'toResult', 'toFiles', 'reopen', 'recheck', 'dlOne', 'dlAllFiles', 'exp', 'orig', 'dlAll', 'copyTxt'];
  const viewOk = (el) => VIEW_OK.includes(el.dataset.act) || (el.dataset.act === 'go' && ['plan', 'price', 'result', 'files'].includes(el.dataset.s));
  const viewBanner = () => '<div class="ownerview" role="status">Owner view · read-only · ' + esc(VIEW.id) + '</div>';
  function viewOnlyMarks() {
    app.querySelectorAll('[data-act]').forEach((el) => { if (!viewOk(el)) { el.classList.add('vo-off'); el.setAttribute('aria-disabled', 'true'); el.title = 'View only'; } });
    app.querySelectorAll('input, textarea, select').forEach((el) => { el.disabled = true; });
  }
  function viewLost(msg) {
    clearTimeout(pollT);
    app.innerHTML = viewBanner() + '<main class="wrap narrow"><p class="kicker">Owner view</p><h1 class="mid">' + esc(msg) + '</h1>' +
      '<p class="lede">Open a new link with “View their preview” on the admin page. Nothing here changes the student’s job.</p></main>';
  }
  /* Thumbnails (data-mini) are drawn where they are, but the ones far down the landing page are only RESERVED at first (an empty box
     of the final size with the shuffle, marked data-rsv) so the first paint isn't spent building twenty sheets. Drawing them
     later is an optimisation, never a dependency (owner, 15 Nov 2026: the whole "what you get" section sat empty): they are drawn
     (1) when they near the screen (IntersectionObserver), AND, whether or not that ever fires, (2) by a sweep that draws what is
     left a few at a time once the page has loaded, nearest first, (3) on any scroll or resize, and (4) all at once at the latest
     4 s after load. Timers carry all of it, because idle callbacks are throttled in background tabs and not there in Safari. */
  const ric = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 16);
  /* run f once, in idle time, but never later than 300 ms (a throttled idle callback must not hold a picture back) */
  function idle(f) { let done = 0; const run = () => { if (!done) { done = 1; f(); } }; ric(run); setTimeout(run, 300); }
  const miniPage = (el) => { const M = modelOf(el.dataset.m); if (!M) return null; const [kind, n] = el.dataset.mini.split(':'); const pg = kind === 'board' ? M.board : M.slides.find((s) => s.n === +n); return pg ? [M, pg] : null; };
  const miniW = (el) => el.dataset.fit ? Math.max(+(el.dataset.min || 110), Math.min(+el.dataset.w, (el.parentElement.clientWidth || +el.dataset.w) - 6)) : +el.dataset.w;
  const shufSize = (w) => w < 120 ? 'xs' : w < 260 ? 's' : 'm';
  function drawMini(el, w) {
    const mp = miniPage(el);
    if (!mp) { el.removeAttribute('data-rsv'); const o = el.querySelector(':scope > .ldov'); if (o) o.remove(); return; }
    if (w === undefined) w = miniW(el);
    el.removeAttribute('data-rsv');
    if (!el.dataset.ttl) el.dataset.ttl = mp[1].kind === 'board' || el.dataset.mini === 'board' ? 'A1 board' : slideTitle(mp[1]);
    el.innerHTML = ''; el.style.width = el.style.height = '';
    el.appendChild(F.miniSheet(mp[0], mp[1], w, !!el.closest('.lhero')));   // the hero's own board loads at once, everything else lazily
    el.classList.add('ldwrap'); el.classList.remove('ready'); el._ld = 0;
    el.insertAdjacentHTML('beforeend', LDOV(shufSize(w)));
    watchLoad(el);
  }
  /* a card of "The whole deck" (its sheet waits in data-lmini until drawn) */
  function drawCard(c) {
    const el = c && c.querySelector('[data-lmini]');
    if (!el) return;
    el.dataset.mini = el.dataset.lmini; el.removeAttribute('data-lmini');
    drawMini(el);
    const o = c.querySelector(':scope > .ldov'); if (o) o.remove();
  }
  /* an empty box of the sheet's final size (w, plus the box's own border bx, by), the shuffle in it. Marked data-rsv: watchLoad leaves it
     alone (it is not "ready", it is not drawn) until drawMini draws it */
  function reserveMini(el, w, bx, by) {
    const mp = miniPage(el);
    if (!mp) return;
    el.innerHTML = '';
    el.dataset.rsv = '1';
    el.style.width = (w + bx) + 'px';
    el.style.height = (mp[1].h / mp[1].w * w + by) + 'px';
    el.classList.add('ldwrap'); el.classList.remove('ready'); el._ld = 0;
    el.insertAdjacentHTML('beforeend', LDOV(shufSize(w)));
  }
  /* the safety sweep: draws whatever is still reserved, nearest to the screen first, 4 at a time, on timers */
  let sweepT = 0, capT = 0, sweepArmed = 0;
  const lateLeft = () => [...document.querySelectorAll('[data-rsv], [data-lmini]')];
  function drawLate(el) { if (el.hasAttribute('data-lmini')) drawCard(el.closest('.fcard')); else if (el.hasAttribute('data-rsv')) drawMini(el); }
  function sweep(mode) {   // mode: 'all' (the 4 s cap), 'near' (a scroll or resize: only what is near the screen), else everything, nearest first
    sweepT = 0;
    const left = lateLeft();
    if (!left.length) return;
    const vh = window.innerHeight;
    let take = left;
    if (mode !== 'all') {
      const ds = left.map((el) => { const r = el.getBoundingClientRect(); return [r.bottom < 0 ? -r.bottom : r.top > vh ? r.top - vh : 0, el]; }).sort((a, b) => a[0] - b[0]);
      take = (mode === 'near' ? ds.filter((x) => x[0] < vh * 1.5) : ds).slice(0, 4).map((x) => x[1]);
    }
    take.forEach(drawLate);
    if (take.length && take.length < left.length) sweepT = setTimeout(() => sweep(mode), 60);
  }
  /* called whenever thumbnails have been reserved: start sweeping 1.5 s after the page has loaded, finish by 4 s after it */
  function armSweep() {
    if (sweepArmed) return;
    sweepArmed = 1;
    let t0 = 0;
    const go = () => {
      if (t0) return;
      t0 = 1; sweepArmed = 0;
      clearTimeout(sweepT); sweepT = setTimeout(() => sweep(), 1500);
      if (!capT) capT = setTimeout(() => { capT = 0; sweep('all'); }, 4000);
    };
    if (document.readyState === 'complete') go();
    else { window.addEventListener('load', go, { once: true }); setTimeout(go, 3000); }   // a page whose load event is held up by something else still sweeps
  }
  const kick = () => { if (!sweepT && document.querySelector('[data-rsv], [data-lmini]')) sweepT = setTimeout(() => sweep('near'), 100); };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  let miniIO = null;
  function fillMinis(root, lazy, resizing) {
    let els = [...root.querySelectorAll('[data-mini]')];
    /* on a resize, a sheet that is already drawn at the right width is left alone (no flash of the shuffle) */
    if (resizing) els = els.filter((el) => { const m = el.querySelector(':scope > .mini'); return !(m && parseFloat(m.style.width) === miniW(el)); });
    if (miniIO && (lazy || root === app)) { miniIO.disconnect(); miniIO = null; }
    if (!lazy || !('IntersectionObserver' in window)) { els.forEach((el) => drawMini(el)); return; }
    /* all the measuring first, then all the writing: one layout, not one per thumbnail */
    const vh = window.innerHeight;
    const info = els.map((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return { el, w: miniW(el), near: r.top < vh * 1.15 && r.bottom > 0, bx: parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth), by: parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) }; });
    const later = [];
    info.forEach((o) => { if (o.near) drawMini(o.el, o.w); else { reserveMini(o.el, o.w, o.bx, o.by); later.push(o.el); } });
    if (!later.length) return;
    armSweep();
    miniIO = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      miniIO.unobserve(e.target);
      idle(() => { if (e.target.isConnected && e.target.hasAttribute('data-rsv')) drawMini(e.target); });
    }), { rootMargin: '700px 0px' });
    later.forEach((el) => miniIO.observe(el));
  }

  /* ---------- making */
  let mkT = null;
  function runMaking() {
    clearTimeout(mkT);
    if (S.mk === undefined || S.mk >= MAKE().length) S.mk = 0;
    mkT = setTimeout(() => {
      if (S.screen !== 'making') return;
      S.mk += 1; saveS();
      if (S.mk >= MAKE().length) { S.mk = 0; go('result'); return; }
      /* tick the step in place, so the shuffling sheets above it keep moving instead of restarting */
      const mk = document.getElementById('mk'), st = document.getElementById('mkstep');
      if (mk && st) { mk.innerHTML = demoSteps(); st.textContent = 'STEP ' + (S.mk + 1) + ' OF ' + MAKE().length; runMaking(); } else render();
    }, 1100);
  }

  /* ---------- upload */
  function bindDrop() {
    const d = document.getElementById('drop'), main = d.closest('main') || d, add = document.getElementById('add');
    /* the whole screen takes a drop and the whole files panel lights up (not only the dashed edge) */
    dragZone(main, d, (files) => { asBrief = false; addFiles(files); });
    add.addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    const opened = whileChoosing(d, add);
    const bare = (t) => t === d || (t.closest && t.closest('.dzmsg')) || (t.matches && t.matches('.files, .row, .status') && t.closest('#drop') === d && !t.closest('button, a, .file'));
    d.addEventListener('pointerdown', (e) => { if (bare(e.target)) d.classList.add('press'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => d.addEventListener(t, () => d.classList.remove('press')));
    /* the empty parts of the panel are a button too: a click anywhere on it that is not a file or a button chooses files */
    d.addEventListener('click', (e) => { if (bare(e.target) && !e.target.closest('input')) { asBrief = false; add.click(); opened(); } });
    d.querySelector('[data-act="add"]').addEventListener('click', opened);
  }
  let asBrief = false;
  /* live: check each file here first (type and size, as server/core/uploads.py does), then send them one by one */
  const OKTYPE = /\.(png|jpe?g|webp|pdf)$/i, MAXMB = 25, MAXFILES = 30;
  function upMsg(r, name) {
    const e = (r.data && r.data.error) || '';
    if (r.status === 0) return 'Studio can’t be reached right now. Check your connection and try again.';
    if (r.status === 415) return '“' + name + '” is not a file Studio can read. Use PNG, JPG, WebP or PDF.';
    if (r.status === 413) return /many|at most \d+ files/i.test(e) ? 'That is the most files one project can take (' + MAXFILES + '). Remove some first.' : '“' + name + '” is too large. Files can be up to ' + MAXMB + ' MB each: export it smaller or split it.';
    if (r.status === 409) return 'Your project is being worked on right now. Try again when it finishes.';
    return e ? e.charAt(0).toUpperCase() + e.slice(1) + '.' : 'Something went wrong with “' + name + '”. Try again.';
  }
  async function ensureJob() {
    if (S.job) return true;
    if (!API.ready) { upErr = 'Studio isn’t open yet. Try the demo with a sample project meanwhile.'; render(); return false; }
    const r = await API.create();
    if (!r.ok) { upErr = upMsg(r, ''); render(); return false; }
    S.job = { id: r.data.job_id, t: r.data.token }; saveS();
    return true;
  }
  async function addLive(list, kind) {
    upErr = '';
    /* every file gets its slot at once; the ones that can't go up say why */
    const items = [...list].map((f) => {
      const u = { k: ++upSeq, f, name: f.name, kind, pct: 0, thumb: /^image\/(png|jpeg|webp)$/.test(f.type) ? URL.createObjectURL(f) : null, err: null, retry: false };
      if (!OKTYPE.test(f.name) && !/^(image\/(png|jpeg|webp)|application\/pdf)$/.test(f.type)) u.err = 'Not a file Studio can read. Use PNG, JPG, WebP or PDF.';
      else if (f.size > MAXMB * 1048576) u.err = (f.size / 1048576).toFixed(0) + ' MB: files can be up to ' + MAXMB + ' MB. Export it smaller or split it.';
      else if ((S.files || []).length + upBusy() >= MAXFILES) u.err = 'The most one project can take is ' + MAXFILES + ' files. Remove some first.';
      if (!u.err) u.pct = 0;
      UP.push(u);
      return u;
    });
    render();
    const todo = items.filter((u) => !u.err);
    if (!todo.length) return;
    if (!(await ensureJob())) { todo.forEach((u) => { u.err = upErr || 'Studio can’t be reached right now.'; u.retry = true; }); upErr = ''; render(); return; }
    for (const u of todo) await sendUp(u);
    if (kind === 'brief' && todo.some((u) => !u.err)) toast('Brief added. AI Studio reads it for text, not for the board.');
  }
  async function sendUp(u) {
    u.err = null; u.retry = false; u.pct = 0;
    const r = await API.upload(S.job, u.kind, u.f, (p) => {
      u.pct = p;
      const bar = document.getElementById('up-' + u.k);
      if (bar) { bar.style.width = Math.round(p * 100) + '%'; bar.parentElement.setAttribute('aria-valuenow', Math.round(p * 100)); const t = bar.parentElement.previousElementSibling; if (t) t.textContent = u.name + ' · ' + (p >= 1 ? 'finishing…' : Math.round(p * 100) + '%'); }
    });
    if (r.ok) {
      UP = UP.filter((x) => x !== u);
      S.files = r.data.files || S.files;
      if (r.data.upload_checks) UC = r.data.upload_checks;
      (r.data.added || []).forEach((a) => { if (u.thumb) THUMBS[a.name] = u.thumb; });
      saveS();
    } else {
      u.err = upMsg(r, u.name); u.retry = r.status === 0 || r.status === 409 || r.status >= 500;
      if (r.status === 404) { S.job = null; saveS(); u.retry = true; }
    }
    if (S.screen === 'upload') render();
  }
  function addFiles(list) {
    if (!DEMO) { const k = asBrief ? 'brief' : 'drawing'; asBrief = false; addLive(list, k); return; }
    const b = asBrief; asBrief = false;
    [...list].forEach((f) => { if (b) S.briefs = briefs().concat(f.name); else S.extra.push(f.name); }); saveS(); render();
    toast(b ? 'Brief added. AI Studio reads it for text, not for the board.' : list.length + ' file' + (list.length === 1 ? '' : 's') + ' added. This demo keeps using the sample project.');
  }

  /* ---------------------------------------------------------- editor */
  const NAMES = { title: 'Title', headline: 'Slide title', lead: 'Lead sentence', concept: 'Concept', story: 'The story', ideas: 'The three ideas', idea: 'The ideas', notes: 'Notes', section: 'Section label',
    footer: 'Footer', contents: 'Contents', programme: 'Programme', credits: 'Credits', info: 'Project details', text: 'Text', caption: 'Caption', madewith: 'Footer' };
  function startEditor() {
    const root = document.getElementById('ed');
    ed = new F.Editor(root, {
      getP: () => P,
      setP: (np, label, soft) => setP(np, label, soft),
      onSelect: () => { lastSoft = false; panel(); },
      onLive: (slot, c) => { const z = document.getElementById('zoom'); if (z) z.value = Math.round(c.view.z * 100); },
      onTyping: (over) => { const w = document.getElementById('overwarn'); if (w) w.hidden = !over; }
    });
    ed.view = S.edView === 'deck' ? 'deck' : 'board';
    ed.slideN = S.edSlide || 1;
    ed.render();
    /* the board's pictures are big: the sheets shuffle over the canvas until they have arrived */
    const vp = document.getElementById('vp');
    if (vp && !vp.querySelector(':scope > .ldov')) { vp.classList.add('ldwrap'); vp.insertAdjacentHTML('beforeend', LDOV('l')); watchLoad(vp); }
    rail(); panel(); bar();
  }
  function rail() {
    const r = document.getElementById('rail');
    if (!r || !ed) return;
    if (ed.view !== 'deck') { r.innerHTML = ''; return; }
    const phone = window.matchMedia('(max-width: 899px)').matches;
    r.innerHTML = F.visibleSlides(P).map((s, i) => '<button data-act="slide" data-n="' + s.n + '" class="' + (s.n === ed.slideN ? 'on' : '') + '" aria-label="Slide ' + (i + 1) + '"><div class="sth" data-mini="slide:' + s.n + '" data-w="' + (phone ? 92 : 142) + '"></div>' + (i + 1) + ' · ' + esc(slideTitle(s).slice(0, 22)) + '</button>').join('');
    fillMinis(r);
  }
  let railT = null;
  function railSoon() {
    clearTimeout(railT);
    railT = setTimeout(() => {
      if (!ed || ed.view !== 'deck') return;
      const el = document.querySelector('#rail [data-mini="slide:' + ed.slideN + '"]');
      if (el) { el.innerHTML = ''; el.appendChild(F.miniSheet(P, P.slides.find((s) => s.n === ed.slideN), +el.dataset.w)); }
    }, 350);
  }
  function bar() {
    const u = document.getElementById('undo'), r = document.getElementById('redo');
    if (u) u.disabled = hi <= 0;
    if (r) r.disabled = hi >= hist.length - 1;
    railSoon();
  }
  let resetArm = false;
  function panel() {
    const el = document.getElementById('panel');
    if (!el || !ed) return;
    const sel = ed.sel, page = ed.page();
    if (window.matchMedia('(max-width: 899px)').matches && !S.panelPinned) el.classList.toggle('min', !sel);
    const phoneMin = '<button class="btn small show-phone" data-act="panelMin" style="align-self:flex-end">' + (el.classList.contains('min') ? 'Show tools' : 'Hide tools') + '</button>';
    let h = '';
    if (!sel) {
      h = '<h3>' + (ed.view === 'board' ? 'Your A1 board' : 'Slide ' + (F.visibleSlides(P).findIndex((s) => s.n === ed.slideN) + 1)) + '</h3>' +
        '<div class="howto"><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/></svg><span>Click a picture</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg><span>Drag to move</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5"/></svg><span>Scroll to zoom</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8"/></svg><span>Drop on another to swap</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg><span>Click text twice to type</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span>⌘Z undo · autosaves</span></div></div>' +
        '<button class="btn small" data-act="reset">' + (resetArm ? 'Click again to confirm' : 'Undo all my edits') + '</button><p class="hint">Goes back to the board and deck exactly as AI Studio first made them. Your own changes are removed.</p>' +
        '<h4 class="pdl">Download, with your edits</h4><div class="pdlgrid">' +
        [['boardPDF', 'Board · PDF'], ['boardJPG', 'Board · JPG'], ['deckPDF', 'Deck · PDF'], ['deckPPTX', 'Deck · PowerPoint']]
          .map((d) => '<button class="btn small" data-act="exp" data-k="' + d[0] + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>' + d[1] + '</button>').join('') +
        '</div><p class="hint">' + [['boardPDF'], ['boardJPG'], ['deckPDF'], ['deckPPTX']].map((d) => '<span class="status" id="st-' + d[0] + '"></span>').join(' ') + '</p>';
    } else if (sel.type === 'slot') {
      const slot = page.slots.find((s) => s.id === sel.slot), c = page.contents[slot.content];
      const others = page.slots.filter((s) => s.id !== slot.id);
      h = '<h3>Picture</h3><p class="tip">' + esc(c.alt || 'Picture') + '</p>' +
        '<div class="field"><label for="zoom">Zoom inside the frame</label><input id="zoom" class="range" type="range" min="100" max="400" step="5" value="' + Math.round(c.view.z * 100) + '"></div>' +
        '<div class="row"><button class="btn small" data-act="fitpic">Fit again</button></div>' +
        '<p class="tip">Drag inside the picture to move the crop. ' + (c.labels.length || c.scales.length ? 'Its labels, scale bar and north move with it.' : '') + '</p>' +
        (others.length ? '<p class="kicker">Swap with a picture on this ' + (page.kind === 'board' ? 'board' : 'slide') + '</p><div class="pick">' + others.map((o) => '<button data-act="swap" data-s="' + o.id + '" aria-label="Swap with ' + esc(page.contents[o.content].alt || 'picture') + '"><img src="' + F.srcOf(P, page.contents[o.content].src) + '" alt=""></button>').join('') + '</div>' : '') +
        '<details><summary class="kicker" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Replace with any drawing from your project</summary><div class="pick">' +
        LIB.map((c2, i) => '<button data-act="lib" data-i="' + i + '" aria-label="Use ' + esc(c2.alt || 'picture') + '"><img src="' + F.srcOf(P, c2.src) + '" alt="" loading="lazy"></button>').join('') + '</div></details>';
    } else if (sel.type === 'label') {
      const slot = page.slots.find((s) => s.id === sel.slot), L = page.contents[slot.content].labels[sel.label];
      h = '<h3>Label on the drawing</h3><div class="field"><label for="labtext">Label text</label><input id="labtext" class="input" type="text" value="' + esc(L.runs.map((r) => r.t).join('')) + '"></div>' +
        '<div class="row"><button class="btn small" data-act="labOff">Hide this label</button></div><p class="tip">Labels sit on straight leaders. Hidden labels come back with “Fit again” on the picture… or with Undo.</p>';
    } else {
      let name = 'Caption', locked = false, over = false;
      if (sel.type !== 'cap') {
        const t = F.derivedTexts(P, page).find((x) => x.id === sel.id);
        name = NAMES[t ? t.name : 'text'] || 'Text';
        locked = !!(t && t.locked);
      }
      const q = sel.type === 'cap' ? '.cap[data-cap="' + sel.slot + '"]' : '.tb[data-text="' + sel.id + '"]';
      const tb = ed.sheet && ed.sheet.querySelector(q);
      over = !!(tb && tb.classList.contains('over'));
      h = '<h3>' + esc(name) + '</h3>' + (locked
        ? (PAYWALL ? '<p class="tip">These lines come from your project’s plan. To rewrite them, change your answers and use your free redo.</p>'
          : '<p class="tip">These lines come from your preview. Reorder, swap or turn off ideas there and both the board and the deck follow.</p><button class="btn small" data-act="toPlan">Open the preview</button>')
        : '<p class="tip">' + (sel.type === 'info' ? 'Click a value to type. Red values are placeholders: replace them before the jury sees the board.' : 'Click the text again to type. Enter finishes, Esc too. Pasted text comes in plain.') + '</p>') +
        '<p class="warn" id="overwarn"' + (over ? '' : ' hidden') + '>Too long for its box. Cut a few words so nothing is hidden.</p>';
    }
    el.innerHTML = phoneMin + h;
    const z = document.getElementById('zoom');
    if (z) {
      z.addEventListener('input', () => { const slot = page.slots.find((s) => s.id === sel.slot); page.contents[slot.content].view.z = z.value / 100; ed.liveSlot(slot); });
      z.addEventListener('change', () => ed.commit('Zoom picture'));
    }
    const lt = document.getElementById('labtext');
    if (lt) {
      lt.addEventListener('input', () => {
        const slot = page.slots.find((s) => s.id === sel.slot), L = page.contents[slot.content].labels[sel.label];
        L.runs = [Object.assign({}, L.runs[0], { t: lt.value })];
        setP(P, 'Edit label', true);
        ed.liveSlot(slot);
        ed.markSel();
      });
      lt.addEventListener('change', () => { lastSoft = false; });
    }
  }

  /* ---------------------------------------------------------- actions */
  let picking = false;   // one tap moves on: a second tap in the short pause does nothing
  const A = {
    home: (el, e) => { e.preventDefault(); go('home'); },
    start: (el) => {
      if (el && (el.dataset.t === 'nice' || el.dataset.t === 'great')) { S.tier = el.dataset.t; saveS(); }   // a pricing card's Start: that tier is picked on the pay screen
      if (!DEMO && !API.ready) { location.href = location.pathname + '?demo=1#upload'; return; }
      if (!DEMO && S.job) { S.screen = 'home'; refresh(); return; }   // the job's status picks the screen
      go('upload');
    },
    resume: () => { S.screen = 'home'; refresh(); },
    newJob: () => {
      if (!S.newArm) { S.newArm = true; render(); setTimeout(() => { S.newArm = false; if (['home', 'upload', 'plan', 'result'].includes(S.screen)) render(); }, 4000); return; }
      Object.keys(THUMBS).forEach((k) => delete THUMBS[k]);
      S = freshS(); PV = null; P = null; ST = null; UP = []; upErr = ''; saveS(); go('upload');
    },
    sec: (el, e) => { e.preventDefault(); const away = S.screen !== 'home'; if (away) go('home'); const t = document.getElementById(el.dataset.id); if (t) t.scrollIntoView({ behavior: away ? 'auto' : 'smooth' }); },
    hpick: () => { if (!DEMO && S.job) { A.start(); return; } document.getElementById('hadd').click(); },
    flip: (el) => flipBy(el.dataset.v === 'prev' ? -1 : 1),
    gopen: (el) => galOpen(el.dataset.k),
    studentBoard: (el) => studentBoardOpen(el.dataset.i),
    toHero: () => { const d = document.getElementById('hdrop'); if (!d) return; d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); d.focus({ preventScroll: true }); },
    add: () => { asBrief = false; document.getElementById('add').click(); },
    addBrief: () => { asBrief = true; document.getElementById('add').click(); },
    toQ: () => {
      if (!DEMO) {
        const why = upBusy() ? 'Wait a moment: your files are still uploading.' : !drawings().length ? 'Add at least one drawing first.' : '';
        if (why) { upErr = why; const e = document.getElementById('upErr'); if (e) e.textContent = why; return; }
        upErr = '';
      }
      const back = S.qReturn, cm = S.cardMode;
      S.q = 1; S.qReturn = false; S.fromHeard = false; startRead();
      /* D122: back from "Add it to your files" to the last question; a brief is never read for the title block, so the
         answered card stands */
      if (back && cm) { S.cardMode = cm; S.q = path().length; }
      go('q');
    },
    /* one tap picks and moves on; tapping the picked option again moves on too (changing an answer from the
       preview still waits for "Back to preview") */
    pick: (el) => {
      if (picking) return;
      const k = curKey(), j = +el.dataset.j;
      S.ans[k] = j; S.oth[k] = ''; saveS();
      if (k === 'making' && MAKING[j]) track('studio/making/' + MAKING[j], 'Studio: making ' + MAKING[j]);
      if (S.fromHeard) { render(); return; }
      picking = true;
      document.querySelectorAll('.opt, .thumb').forEach((b) => { const on = b === el; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); });
      setTimeout(() => { picking = false; if (S.screen === 'q' && curKey() === k) A.qnext(); }, 180);
    },
    qnext: () => {
      const k = curKey();
      if (k === 'email' && qEmail() && !EMAIL_RE.test(qEmail())) {
        const er = document.getElementById('qErr'), m = document.getElementById('qemail');
        if (er) er.textContent = 'That email doesn’t look right. Check it, or tap Skip.';
        if (m) m.focus();
        return;
      }
      if (k === 'email' && !qEmail()) S.optin = false;
      if (k === 'concept' && cmode() === 'own' && !ownWords()) {   // D122: the box was opened: it needs a few words
        const er = document.getElementById('qErr'), t = document.getElementById('ownwords');
        if (er) er.textContent = 'Write a few words, or pick another way.';
        if (t) t.focus();
        return;
      }
      if (!S.fromHeard && k === 'making' && readDone()) settleCard();   // the read is back: the counter knows the length now
      if (!S.fromHeard && k === 'email' && !S.cardMode) { decideCard(() => { S.q += 1; saveS(); render(); }); return; }
      if (S.fromHeard || S.q === path().length) { if (DEMO) { S.fromHeard = false; applyIntake(); go(PAYWALL ? 'price' : 'plan'); } else finishQuestions(); } else { S.q += 1; saveS(); render(); }
    },
    /* D118: the anonymous choice after payment: the name row leaves every title block, and the name leaves the deck's credits */
    noNameEd: () => {
      const KEYS = /^(student|by|architect|name|estudiante|por|estudante|réalisé par|par|öğrenci|hazırlayan)$/i, PHN = /^\[(your name|your name or firm|name|tu nombre|tu nombre o estudio|seu nome|seu nome ou escritório|adınız|adınız veya ofisiniz|votre nom|votre nom ou agence)\]$/i;
      const np = F.clone(P), names = new Set();
      [np.board].concat(np.slides).forEach((pg) => pg.texts.forEach((t) => {
        if (t.kind === 'info' && t.rows) { t.rows.filter((r) => KEYS.test(String(r.k).trim())).forEach((r) => names.add(String(r.v).trim())); t.rows = t.rows.filter((r) => !KEYS.test(String(r.k).trim())); }
      }));
      np.slides.forEach((sl) => {   // the deck cover's title block: a key frame and a value frame, row by row
        const fr = sl.texts.filter((t) => t.name === 'info' && t.paras);
        if (fr.length !== 2) return;
        const txt = (pa) => pa.runs.map((r) => r.t).join('').trim();
        for (let i = fr[0].paras.length - 1; i >= 0; i--) if (KEYS.test(txt(fr[0].paras[i]))) { if (fr[1].paras[i]) names.add(txt(fr[1].paras[i])); fr[0].paras.splice(i, 1); fr[1].paras.splice(i, 1); }
      });
      [np.board].concat(np.slides).forEach((pg) => pg.texts.forEach((t) => (t.paras || []).forEach((pa) => {
        pa.runs = pa.runs.filter((r) => !PHN.test(r.t.trim()) && !names.has(r.t.trim()));
      })));
      setP(np, 'No name'); render(); toast('Your name is off the board and deck. Undo brings it back.');
    },
    rcYes: () => { S.cardOk = true; saveS(); A.qnext(); },
    rcNo: () => { S.cardOk = false; saveS(); A.qnext(); },   // D121: the guess is dropped: a working title and an editable location
    chip: (el) => { const c = el.dataset.c, on = themesOn();
      S.chips = on.includes(c) ? on.filter((x) => x !== c) : ideasN() < IDEAS_MAX ? on.concat(c) : on; saveS(); paintIdeas(); },
    focus: (el) => { const f = el.dataset.c, on = focusOn();   // D122: Text-heavy and Image-led swap for each other
      const X = { text_heavy: 'image_led', image_led: 'text_heavy' }, other = on.filter((x) => x !== X[f]);
      S.focus = on.includes(f) ? on.filter((x) => x !== f) : ideasN() - (on.length - other.length) < IDEAS_MAX ? other.concat(f) : on;
      saveS(); paintIdeas(); },
    cmode: (el) => { S.cmode = el.dataset.m; saveS(); paintIdeas();
      const er = document.getElementById('qErr'); if (er) er.textContent = '';
      if (S.cmode === 'own') { const t = document.getElementById('ownwords'); if (t) t.focus(); } },
    toBrief: () => { S.qReturn = true; saveS(); go('upload'); },   // back to this question after adding the note
    qskip: () => { S.email = ''; S.optin = false; saveS(); A.qnext(); },
    qback: () => { if (S.fromHeard) { S.fromHeard = false; go(paid() ? 'result' : PAYWALL ? 'price' : 'plan'); } else if (S.q > 1) { S.q -= 1; saveS(); render(); } else go('upload'); },
    student: () => { studentAnswers(); S.fromHeard = false; S.q = path().length; saveS(); go('q'); toast('Filled in the student’s real answers.'); },
    editq: (el) => { S.q = path().indexOf(el.dataset.k) + 1; S.fromHeard = true; go('q'); },
    toPlan: () => go('plan'),
    ideaUp: (el) => { moveIdea(+el.dataset.i, -1); },
    ideaDown: (el) => { moveIdea(+el.dataset.i, 1); },
    ideaSwap: (el) => { const i = +el.dataset.i; S.swapOpen = S.swapOpen === i ? null : i; render(); },
    useAlt: (el) => { const M = Q(), i = +el.dataset.i, j = +el.dataset.j, old = M.ideas[i]; M.ideas[i] = Object.assign({}, M.altIdeas[j], { on: true }); M.altIdeas[j] = Object.assign({ why: 'Your original idea' }, old, { on: true }); S.swapOpen = null; planEdit('Swap idea'); },
    ideaOn: (el) => { const M = Q(), i = +el.dataset.i; M.ideas[i].on = !M.ideas[i].on; planEdit('Idea on/off'); },
    slUp: (el) => moveSlide(+el.dataset.k, -1),
    slDown: (el) => moveSlide(+el.dataset.k, 1),
    slOn: (el) => { const M = Q(), n = +el.dataset.n; M.slideOff = M.slideOff.includes(n) ? M.slideOff.filter((x) => x !== n) : M.slideOff.concat(n); planEdit('Slide on/off'); },
    toPrice: () => go('price'),
    pvShow: (el) => { S.pvShow = el.dataset.v; saveS(); document.querySelectorAll('.comp').forEach((c) => { c.className = 'comp show-' + S.pvShow; });
      document.querySelectorAll('[data-act="pvShow"]').forEach((b) => { b.classList.toggle('on', b.dataset.v === S.pvShow); b.setAttribute('aria-pressed', b.dataset.v === S.pvShow); }); },
    pvTab: (el) => { S.pvTab = el.dataset.v; saveS(); render(); },
    bYes: () => sendBuilding({ confirmed: true }),
    bFix: () => { const b = bldg(); if (!b) return; BC.fix = true; BC.err = ''; BC.draft = Object.assign({}, b.fields); render(); },
    bCancel: () => { BC.fix = false; BC.err = ''; render(); },
    bPick: (el) => { const k = el.dataset.k, raw = el.dataset.v; BC.draft[k] = k === 'raised' ? raw === 'true' : k === 'roof' ? raw : +raw;
      if (k === 'floors' && BC.draft.floors === 1) BC.draft.raised = false;   // one floor cannot float
      render(); },
    bSend: () => { const b = bldg(); if (!b) return; const body = {};
      BQ.forEach(([k]) => { if (BC.draft[k] !== b.fields[k]) body[k] = BC.draft[k]; });
      sendBuilding(Object.keys(body).length ? body : { confirmed: true }); },
    slotInfo: (el) => { S.pvSel = [+el.dataset.p, +el.dataset.i]; saveS(); document.querySelectorAll('.cs.sel').forEach((x) => x.classList.remove('sel')); el.classList.add('sel');
      const box = document.getElementById('slotinfo'); if (box) box.outerHTML = slotInfoHTML(); },
    pvMove: (el) => {
      const ord = pvSlides().map((x) => x.n), k = +el.dataset.k, j = k + +el.dataset.d;
      if (k < 1 || j < 1 || j >= ord.length) return;
      [ord[k], ord[j]] = [ord[j], ord[k]]; S.pvOrder = ord; saveS();
      if (DEMO || !PV) { render(); return; }
      /* the plan's own slides, in the new order (the server notes when the deck keeps the jury order) */
      const seq = pvSlides().map(editOf).filter(Boolean).map((m) => m.n), rest = PV.slideOrder.filter((n) => n !== 0 && !seq.includes(n));
      PV.slideOrder = [0].concat(seq, rest); planEdit('Move slide');
    },
    pvLeave: (el) => {
      const n = +el.dataset.n;
      if (DEMO) { const off = S.pvOff || []; S.pvOff = off.includes(n) ? off.filter((x) => x !== n) : off.concat(n); saveS(); render(); return; }
      const sd = composition().deck.slides.find((x) => x.n === n), m = sd && editOf(sd);
      if (!m) return;
      PV.slideOff = PV.slideOff.includes(m.n) ? PV.slideOff.filter((x) => x !== m.n) : PV.slideOff.concat(m.n); planEdit('Slide on/off');
    },
    tier: (el) => { S.tier = el.dataset.t; saveS(); render(); },
    pay: async (el) => {
      const v = document.getElementById('email').value.trim(), er = document.getElementById('emailErr');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        /* take the student to the email box so the problem is obvious (owner comment) */
        const m = document.getElementById('email');
        er.textContent = v ? 'That email doesn’t look right. Check it and press Pay again.' : 'Write your email here first, then press Pay.';
        m.classList.remove('needs'); void m.offsetWidth; m.classList.add('needs');
        m.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        setTimeout(() => m.focus({ preventScroll: true }), 350); return;
      }
      S.email = v; S.tier = S.tier || 'great';
      if (DEMO) { S.mk = 0; go('making'); return; }
      track('studio/checkout', 'Studio: Pay pressed');
      el.disabled = true; el.textContent = 'Opening the secure checkout…';
      await flushPlan();
      const r = await API.checkout(S.job, S.tier, v);
      if (r.ok && r.data.checkout_url) { S.payStarted = Date.now(); S.payNote = null; saveS(); openCheckout(r.data.checkout_url); return; }
      el.disabled = false; el.textContent = 'Pay ' + usd(TIERS[S.tier || 'great'][1]);
      if (r.status === 409 && /already paid/i.test(r.data.error || '')) { await refresh(); return; }
      er.textContent = r.status === 0 ? 'Studio can’t be reached right now. Check your connection and try again.'
        : r.status === 409 ? (PAYWALL ? (r.data.error ? r.data.error.charAt(0).toUpperCase() + r.data.error.slice(1) + '.' : 'Finish the questions first.') : 'Your preview needs to finish first. ' + (r.data.error || '')) : r.status === 503 ? 'Payments are not open yet. Please try again later.' : (r.data.error || 'The checkout could not be opened. Try again in a minute.');
    },
    toResult: () => { clearTimeout(mkT); go('result'); },
    preview: () => startPreview(),
    sendWaitFb: async (el) => {
      const er = document.getElementById('wfErr'), note = (document.getElementById('wfnote') || {}).value || '';
      if (!S.waitRate) { er.textContent = 'Pick 1 to 5 stars first.'; return; }
      el.disabled = true;
      const r = await API.feedback(S.job, { rating: S.waitRate, stage: 'waiting', note: ('(while waiting) ' + note.trim()).trim() });
      if (r.ok) { S.waitFbSent = true; saveS(); const box = document.getElementById('waitfb'); if (box) box.outerHTML = waitFeedback(); }
      else { el.disabled = false; er.textContent = r.status === 0 ? offline : 'Not sent. Try again in a moment.'; }
    },
    dlAllFiles: (el) => downloadFiles(el),
    dlOne: (el) => downloadFiles(el, el.dataset.name),
    recheck: () => refresh(),
    reopen: async () => { S.resErr = null; await openResult(true); render(); },
    redoQ: () => { S.q = path().indexOf('cname') + 1 || 1; S.fromHeard = true; go('q'); },
    redoJob: async () => {
      if (!redoArm) { redoArm = true; render(); setTimeout(() => { if (redoArm) { redoArm = false; if (S.screen === 'result') render(); } }, 4000); return; }
      redoArm = false;
      const r = await API.redo(S.job);
      if (!r.ok) { toast(r.status === 0 ? 'Studio can’t be reached right now.' : (r.data.error || 'The redo could not start.')); render(); return; }
      ST = Object.assign({}, ST, { stage: 'building', build: { status: 'queued' }, redo_available: false, redo_used: true });
      S.editsFor = null; go('making'); poll(1500);
    },
    toEdit: () => go('edit'),
    editAt: (el) => { S.edView = el.dataset.v; if (el.dataset.n) S.edSlide = +el.dataset.n; saveS(); go('edit'); },
    toFiles: () => go('files'),
    go: (el) => go(el.dataset.s),
    rmFile: async (el) => {
      if (!DEMO) {
        el.disabled = true;
        const r = await API.remove(S.job, el.dataset.name);
        if (r.ok) { S.files = r.data.files || []; UC = r.data.upload_checks || UC; upErr = ''; } else upErr = r.status === 404 ? 'That file was already removed.' : upMsg(r, el.dataset.name);
        if (r.status === 404) S.files = (S.files || []).filter((f) => f.name !== el.dataset.name);
        saveS(); render(); return;
      }
      const i = +el.dataset.i; if (el.dataset.k === 'raw') { S.rmRaw = (S.rmRaw || []).concat(i); } else if (el.dataset.k === 'brief') { S.briefs = briefs().filter((x, j) => j !== i); } else { S.extra.splice(i, 1); } saveS(); render();
    },
    dropUp: (el) => { const u = UP.find((x) => x.k === +el.dataset.k); if (u && u.thumb) URL.revokeObjectURL(u.thumb); UP = UP.filter((x) => x !== u); render(); },
    retryUp: async (el) => { const u = UP.find((x) => x.k === +el.dataset.k); if (!u) return; u.err = null; render(); if (!(await ensureJob())) { u.err = upErr || 'Studio can’t be reached right now.'; u.retry = true; upErr = ''; render(); return; } sendUp(u); },
    toShare: () => go('share'),
    rate: (el) => { S.rate = +el.dataset.r; saveS(); render(); if (S.rate >= 4) sendFeedback({ rating: S.rate }); },
    sendFb: () => { const t = document.getElementById('fb'); S.fb = t ? t.value : ''; S.fbSent = true; saveS(); render(); sendFeedback({ rating: S.rate, note: S.fb }); },
    feature: (el) => { S.feature = el.dataset.v === 'yes'; saveS(); render(); sendFeedback({ rating: S.rate, feature_ok: S.feature }); },
    sendQuote: () => { const t = document.getElementById('quote'), q = t ? t.value.trim() : ''; S.quoteSent = true; saveS(); render(); sendFeedback({ rating: S.rate, feature_ok: true, note: q ? 'Quote: ' + q : '' }); },
    copyTxt: async (el) => { const t = el.dataset.t; try { await navigator.clipboard.writeText(t); el.textContent = 'Copied'; } catch (e) { const i = document.getElementById(el.dataset.f); if (i) { i.focus(); i.select(); } el.textContent = 'Select and copy'; } },
    view: (el) => { S.edView = el.dataset.v; saveS(); ed.view = S.edView; ed.sel = null; ed.zoom = 1;
      document.querySelectorAll('[data-act="view"]').forEach((b) => b.classList.toggle('on', b.dataset.v === S.edView));
      document.querySelector('.edbody').className = 'edbody ' + S.edView; ed.render(); rail(); panel(); },
    slide: (el) => { ed.stopEdit(); ed.slideN = +el.dataset.n; S.edSlide = ed.slideN; saveS(); ed.sel = null; ed.render(); rail(); panel(); },
    undo: () => undo(), redo: () => redo(),
    ts: (el) => { if (P.ts === el.dataset.v) return; P.ts = el.dataset.v; setP(P, 'Text style'); document.querySelectorAll('[data-act="ts"]').forEach((b) => b.classList.toggle('on', b.dataset.v === P.ts)); ed.render(); rail(); panel(); },
    vz: (el) => { const v = +el.dataset.v; ed.zoom = v === 0 ? 1 : Math.max(0.5, Math.min(6, ed.zoom * (v > 0 ? 1.4 : 1 / 1.4))); ed.render(); },
    fitpic: () => { const page = ed.page(), slot = page.slots.find((s) => s.id === ed.sel.slot), c = page.contents[slot.content]; c.view = { z: 1, cx: 0.5, cy: 0.5 }; c.labels.forEach((L) => { L.on = true; }); ed.commit('Fit picture'); },
    swap: (el) => ed.swap(ed.sel.slot, el.dataset.s),
    lib: (el) => ed.replace(ed.sel.slot, LIB[+el.dataset.i]),
    labOff: () => { const page = ed.page(), slot = page.slots.find((s) => s.id === ed.sel.slot); page.contents[slot.content].labels[ed.sel.label].on = false; ed.sel = { type: 'slot', slot: slot.id }; ed.commit('Hide label'); },
    reset: () => { if (!resetArm) { resetArm = true; panel(); setTimeout(() => { resetArm = false; panel(); }, 4000); return; }
      resetArm = false; const keep = { ideas: P.ideas, altIdeas: P.altIdeas, slideOrder: P.slideOrder, slideOff: P.slideOff }; P = Object.assign(F.clone(ORIG), keep); setP(P, 'Start over'); ed.sel = null; ed.render(); rail(); panel(); toast('Back to AI Studio’s version. Undo brings your edits back.'); },
    panelMin: () => { const el = document.getElementById('panel'); S.panelPinned = true; el.classList.toggle('min'); panel(); },
    dlAll: async (el) => {
      if (el.disabled) return;
      el.disabled = true;
      const lab = el.querySelector('b') || el.querySelector('span'), sub = el.querySelector('small'), keys = [['boardPDF', 'Board PDF'], ['boardJPG', 'Board JPG'], ['deckPDF', 'Deck PDF'], ['deckPPTX', 'Deck PowerPoint']];
      let ok = 0;
      try {
        for (const [k, name] of keys) {
          lab.textContent = 'Saving ' + (ok + 1) + ' of 4'; sub.textContent = name + '…';
          const r = await X[k](P, () => {});
          if (r === 'declined') break;
          ok++;
        }
      } catch (e) { sub.textContent = e.message || String(e); }
      if (ok) askRating();
      if (ok === 4) { lab.textContent = 'All 4 files saved'; sub.textContent = 'Next: rate and share'; confetti(); el.dataset.act = 'toShare'; }
      else if (ok) { lab.textContent = ok + ' of 4 saved'; sub.textContent = 'Click to try the rest again'; }
      else { lab.textContent = 'Download all'; sub.textContent = 'Not saved: the download was declined.'; }
      el.disabled = false;
    },
    exp: async (el) => {
      const k = el.dataset.k, st = document.getElementById('st-' + k);
      el.disabled = true;
      try { const r = await X[k](P, (m) => { st.textContent = m + '…'; }); st.textContent = r === 'declined' ? 'Not saved: the download was declined.' : 'Done. Check your downloads.'; if (r !== 'declined') askRating(); }
      catch (e) { st.textContent = e.message || String(e); }
      el.disabled = false;
    },
    orig: async (el) => {
      const st = document.getElementById('st-' + el.dataset.k);
      el.disabled = true;
      try { const r = await X.original(P, el.dataset.k, el.dataset.name); st.textContent = r === 'declined' ? 'Not saved: the download was declined.' : 'Done. Check your downloads.'; if (r !== 'declined') askRating(); }
      catch (e) { st.textContent = e.message || String(e); }
      el.disabled = false;
    }
  };
  function moveIdea(i, d) { const M = Q(), j = i + d; if (j < 0 || j >= M.ideas.length) return; const t = M.ideas[i]; M.ideas[i] = M.ideas[j]; M.ideas[j] = t; planEdit('Move idea'); }
  function moveSlide(k, d) { const M = Q(), j = k + d; if (j < 1 || j >= M.slideOrder.length || k < 1) return; const o = M.slideOrder, t = o[k]; o[k] = o[j]; o[j] = t; planEdit('Move slide'); }
  function undo() { if (ed && ed.editing) ed.stopEdit(); if (hi <= 0) return; hi -= 1; P = JSON.parse(hist[hi]); afterHist('Undone'); }
  function redo() { if (ed && ed.editing) ed.stopEdit(); if (hi >= hist.length - 1) return; hi += 1; P = JSON.parse(hist[hi]); afterHist('Redone'); }
  function afterHist(msg) {
    lastSoft = false; scheduleSave(); bar();
    if (ed) { ed.sel = null; ed.render(); rail(); panel(); document.querySelectorAll('[data-act="ts"]').forEach((b) => b.classList.toggle('on', b.dataset.v === P.ts)); }
    else render();
    toast(msg);
  }

  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !app.contains(el) || el.disabled) return;
    if (VIEW && !viewOk(el)) { e.preventDefault(); toast('View only'); return; }
    const f = A[el.dataset.act];
    if (f) f(el, e);
  });
  app.addEventListener('input', (e) => {
    if (e.target.id === 'other') {
      const k = curKey(), v = e.target.value;
      S.oth[k] = v; S.ans[k] = v.trim() ? 'other' : (S.ans[k] === 'other' ? null : ans(k));
      e.target.classList.toggle('filled', S.ans[k] === 'other');
      document.querySelectorAll('.opt.sel, .thumb.sel').forEach((b) => { if (S.ans[k] === 'other') b.classList.remove('sel'); });
      saveS();
    }
    if (e.target.id === 'concept' || (e.target.dataset && e.target.dataset.card)) { const fx = document.getElementById('fixed'); if (fx) fx.outerHTML = onSheet(e.target.id === 'concept' ? 'concept' : e.target.dataset.card, e.target.value); }
    if (e.target.id === 'concept') { S.concept = e.target.value; saveS(); if (!S.lang) { const sel = document.getElementById('lang'); if (sel) sel.value = guessLang(); } const nb = document.querySelector('[data-act="qnext"]'); if (nb) { nb.textContent = conceptLabel(); nb.classList.toggle('primary', !!concept()); } }
    if (e.target.dataset && e.target.dataset.card) { S.card[e.target.dataset.card] = e.target.value; saveS(); const on = !!e.target.value.trim(), er = document.getElementById('cardErr'); if (er && on) er.textContent = ''; const nb = document.querySelector('[data-act="qnext"]'); if (nb) nb.classList.toggle('primary', on); }
    if (e.target.id === 'wfnote') { S.waitNote = e.target.value; saveS(); }
    if (e.target.id === 'ownwords') { S.own = e.target.value.slice(0, OWN_MAX); saveS(); const c = document.getElementById('owncount'); if (c) c.textContent = S.own.length + ' / ' + OWN_MAX; const er = document.getElementById('qErr'); if (er) er.textContent = ''; }
    if (e.target.id === 'qemail') { S.email = e.target.value; saveS(); const er = document.getElementById('qErr'); if (er) er.textContent = ''; const nb = document.querySelector('[data-act="qnext"]'); if (nb) nb.classList.toggle('primary', !!e.target.value.trim()); }
    if (e.target.id === 'other') { const g = document.getElementById('qgo'); if (g && !S.fromHeard) g.hidden = S.ans[curKey()] !== 'other'; }
    if (e.target.id === 'email') { S.email = e.target.value; saveS(); e.target.classList.remove('needs'); const er = document.getElementById('emailErr'); if (er) er.textContent = ''; }
  });
  app.addEventListener('change', (e) => {
    if (e.target.id === 'other') render();
    if (e.target.id === 'optin') { S.optin = e.target.checked; saveS(); }
    if (e.target.id === 'lang') { S.lang = e.target.value; saveS(); track('studio/language/' + S.lang, 'Studio: board language ' + S.lang); }
    if (e.target.id === 'noname') { S.noName = e.target.checked; saveS(); const n = document.getElementById('cardNote'); if (n) n.textContent = nameNote(); }
    if (e.target.name === 'wfr') { S.waitRate = +e.target.value; saveS(); document.querySelectorAll('#waitfb .rstars label').forEach((l, i) => l.classList.toggle('on', i < S.waitRate)); }
  });
  document.addEventListener('keydown', (e) => {
    if (VIEW) return;   // owner view: no typing, no editor shortcuts
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[role="button"][data-act]')) { e.preventDefault(); e.target.click(); return; }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('#cardin, #concept, #qemail, #other, .rc-in')) { e.preventDefault(); if (e.target.id !== 'other' || S.ans[curKey()] === 'other') A.qnext(); return; }
    if (S.screen !== 'edit') return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); redo(); }
    else if (e.key === 'Escape' && ed && !ed.editing) ed.select(null);
  });
  let rsT = null;
  window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (ed) { ed.render(); rail(); } else if (S.screen === 'home' || S.screen === 'plan') fillMinis(app, S.screen === 'home', true); }, 150); });

  /* Rating pop-up right after the first download (owner, 28 Oct). A native <dialog>: focus stays inside, Esc closes,
     the page behind is inert. The stars are real radio buttons, so arrow keys and screen readers work. */
  const RATE = ['Poor', 'Not great', 'Okay', 'Good', 'Excellent'];
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';
  function askRating() {
    if (VIEW || S.rateAsked || !window.HTMLDialogElement) return;
    S.rateAsked = true; saveS();
    const d = document.createElement('dialog');
    d.className = 'ratebox'; d.setAttribute('aria-labelledby', 'rt-h');
    d.innerHTML = '<form method="dialog" class="ratef"><h2 class="mid" id="rt-h">How did Studio do?</h2><p class="lede">One tap while your files save. It helps us make the next board better.</p>' +
      '<fieldset class="rstars"><legend class="sr">Your rating, 1 to 5 stars</legend>' + RATE.map((t, i) => '<input type="radio" name="rt" id="rt' + (i + 1) + '" value="' + (i + 1) + '"><label for="rt' + (i + 1) + '" title="' + t + '">' + STAR + '<span class="sr">' + (i + 1) + (i ? ' stars, ' : ' star, ') + t + '</span></label>').join('') + '</fieldset>' +
      '<p class="rword" id="rt-word" aria-live="polite">Tap a star</p>' +
      '<div class="field"><label for="rt-fb">Anything to fix or keep? (optional)</label><textarea id="rt-fb" class="input" rows="3" placeholder="The plan came out too small…"></textarea></div>' +
      '<p class="err" id="rt-err" role="alert"></p><div class="row"><button class="btn primary" value="send">Send</button><button class="btn" value="later">Not now</button></div></form>';
    document.body.appendChild(d);
    const val = () => +((d.querySelector('input[name="rt"]:checked') || {}).value || 0);
    d.addEventListener('change', () => { const n = val(); d.querySelectorAll('.rstars label').forEach((l, i) => l.classList.toggle('on', i < n)); d.querySelector('#rt-word').textContent = n ? n + ' of 5 · ' + RATE[n - 1] : 'Tap a star'; d.querySelector('#rt-err').textContent = ''; });
    d.addEventListener('submit', (e) => {
      const b = e.submitter && e.submitter.value;
      if (b === 'later') return;
      e.preventDefault();
      if (b === 'share') { d.close(); go('share'); return; }
      if (b === 'done') { d.close(); return; }
      const n = val();
      if (!n) { d.querySelector('#rt-err').textContent = 'Pick 1 to 5 stars first.'; d.querySelector('#rt1').focus(); return; }
      S.rate = n; S.fb = d.querySelector('#rt-fb').value.trim(); S.fbSent = !!S.fb; saveS();
      sendFeedback({ rating: n, note: S.fb });
      d.querySelector('form').innerHTML = '<h2 class="mid" id="rt-h" tabindex="-1">Thank you</h2><p class="lede">' + (n >= 4 ? 'Glad it worked. Want to show your before and after?' : 'We read every note. If something is wrong, your free redo is waiting.') + '</p>' +
        '<div class="row">' + (n >= 4 ? '<button class="btn primary" value="share">Share it</button>' : '') + '<button class="btn' + (n >= 4 ? '' : ' primary') + '" value="done">Close</button></div>';
      d.querySelector('#rt-h').focus();
    });
    d.addEventListener('close', () => d.remove());
    d.showModal();
  }

  let toastT = null;
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200);
  }

  /* ---------------------------------------------------------- live: the API steps */
  const offline = 'Studio can’t be reached right now. Check your connection and try again.';
  const fileSig = () => JSON.stringify((S.files || []).map((f) => f.name + ':' + f.bytes));
  function sendFeedback(body) {
    if (DEMO || VIEW || !S.job || !body.rating) return;
    API.feedback(S.job, body).then((r) => { if (!r.ok && r.status !== 0) console.warn('feedback', r.status, r.data.error); });
  }
  /* the last question: save the answers, then ask for the free preview (or, after paying, keep them for the redo) */
  async function finishQuestions() {
    const er = document.getElementById('qErr'), btn = document.querySelector('[data-act="qnext"]');
    const body = intakeBody(), same = JSON.stringify(body) === S.lastIntake && fileSig() === S.pvSig;
    if (same && PV && !paid() && !PAYWALL) { S.fromHeard = false; saveS(); go('plan'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    let r = await API.intake(S.job, body);
    if (r.status === 422 && body.no_name && /no_name/.test(r.data.error || '')) { delete body.no_name; r = await API.intake(S.job, body); }   // a server from before C8
    if (r.status === 422 && body.email && /email/.test(r.data.error || '') && /extra|permitted/i.test(r.data.error || '')) { delete body.email; delete body.email_optin; r = await API.intake(S.job, body); }   // a server from before the email step
    if (r.status === 422 && (/focus_chips|concept_mode/.test(r.data.error || '') && /extra|permitted/i.test(r.data.error || '') || /concept_chips: at most 2/.test(r.data.error || ''))) {   // a server from before D122
      delete body.focus_chips; delete body.concept_mode; body.concept_chips = body.concept_chips.filter((c) => OLD_CHIPS.includes(c)).slice(0, 2);
      r = await API.intake(S.job, body);
    }
    if (r.status === 422 && /language|card_read|concept_chips/.test(r.data.error || '') && /extra|permitted/i.test(r.data.error || '')) { delete body.language; delete body.card_read; delete body.concept_chips; r = await API.intake(S.job, body); }   // a server from before D116-D117
    if (!r.ok) {
      if (btn) { btn.disabled = false; btn.textContent = 'Try again'; }
      if (er) er.textContent = r.status === 0 ? offline : r.status === 422 ? 'Something in your answers needs a look: ' + (r.data.error || '') : (r.data.error || 'Your answers could not be saved. Try again.');
      return;
    }
    S.lastIntake = JSON.stringify(body); S.fromHeard = false; saveS();
    if (paid()) { toast('Answers saved. Your free redo will use them.'); go('result'); return; }
    if (PAYWALL) { S.pvSig = fileSig(); saveS(); go('price'); return; }   // D108: no free preview; the server plans after payment
    startPreview();
  }
  async function startPreview() {
    S.limit = null; S.pvErr = null; PV = null; S.edit = null; S.planNotes = []; S.pvSig = fileSig();
    const r = await API.preview(S.job, null);
    if (r.status === 429) S.limit = r.data.error || 'You have used today’s free previews.';
    else if (r.status === 409 && /answer/i.test(r.data.error || '')) { S.q = path().length; go('q'); toast('Answer the questions first.'); return; }
    else if (r.status === 409 && /drawing/i.test(r.data.error || '')) { upErr = 'Add at least one drawing first.'; go('upload'); return; }
    else if (!r.ok && !(r.status === 409 && /running/i.test(r.data.error || ''))) S.pvErr = r.status === 0 ? offline : (r.data.error || 'The preview could not be started. Try again in a minute.');
    else { ST = Object.assign({}, ST, { stage: 'previewing', preview: { status: 'queued' } }); if (r.ok) track('studio/preview', 'Studio: free preview'); }
    saveS(); go('planning', true);
    if (!S.limit && !S.pvErr) poll(2500);
  }
  /* the preview's plan as a model (thumbnails measured first, so pictures crop instead of stretching) */
  function dims(urls) {
    return Promise.all(urls.map((u) => new Promise((res) => { const im = new Image(); const t = setTimeout(() => res([u, null]), 8000);
      im.onload = () => { clearTimeout(t); res([u, [im.naturalWidth, im.naturalHeight]]); }; im.onerror = () => { clearTimeout(t); res([u, null]); }; im.src = u; })))
      .then((rs) => rs.reduce((m, [u, d]) => { if (d) m[u] = d; return m; }, {}));
  }
  async function buildPV() {
    const plan = ST && ST.plan;
    if (!plan) { PV = null; return; }
    const edit = plan.edit || LAY.editFromPlan(plan);
    const card = Object.assign({}, (ST.intake || {}).card || {}, { pro: isPro(), unbranded: unbranded() });
    if (!card.project_title && S.card.title) Object.assign(card, { name: S.card.name, project_title: tidy('title', S.card.title), project_location: tidy('loc', S.card.loc), program: tidy('prog', S.card.prog) });
    const d = await dims((edit.pictures || []).map((p) => p.thumb).filter(Boolean));
    S.edit = edit;
    PV = LAY.fromPlan(edit, plan, card, d);
  }
  /* preview edits go to the server (PUT /jobs/{id}/plan, server/core/plan.py) a moment after the last change */
  let planT = null, planSaved = '', planBusy = null;
  function planEdit(label) {
    if (DEMO) { setP(P, label); render(); return; }
    planSaved = 'Saving your changes…'; render();
    clearTimeout(planT); planT = setTimeout(savePlan, 700);
  }
  function planBody() {
    return { ideas: PV.ideas.map((i) => ({ id: i.id, on: !!i.on })), slideOrder: PV.slideOrder.filter((n) => n !== 0), slideOff: PV.slideOff.filter((n) => n !== 0) };
  }
  function savePlan() {
    planT = null;
    planBusy = (async () => {
      const r = await API.plan(S.job, planBody());
      if (r.ok) {
        S.planNotes = r.data.notes || [];
        const e = r.data.plan && r.data.plan.edit;
        if (e && e.slideOff) PV.slideOff = e.slideOff.slice();   // e.g. a slide the deck needs stays in
        planSaved = 'Saved. The paid build follows this plan.';
        const st = await API.status(S.job);
        if (st.ok) { ST = st.data; await buildPV(); }
      } else if (r.status === 404 || r.status === 405) planSaved = 'Saved on this device.';
      else planSaved = r.status === 0 ? 'Not saved: ' + offline : 'Not saved: ' + (r.data.error || 'try again');
      saveS();
      if (S.screen === 'plan') render(); else { const el = document.getElementById('planSaved'); if (el) el.textContent = planSaved; }
    })();
    return planBusy;
  }
  async function flushPlan() { if (planT) { clearTimeout(planT); await savePlan(); } else if (planBusy) await planBusy; }

  /* the paid build: its layout.json files and their pictures, read with the job's key, become the editor's model */
  async function openResult(force) {
    const outs = (ST && ST.outputs) || [], has = (n) => outs.some((o) => o.name === n);
    const lo = outs.find((o) => o.name === 'board/layout.json');
    const key = (S.job ? S.job.id : '') + ':' + (lo ? lo.bytes : 0) + ':' + ((ST.build || {}).attempt || 0) + ':' + (ST.redo_used ? 'r' : '');
    if (P && P.built === key && !force) return true;
    if (!has('board/layout.json')) { P = null; return false; }   // no editor for this build: the result page shows the files
    try {
      const board = await API.file(S.job, 'board/layout.json', 'json');
      const deck = has('deck/layout.json') ? await API.file(S.job, 'deck/layout.json', 'json') : null;
      const paths = [];
      [[board, 'board/'], [deck, 'deck/']].forEach(([L, dir]) => { if (L) L.pages.forEach((pg) => pg.items.forEach((it) => { if (it.k === 'img' && it.src && !paths.includes(dir + it.src)) paths.push(dir + it.src); })); });
      window.FGA_ASSETS = window.FGA_ASSETS || {};
      const todo = paths.filter((p) => !window.FGA_ASSETS[p]);
      for (let i = 0; i < todo.length; i += 6) {
        await Promise.all(todo.slice(i, i + 6).map((p) => API.file(S.job, p, 'blob').then((b) => { window.FGA_ASSETS[p] = URL.createObjectURL(b); }).catch(() => null)));
      }
      ORIG = LAY.fromLayout(board, deck, key);
      const saved = store.get(editKey());
      P = saved && saved.built === key ? saved : F.clone(ORIG);
      restored = !!(saved && saved.built === key);
      LIB = libOf(ORIG); resetHist(); S.resErr = null;
      return true;
    } catch (e) {
      console.warn(e);
      P = null;
      return false;
    }
  }

  /* the job's status, read every few seconds while something runs */
  let pollT = null;
  function poll(ms) { clearTimeout(pollT); pollT = setTimeout(tick, ms || 2500); }
  async function tick() {
    if (DEMO || !S.job) return;
    const r = await API.status(S.job);
    if (!r.ok) { if (r.status === 404) { lost(); return; } poll(7000); return; }
    ST = r.data; clockFrom(ST); clk.got = Date.now();
    trackPaid();
    await onStatus();
  }
  async function onStatus() {
    const st = ST, sc = S.screen;
    if (sc === 'planning') {
      if ((st.preview || {}).status === 'done' && st.plan) { await buildPV(); saveS(); go('plan', true); confetti(); return; }
      render();
      if (['queued', 'running'].includes((st.preview || {}).status)) poll();
      return;
    }
    if (sc === 'making') {
      if (!st.paid) {
        if (S.payDeadline && Date.now() > S.payDeadline) { S.payNote = 'unconfirmed'; S.payDeadline = null; saveS(); await buildPV(); go('price'); poll(15000); return; }
        render(); poll(2500); return;
      }
      S.payStarted = null; S.payDeadline = null; S.payNote = null; saveS();
      if (st.stage === 'ready') { await openResult(true); go('result'); return; }
      const z = document.getElementById('mkzone');
      if (z && st.stage !== 'failed') z.innerHTML = makingZone(); else render();
      poll(st.stage === 'failed' ? 60000 : 2500); return;
    }
    if (sc === 'price' && S.payNote === 'unconfirmed' && st.paid) { S.payNote = null; go('making'); poll(500); }
  }
  function lost() {
    if (VIEW) { viewLost('This student’s job is no longer there.'); return; }
    S = freshS(); saveS(); PV = null; P = null; ST = null;
    go('home'); toast('That project link has expired or is not valid. Start a new project any time.');
  }
  /* where a job belongs, from its status (a reload, the receipt link on another device, or the return from Dodo) */
  async function refresh(fromReceipt) {
    if (DEMO || !S.job) { render(); return; }
    const boot = app.querySelector('.boot span:last-child');   // the shuffling sheets from index.html stay up while the project opens
    if (boot) boot.textContent = 'Opening your project…'; else if (!app.innerHTML) app.innerHTML = '<main class="wrap narrow"><p class="kicker">Studio FGA</p><h1 class="mid">Opening your project…</h1></main>';
    const r = await API.status(S.job);
    if (!r.ok) {
      if (VIEW) { viewLost(r.status === 0 ? offline : r.status === 404 ? 'This student’s job is no longer there.' : (r.data.error ? r.data.error.charAt(0).toUpperCase() + r.data.error.slice(1) + '.' : 'This owner link is not valid.')); return; }
      if (r.status === 404) { lost(); return; }
      render(); toast(offline); return;
    }
    ST = r.data; clockFrom(ST); clk.got = Date.now();
    trackPaid();
    S.files = ST.files || S.files || [];
    UC = ST.upload_checks || null;
    if (ST.email && !S.email) S.email = ST.email;
    if (ST.email_optin && S.optin === undefined) S.optin = true;
    if (ST.intake && (!S.lastIntake || fromReceipt || !Object.keys(S.card || {}).length)) { fromIntake(ST.intake); S.lastIntake = JSON.stringify(intakeBody()); }
    const stg = ST.stage, cur = S.screen;
    let to = cur;
    if (stg === 'upload' || stg === 'questions') to = ['upload', 'q'].includes(cur) ? cur : 'upload';
    else if (stg === 'preview') to = cur === 'q' ? 'q' : (S.limit ? 'planning' : 'q');
    else if (stg === 'previewing' || stg === 'preview_failed') to = 'planning';
    else if (stg === 'pay') {
      await buildPV();
      if (!S.pvSig) S.pvSig = fileSig();
      if (S.payStarted && fromReceipt) { S.payDeadline = S.payDeadline || Date.now() + 120000; to = 'making'; }
      else if (S.payStarted) { S.payStarted = null; S.payNote = 'cancelled'; to = 'price'; }
      else if (PAYWALL) to = ['price', 'q', 'upload'].includes(cur) ? cur : 'price';   // no preview to show: the pay screen
      else to = ['plan', 'price', 'q', 'upload'].includes(cur) ? cur : 'plan';
    } else if (stg === 'building' || stg === 'failed') to = 'making';
    else if (stg === 'ready') { await openResult(); to = ['result', 'edit', 'files', 'share', 'q', 'upload'].includes(cur) ? cur : 'result'; }
    if (to === 'q' && stg === 'preview') S.q = path().length;
    if (to === 'q' && !(S.q >= 1 && S.q <= path().length)) S.q = 1;
    saveS();
    go(to, true);
    if (to === 'planning' || to === 'making') poll(1500);
    if (restored && S.screen === 'edit') setTimeout(() => toast('Your edits from last time are back.'), 600);
  }
  /* back from Dodo (or the bfcache after the back button): read the job again */
  window.addEventListener('pageshow', (e) => { if (e.persisted && !DEMO && S.job) refresh(false); });

  /* ---------------------------------------------------------- start */
  if (VIEW) {   // owner view: a fresh, unsaved state for the student's job; the status picks the screen
    S = freshS(); S.job = { id: VIEW.id, view: VIEW };
    if (API.ready) refresh(true); else viewLost('Studio can’t be reached from this page.');
    return;
  }
  const start = () => {
    const h = (location.hash || '').replace(/^#/, '');
    if (LEGAL.includes(h)) { location.replace(h + '/'); return; }
    /* the receipt link: #job=<id>&t=<token>. Dodo may add ?payment_id=…&status=… after it: ignored. */
    const mj = /(?:^|[#&?])job=([A-Za-z0-9_-]+)/.exec(location.hash), mt = /(?:^|[#&?])t=([A-Za-z0-9_-]+)/.exec(location.hash);
    const fromReceipt = !DEMO && !!(mj && mt);
    if (fromReceipt) {
      if (!S.job || S.job.id !== mj[1]) S = freshS();   // a new device: the status decides the screen
      else if (!['plan', 'price', 'making'].includes(S.screen)) S.screen = 'home';
      S.job = { id: mj[1], t: mt[1] }; saveS();
    } else if (SCREENS.includes(h)) S.screen = h;
    else if (!h && !DEMO) S.screen = 'home';   // a plain /studio/ opens on the landing; a saved job is offered with a pill
    if (S.screen === 'q' && !(S.q >= 1 && S.q <= path().length)) S.q = 1;
    if (DEMO) {
      if (restored && hist.length === 1 && S.screen === 'edit') setTimeout(() => toast('Your edits from last time are back.'), 600);
      render();
    } else if (S.job && API.ready) {
      if (S.screen === 'home' && !fromReceipt) render();   // the landing page needs nothing from the API
      else refresh(fromReceipt);
    } else {
      if (!['home'].includes(S.screen) && !API.ready) S.screen = 'home';
      if (!S.job && !['home', 'upload'].includes(S.screen)) S.screen = 'home';
      render();
    }
  };
  start();
})();
