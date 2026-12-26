"""Turn the microgreens drawings into webp pictures (640x360) for the app.

Needs Node.js with Playwright and Pillow:  python3 tools/make_pictures.py
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

import make_microgreens

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "custom_components" / "moestuin" / "frontend" / "microgreens"
DATA = ROOT / "custom_components" / "moestuin" / "data" / "microgreens.json"


def main(names: list[str]) -> None:
    ids = names or [m["id"] for m in json.loads(DATA.read_text())["microgreens"]]
    with tempfile.TemporaryDirectory() as tmp:
        for n in ids:
            (Path(tmp) / f"{n}.svg").write_text(make_microgreens.svg(n))
        subprocess.run(["node", str(Path(__file__).with_name("rasterize.js")), tmp, "640", "360", *ids], check=True)
        for n in ids:
            Image.open(Path(tmp) / f"{n}.png").convert("RGB").save(OUT / f"{n}.webp", quality=82, method=6)
    print(len(ids), "pictures written to", OUT)


if __name__ == "__main__":
    main(sys.argv[1:])
