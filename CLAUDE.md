# Guide to this project

Sibling of the storm-chasing game Dryline, with the same way of working.

## Rules
- **Science first.** Every star, planet, moon and galaxy is real, with published numbers. Never invent a planet. Nobody has confirmed one in another galaxy, so galaxies have no landings. The one invention is the fold drive, and the game says so.
- Everything about other stars and galaxies carries a label: measured, worked out, or not known yet (`ev` 0, 1, 2 in `src/14_stars.js`). A guess is never written as a fact. The game never "finds" life.
- Facts change. Look them up before adding or editing one, and add the source to `docs/SCIENCE.md`.
- Text is short, plain and in sentence case, for a reader of about 10. No emoji. People and companies in the game are invented; no real brands or names of living people.
- Nobody loses. There is no game over.
- Phone and laptop matter equally. Check 390x844, 844x390 and a laptop size.
- Every change a player notices gets a line in `VERSIONS` and a corrected `HOWTO` in `src/48_howto.js`.
- Old saves (`regolith.v1` in localStorage) must keep working. Read with defaults.

## How it is built
Plain scripts, no bundler. `tools/build.sh` joins `src/*.html` and `src/*.js` in name order into one scope in `dist/index.html`.

| File | What |
|---|---|
| 00_page.html | markup, styles, HUD |
| 10_core.js | helpers, save, sound |
| 12_worlds.js, 14_stars.js | solar system; other stars and galaxies |
| 20_land.js, 22_models.js | terrain, sky, rocks; models and dust |
| 30_flight.js | climb, entry, space view, lander |
| 32_rover.js, 34_field.js | rover and its way around water; samples, photos, drone |
| 36_colony.js, 38_galaxy.js | settlements and genes; flying in a galaxy |
| 40_career.js, 42_learn.js | money, gear, rivals; lesson cards |
| 48_howto.js, 49_story.js | help and versions; opening story |
| 50_app.js | screens, mission flow, cameras, input, loop |

`WORLDS` are places to land. `GALS` are galaxies. `ALL` is both. `G.inGal` is true while flying in a galaxy.
`window.rego` exposes the game to tests. `regoStop` stops the loop, `regoSkip=N` draws one frame in N.

`tools/site.sh` adds `site/` (icon, install, offline copy) and makes `_site/`. A push to `main` puts that on GitHub Pages, so `main` must always work.

## Before you finish
Run `tools/build.sh`, `node tools/physics_test.cjs`, `tools/bot.cjs`, both `tools/taps.cjs` runs, and look at pictures of what you changed.
