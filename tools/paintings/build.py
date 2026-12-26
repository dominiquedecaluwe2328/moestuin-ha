"""Usage: python3 build.py OUTDIR crop [crop ...]  (serve this folder on http://localhost:8777 first)

Turn a 3D render (on white) into a painting: light paper background, soft texture, multiply blend. Saves webp."""
import json, os, subprocess, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import paint2d as real
from PIL import Image, ImageChops
OUT = sys.argv[1]; names = sys.argv[2:]; os.makedirs(OUT, exist_ok=True)
S = 1.5  # 640x360 design units -> 960x540 pixels

def rast(svg_path, png_path):
    subprocess.run(['node', os.path.join(HERE, 'rast.js'), os.path.dirname(svg_path), os.path.basename(svg_path)[:-4]], check=True)

def svg_doc(body, defs=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs>{real.COMMON}{defs}</defs>{body}</svg>'

if not os.path.exists(f'{OUT}/_tex.png'):
    open(f'{OUT}/_tex.svg', 'w').write(svg_doc('<g filter="url(#mottle)"><g filter="url(#tex)"><rect width="640" height="360" fill="#fff"/></g></g>'))
    rast(f'{OUT}/_tex.svg', f'{OUT}/_tex.png')
TEX = Image.open(f'{OUT}/_tex.png').convert('RGB')

for n in names:
    if n in ("tomato", "carrot"):
        open(f'{OUT}/{n}.svg', 'w').write(real.scene_svg(n))
        rast(f'{OUT}/{n}.svg', f'{OUT}/{n}.png')
    else:
        tray = n.startswith("mg_")  # microgreens: all drawn by microgreens.html
        subprocess.run(['node', os.path.join(HERE, 'render_microgreens.js' if tray else 'render.js'), n.removeprefix("mg_")],
                       check=True, capture_output=True)
        meta = {"fill": [.86, .84], "bottom": 328, "crumbs": False} if tray else json.load(open(os.path.join(HERE, f'{n}.json'))) if os.path.exists(os.path.join(HERE, f'{n}.json')) else {}
        R = Image.open(os.path.join(HERE, 'out', f'{n}.png')).convert('RGB')
        mask = ImageChops.difference(R, Image.new('RGB', R.size, 'white')).convert('L').point(lambda v: 255 if v > 60 else 0)
        bx = mask.getbbox()
        fill = meta.get("fill", [.74, .8])
        k = min(640 * fill[0] / (bx[2] - bx[0]), 360 * fill[1] / (bx[3] - bx[1]))
        x = 320 - (bx[0] + bx[2]) / 2 * k; y = meta.get("bottom", 305) - bx[3] * k
        scx = x + (bx[0] + bx[2]) / 2 * k; scy = y + bx[3] * k; srx = (bx[2] - bx[0]) * k * .47
        d = real.Doc(5); real.background(d, meta.get("glow", "#e6ecd2"))
        r = random.Random(3); crumbs = ""
        for _ in range(45):
            crumbs += (f'<ellipse cx="{r.uniform(scx - srx * 1.15, scx + srx * 1.15):.1f}" cy="{r.uniform(scy - 10, scy + 14):.1f}" '
                       f'rx="{(rr := r.uniform(.8, 2.6)):.1f}" ry="{rr * .7:.1f}" fill="{r.choice(["#6d5038", "#87674a", "#5a412c"])}" opacity=".7"/>')
        shadow = f'<ellipse cx="{scx + 8:.0f}" cy="{scy - 6:.0f}" rx="{srx:.0f}" ry="12" fill="#3b2c1c" opacity=".18" filter="url(#blur6)"/>'
        open(f'{OUT}/{n}_bg.svg', 'w').write(svg_doc("".join(d.body) + shadow + (crumbs if meta.get("crumbs", True) else "")))
        rast(f'{OUT}/{n}_bg.svg', f'{OUT}/{n}_bg.png')
        bg = Image.open(f'{OUT}/{n}_bg.png').convert('RGB')
        layer = Image.new('RGB', bg.size, 'white')
        big = R.resize((round(R.width * k * S), round(R.height * k * S)), Image.LANCZOS)
        layer.paste(big, (round(x * S), round(y * S)))
        out = ImageChops.multiply(ImageChops.multiply(bg, layer), Image.blend(TEX, Image.new('RGB', TEX.size, 'white'), .6))
        out.save(f'{OUT}/{n}.png')
    final = Image.open(f'{OUT}/{n}.png').convert('RGB')
    if n.startswith("mg_"):
        final = final.resize((640, 360), Image.LANCZOS)
    final.save(f'{OUT}/{n}.webp', quality=82, method=6)
    print(n, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')
