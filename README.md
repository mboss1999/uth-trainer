# UTH trainer

An Ultimate Texas Hold'em trainer: play hands, see the EV of every decision, and learn how exposed cards from other players change the right play. Installable on phones as a web app and works offline.

**Play:** https://mboss1999.github.io/uth-trainer/ — on iPhone open it in Safari, tap Share, then *Add to Home Screen*. On Android, Chrome offers *Install app*.

## How the EVs are computed
- **River and flop:** exact enumeration of every runout and every dealer hand from the unseen cards, for any set of known cards.
- **Preflop, no cards known:** `preflop_table.json`, built over all 19,600 flops for each of the 169 starting hands (48 sampled turn/river runouts per flop), with optimal flop and river play. Implied result per hand −2.23% of the ante (published: −2.19%); raise/check boundaries match published optimal strategy.
- **Preflop, cards known:** `removal_table.json`, from the same run: for each starting hand and each single card, the exact change in EV when that card is known dead, with flop and river decisions re-optimised. k known cards add their effects scaled by 49/(50−k). `validate.html` checks this against direct simulation: no decision disagreements in 120 random cases; mean error in raise-minus-check of about 0.01 antes up to 4 known cards and 0.034 at 12. Live simulation is available in Settings.
- **Edge chart:** expected result per hand of optimal play by number of known cards, from the tables (exact for 0 and 1 card, modelled beyond).

## Files
- `engine.js` — hand evaluator and EV engine (runs in Web Workers)
- `app.src.html` — the page; `build.py` inlines the engine and table into `index.html` and `docs/`
- `docs/` — the deployed web app (manifest, service worker, icons), served by GitHub Pages
- `make_icons.py` — draws the app icon
- `model.js` — combines single-card effects for any set of known cards
- `precompute.html` → `build_tables.py` — builds both tables (run `python3 devserver.py`, open `/precompute.html`, then run the script)
- `validate.html` — checks the known-card model against simulation; `test.html` — evaluator tests
