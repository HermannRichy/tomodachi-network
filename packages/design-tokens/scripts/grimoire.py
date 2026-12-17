"""Rendus 3D mats du grimoire (même lumière douce que Kami-sama et les badges).

Génère dans assets/grimoire/ :
  couverture.webp            couverture du grimoire (cuir nuit, dorures, médaillon) sans texte
  trefle-{3,4,5}-forme.webp  silhouette blanche du trèfle (teintée par l'app avec la couleur de la magie)
  trefle-{3,4,5}-relief.webp ombres et lumières à poser par-dessus la silhouette
  sceau-{pepite,poignant,fou_rire,chill}.webp  sceaux en relief

Les fichiers sont recopiés dans apps/web/public/grimoire/ et apps/mobile/assets/images/grimoire/.
Lancer : python3 packages/design-tokens/scripts/grimoire.py (numpy, scipy, Pillow, cairosvg).
Le tracé du trèfle reprend cloverPaths() de src/grimoire.ts.
"""
import io
import math
import os
import shutil

import cairosvg
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'grimoire')
os.makedirs(ROOT, exist_ok=True)
LIGHT = np.array([-0.45, -0.62, 0.64])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def mask_from_svg(body, w, h, view=None):
    view = view or f'0 0 {w} {h}'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{view}">{body}</svg>'
    png = cairosvg.svg2png(bytestring=svg.encode())
    a = np.asarray(Image.open(io.BytesIO(png)).convert('RGBA'), dtype=np.float32)[..., 3] / 255
    return a


def pillow(mask, radius):
    """Hauteur bombée : monte depuis le bord sur `radius` pixels puis reste plate."""
    d = ndimage.distance_transform_edt(mask > 0.5)
    t = np.clip(d / radius, 0, 1)
    return radius * np.sqrt(1 - (1 - t) ** 2)


def shade(height, blur=1.2, spec=0.18, shininess=24):
    h = ndimage.gaussian_filter(height, blur)
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    diff = np.clip((n * LIGHT).sum(2), 0, 1)
    half = LIGHT + np.array([0, 0, 1.0])
    half /= np.linalg.norm(half)
    sp = np.clip((n * half).sum(2), 0, 1) ** shininess * spec
    occl = 1 - 0.25 * np.exp(-h / 6)  # bords un peu plus sombres (occlusion douce)
    return 0.42 + 0.62 * diff * occl, sp


def hex_rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)


def drop_shadow(mask, dy, blur, alpha, color='#2A1F6B'):
    m = ndimage.shift(mask, (dy, 0), order=1)
    m = ndimage.gaussian_filter(m, blur)
    rgba = np.zeros(mask.shape + (4,), np.float32)
    rgba[..., :3] = hex_rgb(color)
    rgba[..., 3] = m * alpha * 255
    return rgba


def over(dst, src):
    a = src[..., 3:4] / 255
    b = dst[..., 3:4] / 255
    out_a = a + b * (1 - a)
    rgb = (src[..., :3] * a + dst[..., :3] * b * (1 - a)) / np.maximum(out_a, 1e-6)
    return np.dstack([rgb, out_a * 255])


def save(rgba, name, size):
    img = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA')
    img = img.resize(size, Image.LANCZOS)
    img.save(os.path.join(ROOT, name), 'WEBP', quality=90, method=6)
    print(name, size)


def render_object(mask, height, top, bottom, name, out=256, shadow=True):
    """Objet en pâte mate, dégradé de couleur vertical (comme les badges)."""
    H, W = mask.shape
    light, sp = shade(height)
    ys = np.linspace(0, 1, H)[:, None, None]
    base = hex_rgb(top) * (1 - ys) + hex_rgb(bottom) * ys
    rgb = base * light[..., None] + 255 * sp[..., None]
    obj = np.dstack([rgb, mask * 255])
    canvas = np.zeros((H, W, 4), np.float32)
    if shadow:
        canvas = over(canvas, drop_shadow(mask, H * 0.035, H * 0.03, 0.22))
    save(over(canvas, obj), name, (out, out))


# ------------------------------------------------------------------ Trèfle


