# Guide to this project

Sibling of the storm-chasing game Dryline, with the same way of working.

## Rules
- **Science first.** Every star, planet, moon and galaxy is real, with published numbers. Never invent a planet. Nobody has confirmed one in another galaxy, so galaxies have no landings. The one invention is the fold drive, and the game says so.
- Everything about other stars and galaxies carries a label: measured, worked out, or not known yet (`ev` 0, 1, 2 in `src/14_stars.js`). A guess is never written as a fact. The game never "finds" life.
- Facts change. Look them up before adding or editing one, and add the source to `docs/SCIENCE.md`.
- Text is short, plain and in sentence case, for a reader of about 10. No emoji. People and companies in the game are invented; no real brands or names of living people.
- Accidents are real: what the player does wrong, or leaves undone, happens and looks real (`45_crash.js`). The crew always gets out in a way real crews could, a plain card says why, and the player can go on. There is no game over, and nobody is hurt badly.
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
| 18_light.js, 21_sky.js, 44_view.js | renderer, `Post` (HDR, bloom, film curve), shadows, haze; sky and `LOOK` per world, quality `Q`; cameras and what is drawn |
| 18_scatter.js, 28_sea.js, 28_clouds.js | sky light worked out per landing; waves, lake and sea mirror; clouds with depth at launch and on the way home |
| data/data_land.js | hills, valleys and erosion of every site, baked by `tools/art/erode.py`; `Land` unpacks it |
| 19_soil.js, 20_land.js, 24_ground.js | close-up soil; terrain, rocks, lakes; boulders, samples, dust devils, plumes |
| 22_models.js, 23_rocket.js | rovers, suit, lander, drones, dust, tracks; rocket, plumes, capsule, parachutes |
| 26_pic.js | `Pic`: the film pictures, two for each sample (`MAP`), drawn in code |
| 24_happen.js, 25_kit.js | what the events look like (craters, thrown soil, rolling rocks, rain, flags); the rover arm and its tools |
| 27_lens.js | `Lens`: microscope, star field and radio ring views |
| 33_events.js, 35_tools.js | what happens on the drive (`CAN` per world); the tools for collecting (`KIND` per sample) |
| 30_flight.js | climb, entry, lander |
| 32_rover.js, 34_field.js | rover and its way around water; samples, photos, drone |
| 31_space.js | launch site and planets from orbit |
| 36_colony.js, 38_galaxy.js | settlements and genes; flying in a galaxy |
| 40_career.js, 42_learn.js | money, gear, rivals; lesson cards |
| 33_crew.js, 43_hangar.js | the four astronauts, CapCom and who flies (`Team`); hangar and test drive. `SETUP` (wheels, springs, gears, load) is in 40_career.js |
| 46_films.js | `Lab`: the hands-on tests, the film player, reading aloud |
| 47_goal.js | `Goal`: the next step on the screen, two extras for each mission, the answer and next goal after it. `Train`: the first mission, where a hand shows the moves and buttons arrive one by one (`SAVE.trained`). Also the small drawings `IC` |
| 48_howto.js, 49_story.js | help and versions; the story (in pieces between the first missions, `SAVE.tale`) |
| 50_app.js | screens, mission flow, cameras, input, loop |

`data/` holds baked models and maps, made by `tools/art/` (credits in `data/CREDITS.md`). `BRIEF.md` is the brief of the realism team, with the drawing contract and the budgets.

`WORLDS` are places to land. `GALS` are galaxies. `ALL` is both. `G.inGal` is true while flying in a galaxy.
`window.rego` exposes the game to tests. `regoStop` stops the loop, `regoSkip=N` draws one frame in N.

`tools/site.sh` adds `site/` (icon, install, offline copy) and makes `_site/`. A push to `main` puts that on GitHub Pages, so `main` must always work.

Phones: `Q` in `21_sky.js` picks the quality by itself (saved in `SAVE.qa`, and `SAVE.qf` for launches and rides home). When the graphics are lost, the game pauses and builds its pictures again (`webglcontextrestored` in `20_land.js`): anything else drawn into a target once must be made again there.

The hangar (`43_hangar.js`) has its own scene, `G.mode='hangar'`. `RIGS` (`32_rover.js`) are the rovers, `G.pilot`/`SAVE.pilot` is the rover's number (old saves). `CREW` and `Team` (`33_crew.js`) are the people: `Team.duo` = [driver, navigator], saved in `SAVE.duo`. `Team.voice()` picks who talks on the radio. `G.test` is the test drive. `Crew.stand` bends the seated suit upright. One rover can be baked again with `tools/art/patch.py`.

People: portraits are `FACES[id]`, faces inside helmets are `HEADS[id]` (`tools/art/people`: `faces.py`, then `finish.py`; `faces.py --visor`, then `heads.py`). `Crew` in `22_people.js` puts them in the suit and moves the body.

Screens: a tap builds the screen again, and `show(id, view)` puts the scroll position and the keyboard focus back. Always end with `show`, and give `view` when two pages share one screen. `tools/scroll_test.cjs` checks it.

A new sample needs two pictures in `Pic.MAP`, and a list in `GAS` or `EL` when its test uses one. `tools/films_sheet.cjs` makes contact sheets, `tools/lab_test.cjs` plays every tool, test and film. Films are split into sentences, so keep `find`, `why` and the idea in short sentences.

Points go through `addSci` (`34_field.js`), which also fills the end report. `Course` pays for holding the course, `RINGS` is the landing target. `Streak` multiplies stones, dodged rocks and events (`Streak.pay`), and `GOLD`/`limits` set the medals of each world. After changing points, compare with `tools/bot.cjs` and `STONES=1 tools/bot.cjs`: the flight computer alone should not reach gold. New cards (`Learn.note`) wait in `SAVE.cards` until they are read.

## Before you finish
- After changes to controls, messages or the order of a mission, run `node tools/guide_test.cjs`: a player who knows nothing follows only the hand, from Start career to the lab.
- After changes to any screen, card or style, run `node tools/cover_test.cjs` (no button hidden under something else, in three sizes, and light collected in a galaxy by finger). The bot presses buttons through code, so it cannot see a covered one.
- After changes to driving, also run `node tools/reverse_test.cjs` (backing up, and getting away from a rock) and `node tools/drive_test.cjs` (lakes, blocks, storms, leftovers). After changes to the climb, run `node tools/launch_test.cjs` (letting go, steering wrong, short taps). After changes to any flight, run `node tools/flight_test.cjs` (a badly flown lift-off, landing, galaxy and ride home). After changes to touch, keys or the back button, run `node tools/input_test.cjs`. After changes to screens or saving, run `node tools/screens_test.cjs`. After changes to anything that can crash, run `node tools/crash_test.cjs`.
Run `tools/build.sh`, `node tools/physics_test.cjs`, `node tools/entry_test.cjs`, `python3 tools/shader_test.py` (after any shader change), `tools/bot.cjs`, `tools/lab_test.cjs`, both `tools/taps.cjs` runs, and look at pictures of what you changed.
