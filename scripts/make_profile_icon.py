"""Build profile.ico for Reyna .rprf profile documents.

Usage: python make_profile_icon.py <out.ico> [out.png]

Page silhouette with top right fold, Reyna gradient header band and play mark.
One page per size, simplified at small sizes. 32 bpp RGBA frames.
"""
import math
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER = (247, 248, 252, 255)
BORDER = (102, 107, 144, 255)
CREASE = (169, 173, 204, 255)
BAR = (158, 162, 202, 255)
MARK = (5, 5, 8, 255)
STOPS = [
    (0.0, (98, 194, 255)),
    (0.33, (126, 167, 255)),
    (0.55, (159, 142, 249)),
    (0.75, (205, 132, 226)),
    (1.0, (246, 132, 220)),
]

SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]

# pageW, pageH, padX, padY, border, fold, band, playH, playW, barH, crease
SPEC = {
    16: (12, 14, 2, 1, 1, 3, 5, 4, 3, 0, 0),
    20: (14, 18, 3, 1, 1, 4, 5, 4, 3, 0, 0),
    24: (18, 20, 3, 2, 1, 4, 6, 5, 4, 0, 0),
    32: (22, 28, 5, 2, 2, 6, 8, 6, 5, 2, 0),
    40: (28, 36, 6, 2, 2, 8, 10, 7, 6, 2, 0),
    48: (34, 42, 7, 3, 2, 9, 12, 8, 7, 2, 1),
    64: (46, 56, 9, 4, 2, 12, 16, 11, 10, 3, 1),
    128: (90, 112, 19, 8, 3, 24, 32, 22, 19, 6, 2),
    256: (180, 224, 38, 16, 4, 48, 64, 44, 38, 12, 2),
}


def gradient(width, height):
    row = Image.new("RGBA", (width, 1))
    px = row.load()
    for x in range(width):
        t = x / (width - 1) if width > 1 else 0.0
        c = STOPS[-1][1]
        for i in range(len(STOPS) - 1):
            t0, c0 = STOPS[i]
            t1, c1 = STOPS[i + 1]
            if t <= t1 or i == len(STOPS) - 2:
                f = 0.0 if t1 == t0 else max(0.0, min(1.0, (t - t0) / (t1 - t0)))
                c = tuple(round(c0[k] + (c1[k] - c0[k]) * f) for k in range(3))
                break
        px[x, 0] = (c[0], c[1], c[2], 255)
    return row.resize((width, height), Image.NEAREST)


def silhouette(size, left, top, right, bottom, radius, fold):
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([left, top, right, bottom], radius=max(0, int(round(radius))), fill=255)
    d.polygon([(right - fold, top), (right + 1, top), (right + 1, top + fold + 1)], fill=0)
    return mask


