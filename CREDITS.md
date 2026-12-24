# Credits

## Aircraft shapes and type mapping: tar1090

`web/js/vendor/tar1090-markers.js` contains the top-down aircraft shapes, the ICAO type -> shape tables and the
`getBaseMarker` fallback logic from **tar1090** (`html/markers.js`), by Matthias Wirth (wiedehopf) and contributors,
<https://github.com/wiedehopf/tar1090>. tar1090 is licensed under the **GNU General Public License v2 or later**
(`LICENSES/tar1090-GPL-2.0.txt`). It is itself based on **dump1090** by FlightAware (<https://github.com/flightaware/dump1090>),
also GPL v2 or later. Fetched 2026-12-22.

Credits written in the source of individual shapes (every such comment in `markers.js`):

- A320 and Boeing 737 family shapes: refined SVGs provided by **pimlie**.
- E390 (Embraer E190-E2 family) shape: thanks to **pimlie**.
- C-130 shape: from the FlightAware discussion "some custom svg plane icons"
  (<https://discussions.flightaware.com/ads-b-flight-tracking-f21/some-custom-svg-plane-icons-t37783.html>) by **Peter Lowden**,
  licensed under **CC BY 4.0** (<https://creativecommons.org/licenses/by/4.0/>).
- F-16 shape: thanks to **alkissack** (<https://github.com/alkissack/Dump1090-OpenLayers3-html>).
- A400M shape: courtesy of **bukadako** (<https://discussions.flightaware.com/t/some-custom-svg-plane-icons/18914/195>).
- Comments naming the aircraft a shape depicts (no separate author named): MD-11 (MD series), F/A-18, V-22 Osprey, A-4 Skyhawk,
  Panavia Tornado, UAV default (MQ-9, MQ-4), Hawker Hunter, Avro Lancaster, A300-600ST Beluga, C-17, C-5, Super Guppy, WB-57,
  Verhees Delta, generic gyrocopter, generic helicopter ("liberally modeled after EC145"), C-2 Greyhound, EMB-326 / MB-339,
  Mirage F1, Puma family, EC665 Tiger, Mi-24, SA365 Dauphin, SA340 Gazelle family, F-15, and the glider shapes
  (generic, Stemme, Schempp-Hirth, Schleicher, DG, Jonker, PIK, LAK).

The other shapes in that file carry no credit comment of their own; they are covered by the tar1090 license.

## Aircraft type data

`flightboard/data/icao_types.json` (ICAO type code -> name, description such as `L2J`, wake turbulence category) comes from
**tar1090-db** (`db/icao_aircraft_types2.js`, <https://github.com/wiedehopf/tar1090-db>), which in turn derives from the
**Mictronics** aircraft database and ICAO Doc 8643. That repository states **no license**; the content is factual ICAO type data.
Fetched 2026-12-22.

## Cube trainer: Cube Lab

`web/cube-lab/` (`cube.js`, `training.js`, `f2l-patterns.js`, `last-layer.js`, `beginner.js`, `permutation.js`, `move-map.js`) is the
cube model, 3D canvas renderer, case/pattern data, flat move map and algorithm chunker from **Cube Lab**, a standalone cube-trainer
web app supplied by the project owner. The modules are copied unchanged; the file `web/cube-lab/lab.js` and `web/css/cube-lab.css`
are the flightboard integration. Its tests are in `tests/cube-lab/` (`node --test tests/cube-lab/*.test.mjs`).

Cube Lab's own README lists these references: J Perm's beginner and OLL/PLL guides, CubeSkills' F2L sheet and glossary,
JH Cubing's trigger-based beginner guide, Rubik's official guide, relevant Ruwix steps, and the WCA notation. The algorithms are
functional move sequences; the explanatory and coaching text is original to Cube Lab. F2L numbers follow the CubeSkills sheet's
reading order and are not universal IDs. No license file came with the download, so none is included here.

## Other data

See the README: adsb.fi, adsbdb, wheretheiss.at, ipwho.is, and Natural Earth (public domain) for `web/land.json`.
