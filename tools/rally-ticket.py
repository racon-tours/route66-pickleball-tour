"""Rewrite the ticket line on the rally share images (no dollar amounts).
usage: python3 -I ticket.py <in.jpg> <out.jpg> <font> <font_italic>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out, FONT, FONTI = sys.argv[1:5]
TOP, BIG = "THE MORE OF US WHO BOOK", "THE MORE WE ALL SAVE!"
RED = np.array([197, 29, 26])
im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(int)
H, W = a.shape[:2]
# ticket = red pixels in the lower part of the image
red = (np.abs(a - RED).sum(axis=2) < 60)
red[: int(H * 0.55)] = False
ys, xs = np.nonzero(red)
# keep the biggest band (ignore stripe at the bottom): rows with many red pixels near the median
cy0 = np.median(ys)
keep = np.abs(ys - cy0) < H * 0.12
ys, xs = ys[keep], xs[keep]
cx, cy = xs.mean(), ys.mean()
cov = np.cov(np.vstack([xs - cx, ys - cy]))
ev, evec = np.linalg.eigh(cov)
v = evec[:, np.argmax(ev)]
ang = math.degrees(math.atan2(v[1], v[0]))
if ang > 90: ang -= 180
if ang < -90: ang += 180
# extent along the axes
u = np.array([math.cos(math.radians(ang)), math.sin(math.radians(ang))])
n = np.array([-u[1], u[0]])
pu = (xs - cx) * u[0] + (ys - cy) * u[1]
pn = (xs - cx) * n[0] + (ys - cy) * n[1]
L, T = np.percentile(pu, 1), np.percentile(pu, 99)
Ln, Tn = np.percentile(pn, 1), np.percentile(pn, 99)
tw, th = T - L, Tn - Ln
ccx, ccy = cx + u[0] * (L + T) / 2 + n[0] * (Ln + Tn) / 2, cy + u[1] * (L + T) / 2 + n[1] * (Ln + Tn) / 2
print(f"angle {ang:.2f} center {ccx:.0f},{ccy:.0f} size {tw:.0f}x{th:.0f}")
# fill the inner area (inside the thin border) with ticket red
iw, ih = tw * 0.86, th * 0.72
yy, xx = np.mgrid[0:H, 0:W]
du = (xx - ccx) * u[0] + (yy - ccy) * u[1]
dn = (xx - ccx) * n[0] + (yy - ccy) * n[1]
inner = (np.abs(du) < iw / 2) & (np.abs(dn) < ih / 2)
b = a.copy()
b[inner] = RED
im2 = Image.fromarray(b.astype(np.uint8))
# text layer, upright, then rotate
S = 4
lw, lh = int(iw * S), int(ih * S)
layer = Image.new("RGBA", (lw, lh), (0, 0, 0, 0))
d = ImageDraw.Draw(layer)
def fit(text, path, h, maxw):
    size = int(h)
    while size > 8:
        f = ImageFont.truetype(path, size)
        if d.textlength(text, font=f) <= maxw: return f
        size -= 2
    return ImageFont.truetype(path, 8)
f1 = fit(TOP, FONT, lh * 0.24, lw * 0.84)
f2 = fit(BIG, FONTI, lh * 0.44, lw * 0.99)
b1, b2 = d.textbbox((0, 0), TOP, font=f1), d.textbbox((0, 0), BIG, font=f2)
h1, h2 = b1[3] - b1[1], b2[3] - b2[1]
gap = lh * 0.10
y = (lh - h1 - gap - h2) / 2
d.text(((lw - (b1[2] - b1[0])) / 2 - b1[0], y - b1[1]), TOP, font=f1, fill=(255, 250, 240, 255))
d.text(((lw - (b2[2] - b2[0])) / 2 - b2[0], y + h1 + gap - b2[1]), BIG, font=f2, fill=(250, 204, 21, 255))
layer = layer.resize((lw // S * 1, lh // S * 1), Image.LANCZOS) if False else layer
rot = layer.rotate(-ang, resample=Image.BICUBIC, expand=True)
rot = rot.resize((round(rot.width / S), round(rot.height / S)), Image.LANCZOS)
im2.paste(rot, (round(ccx - rot.width / 2), round(ccy - rot.height / 2)), rot)
im2.save(out, quality=92)
