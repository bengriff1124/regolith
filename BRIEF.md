# Regolith: realism brief for the review team

Regolith is a phone-first 3D game about a space agency (WebGL2, three.js r160 UMD global `THREE`, plain scripts, no bundler). It plays well. The owner asked for the process that made its sibling Dryline more realistic: a team of five specialists, one area each. **First review your area as a demanding expert would** (art director, or planetary scientist and flight engineer). **Then rebuild it** so that a screenshot could pass for a current-generation game or a real mission photo, and so that things behave as they would there. Replace whole systems where realism takes that. Small color tweaks are not enough.

Read `CLAUDE.md` first. Its rules hold: science first, never invent a planet, a guess is never written as a fact, plain sentence case text for a reader of about 10, no emoji, no real brands or living people, nobody loses, nobody gets hurt, phone and laptop equally.

**The owner's rule: "100% true to science and what we know."** Look at real mission photos in your mind's eye and in the literature: the Moon has black sky, one hard sun, gray soil that brightens opposite the sun, soft rounded hills and no haze. Mars has a butterscotch sky with a bluish glow around a small sun, and dull brown-orange ground, not red. Titan is dim orange with no sun disc. Europa is bright ice with rust-colored lines. Venus is dim orange with flat broken lava plates and a visible haze. Where knowledge ends (ground on planets of other stars), choose what the measurements favor and keep saying so. If beauty and truth disagree, truth wins, and a needed exception goes into "Bent on purpose" in `docs/SCIENCE.md`.

## Who owns what
Each specialist works in an own git worktree `/home/user/w/<name>` on branch `team/<name>`. Edit only your files, so that five branches merge cleanly. Lines are long, so two people editing one line is a conflict. If you truly need a line elsewhere, make the smallest edit and report it.

| Name | Owns |
|---|---|
| light | `18_light.js` (renderer, sun, shadows, `Post`), `21_sky.js` (sky, quality `Q`), `44_view.js` (cameras, draw). HDR pipeline, exposure, bloom, tone, shadows, contact shading, sky and haze per world, hanging planets, camera feel |
| ground | `20_land.js` (height map, ground shader, rocks, lakes), `34_field.js` (samples, landmarks and robots placed on the land), `makeBoulder` and `makeColumn` (move them to your own `src/24_ground.js`). Terrain shapes true to each world, soil, rocks, ice, liquid, dust devils, geysers |
| models | `22_models.js` except the two above: rover, astronaut, lander, drone, robot, dust, wheel tracks; and the settlement buildings if any are drawn. Also the pose of suspension parts through `userData`. New `data/data_models.js`, `tools/art/` |
| space | `23_rocket.js`, `31_space.js`, `38_galaxy.js`, `49_story.js`: launch site, rocket, plumes, capsule and re-entry glow, parachutes, planets from orbit, fold ship, galaxies. New `data/data_space.js` |
| science | `12_worlds.js`, `14_stars.js`, `30_flight.js`, `32_rover.js`, `36_colony.js`, `42_learn.js`, `docs/SCIENCE.md`: physics of flight, landing and driving, every number and fact |

The lead owns everything else (`00_page.html`, `10_core.js`, `40_career.js`, `48_howto.js`, `50_app.js`, `tools/`, `CLAUDE.md`) and merges. Ask for changes there in your report, with the exact lines. Another specialist may change what is behind a function, so keep names, arguments and returned shapes that other files use (`grep` before renaming): `Land.h/nor/shade/make/C/P/lake`, `Ground.move/show`, `Rocks.move/rockGeo/near`, `Sky.set/star/u/M`, `Space.setup/draw/ship/L`, `Post.begin/end/size`, `Q`, `onLand(material)`, `make*()` and their `userData`, `Dust.put/col/step/clear`, `Tracks.put/clear`.

All files become ONE script scope, joined in name order. Wrap private things in an IIFE or give them unusual names. Prefer readable lines under 160 characters when you rewrite something.

