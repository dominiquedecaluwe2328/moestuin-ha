"""Realistic 2D botanical paintings drawn in code (used for tomato and carrot) plus the paper background for all paintings."""
import math, random, sys

W, H = 640, 360
def f(x): return f"{x:.1f}".rstrip("0").rstrip(".")

def mix(a, b, t):
    pa = [int(a[i:i+2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(pa, pb))

def smooth(pts, closed=True):
    """Catmull-Rom spline through points as cubic Beziers."""
    n = len(pts)
    if closed:
        P = [pts[-1]] + pts + [pts[0], pts[1]]
    else:
        P = [pts[0]] + pts + [pts[-1]]
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    rng = n if closed else n - 1
    for i in range(1, rng + 1):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d + ("Z" if closed else "")

def poly(pts):
    return "M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z"

class Doc:
    def __init__(s, seed):
        s.defs = []; s.body = []; s.n = 0; s.r = random.Random(seed)
    def id(s, p="g"):
        s.n += 1; return f"{p}{s.n}"
    def lin(s, stops, x1=0, y1=0, x2=1, y2=0):
        i = s.id()
        s.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' +
                      "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</linearGradient>")
        return f"url(#{i})"
    def rad(s, stops, cx=.5, cy=.5, r=.5, fx=None, fy=None):
        i = s.id()
        fxy = f' fx="{fx}" fy="{fy}"' if fx is not None else ""
        s.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}"{fxy}>' +
                      "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else "") + "/>"
                              for o, c, a in [(st + (None,))[:3] for st in stops]) + "</radialGradient>")
        return f"url(#{i})"
    def add(s, x): s.body.append(x)
    def svg(s):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
                f'<defs>{COMMON}{"".join(s.defs)}</defs>{"".join(s.body)}</svg>')

COMMON = """
<filter color-interpolation-filters="sRGB" id="tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="4" result="n"/>
<feColorMatrix in="n" type="saturate" values="0" result="g"/>
<feComponentTransfer in="g" result="g2"><feFuncR type="linear" slope="0.45" intercept="0.74"/><feFuncG type="linear" slope="0.45" intercept="0.74"/><feFuncB type="linear" slope="0.45" intercept="0.74"/></feComponentTransfer>
<feBlend in="SourceGraphic" in2="g2" mode="multiply" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.2" dy="1.8" stdDeviation="1.2" flood-color="#1d150a" flood-opacity="0.22" result="a"/><feDropShadow in="a" dx="5" dy="9" stdDeviation="7" flood-color="#2b2112" flood-opacity="0.16"/></filter>
<filter color-interpolation-filters="sRGB" id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="9" result="n"/>
<feColorMatrix in="n" type="saturate" values="0" result="g"/>
<feComponentTransfer in="g" result="g2"><feFuncR type="linear" slope="0.5" intercept="0.72"/><feFuncG type="linear" slope="0.5" intercept="0.74"/><feFuncB type="linear" slope="0.5" intercept="0.70"/></feComponentTransfer>
<feBlend in="SourceGraphic" in2="g2" mode="multiply" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter>
<filter color-interpolation-filters="sRGB" id="skin" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="21" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.7  1.2 0 0 0 -0.55"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter color-interpolation-filters="sRGB" id="relief" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="6" result="h"/>
<feDiffuseLighting in="h" surfaceScale="7" diffuseConstant="1.38" lighting-color="#fff" result="L"><feDistantLight azimuth="225" elevation="48"/></feDiffuseLighting>
<feSpecularLighting in="h" surfaceScale="7" specularConstant=".55" specularExponent="22" lighting-color="#fff" result="S"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
<feBlend in="SourceGraphic" in2="L" mode="multiply" result="m"/>
<feComposite in="S" in2="SourceAlpha" operator="in" result="S2"/>
<feComposite in="m" in2="S2" operator="arithmetic" k2="1" k3=".22" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in"/></filter>
<filter color-interpolation-filters="sRGB" id="leafrel" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="h0"/>
<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="3" result="t"/>
<feComposite in="t" in2="h0" operator="arithmetic" k1="0" k2=".35" k3="1" result="h"/>
<feDiffuseLighting in="h" surfaceScale="2.5" diffuseConstant="1.3" lighting-color="#fff" result="L"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
<feSpecularLighting in="h" surfaceScale="2.5" specularConstant=".35" specularExponent="14" lighting-color="#fff" result="S"><feDistantLight azimuth="225" elevation="52"/></feSpecularLighting>
<feBlend in="SourceGraphic" in2="L" mode="multiply" result="m"/>
<feComposite in="S" in2="SourceAlpha" operator="in" result="S2"/>
<feComposite in="m" in2="S2" operator="arithmetic" k2="1" k3=".12" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in"/></filter>
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7"/>
<feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.43  0 0 0 0 0.3  0 0 0 0.10 0"/></filter>
"""

