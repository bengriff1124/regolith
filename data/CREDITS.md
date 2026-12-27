# Assets made by others

Only CC0 or public-domain work, with the source, the licence and the file it is used in.

## `data/data_space.js` (maps of worlds seen from orbit, built by `tools/art/space_maps.py`)
NASA works. NASA says its content is generally not subject to copyright in the United States and asks for a credit ([media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)). NASA does not endorse this game.

| Map | Credit | Where the copy came from |
|---|---|---|
| Earth | Blue Marble: Next Generation, NASA Earth Observatory (Reto Stöckli) | npm package `three-globe`, `earth-blue-marble.jpg`. The sea floor colors were painted over, because nobody sees the sea floor from orbit |
| Moon | CGI Moon Kit, NASA's Scientific Visualization Studio, from Lunar Reconnaissance Orbiter data | GitHub `bhoot1234567890/Moon-Phase-3D`, `lroc_color_poles_2k.webp` (NASA's own file name) |
| Mars, Europa | NASA 3D Resources ("free and without copyright" in its README) | GitHub `nasa/NASA-3D-Resources`. Mars was toned to natural color. Europa's gray map was colored: the dark parts are the rust-colored ones |

The cloud map of Earth is our own work, made from noise and simple winds. It is not a picture of one real day.

## `data/data_sky.js`
| What | Source and licence | Used in |
|---|---|---|
| Coastlines of the Earth in the Moon's sky | Natural Earth 1:50m land, public domain, read from the npm package `world-atlas` 2.0.2 (ISC) | `data/data_sky.js` |

Earth's colors and clouds and all of Jupiter are computed by `tools/art/bake_planets.py`.
- `data_models.js`: rovers, suit, lander, drones, robot and their textures are original work, made by `tools/art/make.py`. No outside files.

## `data/data_faces.js`, `data/data_heads.js` (the people, built by `tools/art/people`)
| What | Source and licence | Used in |
|---|---|---|
| Base mesh, shape targets | MakeHuman, GitHub `makehumancommunity/makehuman`, CC0 1.0 (`LICENSE.ASSETS.md`) | the shape of all eight faces |
| Skin and eye textures | MakeHuman 1.1.1, from the Ubuntu package `makehuman-data`. The files in that older package carry an AGPL notice. The project has since released its textures as CC0 1.0 and says that renderings made with them are free to use (`LICENSE.md`, parts C and D) | seen in the renderings; the texture files are not in this repository |

Hair, beards, glasses, clothes, radio caps, light and rooms are our own work. The people are invented. Nobody real was used as a reference.

## `data/data_lab.js` (grains under the microscope)
Original work: our own shapes, rendered with Blender by `tools/art/grains.py` and packed by `tools/art/lab_pack.py`. No outside files.

## Numbers in `src/26_pic.js`
The yearly warmth of the Earth is NASA's GISTEMP record, a work of the United States government, read from GitHub `datasets/global-temp`.
