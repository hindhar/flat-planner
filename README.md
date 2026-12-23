# Flat planner

A to-scale 3D model of the new flat. You can walk round it and move the furniture.

Live: https://flat-furniture-planner.vercel.app

The original photos and full-quality pictures are in a separate private repo.

## Run it on your computer

    cd site
    python3 -m http.server 8000

Then open http://localhost:8000. There is nothing to install or build. It needs internet, because three.js loads from a CDN.

## What's where (all in `site/`)

| File | What it does |
|---|---|
| `index.html` | The page and its styling |
| `planner.js` | Walking round, moving furniture, saving layouts |
| `building.js` | Walls, windows, doors and fixed fittings |
| `models.js` | The furniture |
| `layouts.js` | The starting layouts |
| `light.js`, `light-a.bin` | Daylight and lamps |
| `textures.js`, `tex.js`, `tex/` | Materials |
| `real.js`, `stills.js`, `pano/` | The photo-style 360 view of each room |

Sizes come from the estate agent's floor plan and photos, so treat them as good to about 15 cm until someone measures. Ceiling and window sill heights are guesses.

## Changing it

Anything pushed to `main` goes live by itself, usually within a minute.

Try changes on your own computer first (see above).

Before publishing, Vercel runs `check.mjs`. It stops if the code has a typo, a room picture is missing, or a name, address, email or phone number has slipped in. If it stops, the old version stays live. To try it yourself: `node check.mjs`.

This repo is public. Don't add photos of the flat, addresses or names here: they go in the private photos repo.

- Moving furniture in the starting layouts makes the 360 pictures for that room out of date.
- After changing `textures.js`, rebuild `tex/` with `site/bake.html`.
