# The K-SANA 3D tee

One cloth-simulated crew-neck tee is shared by every product. Each product is a texture
(its original artwork placed on the garment colour) wrapped onto that same model.

`B` below is `/Applications/Blender.app/Contents/MacOS/Blender` (Blender 5.3, run headless).
`PY` is any Python 3 with Pillow and numpy.

## 1. Build the garment (only when the shape should change)

```bash
$B --factory-startup -b -P tools/blender/build_tee.py
```

Flat front and back panels with set-in sleeves are sewn and draped over a hidden torso by
cloth simulation (about 4 minutes), then the collar rib and hems are added. Writes:

- `public/models/tee.glb`: about 0.66 MB, 29k triangles, materials `body` and `collar`, +Y up, front faces +Z
- `public/models/tee.json`: the UV contract (where front and back panels sit in UV, metres per UV unit,
  collar seam and hem positions) used to place prints in centimetres

Options: `--h 0.0085` (mesh density), `--frames 150`, `--resim` (ignore the sim cache),
`--blend out.blend` (save a debug scene).

## 2. Make the product textures

```bash
$PY tools/tee_texture.py --all                      # every product in tools/tee_products.json
$PY tools/tee_texture.py --all --only khoe-khoen    # just one
```

Print size and position come from `tools/tee_products.json` (`width_cm` across the ink,
`top_cm` below the collar seam), matched to the 2025 shoot photographs. The artwork is placed
as-is: cropped to its ink, resized, composited. No colour changes. The script also adds the
twin-needle hem stitching and the black woven KS label on the wearer's right sleeve.

Writes `assets/tee-textures/<slug>.png` (4096 master) and `public/textures/tee/<slug>.webp` (2048, used on the site).

## 3. Render the product stills (and the AO map)

```bash
$B --factory-startup -b -P tools/blender/render_stills.py                       # all, ~10 min on Apple GPU
$B --factory-startup -b -P tools/blender/render_stills.py -- --only khoe-khoen --no-ao
```

Cycles, 1600x2000, front / back / three-quarter, transparent background with the soft wall
shadow kept in the alpha, so the site can set each tee on its own colour. "Standard" colour
handling (not AgX/Filmic) keeps the print in the artwork's real colours and black cotton black.

Writes `assets/renders-raw/<slug>-front|back|angle.png`, plus `assets/tee-textures/ao.png` and
`public/textures/tee/ao.webp` (ambient occlusion in the tee's UV layout, so folds read in the live viewer).
Then finish them for the site and build the AVIFs:

```bash
$PY tools/finish_renders.py     # assets/renders-raw → assets/renders: lightens the wall shadow and fades it
                                # out before the frame edge, so each still sits cleanly on any colour field
npm run images                  # (also runs before every dev/build)
```

## Check the model

```bash
$B --factory-startup -b -P tools/blender/preview_glb.py -- public/models/tee.glb /tmp/tee grid front,back,angle 900
```

`grid` paints a numbered UV test grid (shows mirroring and stretching); pass a texture PNG instead to preview a product.
