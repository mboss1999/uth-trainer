# UTH trainer

An Ultimate Texas Hold'em trainer: play hands, see the EV of every decision, and learn how exposed cards from other players change the right play. Installable on phones as a web app and works offline.

**Play:** https://mboss1999.github.io/uth-trainer/ — on iPhone open it in Safari, tap Share, then *Add to Home Screen*. On Android, Chrome offers *Install app*.

## How the EVs are computed
- **River and flop:** exact enumeration of every runout and every dealer hand from the unseen cards.
- **Preflop, no cards seen:** `preflop_table.json`, built by `precompute.html` over all 19,600 flops for each of the 169 starting hands (48 sampled turn/river runouts per flop). Implied house edge 2.28% of the ante (published: 2.19%); raise/check boundaries match published optimal strategy.
- **Preflop, cards seen:** live Monte Carlo in Web Workers with the seen cards removed.

## Files
- `engine.js` — hand evaluator and EV engine (runs in Web Workers)
- `app.src.html` — the page; `build.py` inlines the engine and table into `index.html` and `docs/`
- `docs/` — the deployed web app (manifest, service worker, icons), served by GitHub Pages
- `make_icons.py` — draws the app icon
- `precompute.html`, `test.html` — table builder and evaluator test (serve the folder over HTTP to run)
