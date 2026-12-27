"""Generate ikon PNG PWA IbadahKu 2027 (masjid & bulan sabit di atas gradasi hijau olive).

Jalankan dari root proyek:  python scripts/generate-icons.py
Output ditulis ke folder public/.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

GLYPH_COLOR = (244, 249, 236, 255)
DOOR_COLOR = (47, 90, 23, 255)  # hijau gelap untuk pintu & jendela
SUPERSAMPLE = 4

# Warna gradasi latar (kiri-atas → kanan-bawah)
GRAD_STOPS = [
    (0.0, (53, 100, 26)),   # #35641a
    (0.5, (75, 131, 38)),   # #4b8326
    (1.0, (110, 162, 60)),  # #6ea23c
]


def lerp_color(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient_background(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    denom = max(1, (size - 1) * 2)
    for y in range(size):
        for x in range(size):
            t = (x + y) / denom
            if t <= 0.5:
                lo, hi = GRAD_STOPS[0], GRAD_STOPS[1]
                local = t / 0.5
            else:
                lo, hi = GRAD_STOPS[1], GRAD_STOPS[2]
                local = (t - 0.5) / 0.5
            px[x, y] = lerp_color(lo[1], hi[1], local)
    return img


def scaled(pt, scale, ox, oy, center):
    """Transformasi koordinat 512-space: skala di sekitar pusat lalu geser."""
    return (
        center + (pt[0] - center) * scale + ox,
        center + (pt[1] - center) * scale + oy,
    )


def draw_glyph(layer_size, scale, offset_y, center=256.0):
    """Menggambar siluet masjid + bulan sabit pada layer RGBA transparan."""
    layer = Image.new("RGBA", (layer_size, layer_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    k = layer_size / 512.0

    def P(x, y):
        tx, ty = scaled((x, y), scale, 0, offset_y, center)
        return tx * k, ty * k

    def box(x0, y0, x1, y1):
        ax, ay = P(x0, y0)
        bx, by = P(x1, y1)
        return [ax, ay, bx, by]

    def radius(r):
        return max(1.0, r * scale * k)

    # --- Bulan sabit di puncak kubah ---
    cx, cy = P(256, 108)
    r_outer = 30 * scale * k
    draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], fill=GLYPH_COLOR)
    cut_cx, cut_cy = P(271, 99)
    r_cut = 26 * scale * k
    draw.ellipse(
        [cut_cx - r_cut, cut_cy - r_cut, cut_cx + r_cut, cut_cy + r_cut],
        fill=(0, 0, 0, 0),
    )

    # --- Menara kiri & kanan ---
    for mx0, mx1, cx_m in ((146, 170, 158), (342, 366, 354)):
        draw.rounded_rectangle(box(mx0, 224, mx1, 388), radius=radius(6), fill=GLYPH_COLOR)
        draw.rounded_rectangle(box(mx0 - 7, 262, mx1 + 7, 273), radius=radius(4), fill=GLYPH_COLOR)
        draw.ellipse(box(mx0, 202, mx1, 232), fill=GLYPH_COLOR)
        fx, fy = P(cx_m, 196)
        fr = 5 * scale * k
        draw.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=GLYPH_COLOR)

    # --- Badan bangunan ---
    draw.rounded_rectangle(box(176, 290, 336, 388), radius=radius(10), fill=GLYPH_COLOR)

    # --- Kubah bawang (ellipse + segitiga puncak) ---
    draw.ellipse(box(186, 198, 326, 336), fill=GLYPH_COLOR)
    apex_x, apex_y = P(256, 136)
    left_x, left_y = P(190, 252)
    right_x, right_y = P(322, 252)
    draw.polygon([(apex_x, apex_y), (left_x, left_y), (right_x, right_y)], fill=GLYPH_COLOR)
    # Finial kecil di puncak kubah
    fx, fy = P(256, 134)
    fr = 5.5 * scale * k
    draw.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=GLYPH_COLOR)

    # --- Pintu & jendela lengkung (warna hijau gelap) ---
    draw.rounded_rectangle(box(238, 332, 274, 392), radius=radius(5), fill=DOOR_COLOR)
    dx, dy = P(256, 334)
    dr = 18 * scale * k
    draw.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=DOOR_COLOR)

    for wx in (206, 306):
        draw.rounded_rectangle(box(wx - 8, 324, wx + 8, 354), radius=radius(6), fill=DOOR_COLOR)

    # --- Garis alas ---
    draw.rounded_rectangle(box(128, 382, 384, 398), radius=radius(8), fill=GLYPH_COLOR)

    return layer


def make_icon(size, *, maskable=False, rounded=True):
    """Bangun satu ikon RGBA berukuran size x size."""
    big = size * SUPERSAMPLE
    bg = gradient_background(512).resize((big, big), Image.BICUBIC)

    # Ornamen lingkaran cahaya lembut
    deco = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    k = big / 512.0
    dd.ellipse(
        [int(300 * k), int(-110 * k), int(640 * k), int(230 * k)],
        fill=(255, 255, 255, 18),
    )
    dd.ellipse(
        [int(-140 * k), int(330 * k), int(180 * k), int(650 * k)],
        fill=(244, 222, 163, 20),
    )
    bg = Image.alpha_composite(bg.convert("RGBA"), deco)

    # Glyph: versi maskable diperkecil agar aman di dalam safe zone 80%
    if maskable:
        scale, offset_y = 0.8, 6.0
    else:
        scale, offset_y = 0.98, 14.0

    glyph = draw_glyph(big, scale, offset_y)

    # Bayangan lembut di belakang glyph
    shadow = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    alpha = glyph.getchannel("A")
    shadow.paste((8, 20, 6, 110), (0, int(10 * k)), alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=10 * k))

    composed = Image.alpha_composite(bg, shadow)
    composed = Image.alpha_composite(composed, glyph)
    composed = composed.resize((size, size), Image.LANCZOS)

    if rounded and not maskable:
        mask = Image.new("L", (big, big), 0)
        md = ImageDraw.Draw(mask)
        radius = int(big * 0.225)
        md.rounded_rectangle([0, 0, big - 1, big - 1], radius=radius, fill=255)
        mask = mask.resize((size, size), Image.LANCZOS)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(composed, (0, 0), mask)
        return out
    return composed


def main():
    PUBLIC.mkdir(parents=True, exist_ok=True)

    icons = {
        "icon-192.png": make_icon(192),
        "icon-512.png": make_icon(512),
        "icon-512-maskable.png": make_icon(512, maskable=True, rounded=False),
        # Apple touch icon: tanpa transparansi, iOS membulatkan sudutnya sendiri
        "icon-180.png": make_icon(180, rounded=False),
        "apple-touch-icon.png": make_icon(180, rounded=False),
    }

    for name, img in icons.items():
        path = PUBLIC / name
        img.save(path, "PNG", optimize=True)
        print(f"OK {path.relative_to(ROOT)} ({img.size[0]}x{img.size[1]}, {path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