def background(d, glow="#dfe8c8"):
    d.add(f'<rect width="{W}" height="{H}" fill="#f6f0e2"/>')
    d.add(f'<ellipse cx="{W/2}" cy="{H*0.45}" rx="{W*0.42}" ry="{H*0.48}" fill="{glow}" opacity="0.55" filter="url(#blur6)"/>')
    d.add(f'<rect width="{W}" height="{H}" filter="url(#paper)"/>')

# ---------- leaves ----------
def leaf_shape(L, Wd, teeth=0, depth=0.07, curve=0.0, a=0.55, b=0.9, n=None, wav=0.0, ph=0.0):
    n = n or max(40, teeth * 6)
    prof = [(t ** a) * ((1 - t) ** b) for t in [i / 400 for i in range(401)]]
    mx = max(prof)
    up, lo, mid = [], [], []
    for i in range(n + 1):
        t = i / n
        w = Wd * (t ** a) * ((1 - t) ** b) / mx
        if teeth:
            fr = (t * teeth) % 1
            k = int(t * teeth)
            dep = depth * (0.6 + 0.8 * ((k * 7919 + teeth * 31 + int(L)) % 13) / 13)
            w *= 1 - dep * fr ** 1.6
        if wav:
            w *= 1 + wav * math.sin(t * 25 + ph)
        y = curve * L * t * t
        up.append((t * L, y - w)); lo.append((t * L, y + w)); mid.append((t * L, y))
    return up, lo, mid

def leaf(d, x, y, ang, L, Wd, col, teeth=7, depth=0.08, curve=0.08, veins=6, a=0.55, b=0.9, flip=False, light=None, shadow=True):
    if flip: curve = -curve
    up, lo, mid = leaf_shape(L, Wd, teeth, depth, curve, a, b)
    light = light or mix(col, "#f4f7d0", 0.35)
    dark = mix(col, "#14240a", 0.35)
    g1 = d.lin([(0, mix(col, dark, .25)), (.45, mix(light, col, .45)), (1, mix(light, col, .2))], 0, 0, 1, 0)
    g2 = d.lin([(0, dark), (0.6, mix(col, dark, .12)), (1, mix(col, dark, .3))], 0, 0, 1, 0)
    s = f'<g transform="translate({f(x)} {f(y)}) rotate({f(ang)})"' + (' filter="url(#sh)"' if shadow else "") + ">"
    s += f'<path d="{poly(up + mid[::-1])}" fill="{g1}"/>'
    s += f'<path d="{poly(mid + lo[::-1])}" fill="{g2}"/>'
    vc = mix(light, "#ffffff", .3)
    s += f'<path d="{smooth(mid[:int(len(mid)*.93)], False)}" fill="none" stroke="{vc}" stroke-width="{f(max(.8, Wd*.09))}" stroke-opacity=".75" stroke-linecap="round"/>'
    for k in range(veins):
        t0 = 0.08 + 0.78 * k / veins
        i0 = int(t0 * (len(mid) - 1)); i1 = min(len(mid) - 1, int((t0 + .16) * (len(mid) - 1)))
        for side in (up, lo):
            ex, ey = side[i1]; mxx, myy = mid[i1]
            ex, ey = mxx + (ex - mxx) * .82, myy + (ey - myy) * .82
            cx_, cy_ = mid[i0][0] + (ex - mid[i0][0]) * .35, mid[i0][1] + (ey - mid[i0][1]) * .15
            s += f'<path d="M{f(mid[i0][0])} {f(mid[i0][1])}Q{f(cx_)} {f(cy_)} {f(ex)} {f(ey)}" fill="none" stroke="{vc}" stroke-width="{f(max(.5, Wd*.035))}" stroke-opacity=".5"/>'
    s += f'<path d="{poly(up + lo[::-1])}" fill="none" stroke="{dark}" stroke-width=".6" stroke-opacity=".55"/>'
    return s + "</g>"