def clover_svg(leaves, scale, stroke=16):
    C = (128, 108)
    L = {3: 84, 4: 86, 5: 86}[leaves]
    a = math.radians((180 / leaves) * {3: 0.74, 4: 0.7, 5: 0.66}[leaves])
    sa, ca = math.sin(a), math.cos(a)
    r0, r1 = 12, L * 0.56
    P = (-r1 * sa, -r1 * ca)
    local = [
        [(0, -r0)],
        [(-r0 * sa * 0.6, -r0 - 6), (P[0] * 0.75, P[1] * 0.7), P],
        [(P[0] - L * 0.42 * sa - 4, P[1] - L * 0.42 * ca), (-L * 0.36 * sa - 6, -L * 1.06), (0, -L * 0.8)],
        [(L * 0.36 * sa + 6, -L * 1.06), (-P[0] + L * 0.42 * sa + 4, P[1] - L * 0.42 * ca), (-P[0], P[1])],
        [(-P[0] * 0.75, P[1] * 0.7), (r0 * sa * 0.6, -r0 - 6), (0, -r0)],
    ]
    offset = 180 - 180 / leaves
    paths = []
    for k in range(leaves):
        t = math.radians(offset + k * 360 / leaves)
        p = lambda q: f'{C[0] + q[0] * math.cos(t) - q[1] * math.sin(t):.1f} {C[1] + q[0] * math.sin(t) + q[1] * math.cos(t):.1f}'
        d = f'M{p(local[0][0])}' + ''.join('C' + ' '.join(p(q) for q in c) for c in local[1:]) + 'Z'
        paths.append(d)
    stem = f'M{C[0]} {C[1] + 12}C{C[0]} {C[1] + 56} {C[0] + 3} {C[1] + 86} {C[0] + 22} {C[1] + 112}'
    leaves_svg = ''.join(f'<path d="{d}" fill="#fff" stroke="#fff" stroke-width="{stroke}" stroke-linejoin="round"/>' for d in paths)
    stem_svg = f'<path d="{stem}" fill="none" stroke="#fff" stroke-width="{stroke + 4}" stroke-linecap="round"/>'
    return f'<g transform="scale({scale})">{leaves_svg}{stem_svg}</g>', paths


def render_clover(leaves, px=512):
    body, paths = clover_svg(leaves, px / 256)
    mask = mask_from_svg(body, px, px)
    # Chaque feuille bombée séparément, avec une nervure centrale légère.
    h = np.zeros_like(mask)
    for d in paths:
        m = mask_from_svg(f'<g transform="scale({px / 256})"><path d="{d}" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round"/></g>', px, px)
        h = np.maximum(h, pillow(m, px * 0.07))
    stem = mask_from_svg(body.replace('fill="#fff" stroke="#fff" stroke-width="16"', 'fill="none" stroke="none" stroke-width="0"'), px, px)
    h = np.maximum(h, pillow(stem, px * 0.02))
    light, sp = shade(h, blur=1.5, spec=0.07, shininess=14)
    flat = 0.42 + 0.62 * LIGHT[2]
    delta = (light - flat) * 1.6 + sp
    over_rgba = np.zeros(mask.shape + (4,), np.float32)
    pos = delta > 0
    over_rgba[pos, :3] = 255
    over_rgba[..., 3] = np.clip(np.abs(delta), 0, 0.85) * 255 * mask
    forme = np.zeros(mask.shape + (4,), np.float32)
    forme[..., :3] = 255
    forme[..., 3] = mask * 255
    save(forme, f'trefle-{leaves}-forme.webp', (256, 256))
    save(over_rgba, f'trefle-{leaves}-relief.webp', (256, 256))


# ------------------------------------------------------------------ Sceaux


