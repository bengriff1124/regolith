# Regolith space agency

A 3D browser game for phones and laptops. You fly for Homeward, a space agency: launch, land, drive with each world's own gravity, collect samples or starlight, come home and test them in the lab. Every finding ends in an idea that helps people on Earth.

- **Solar system:** the Moon, Mars, Titan, Europa and Venus.
- **Other stars:** the confirmed planets Proxima b, TRAPPIST-1 e and Kua'kua (LHS 3844 b).
- **Galaxies:** Andromeda, the Large Magellanic Cloud, the Whirlpool and Messier 87. No planet is confirmed there, so you collect light instead of landing.
- **Career:** funding, upgrades, crew, rival agencies, a bio lab, and settlements that grow into societies.

**Play it: https://bengriff1124.github.io/regolith/**

## Build and run

    tools/build.sh            # joins src/ into dist/index.html
    python3 -m http.server -d dist

three.js r160 comes from a CDN. There is nothing to install for the game itself.

`tools/site.sh` makes the public site in `_site/`, with an offline copy. A push to `main` puts it on GitHub Pages.

## Checks (need Playwright)

    node tools/bot.cjs                 # flies a full mission to every site
    node tools/taps.cjs phone          # real taps through a whole mission
    node tools/taps.cjs keys           # the same with mouse and keyboard
    node tools/quality_test.cjs               # how automatic quality reacts on made-up phones
    node tools/lost.cjs                       # does a mission survive when a phone takes the graphics away
    python3 tools/shader_test.py              # phones refuse some shaders that laptops accept
    tools/site.sh && node tools/offline.cjs   # the public page: offline and updates
    node tools/shot.cjs OUT 390x844 map='d.goMap()'   # pictures

The science, its sources and what is bent on purpose: [docs/SCIENCE.md](docs/SCIENCE.md).