def stem(d, pts, w, col, hairs=True):
    dark = mix(col, "#1d2a0e", .35); light = mix(col, "#eef4c8", .45)
    p = smooth(pts, False)
    s = f'<path d="{p}" fill="none" stroke="{dark}" stroke-width="{f(w)}" stroke-linecap="round"/>'
    s += f'<path d="{p}" fill="none" stroke="{col}" stroke-width="{f(w*.7)}" stroke-linecap="round"/>'
    s += f'<path d="{p}" fill="none" stroke="{light}" stroke-width="{f(w*.22)}" stroke-linecap="round" stroke-opacity=".7" transform="translate({f(-w*.18)} {f(-w*.18)})"/>'
    if hairs:
        r = d.r
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            for _ in range(6):
                t = r.random(); x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
                a = r.uniform(0, 2 * math.pi); l = w * r.uniform(.5, .9)
                s += f'<path d="M{f(x+math.cos(a)*w*.45)} {f(y+math.sin(a)*w*.45)}l{f(math.cos(a)*l)} {f(math.sin(a)*l)}" stroke="{light}" stroke-width=".4" stroke-opacity=".7"/>'
    return s

# ---------- tomato ----------
def tomato_fruit(d, cx, cy, r, base):
    rr = d.r
    ph = rr.uniform(0, 6)
    pts = []
    for i in range(48):
        th = 2 * math.pi * i / 48
        rad = r * (1 + 0.02 * math.cos(5 * th + ph) + 0.01 * math.cos(3 * th + ph * 2))
        pts.append((cx + rad * math.cos(th) * 1.06, cy + rad * math.sin(th) * .9))
    light = mix(base, "#fff1d0", .45); dark = mix(base, "#3a0a04", .45)
    g = d.rad([(0, light), (.35, base), (.8, mix(base, dark, .5)), (1, dark)], cx=.4, cy=.38, r=.7, fx=.36, fy=.3)
    cid = d.id("c"); path = smooth(pts)
    d.defs.append(f'<clipPath id="{cid}"><path d="{path}"/></clipPath>')
    s = f'<g filter="url(#sh)"><path d="{path}" fill="{g}" filter="url(#relief)"/></g>'
    s += f'<g clip-path="url(#{cid})">'
    s += f'<ellipse cx="{f(cx+r*.55)}" cy="{f(cy+r*.45)}" rx="{f(r*.9)}" ry="{f(r*.7)}" fill="{dark}" opacity=".35" filter="url(#blur6)"/>'
    s += f'<rect x="{f(cx-r*1.2)}" y="{f(cy-r)}" width="{f(r*2.4)}" height="{f(r*2)}" fill="#fff" filter="url(#skin)" opacity=".12"/>'
    s += f'<path d="{path}" fill="none" stroke="{mix(base,"#ffcf9a",.3)}" stroke-width="2" stroke-opacity=".35" transform="translate(1.5 2)"/>'
    s += '</g>'
    # reflected light at bottom
    s += f'<ellipse cx="{f(cx+r*.15)}" cy="{f(cy+r*.62)}" rx="{f(r*.55)}" ry="{f(r*.15)}" fill="{mix(base,"#ffd9a0",.4)}" opacity=".35" filter="url(#blur2)"/>'
    # creases
    for k in range(5):
        a = -math.pi / 2 + (k - 2) * .55 + rr.uniform(-.1, .1)
        x1, y1 = cx + math.cos(a) * r * .75, cy - r * .55 + math.sin(a + math.pi / 2) * r * .05
        s += f'<path d="M{f(cx)} {f(cy-r*.78)}Q{f(cx+math.cos(a)*r*.4)} {f(cy-r*.7)} {f(x1)} {f(y1)}" fill="none" stroke="{dark}" stroke-width="1" stroke-opacity=".18"/>'
    # highlights
    s += f'<ellipse cx="{f(cx-r*.38)}" cy="{f(cy-r*.36)}" rx="{f(r*.26)}" ry="{f(r*.13)}" transform="rotate(-32 {f(cx-r*.38)} {f(cy-r*.36)})" fill="#fff" opacity=".55" filter="url(#blur2)"/>'
    s += f'<ellipse cx="{f(cx-r*.42)}" cy="{f(cy-r*.4)}" rx="{f(r*.09)}" ry="{f(r*.045)}" transform="rotate(-32 {f(cx-r*.42)} {f(cy-r*.4)})" fill="#fff" opacity=".85"/>'
    # calyx
    top = (cx + r * .02, cy - r * .84)
    for k in range(6):
        a = k * 60 + rr.uniform(-12, 12) - 90 + 30
        s += leaf(d, top[0], top[1], a, r * rr.uniform(.45, .62), r * .08, "#4f7a2a", teeth=0, curve=.25 * (1 if k % 2 else -1), veins=0, a=.4, b=1.1, shadow=False)
    s += f'<circle cx="{f(top[0])}" cy="{f(top[1])}" r="{f(r*.08)}" fill="#42662a"/>'
    return s, top

