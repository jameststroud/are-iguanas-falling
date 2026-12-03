"""Instagram profile pictures for @iguanasarefalling.

    pip install resvg-py pillow
    python social/profile-pic/make_profile_pics.py

Writes, next to this script:
    NN-name.png              1080x1080 profile picture (Instagram crops it to a circle)
    preview/NN-name-110.png  110 px circular preview, roughly how it shows on a phone
    preview/contact-sheet.png  all previews at true size, on light and dark backgrounds

Artwork is reused, not redrawn:
  * the cartoon iguana (paths imported from scripts/make_og.py, which copies them
    from the cartoon in index.html); only the tail is new, so it can hang or curl
    and keep the animal compact inside a circle;
  * the "field guide" iguana from animations/silhouette.html (read at run time).
Colours and the Archivo Black font are the site's own. Nothing on the website changes.
"""
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import make_og as og  # noqa: E402

S = 1080
WARM, COLD = og.WARM, og.NIGHT_COLD
CREAM, INK, LEAF, HOT, ICE = "#fff6e0", "#13261d", "#2f7d32", "#ff7a2f", "#5aa7d8"
SKY, NIGHT1, NIGHT2, DARKBG = "#8fd3ef", "#33507a", "#0b1a33", "#14211c"
BARK = "#7a5532"


# ---------------------------------------------------------------- geometry helpers
def bez(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def chain(*segs):
    """Join cubic segments [(p0,p1,p2,p3), (p1',p2',p3'), ...] into one polyline."""
    pts = bez(*segs[0])
    for s in segs[1:]:
        pts += bez(pts[-1], *s)[1:]
    return pts


def tail(c, pts, w0=13.0, w1=1.8, bands=6):
    """A tapered tail along a centreline, with the cartoon's dark cross-bands."""
    n = len(pts)
    acc = [0.0]
    for a, b in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.dist(a, b))
    L = acc[-1]
    left, right, normals = [], [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d
        w = w0 + (w1 - w0) * (acc[i] / L) ** 0.9
        normals.append((nx, ny, w))
        left.append((x + nx * w, y + ny * w))
        right.append((x - nx * w, y - ny * w))
    poly = left + right[::-1]
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in poly) + " Z"
    tip = pts[-1]
    out = f'<path d="{d}" fill="{c["ig"]}"/><circle cx="{tip[0]:.1f}" cy="{tip[1]:.1f}" r="{w1:.1f}" fill="{c["ig"]}"/>'
    g = []
    for k in range(bands):
        f = 0.14 + k * (0.72 / max(bands - 1, 1))
        i = min(range(n), key=lambda j: abs(acc[j] - f * L))
        x, y = pts[i]
        nx, ny, w = normals[i]
        w *= 0.85
        g.append(f'<path d="M{x + nx * w:.1f},{y + ny * w:.1f} L{x - nx * w:.1f},{y - ny * w:.1f}"/>')
    sw = max(2.5, w0 * 0.38)
    out += f'<g stroke="{c["ig2"]}" stroke-width="{sw:.1f}" stroke-linecap="round">{"".join(g)}</g>'
    return out


# ---------------------------------------------------------------- the cartoon iguana
def cartoon(c, tail_svg, eyes_closed=True, extra=""):
    """The site's cartoon iguana (make_og.iguana) with its straight tail swapped for `tail_svg`."""
    body = og.iguana(c, eyes_closed=eyes_closed, extra=extra)
    # drop the original tail and its bands (first two elements)
    body = re.sub(r'^\s*<path d="M-50,-12[^>]*/>\s*<g stroke=[^>]*>.*?</g>', "", body, flags=re.S)
    return tail_svg + body


# Tail centrelines, in the iguana's own coordinates (body centre at 0,0; head points +x)
T_HANG = chain(((-52, 1), (-82, 2), (-98, 22), (-98, 54)),
               ((-98, 86), (-84, 104), (-64, 104)),
               ((-48, 104), (-44, 88), (-56, 84)))
