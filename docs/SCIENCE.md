# The science, its sources, and what is bent on purpose

Checked in December 2026. "General knowledge" marks what was not looked up again in this round.

## Planets of other stars
| Planet | Used in the game | Source |
|---|---|---|
| Proxima b | 11.18 days; at least about 1.1 Earth masses (published values run from about 1.06 to 1.29); about -39°C (234 K) without air. Size and air unknown. The gravity of 10 m/s² assumes a rocky world like Earth | [ESPRESSO 2020](https://arxiv.org/abs/2005.12114), [overview](https://en.wikipedia.org/wiki/Proxima_Centauri_b) |
| Its flare in 2019 | more than 14,000 times brighter in far ultraviolet, 7 seconds | [paper](https://arxiv.org/abs/2104.09519), [NRAO](https://public.nrao.edu/news/record-breaking-stellar-flare-from-nearby-star-recorded-in-multiple-wavelengths-for-the-first-time/) |
| TRAPPIST-1 e | 0.70 Earth masses, 0.92 Earth radii, 8.01 m/s² | [TEPCat](https://www.astro.keele.ac.uk/jkt/tepcat/planets/TRAPPIST-1e.html) |
| Its air | open question: Webb fits bare rock or a nitrogen-rich air; thick carbon dioxide air is disfavored | [NASA](https://science.nasa.gov/missions/webb/nasa-webb-looks-at-earth-sized-habitable-zone-exoplanet-trappist-1-e), [paper](https://arxiv.org/abs/2509.05407), [MIT](https://eaps.mit.edu/?p=15250) |
| Kua'kua (LHS 3844 b) | 1.29 Earth radii, 2.37 Earth masses, 11 hour year, day side about 1,000 to 1,040 K | [overview](https://en.wikipedia.org/wiki/LHS_3844_b), [mass 2026](https://arxiv.org/abs/2603.28238) |
| Its ground | dark, low-silica rock such as basalt; not like granite; no air, no volcanic gas | [Webb 2026](https://arxiv.org/abs/2605.00100), [Max Planck](https://www.mpg.de/26189037/a-barren-rocky-exoplanet-with-no-protection-from-cosmic-radiation) |

Star sizes in the sky follow from star radius and orbit: Kua'kua's star is about 16° wide, Proxima 1.7°, TRAPPIST-1 2.2°. The orbit sizes and Proxima's radius are general knowledge.

## Galaxies
| Topic | Source |
|---|---|
| Andromeda, 2.5 million light-years; 50% chance of merging in 10 billion years | [ESA 2025](https://www.esa.int/Science_Exploration/Space_Science/Hubble_and_Gaia_revisit_fate_of_our_galaxy) |
| The star V1, 31.4 days | [NASA](https://science.nasa.gov/missions/hubble/hubble-views-the-star-that-changed-the-universe/) |
| Its black hole, estimates from 0.6 to 2.3 times 100 million Suns | [Hubble study](https://arxiv.org/abs/astro-ph/0509839) |
| Ice with ethanol and acetic acid in the Large Magellanic Cloud | [paper 2025](https://arxiv.org/abs/2510.17138) |
| R136a1, about 200 Suns | [NSF](https://www.nsf.gov/news/sharpest-image-date-universes-most-massive-known-star) |
| Supernova 1987A, neutrinos and neutron star | [NASA](https://science.nasa.gov/missions/webb/webb-finds-evidence-for-neutron-star-at-heart-of-young-supernova-remnant/) |
| M51-ULS-1b is only a candidate | [NASA](https://www.nasa.gov/image-article/chandra-sees-evidence-possible-planet-another-galaxy/), [paper](https://arxiv.org/abs/2009.08987) |
| The Whirlpool's arms and neighbor | [ESA](https://www.esa.int/ESA_Multimedia/Images/2023/08/Webb_captures_a_cosmic_Whirlpool) |
| M87: 6.5 billion Suns, ring picture | [Event Horizon Telescope](https://ui.adsabs.harvard.edu/abs/2019ApJ...875L...6E) |
| M87: 5,000 light-year jet, 15,000 clusters | [NASA](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-87) |

## Fusion and the fold drive
- True: in December 2022 a fusion experiment gave 3.15 MJ from 2.05 MJ of laser light ([AIP](https://www.aip.org/fyi/2022/national-ignition-facility-achieves-long-sought-fusion-goal)). The whole building used far more, so it was not a power plant.
- True: a "warp bubble" was published in 1994 as a solution of Einstein's equations. It needs negative energy, and nobody knows how to make that ([overview](https://en.wikipedia.org/wiki/Alcubierre_drive)).
- Story: fusion cities in 2061 and the fold drive in 2088.

## Solar system
Gravity, pressure, temperature, radius and orbits are standard values (general knowledge). Looked up: MOXIE's 122 g of oxygen, Bennu's amino acids, the "potential biosignature" in Jezero (2025), Europa's plumes still unconfirmed, Venus and phosphine still disputed.

"Ideas for Earth" are short summaries of real technology or research. Most are general knowledge and worth a second look before use in a classroom.

## Bent on purpose
- The ground on planets of other stars is made up. No picture of it exists.
- Sunlight on those planets is drawn whiter and shadows softer than they would be, so that players can see.
- On TRAPPIST-1 e the game tries nitrogen air and a sea. On Proxima b it tries bare rock.
- In galaxies, the ship and the places to visit are drawn far too large. The three places are at chosen spots; only the galaxy's shape, the ring of Andromeda and the center are placed from measurements.
- The rover drives about three times faster than real ones. Landmarks stand close together.
- Titan's orbit is 400 km. A real craft would stay above about 1,000 km because of the thick air.
- Settlements get five years older with every mission. Real gardens on other worlds would take far longer.

## Light, sky and air
Checked against general knowledge of mission photos and measurements; the numbers sit in `LOOK` in `src/21_sky.js`.

- **Worlds without air:** black sky, one hard sun, and shadows lit only by the ground around them, a few percent as bright as sunlit ground. No stars in the daytime sky: a camera set for sunlit ground cannot see them, as in the Apollo photos.
- **Shadow edges** follow the width of the sun or star on the sky: 0.53° on the Moon, 0.36° on Mars, 0.1° at Europa, 1.7° at Proxima b, 2.2° at TRAPPIST-1 e.
- **Mars:** dust makes the sky butterscotch. The same dust scatters blue light forward, so the sky close to the sun looks bluish. The haze matches a dusty day.
- **Titan:** light comes from the whole orange sky, more from above than from the horizon. No sun disc. Haze and gas hide far hills slowly.
- **Venus:** so much carbon dioxide that the gas alone scatters blue light away within a few hundred metres and red light within one or two kilometres.
- **Earth from the Moon** is drawn at its true width of 1.9°, **Jupiter from Europa** at 12°, each with the phase that the sun gives it. Coastlines and Jupiter's belts are at their real latitudes; clouds are made up.

Bent on purpose:
- Every world is exposed like a photo, so dim Titan and bright Europa both look well lit. The camera opens up in the shade.
- On Titan and Venus the sky is drawn about half as bright, compared to the ground, as it should be.
- Kua'kua's star is 16° wide. Its shadows are drawn a little sharper than such a star would give.
- In flight, stars show next to a sunlit planet. A real camera would not catch both.
- The air of TRAPPIST-1 e is a guess, so its sky is one too.