def compound(d, x, y, ang, L, col, flip=False):
    """Tomato leaf: rachis with paired serrated leaflets and a terminal leaflet."""
    rr = d.r
    s = ""
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    bend = 0.18 * (-1 if flip else 1)
    pts = []
    for i in range(6):
        t = i / 5
        px, py = t * L, bend * L * t * t
        pts.append((x + px * ca - py * sa, y + px * sa + py * ca))
    body = []
    for i, t in enumerate([.3, .5, .7, .86]):
        idx = t * 5; j = min(4, int(idx)); fr = idx - j
        px = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * fr; py = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * fr
        ll = L * (.42 - .06 * i) * rr.uniform(.9, 1.1)
        for side in (-1, 1):
            a = ang + side * rr.uniform(50, 68) + bend * 40 * t
            c_ = mix(col, rr.choice(["#7fa84a", "#2f5a22"]), rr.uniform(0, .25))
            l_ = ll * rr.uniform(.85, 1.1)
            body.append(leaf(d, px, py, a, l_, l_ * rr.uniform(.34, .42), c_, teeth=9, depth=.16, curve=rr.uniform(.08, .2) * side, veins=5, shadow=False))
            if i < 3:
                ra = math.radians(a); bx_, by_ = px + math.cos(ra) * l_ * .12, py + math.sin(ra) * l_ * .12
                body.append(leaf(d, bx_, by_, a - side * rr.uniform(35, 55), l_ * .38, l_ * .13, c_, teeth=5, depth=.15, curve=.1, veins=2, shadow=False))
        # tiny intercalary leaflets
        a = ang + rr.choice([-1, 1]) * 80
        body.append(leaf(d, px - (pts[1][0]-pts[0][0])*.2, py - (pts[1][1]-pts[0][1])*.2, a, ll * .3, ll * .1, col, teeth=0, veins=0, shadow=False))
    tx, ty = pts[-1]
    body.append(leaf(d, tx, ty, ang + bend * 50, L * .45, L * .14, col, teeth=9, depth=.12, curve=.05, veins=6, shadow=False))
    s += f'<g filter="url(#sh)">' + stem(d, pts, 3.2, "#5d8a33", hairs=True) + '<g filter="url(#leafrel)">' + "".join(body) + "</g></g>"
    return s

def yellow_flower(d, x, y, r, ang=0):
    rr = d.r
    s = f'<g transform="translate({f(x)} {f(y)}) rotate({f(ang)})" filter="url(#sh)">'
    for k in range(5):
        a = k * 72 + rr.uniform(-8, 8)
        s += leaf(d, 0, 0, a, r, r * .2, "#f2c41c", teeth=0, curve=.15, veins=0, a=.6, b=.7, shadow=False, light="#fff3a8")
    for k in range(5):
        a = k * 72 + 36
        s += leaf(d, 0, 0, a, r * .55, r * .07, "#5a8a2e", teeth=0, veins=0, shadow=False)
    s += f'<ellipse cx="0" cy="0" rx="{f(r*.22)}" ry="{f(r*.22)}" fill="#e0a812"/></g>'
    return s