T_CURL = chain(((-52, 1), (-100, 0), (-130, 30), (-110, 62)),
               ((-90, 92), (-20, 80), (40, 60)),
               ((80, 48), (110, 44), (126, 34)))
T_BELLY = chain(((-52, 1), (-90, 0), (-112, 20), (-112, 52)),
                ((-112, 84), (-88, 98), (-72, 86)),
                ((-62, 78), (-68, 64), (-80, 68)))
T_TRAIL = chain(((-52, 1), (-100, 2), (-140, 14), (-178, 4)),
                ((-212, -6), (-226, -30), (-212, -42)))


def zzz(x, y, s=1.0, fill="#e8eefc"):
    return (f'<g font-family="Archivo Black" fill="{fill}" transform="translate({x},{y}) scale({s})">'
            '<text x="0" y="0" font-size="34">z</text><text x="26" y="-40" font-size="46">z</text>'
            '<text x="58" y="-92" font-size="62">Z</text></g>')


def svg(inner, defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">'
            f'<defs>{defs}</defs>{inner}</svg>')


def night_sky(stars=40, moon=(800, 250), seed=7):
    st = "".join(f'<circle cx="{(i * 137 + seed * 31) % 1040 + 20}" cy="{(i * 71 + seed * 17) % 700 + 30}" '
                 f'r="{4 if i % 5 == 0 else 2.4}" opacity="{.5 + (i % 4) * .15:.2f}"/>' for i in range(stars))
    mx, my = moon
    m = (f'<circle cx="{mx}" cy="{my}" r="110" fill="#f4f0d8" opacity=".14"/><circle cx="{mx}" cy="{my}" r="78" fill="#f4f0d8"/>'
         f'<circle cx="{mx - 26}" cy="{my - 20}" r="12" fill="#d9d3b6"/><circle cx="{mx + 22}" cy="{my + 24}" r="16" fill="#d9d3b6"/>'
         if moon else "")
    return (f'<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{NIGHT2}"/>'
            f'<stop offset="1" stop-color="{NIGHT1}"/></linearGradient>',
            f'<rect width="{S}" height="{S}" fill="url(#night)"/><g fill="#fff">{st}</g>{m}')


def branch(y, x0=-40, x1=1120, th=34, color=BARK, leaf=True):
    b = (f'<path d="M{x0},{y + 6} C{x0 + 300},{y - 10} {x1 - 360},{y - 8} {x1},{y - 2} L{x1},{y + th - 4} '
         f'C{x1 - 360},{y + th - 6} {x0 + 300},{y + th - 4} {x0},{y + th + 10} Z" fill="{color}"/>'
         f'<path d="M{x0},{y + th} C{x0 + 300},{y + th - 14} {x1 - 360},{y + th - 12} {x1},{y + th - 10} L{x1},{y + th - 4} '
         f'C{x1 - 360},{y + th - 6} {x0 + 300},{y + th - 4} {x0},{y + th + 10} Z" fill="#000" opacity=".15"/>')
    return b


def place(content, x, y, s, rot=0):
    return f'<g transform="translate({x},{y}) rotate({rot}) scale({s})">{content}</g>'


def flip_at(x, y, s):
    """Translate so that the body centre of a flipped iguana lands on (x, y)."""
    return x - 2 * og.IG_CX * s, y - 2 * og.IG_CY * s


def flip(content):
    """Belly-up, exactly as the site's CSS 'fall' animation does it."""
    return f'<g transform="rotate(180 {og.IG_CX} {og.IG_CY})">{content}</g>'


def snow(n=30, color="#fff", rmax=9, seed=3):
    return f'<g fill="{color}">' + "".join(
        f'<circle cx="{(i * 97 + seed * 41) % 1040 + 20}" cy="{(i * 59 + seed * 23) % 1040 + 20}" r="{4 + (i * 7) % rmax}"/>'
        for i in range(n)) + "</g>"