## Rendering contract
- Every scene is drawn between `Post.begin()` and `Post.end()`. **light** is turning this into an HDR half-float target with MSAA, bloom and an ACES develop pass. When three.js draws into a target it does no tone mapping or sRGB by itself, so ShaderMaterials must keep `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` at the end: they do the right thing in both cases. Work in linear light. Things that truly glow (plumes, lamps, sun) should output values above 1.
- Anything standing on the land uses `onLand(material)` (baked terrain shadow, and later haze). Units are metres. The rover faces -z at yaw 0. The land repeats every 4096 m, camera far is 14000.
- `Q.tier` is 2 full, 1 medium, 0 light. Every costly effect needs a cheaper form at 1 and 0.

## Budgets (a phone at about 720x1440 pixels, 60 fps)
Tier 2: under 700k triangles including shadow casters, under 200 draw calls, start-up under about 1.5 s of script on a phone. Full-screen work must be modest. No allocation storms per frame. Baked data: `data/data_NAME.js` sets one global (base64 of typed arrays; pictures as WebP or JPEG data URIs) and is put into the page, so at most 1.5 MB per specialist. Images load late: the game must run before they arrive.

## Tools
- `/home/user/t/py/bin/python` has Blender (`import bpy`, 5.3.1), numpy, scipy, pillow. Model offline, bake normals and ambient occlusion, export compact arrays. Keep the script in `tools/art/`.
- `/home/user/t/pm/package` is `@pmndrs/assets` (CC0): HDRIs, tiling normal maps. Other assets only if CC0 or public domain and you read the licence; list them in `data/CREDITS.md`. Only package registries and GitHub are reachable. A refused site is a setting, not something to get around; name the host in your report if it matters.
- Web search: `ToolSearch` with `select:WebSearch`. Send no personal details of the owner or the project.
- `tools/build.sh`, then pictures: `tools/turn.sh node tools/shot.cjs OUT 900x560 name="js" ...`, then Read the PNG. `d` is `window.rego`; `run(seconds)` steps the game. Scenes:
  `drv`: `d.MapS.w=d.ALL.findIndex(x=>x.id===ID);d.MapS.site=S;d.goMap();d.launch();d.world(d.W(ID),S,7);d.startLand();d.startDrive();run(1.5);d.snapCam()`
  launch: `d.MapS.w=1;d.MapS.site=0;d.goMap();d.launch();d.inp.go=1;run(20)` (if `inp` is missing on `rego`, ask or look at `tools/bot.cjs`). Landing: as `drv` without `startDrive`, `run(12)`. Garage: `d.goGarage()`. Hide the HUD with `document.getElementById('hud').style.display='none'`.
  Worlds: moon mars titan europa venus prox trap lhs, sites 0 to 2; galaxies and lmc m51 m87.
- **Always put `tools/turn.sh` in front of anything that opens a browser or Blender.** Four CPU cores and no graphics chip are shared by five people. Two to four scenes per run, under two minutes. Never leave processes running. Software-GPU milliseconds say nothing about a phone: reason from passes, texture reads and triangles.
- Your own output goes in `/tmp/claude-0/s/336772078274/scratchpad/<name>/`.
- `tools/turn.sh node tools/bot.cjs mars:0` plays a whole mission. Run it for two or three places before you finish.

## Working
Work in passes: review, biggest win first, look, fix, commit. About 20 to 30 looks is plenty. Judge at real game framing, upright (390x844) and sideways, on all worlds, and be honest. Commit to your branch at every milestone so nothing is lost. Do not push, publish, open pull requests or message anyone but the lead. No console or shader errors at any tier. Phones refuse a program whose vertex and fragment stages declare the same uniform with different precision (samplers included): avoid sharing uniforms between stages or give the precision.

## Report (under 350 words)
The five worst problems you found, with proof; what you changed; what is still weak; cost per tier; edits outside your files; exact lines you want the lead to change; what you could not check.