def scene_tomato():
    d = Doc(11); background(d, "#e4ead0")
    # leaves at the back
    d.add(compound(d, 110, 120, -160, 120, "#3f6e2a", flip=True))
    d.add(compound(d, 330, 70, -15, 150, "#44732b"))
    d.add(compound(d, 250, 250, 170, 130, "#3d6b28"))
    d.add(compound(d, 400, 190, 25, 120, "#4a772d", flip=True))
    d.add(compound(d, 175, 230, -120, 110, "#4f7f2d"))
    d.add(compound(d, 290, 110, 160, 100, "#5a8636", flip=True))
    # main stem
    main = [(120, 375), (150, 290), (200, 200), (255, 125), (300, 60), (330, -10)]
    d.add('<g filter="url(#sh)">' + stem(d, main, 12, "#5f8c35") + "</g>")
    # truss
    truss = [(228, 160), (300, 140), (360, 150), (420, 175), (470, 205)]
    d.add('<g filter="url(#sh)">' + stem(d, truss, 4.2, "#64903a") + "</g>")
    fruits = [(330, 228, 50, "#d8321c"), (415, 262, 46, "#e04a1e"), (485, 255, 38, "#e88a2a"), (535, 218, 30, "#8fb046")]
    # pedicels first
    peds = [(318, 146), (395, 165), (455, 196), (478, 207)]
    for (fx, fy, r, c), (px, py) in zip(fruits, peds):
        d.add(stem(d, [(px, py), (px + (fx - px) * .4, py + 12), (fx, fy - r * .84)], 2.6, "#64903a", hairs=False))
    for fx, fy, r, c in fruits:
        s, _ = tomato_fruit(d, fx, fy, r, c); d.add(s)
    d.add(yellow_flower(d, 505, 175, 15, 20))
    d.add(yellow_flower(d, 540, 150, 13, -10))
    d.add(stem(d, [(470, 205), (500, 182), (505, 175)], 1.8, "#64903a", hairs=False))
    d.add(stem(d, [(470, 205), (525, 165), (540, 150)], 1.8, "#64903a", hairs=False))
    return d

# ---------- carrot ----------
def carrot_root(d, x, y, ang, L, Wd, col="#ec7f22"):
    rr = d.r
    up, lo = [], []
    n = 40
    for i in range(n + 1):
        t = i / n
        w = Wd * (min(1, (t / .06)) ** .5) * (1 - t) ** 1.25 * (1 + .03 * math.sin(t * 40))
        yy = .05 * L * math.sin(t * 2.4)
        up.append((t * L, yy - w)); lo.append((t * L, yy + w))
    g = d.lin([(0, mix(col, "#4a1a02", .35)), (.22, mix(col, "#ffe0a8", .35)), (.45, col), (.85, mix(col, "#5a2304", .3)), (1, mix(col, "#3a1402", .45))], 0, 0, 0, 1)
    s = f'<g transform="translate({f(x)} {f(y)}) rotate({f(ang)})" filter="url(#sh)">'
    s += f'<path d="{smooth(up + lo[::-1])}" fill="{g}" filter="url(#relief)"/>'
    # rings
    for _ in range(int(L / 7)):
        t = rr.uniform(.06, .93)
        i = int(t * n); w = (lo[i][1] - up[i][1]) / 2; yc = (lo[i][1] + up[i][1]) / 2
        a0 = rr.uniform(-.9, .1); a1 = a0 + rr.uniform(.4, 1.1)
        s += f'<path d="M{f(t*L - 1.5)} {f(yc + a0*w)}Q{f(t*L+1.2)} {f(yc + (a0+a1)/2*w)} {f(t*L-1.5)} {f(yc + min(.95,a1)*w)}" fill="none" stroke="#8a3a08" stroke-width=".9" stroke-opacity=".45"/>'
    # root hairs
    for _ in range(9):
        t = rr.uniform(.2, .95); i = int(t * n); side = rr.choice([up, lo])
        px, py = side[i]; dy = -1 if side is up else 1
        s += f'<path d="M{f(px)} {f(py)}q{f(rr.uniform(2,5))} {f(dy*2)} {f(rr.uniform(4,9))} {f(dy*rr.uniform(3,6))}" fill="none" stroke="#c9732e" stroke-width=".6" stroke-opacity=".8"/>'
    # green shoulder
    s += f'<ellipse cx="2" cy="{f(up[2][1]*0 )}" rx="5" ry="{f(Wd*.85)}" fill="#7a8a2c" opacity=".55" filter="url(#blur2)"/>'
    s += f'<ellipse cx="{f(L*.3)}" cy="{f(-Wd*.45)}" rx="{f(L*.2)}" ry="{f(Wd*.08)}" fill="#fff4dc" opacity=".45" filter="url(#blur2)"/>'
    return s + "</g>"

