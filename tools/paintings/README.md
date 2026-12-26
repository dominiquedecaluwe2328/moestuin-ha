# Plant paintings

The pictures in `custom_components/moestuin/frontend/paintings/<crop>.webp` (960x540) are made here, all own work.

- `paint2d.py`: tomato and carrot, drawn as SVG in code; also the light paper background.
- `<crop>.html` + `common.mjs`: the other crops, built as simple 3D models with three.js and rendered on white
  in headless Chromium (`render.js`). `<crop>.json` holds framing options.
- `build.py`: puts each plant on the paper background (multiply blend + soft paper texture) and saves webp.

Run it:

```
cd tools/paintings
npm install three@0.172.0 playwright
python3 -m http.server 8777 &
python3 build.py /tmp/paintings tomato carrot lettuce ...
cp /tmp/paintings/*.webp ../../custom_components/moestuin/frontend/paintings/
```

A new painted crop also needs its id in `CROP_PAINTINGS` in `moestuin-card.js` (a test checks the file exists).

Microgreens (`frontend/microgreens/<id>.webp`, 640x360) are all drawn by `microgreens.html`, one entry per kind in `PLANTS`:

```
python3 build.py /tmp/paintings mg_daikon mg_pea ...
```

Copy `mg_<id>.webp` to `frontend/microgreens/<id>.webp`. A new kind also needs an entry in `data/microgreens.json`.