def wavy_disc(px, r, bumps=12, amp=0.045):
    pts = []
    for i in range(360):
        t = math.radians(i)
        rr = r * (1 + amp * math.cos(bumps * t))
        pts.append(f'{px / 2 + rr * math.cos(t):.1f},{px / 2 + rr * math.sin(t):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="#fff"/>'


SYMBOLS = {
    # Tracés dans une grille 100 × 100 centrée.
    'pepite': '<path d="M30 40 L42 26 H58 L70 40 L50 76 Z" fill="#fff"/>',
    'poignant': '<path d="M50 22 C58 36 70 48 70 60 A20 20 0 0 1 30 60 C30 48 42 36 50 22 Z" fill="#fff"/>',
    'fou_rire': '<path d="M30 42 Q37 32 44 42 M56 42 Q63 32 70 42" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M30 54 H70 A20 18 0 0 1 30 54 Z" fill="#fff"/>',
    'chill': '<path d="M26 44 Q38 34 50 44 T74 44 M26 62 Q38 52 50 62 T74 62" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
}


def render_seal(sid, px=512):
    disc = mask_from_svg(wavy_disc(px, px * 0.36), px, px)
    rim = mask_from_svg(f'<circle cx="{px / 2}" cy="{px / 2}" r="{px * 0.27}" fill="none" stroke="#fff" stroke-width="{px * 0.018}"/>', px, px)
    s = px * 0.56 / 100
    sym = mask_from_svg(f'<g transform="translate({px * 0.22} {px * 0.22}) scale({s})">{SYMBOLS[sid]}</g>', px, px)
    h = pillow(disc, px * 0.06) + pillow(rim, px * 0.008) * 0.9 + pillow(sym, px * 0.03) * 2.2
    render_object(disc, h, '#F2ECFF', '#8E67FF', f'sceau-{sid}.webp')


# ------------------------------------------------------------------ Couverture


def render_cover(w=600, h=800):
    m = 26  # marge pour l'ombre et l'épaisseur des pages
    bw, bh = w - 2 * m - 14, h - 2 * m - 16
    x0, y0 = m, m
    book = mask_from_svg(f'<rect x="{x0}" y="{y0}" width="{bw}" height="{bh}" rx="22" fill="#fff"/>', w, h)
    pages = mask_from_svg(f'<rect x="{x0 + 12}" y="{y0 + 12}" width="{bw}" height="{bh}" rx="20" fill="#fff"/>', w, h)
    # Dorures : cadre, coins, médaillon, filets du dos.
    fx, fy, fw, fh = x0 + 66, y0 + 34, bw - 100, bh - 68
    gold_svg = (
        f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" rx="14" fill="none" stroke="#fff" stroke-width="5"/>'
        f'<rect x="{fx + 12}" y="{fy + 12}" width="{fw - 24}" height="{fh - 24}" rx="9" fill="none" stroke="#fff" stroke-width="2.4"/>'
        f'<circle cx="{fx + fw / 2}" cy="{fy + fh * 0.46}" r="118" fill="none" stroke="#fff" stroke-width="6"/>'
        f'<circle cx="{fx + fw / 2}" cy="{fy + fh * 0.46}" r="104" fill="none" stroke="#fff" stroke-width="2.2"/>'
        f'<line x1="{x0 + 40}" y1="{y0 + 30}" x2="{x0 + 40}" y2="{y0 + bh - 30}" stroke="#fff" stroke-width="3"/>'
        f'<line x1="{x0 + 50}" y1="{y0 + 30}" x2="{x0 + 50}" y2="{y0 + bh - 30}" stroke="#fff" stroke-width="1.6"/>'
    )
    for cx, cy, sx, sy in [(fx, fy, 1, 1), (fx + fw, fy, -1, 1), (fx, fy + fh, 1, -1), (fx + fw, fy + fh, -1, -1)]:
        gold_svg += (
            f'<path d="M{cx + sx * 6} {cy + sy * 40} Q{cx + sx * 6} {cy + sy * 6} {cx + sx * 40} {cy + sy * 6}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
            f'<circle cx="{cx + sx * 24}" cy="{cy + sy * 24}" r="6" fill="#fff"/>'
        )
    # Losanges sur l'axe du médaillon
    mx, my = fx + fw / 2, fy + fh * 0.46
    for dy in (-150, 150):
        gold_svg += f'<path d="M{mx} {my + dy - 10} L{mx + 8} {my + dy} L{mx} {my + dy + 10} L{mx - 8} {my + dy} Z" fill="#fff"/>'
    gold = mask_from_svg(gold_svg, w, h) * book
    medal = mask_from_svg(f'<circle cx="{mx}" cy="{my}" r="102" fill="#fff"/>', w, h)
    spine_groove = mask_from_svg(f'<line x1="{x0 + 58}" y1="{y0 + 8}" x2="{x0 + 58}" y2="{y0 + bh - 8}" stroke="#fff" stroke-width="5"/>', w, h)

    rng = np.random.default_rng(7)
    grain = ndimage.gaussian_filter(rng.standard_normal((h, w)), 1.4) * 0.9 + ndimage.gaussian_filter(rng.standard_normal((h, w)), 6) * 2.5
    height = pillow(book, 26) + grain * book - spine_groove * 3 - medal * 2.5 + pillow(gold, 3.2) * 1.3
    light, sp = shade(height, blur=1.0, spec=0.10, shininess=18)
    gl, gsp = shade(height, blur=0.8, spec=0.55, shininess=30)

    ys = np.linspace(0, 1, h)[:, None, None]
    leather = hex_rgb('#262A6E') * (1 - ys) + hex_rgb('#14173F') * ys
    leather_rgb = leather * light[..., None] + 255 * sp[..., None]
    gold_rgb = hex_rgb('#D8B25C') * (0.55 + 0.6 * gl[..., None]) + 255 * gsp[..., None]
    g = gold[..., None]
    rgb = leather_rgb * (1 - g) + gold_rgb * g
    cover = np.dstack([rgb, book * 255])

    # Tranche des pages (crème, fines lignes) qui dépasse à droite et en bas
    lines = (np.sin(np.arange(w)[None, :] * 1.9) * 0.5 + 0.5) * 0.1 + (np.sin(np.arange(h)[:, None] * 1.9) * 0.5 + 0.5) * 0.1
    pg = hex_rgb('#F3EEFF') * (0.82 - lines[..., None])
    page_layer = np.dstack([pg, pages * 255])
    canvas = np.zeros((h, w, 4), np.float32)
    canvas = over(canvas, drop_shadow(np.maximum(book, pages), 14, 16, 0.32))
    canvas = over(canvas, page_layer)
    canvas = over(canvas, cover)
    save(canvas, 'couverture.webp', (w, h))


if __name__ == '__main__':
    render_cover()
    for n in (3, 4, 5):
        render_clover(n)
    for sid in SYMBOLS:
        render_seal(sid)
    apps = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'apps')
    for dest in (os.path.join(apps, 'web', 'public', 'grimoire'), os.path.join(apps, 'mobile', 'assets', 'images', 'grimoire')):
        os.makedirs(dest, exist_ok=True)
        for f in sorted(os.listdir(ROOT)):
            shutil.copy(os.path.join(ROOT, f), os.path.join(dest, f))