def frond(d, x, y, ang, L, col):
    rr = d.r
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    bend = rr.uniform(-.15, .15)
    pts = [(x + (t * L) * ca - (bend * L * t * t) * sa, y + (t * L) * sa + (bend * L * t * t) * ca) for t in [i / 5 for i in range(6)]]
    s = stem(d, pts, 2.2, "#5f8a32", hairs=False)
    for k in range(9):
        t = .25 + .72 * k / 9
        idx = t * 5; j = min(4, int(idx)); fr = idx - j
        px = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * fr; py = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * fr
        size = L * .2 * (1.1 - t * .7)
        for side in (-1, 1):
            base_a = ang + side * rr.uniform(40, 60)
            for m in range(3):
                a = base_a + (m - 1) * 25
                ll = size * (1 if m == 1 else .7); ww = size * .1
                c2 = col if (k + m) % 2 else mix(col, "#d8e8a0", .25)
                s += f'<path transform="translate({f(px)} {f(py)}) rotate({f(a)})" d="M0 0Q{f(ll*.4)} {f(-ww)} {f(ll)} 0Q{f(ll*.4)} {f(ww)} 0 0Z" fill="{c2}"/>'

    s += leaf(d, pts[-1][0], pts[-1][1], ang, L * .12, L * .015, col, teeth=0, veins=0, shadow=False)
    return s

def scene_carrot():
    d = Doc(23); background(d, "#efe2c8")
    # soil crumbs
    rr = d.r
    d.add(f'<ellipse cx="330" cy="300" rx="260" ry="40" fill="#8a6a48" opacity=".18" filter="url(#blur6)"/>')
    tops = [(250, 190, -10, 250, 34, "#ee8226"), (275, 225, 5, 235, 31, "#e77420"), (240, 160, -24, 215, 28, "#f08a2c")]
    # foliage behind
    for (x, y, a, L, w, c) in tops:
        for k in range(5):
            d.add('<g filter="url(#sh)">' + frond(d, x, y, 180 + a + rr.uniform(-40, 40) + (k - 2) * 14, rr.uniform(110, 160), "#4f8a2e") + "</g>")
    for (x, y, a, L, w, c) in tops:
        d.add(carrot_root(d, x, y, a, L, w, c))
    for _ in range(40):
        x = rr.uniform(150, 560); y = rr.uniform(250, 320); r_ = rr.uniform(1, 3.5)
        d.add(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r_)}" ry="{f(r_*.7)}" fill="{rr.choice(["#6d5038","#87674a","#5a412c"])}" opacity=".8"/>')
    return d