def render(size):
    pw, ph, padx, pady, bw, fold, band, playh, playw, barh, crease = SPEC[size]
    ss = 8 if size <= 48 else 4
    c = size * ss
    s = lambda v: int(round(v * ss))
    L, T = s(padx), s(pady)
    R, B = s(padx + pw), s(pady + ph)
    W, H = R - L, B - T
    rad = s(max(1.0, round(pw * 0.1)))
    F = s(fold)
    bandpx = s(band)
    bws = s(bw)

    outer = silhouette(c, L, T, R, B, rad, F)
    f2 = F - (2.0 - math.sqrt(2.0)) * bws
    inner = silhouette(c, L + bws, T + bws, R - bws, B - bws, rad - bws, f2)
    border_mask = ImageChops.subtract(outer, inner)

    page = Image.new("RGBA", (c, c), (0, 0, 0, 0))
    paper = Image.new("RGBA", (c, c), PAPER)
    page.paste(paper, (0, 0), outer)

    band_layer = Image.new("RGBA", (c, c), (0, 0, 0, 0))
    grad = gradient(W, bandpx)
    band_layer.paste(grad, (L, T), outer.crop((L, T, L + W, T + bandpx)))
    page = Image.alpha_composite(page, band_layer)

    flap_mask = Image.new("L", (c, c), 0)
    fd = ImageDraw.Draw(flap_mask)
    fd.polygon([(R - F, T), (R, T + F), (R - F, T + F)], fill=255)
    flap = Image.new("RGBA", (c, c), PAPER)
    flap.putalpha(flap_mask)
    page = Image.alpha_composite(page, flap)

    if crease > 0:
        cm = Image.new("L", (c, c), 0)
        cd = ImageDraw.Draw(cm)
        cw = max(1, s(crease))
        cd.line([(R - F, T), (R - F, T + F), (R, T + F)], fill=255, width=cw, joint="curve")
        cl = Image.new("RGBA", (c, c), (0, 0, 0, 0))
        cl.paste(CREASE, (0, 0), cm)
        page = Image.alpha_composite(page, cl)

    cx = L + W / 2.0
    cy = T + bandpx / 2.0
    phs, pws = s(playh), s(playw)
    tri = [(cx - pws / 2.0, cy - phs / 2.0), (cx + pws / 2.0, cy), (cx - pws / 2.0, cy + phs / 2.0)]
    pm = Image.new("L", (c, c), 0)
    ImageDraw.Draw(pm).polygon(tri, fill=255)
    if playh >= 6:
        sigma = playh * ss * 0.07
        pm = pm.filter(ImageFilter.GaussianBlur(radius=sigma))
        pm = pm.point(lambda v: 255 if v >= 128 else 0)
    pl = Image.new("RGBA", (c, c), (0, 0, 0, 0))
    pl.paste(MARK, (0, 0), pm)
    page = Image.alpha_composite(page, pl)

    if barh > 0:
        bm = Image.new("L", (c, c), 0)
        bd = ImageDraw.Draw(bm)
        bh = s(barh)
        gap = s(max(1, int(barh * 0.833 + 0.5)))
        body_top = T + bandpx
        body_h = B - body_top
        center = body_top + body_h / 2.0 + 0.03125 * body_h
        top1 = center - (2 * bh + gap) / 2.0
        left = L + s(pw * 0.1444)
        w1 = s(pw * 0.6222)
        w2 = s(pw * 0.4222)
        r = bh / 2.0
        bd.rounded_rectangle([left, round(top1), left + w1, round(top1) + bh], radius=r, fill=255)
        bd.rounded_rectangle([left, round(top1 + bh + gap), left + w2, round(top1 + bh + gap) + bh], radius=r, fill=255)
        bl = Image.new("RGBA", (c, c), (0, 0, 0, 0))
        bl.paste(BAR, (0, 0), bm)
        page = Image.alpha_composite(page, bl)

    bl2 = Image.new("RGBA", (c, c), (0, 0, 0, 0))
    bl2.paste(BORDER, (0, 0), border_mask)
    page = Image.alpha_composite(page, bl2)

    r, g, b, a = page.split()
    zero = Image.new("L", (c, c), 0)
    r = Image.composite(r, Image.new("L", (c, c), BORDER[0]), a)
    g = Image.composite(g, Image.new("L", (c, c), BORDER[1]), a)
    b = Image.composite(b, Image.new("L", (c, c), BORDER[2]), a)
    filled = Image.merge("RGBA", (r, g, b, a))
    return filled.resize((size, size), Image.LANCZOS)


def main():
    if len(sys.argv) < 2:
        print("usage: make_profile_icon.py <out.ico> [out.png]")
        return 1
    frames = {size: render(size) for size in SIZES}
    ico = sys.argv[1]
    sizes = [(size, size) for size in SIZES]
    frames[256].save(ico, format="ICO", sizes=sizes, append_images=[frames[s] for s in SIZES if s != 256])
    print("wrote", ico, "layers:", ", ".join(str(s) for s in SIZES))
    if len(sys.argv) > 2:
        frames[256].save(sys.argv[2])
        print("wrote", sys.argv[2])
    return 0


if __name__ == "__main__":
    sys.exit(main())