def flake(x, y, r, color, w=10):
    arms = "".join(f'<g transform="rotate({a} {x} {y})"><path d="M{x},{y - r} V{y + r}"/>'
                   f'<path d="M{x - r * .28},{y - r * .78} L{x},{y - r * .52} L{x + r * .28},{y - r * .78}"/>'
                   f'<path d="M{x - r * .28},{y + r * .78} L{x},{y + r * .52} L{x + r * .28},{y + r * .78}"/></g>'
                   for a in (0, 60, 120))
    return f'<g stroke="{color}" stroke-width="{w}" stroke-linecap="round" fill="none">{arms}</g>'


# ---------------------------------------------------------------- field-guide iguana
def field_guide_iguana(colors, eyes_closed=True, uid="fg"):
    """The iguana group from animations/silhouette.html, painted with `colors`."""
    html = (ROOT / "animations" / "silhouette.html").read_text()
    start = html.index('<g class="ig" id="ig">') + len('<g class="ig" id="ig">')
    end = html.index('<rect x="160" y="490"')
    g = html[start:end].rsplit("</g></g>", 1)[0]
    g = re.sub(r'data-f="(\w+)"', lambda m: f'fill="{colors[m.group(1)]}"', g)
    g = re.sub(r'data-s="(\w+)"', lambda m: f'stroke="{colors[m.group(1)]}"', g)
    g = re.sub(r'\bclass="[^"]*"', "", g)
    g = g.replace('id="rt"', f'id="{uid}rt"').replace('url(#rt)', f'url(#{uid}rt)')
    g = g.replace('id="rb"', f'id="{uid}rb"').replace('url(#rb)', f'url(#{uid}rb)')
    g = g.replace('id="rs"', f'id="{uid}rs"').replace('url(#rs)', f'url(#{uid}rs)')
    # the eyelid path is the one drawn with the head colour right after the pupil
    lid_op = "1" if eyes_closed else "0"
    g = re.sub(r'(<path\s+d="M222,-44[^"]*"[^>]*?)/>', rf'\1 opacity="{lid_op}"/>', g)
    return g


FG_GREEN = dict(body="#6fb53a", dark="#3d7a22", limb="#5e9e32", belly="#c4df82", crest="#3d7a22",
                dew="#c4df82", head="#7cc046", shield="#c4df82", iris="#e0a040")
FG_BLACK = {k: "#121417" for k in FG_GREEN}


# ---------------------------------------------------------------- the variations
def v01_branch_sky():
    c = WARM
    ig = cartoon(c, tail(c, T_HANG))
    inner = (f'<rect width="{S}" height="{S}" fill="{SKY}"/><circle cx="820" cy="250" r="96" fill="#ffd54a"/>'
             + branch(500) + place(ig, 505, 460, 3.5) + zzz(230, 400, 1.1, "#ffffff"))
    return svg(inner)


def v02_branch_night_shades():
    c = WARM
    ig = cartoon(c, tail(c, T_HANG), extra=og.SHADES)
    d, sky = night_sky(moon=(820, 240))
    inner = sky + branch(500) + place(ig, 505, 460, 3.5) + zzz(230, 400, 1.1)
    return svg(inner, d)


def v03_branch_cream():
    c = WARM
    ig = cartoon(c, tail(c, T_HANG))
    inner = (f'<rect width="{S}" height="{S}" fill="{CREAM}"/>'
             f'<circle cx="540" cy="540" r="372" fill="{SKY}"/>'
             + branch(500) + place(ig, 505, 460, 3.5))
    return svg(inner)


def v04_bellyup_night_cold():
    c = COLD
    ig = cartoon(c, tail(c, T_BELLY))
    d, sky = night_sky(stars=30, moon=(260, 260), seed=2)
    inner = (sky + snow(26, rmax=7) + f'<rect y="742" width="{S}" height="400" fill="{c["ground"]}"/>'
             f'<ellipse cx="540" cy="746" rx="600" ry="16" fill="#000" opacity=".1"/>'
             + place(flip(ig), *flip_at(545, 625, 3.25), 3.25))
    return svg(inner, d)