# ---------- lettuce ----------
def lettuce_leaf(d, cx, cy, ang, L, Wd, col, pale, ruffle=.06):
    rr = d.r
    ph = rr.uniform(0, 6)
    pts = []
    n = 70
    up, lo = [], []
    for i in range(n + 1):
        t = i / n
        w = Wd * math.sin(math.pi * min(1, t ** .75)) ** .7
        w *= 1 + ruffle * math.sin(t * 46 + ph) + ruffle * .6 * math.sin(t * 91 + ph * 2)
        up.append((t * L, -w)); lo.append((t * L, w))
    # rounded tip
    tip = []
    for k in range(1, 14):
        a = -math.pi / 2 + math.pi * k / 14
        rr_ = Wd * .55 * (1 + ruffle * 1.3 * math.sin(k * 3 + ph))
        tip.append((L * .92 + math.cos(a) * rr_ * .9, math.sin(a) * rr_ * 1.6))
    outline = up[:-6] + tip + lo[:-6][::-1]
    g = d.lin([(0, pale), (.35, mix(pale, col, .55)), (.85, col), (1, mix(col, "#2b4512", .3))], 0, 0, 1, 0)
    s = f'<g transform="translate({f(cx)} {f(cy)}) rotate({f(ang)})" filter="url(#sh)">'
    cid = d.id("c")
    d.defs.append(f'<clipPath id="{cid}"><path d="{smooth(outline)}"/></clipPath>')
    s += f'<path d="{smooth(outline)}" fill="{g}"/><g clip-path="url(#{cid})">'
    # ruffle shading at the edge
    s += f'<path d="{smooth(outline)}" fill="none" stroke="{mix(col,"#1e3a0c",.35)}" stroke-width="2.2" stroke-opacity=".35"/>'
    # midrib and veins
    s += f'<path d="M0 0L{f(L*.85)} 0" stroke="#eef3d0" stroke-width="{f(Wd*.12)}" stroke-linecap="round" stroke-opacity=".55"/>'
    s += f'<path d="M0 0L{f(L*.8)} 0" stroke="#ffffff" stroke-width="{f(Wd*.05)}" stroke-opacity=".5"/>'
    for k in range(7):
        t = .12 + .7 * k / 7
        for sd in (-1, 1):
            ex = t * L + L * .22; ey = sd * Wd * .8
            s += f'<path d="M{f(t*L)} 0Q{f(t*L+L*.06)} {f(sd*Wd*.35)} {f(ex)} {f(ey)}" fill="none" stroke="#f0f5d4" stroke-width="{f(Wd*.035)}" stroke-opacity=".35"/>'
    return s + "</g></g>"

