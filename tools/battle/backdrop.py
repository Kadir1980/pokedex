"""Paints the battle backdrop in the style of Pokémon Black & White: a soft sky, a blurred tree line in the
distance (BW's depth of field), a grass field in perspective, and the round platforms under the Pokémon.
Drawn here from scratch, so the app ships no game art for it.

  python3 tools/battle/backdrop.py            -> img/battle-bg.webp, img/battle-platform.webp
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H = 720, 600
HORIZON = 0.42


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgrad(img, top, y0, y1, c0, c1):
    d = ImageDraw.Draw(img)
    for y in range(y0, y1):
        d.line([(0, y), (img.width, y)], fill=lerp(c0, c1, (y - y0) / max(1, y1 - y0 - 1)))


def backdrop():
    rnd = random.Random(5)
    img = Image.new('RGB', (W, H))
    hz = int(H * HORIZON)
    vgrad(img, 0, 0, hz, (226, 240, 252), (204, 228, 242))          # sky
    # far hills and the tree line, blurred like the camera focuses on the Pokémon
    far = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(far)
    for x in range(-40, W + 40, 34):
        r = rnd.randint(34, 58)
        d.ellipse([x - r, hz - r * 1.25 - rnd.randint(0, 22), x + r, hz + r * 0.6], fill=(150, 196, 150, 255))
    for x in range(-30, W + 30, 26):
        r = rnd.randint(26, 44)
        c = rnd.choice([(92, 152, 98), (84, 142, 92), (104, 164, 106)])
        d.ellipse([x - r, hz - r * 1.1 - rnd.randint(0, 14), x + r, hz + r * 0.7], fill=c + (255,))
    far = far.filter(ImageFilter.GaussianBlur(7))
    img.paste(far, (0, 0), far)
    # the field: grass in perspective, lighter towards the front, with soft mowing bands
    field = Image.new('RGB', (W, H - hz))
    vgrad(field, 0, 0, H - hz, (150, 204, 120), (118, 186, 92))
    fd = ImageDraw.Draw(field, 'RGBA')
    y, k = 0.0, 6.0
    band = 0
    while y < H - hz:
        h = k
        if band % 2:
            fd.rectangle([0, int(y), W, int(y + h)], fill=(255, 255, 255, 16))
        y += h
        k *= 1.28
        band += 1
    for _ in range(2600):  # blades of grass as fine noise, denser near the camera
        yy = int((rnd.random() ** 0.6) * (H - hz))
        xx = rnd.randint(0, W)
        a = 10 + int(28 * yy / (H - hz))
        fd.line([(xx, yy), (xx + rnd.choice([-1, 0, 1]), yy - 1 - yy // 120)], fill=(70, 130, 60, a))
    field = field.filter(ImageFilter.GaussianBlur(0.6))
    img.paste(field, (0, hz))
    # a soft haze where field and trees meet
    haze = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(haze).rectangle([0, hz - 10, W, hz + 14], fill=(236, 246, 236, 150))
    haze = haze.filter(ImageFilter.GaussianBlur(10))
    img.paste(haze, (0, 0), haze)
    return img


def platform():
    # the round BW platform: a pale grass disc with a darker rim, a light ring and a shadow under it
    w, h, s = 480, 150, 2
    img = Image.new('RGBA', (w * s, h * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([20 * s, 34 * s, (w - 20) * s, (h - 4) * s], fill=(52, 96, 44, 110))                        # shadow
    d.ellipse([10 * s, 14 * s, (w - 10) * s, (h - 18) * s], fill=(108, 170, 86, 255))                     # rim
    d.ellipse([18 * s, 16 * s, (w - 18) * s, (h - 26) * s], fill=(176, 222, 140, 255))                    # top
    d.ellipse([46 * s, 26 * s, (w - 46) * s, (h - 40) * s], outline=(214, 242, 186, 255), width=5 * s)    # light ring
    d.ellipse([90 * s, 38 * s, (w - 90) * s, (h - 54) * s], fill=(190, 230, 154, 255))
    img = img.filter(ImageFilter.GaussianBlur(1.2 * s)).resize((w, h), Image.LANCZOS)
    return img


if __name__ == '__main__':
    out = os.path.join(ROOT, 'img')
    backdrop().save(os.path.join(out, 'battle-bg.webp'), quality=82, method=6)
    platform().save(os.path.join(out, 'battle-platform.webp'), quality=88, method=6, lossless=False)
    print('img/battle-bg.webp, img/battle-platform.webp')