def v05_bellyup_cream():
    c = WARM
    ig = cartoon(c, tail(c, T_BELLY))
    inner = (f'<rect width="{S}" height="{S}" fill="{CREAM}"/>'
             f'<rect y="742" width="{S}" height="400" fill="#7cb342"/>'
             + place(flip(ig), *flip_at(545, 625, 3.25), 3.25))
    return svg(inner)


def v06_bellyup_ice():
    c = COLD
    ig = cartoon(c, tail(c, T_BELLY))
    inner = (f'<rect width="{S}" height="{S}" fill="#e9f4fb"/>'
             + flake(250, 270, 80, "#2f7fc0", 15) + flake(420, 160, 40, ICE, 10) + flake(180, 470, 34, ICE, 9)
             + f'<rect y="742" width="{S}" height="400" fill="#2f7fc0"/>'
             + place(flip(ig), *flip_at(545, 625, 3.25), 3.25))
    return svg(inner)


def v13_bellyup_ice_saw_one_fall(fs=112, r=404, cy=540, ig_x=515, ig_y=722, ground=848):
    """#06 with the sticker's "I SAW ONE FALL!" wrapped along the top of the circle."""
    c = COLD
    ig = cartoon(c, tail(c, T_BELLY))
    arc = f'<path id="arc" d="M{540 - r},{cy} A{r},{r} 0 0 1 {540 + r},{cy}"/>'
    text = (f'<text font-family="Archivo Black" font-size="{fs}" fill="#2d6fa8" letter-spacing="0">'
            f'<textPath href="#arc" startOffset="50%" text-anchor="middle">I SAW ONE FALL!</textPath></text>')
    inner = (f'<rect width="{S}" height="{S}" fill="#e9f4fb"/>' + text
             + flake(250, 560, 46, "#2f7fc0", 11) + flake(360, 470, 24, ICE, 7)
             + f'<rect y="{ground}" width="{S}" height="400" fill="#2f7fc0"/>'
             + place(flip(ig), *flip_at(ig_x, ig_y, 3.25), 3.25))
    return svg(inner, arc)


def v07_head_sleep():
    c = WARM
    ig = cartoon(c, tail(c, T_HANG))
    inner = (f'<rect width="{S}" height="{S}" fill="{SKY}"/>'
             + branch(735, th=60)
             + place(ig, 210, 600, 6.6) + zzz(730, 300, 1.5, "#ffffff"))
    return svg(inner)


def v08_falling():
    c = WARM
    ig = cartoon(c, tail(c, T_TRAIL), eyes_closed=True)
    lines = "".join(f'<path d="M{x},{y} V{y - h}" />' for x, y, h in
                    ((330, 300, 150), (420, 230, 200), (700, 250, 170), (790, 330, 140), (560, 180, 120)))
    inner = (f'<rect width="{S}" height="{S}" fill="{SKY}"/>'
             + f'<g stroke="#ffffff" stroke-width="16" stroke-linecap="round" opacity=".85">{lines}</g>'
             + place(ig, 560, 560, 3.3, rot=55))
    return svg(inner)


def v09_curled_dark():
    c = WARM
    ig = cartoon(c, tail(c, T_CURL))
    inner = (f'<rect width="{S}" height="{S}" fill="{DARKBG}"/>'
             f'<circle cx="770" cy="290" r="74" fill="#f4f0d8"/><circle cx="800" cy="266" r="70" fill="{DARKBG}"/>'
             f'<ellipse cx="540" cy="672" rx="330" ry="26" fill="#000" opacity=".3"/>'
             + place(ig, 500, 540, 3.15) + zzz(260, 410, 1.0))
    return svg(inner)


def v10_fieldguide_branch():
    ig = field_guide_iguana(FG_GREEN, eyes_closed=True)
    inner = (f'<rect width="{S}" height="{S}" fill="{SKY}"/>'
             f'<path d="M-20,800 C300,740 700,660 1100,600 L1100,652 C700,712 300,792 -20,852 Z" fill="{BARK}"/>'
             + place(ig, 360, 610, 2.15, rot=-8))
    return svg(inner)