def scene_lettuce():
    d = Doc(5); background(d, "#e6ecd2")
    rr = d.r
    cx, cy, sq = 320, 225, .6
    d.add(f'<ellipse cx="{cx}" cy="{cy+62}" rx="235" ry="34" fill="#5e4430" opacity=".5" filter="url(#blur6)"/>')
    for _ in range(70):
        x = rr.uniform(110, 530); y = rr.uniform(285, 335); r_ = rr.uniform(1, 3.2)
        d.add(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r_)}" ry="{f(r_*.7)}" fill="{rr.choice(["#6d5038","#87674a","#4a3524"])}" opacity=".85"/>')

    def ring_grad(R, inner, outer, lift):
        i = d.id()
        d.defs.append(f'<radialGradient id="{i}" gradientUnits="userSpaceOnUse" cx="{cx}" cy="{cy-lift}" r="{R}" gradientTransform="translate(0 {f((cy-lift)*(1-sq))}) scale(1 {sq})">'
                      f'<stop offset="0" stop-color="{inner}"/><stop offset=".45" stop-color="{mix(inner, outer, .5)}"/>'
                      f'<stop offset=".85" stop-color="{outer}"/><stop offset="1" stop-color="{mix(outer, "#1f3a0c", .35)}"/></radialGradient>')
        return f"url(#{i})"

    leaves = []
    rings = [(200, 11, "#cfe0a0", "#4a8429", 0, 0), (155, 9, "#dcebb0", "#629a35", 22, .5), (112, 8, "#e6f0bc", "#7fb045", 46, .25), (80, 6, "#eef4c6", "#9cc35a", 66, .1)]
    for R, n, inner, outer, lift, off in rings:
        g = ring_grad(R * 1.02, inner, outer, lift)
        for k in range(n):
            a = 2 * math.pi * (k + off + rr.uniform(-.15, .15)) / n
            leaves.append((math.sin(a), R, a, g, lift, outer))
    leaves.sort(key=lambda t: (t[0] * t[1]))
    for _, R, a, g, lift, outer in leaves:
        ox, oy = cx, cy - lift
        bx, by = math.cos(a), math.sin(a)
        mxc, myc = ox + bx * R * .55, oy + by * R * .55 * sq
        ph = rr.uniform(0, 6)
        pts = []
        for i in range(90):
            th = 2 * math.pi * i / 90
            ex = math.cos(th) * R * .5; ey = math.sin(th) * R * .42
            rf = 1 + .035 * math.sin(th * 17 + ph) + .02 * math.sin(th * 41 + ph * 3)
            px = bx * ex - by * ey; py = by * ex + bx * ey
            pts.append((mxc + px * rf, myc + py * rf * sq - (abs(math.cos(th)) * 0)))
        path = smooth(pts)
        cid = d.id("c")
        d.defs.append(f'<clipPath id="{cid}"><path d="{path}"/></clipPath>')
        s = f'<g filter="url(#sh)"><g filter="url(#leafrel)"><path d="{path}" fill="{g}"/><g clip-path="url(#{cid})">'
        s += f'<path d="{path}" fill="none" stroke="{mix(outer,"#16300a",.4)}" stroke-width="6" stroke-opacity=".25"/>'
        s += f'<path d="{path}" fill="none" stroke="#f2f7d8" stroke-width="1.4" stroke-opacity=".35" transform="translate(-1.5 -1.5)"/>'
        tipx, tipy = ox + bx * R * 1.0, oy + by * R * 1.0 * sq
        mx_, my_ = ox + bx * R * .5 + by * rr.uniform(-6, 6), oy + by * R * .5 * sq - bx * rr.uniform(-4, 4)
        s += f'<path d="M{f(ox)} {f(oy)}Q{f(mx_)} {f(my_)} {f(ox+(tipx-ox)*.85)} {f(oy+(tipy-oy)*.85)}" fill="none" stroke="#eef5d2" stroke-width="{f(R*.024)}" stroke-opacity=".4" stroke-linecap="round"/>'
        for k in range(4):
            t = .3 + .16 * k + rr.uniform(-.04, .04)
            sx, sy = ox + bx * R * t, oy + by * R * t * sq
            for sd in (-1, 1):
                va = a + sd * rr.uniform(.6, 1.0)
                L2 = R * rr.uniform(.3, .45)
                ex, ey = sx + math.cos(va) * L2, sy + math.sin(va) * L2 * sq
                cxv, cyv = sx + math.cos(a + sd * .25) * L2 * .55, sy + math.sin(a + sd * .25) * L2 * .55 * sq
                s += f'<path d="M{f(sx)} {f(sy)}Q{f(cxv)} {f(cyv)} {f(ex)} {f(ey)}" fill="none" stroke="#eaf3cc" stroke-width=".9" stroke-opacity=".35"/>'
        s += "</g>"
        s += "</g></g>"
        d.add(s)
    # heart: cupped pale leaves standing up
    for dx, dy, r in [(-24, -78, 40), (26, -80, 38), (0, -66, 42)]:
        g = d.rad([(0, "#f6f8d6"), (.55, "#dbe9a4"), (.9, "#aacb68"), (1, "#8cb24e")], cx=.45, cy=.38, r=.62)
        pts = []
        ph = rr.uniform(0, 6)
        for i in range(48):
            th = 2 * math.pi * i / 48
            rad = r * (1 + .03 * math.sin(th * 13 + ph))
            pts.append((cx + dx + rad * math.cos(th), cy + dy + rad * math.sin(th) * .78))
        d.add(f'<g filter="url(#sh)"><path d="{smooth(pts)}" fill="{g}"/>'
              f'<path d="M{f(cx+dx)} {f(cy+dy+r*.7)}Q{f(cx+dx-r*.12)} {f(cy+dy)} {f(cx+dx+r*.05)} {f(cy+dy-r*.55)}" fill="none" stroke="#fbfde8" stroke-width="2.5" stroke-opacity=".5"/></g>')
    return d

def scene_svg(name: str) -> str:
    """The finished 2D painting (tomato or carrot) as SVG, with paper texture over the plant."""
    d = {"tomato": scene_tomato, "carrot": scene_carrot}[name]()
    body = "".join(d.body[3:])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs>{COMMON}{"".join(d.defs)}</defs>'
            f'{"".join(d.body[:3])}<g filter="url(#mottle)"><g filter="url(#tex)">{body}</g></g></svg>')