def v11_silhouette_sunset():
    ig = field_guide_iguana(FG_BLACK, eyes_closed=True)
    inner = (f'<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2f"/>'
             f'<stop offset="1" stop-color="#e8894a"/></linearGradient>'
             f'<rect width="{S}" height="{S}" fill="url(#dusk)"/>'
             f'<circle cx="760" cy="470" r="250" fill="#ffd27a"/>'
             f'<path d="M-20,800 C300,740 700,660 1100,600 L1100,652 C700,712 300,792 -20,852 Z" fill="#121417"/>'
             + place(ig, 400, 600, 2.15, rot=-8))
    return svg(inner)


def v12_word_no():
    c = WARM
    ig = cartoon(c, tail(c, T_HANG))
    inner = (f'<rect width="{S}" height="{S}" fill="{CREAM}"/>'
             f'<text x="540" y="430" text-anchor="middle" font-family="Archivo Black" font-size="300" '
             f'letter-spacing="-6" fill="{LEAF}">NO.</text>'
             + branch(640, th=30) + place(ig, 520, 604, 2.9))
    return svg(inner)


VARIANTS = [
    ("01-branch-sky", v01_branch_sky),
    ("02-branch-night-shades", v02_branch_night_shades),
    ("03-branch-cream", v03_branch_cream),
    ("04-bellyup-night-cold", v04_bellyup_night_cold),
    ("05-bellyup-cream", v05_bellyup_cream),
    ("06-bellyup-ice", v06_bellyup_ice),
    ("07-head-closeup", v07_head_sleep),
    ("08-falling", v08_falling),
    ("09-curled-dark", v09_curled_dark),
    ("10-fieldguide-branch", v10_fieldguide_branch),
    ("11-silhouette-sunset", v11_silhouette_sunset),
    ("12-word-no", v12_word_no),
    ("13-bellyup-ice-saw-one-fall", v13_bellyup_ice_saw_one_fall),
]


# ---------------------------------------------------------------- rendering
def render(svg_text, out):
    import resvg_py
    png = resvg_py.svg_to_bytes(svg_string=svg_text, font_files=og.FONTS, skip_system_fonts=True)
    out.write_bytes(bytes(png))


def circle_preview(src, out, size=110):
    from PIL import Image, ImageDraw
    big = Image.open(src).convert("RGBA").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    big.putalpha(mask)
    big.save(out)


def contact_sheet(items, out):
    """All previews at true 110 px: a light row (Instagram light mode) and a dark row."""
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.truetype(str(ROOT / "scripts" / "fonts" / "Archivo-Bold.ttf"), 13)
    cols, cell, pad = 6, 150, 20
    rows = math.ceil(len(items) / cols)
    W, H = cols * cell + pad * 2, (rows * 2) * (cell + 10) + pad * 2 + 30
    sheet = Image.new("RGB", (W, H), "#ffffff")
    d = ImageDraw.Draw(sheet)
    d.rectangle((0, H // 2 + 5, W, H), fill="#000000")
    for band, (bg, fg) in enumerate((("#ffffff", "#262626"), ("#000000", "#f5f5f5"))):
        for i, (name, p) in enumerate(items):
            r, col = divmod(i, cols)
            x = pad + col * cell + (cell - 110) // 2
            y = pad + band * (H // 2) + r * (cell + 10)
            im = Image.open(p)
            sheet.paste(im, (x, y), im)
            label = name.split("-", 1)[0]
            d.text((x + 55, y + 118), label, fill=fg, font=font, anchor="mt")
    sheet.save(out)


def main():
    prev = HERE / "preview"
    prev.mkdir(exist_ok=True)
    items = []
    only = sys.argv[1:]
    for name, fn in VARIANTS:
        if only and not any(o in name for o in only):
            continue
        out = HERE / f"{name}.png"
        render(fn(), out)
        p = prev / f"{name}-110.png"
        circle_preview(out, p)
        items.append((name, p))
        print("wrote", out.relative_to(ROOT))
    if not only:
        contact_sheet(items, prev / "contact-sheet.png")
        print("wrote", (prev / "contact-sheet.png").relative_to(ROOT))


if __name__ == "__main__":
    main()
