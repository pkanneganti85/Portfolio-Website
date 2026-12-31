"""Renders the ginkgo leaves used in section 04 to src/assets/img/ginkgo.webp.

Each leaf is a curled, rippled 3D surface with forking veins, lit once and saved as a small picture.
The page only moves the pictures, which keeps it light. Needs numpy and Pillow. Run: python3 scripts/ginkgo-leaves.py
Sheet: 6 columns. Rows 1-2 are 12 sharp leaves (256px cells); below them the same 12, small, dark and out of focus (128px cells).
The stem joins every leaf at (50%, 20%) of its cell and the leaf hangs downward.
"""
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

CELL, SS = 256, 3
N = CELL * SS
OUT = Path(__file__).resolve().parent.parent / "src/assets/img/ginkgo.webp"


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wobble(x, seed, octaves=4, f=1.5):
    r = np.random.default_rng(seed)
    return sum(np.sin(x * f * 1.9**i + r.uniform(0, 6.28)) / 1.7**i for i in range(octaves)) / 2


def leaf(i):
    rng = np.random.default_rng(300 + i)
    a, r = np.meshgrid(np.linspace(-1, 1, 2700), np.linspace(0, 1, 1800))
    a, r = a.ravel(), r.ravel()
    spread = np.radians(rng.uniform(56, 72))
    notch = rng.choice([0.12, 0.24, 0.36])
    lean = rng.uniform(-0.06, 0.06)
    edge = 1 - notch * np.exp(-np.abs((a - lean) / 0.045) ** 1.3) + 0.035 * wobble(a, i, 5, 6) - 0.1 * np.abs(a) ** 5
    theta = a * spread * (0.5 + 0.5 * smooth(0, 0.75, r))
    d = r * edge
    x, y = d * np.sin(theta), d * np.cos(theta)
    # the surface: a cupped fan with soft ripples toward the rim and one half lifted against the other
    cup, curl, lift = rng.uniform(-0.45, 0.5), rng.uniform(-0.35, 0.4), rng.uniform(-0.16, 0.16)
    z = cup * x**2 + curl * d**2.4 + lift * a * d + 0.075 * d**2 * np.sin(a * rng.uniform(5, 9) + rng.uniform(0, 6)) + 0.02 * d**2 * wobble(a, i + 40, 3, 14)
    yaw, pitch = np.radians(rng.uniform(-52, 52)), np.radians(rng.uniform(-38, 34))
    X = x * np.cos(yaw) + z * np.sin(yaw)
    Z = -x * np.sin(yaw) + z * np.cos(yaw)
    Y, Z = y * np.cos(pitch) - Z * np.sin(pitch), y * np.sin(pitch) + Z * np.cos(pitch)

    sh = (1800, 2700)
    P = np.stack([X, Y, Z], -1).reshape(*sh, 3)
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)).reshape(-1, 3)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    n *= np.where(n[:, 2:] < 0, -1, 1)  # both faces catch light

    # veins fork twice on the way out
    vein = 0
    for f, lo, hi in ((17, -1, 0.42), (34, 0.3, 0.72), (68, 0.6, 2)):
        w = smooth(lo, lo + 0.14, r) * (1 - smooth(hi - 0.14, hi, r))
        vein = vein + w * np.exp(-((np.abs(np.sin(np.pi * f * (a + 0.004 * np.sin(9 * r + i)))) / 0.36) ** 2))
    mottle = wobble(a * 3 + r * 2, i + 80, 5, 3) * 0.5 + wobble(r * 4 - a * 2, i + 120, 5, 4) * 0.5

    green = rng.uniform(0.0, 0.5)
    base, mid, rim = np.array([112, 112, 52.0]), np.array([198, 164, 72.0]), np.array([150, 108, 44.0])
    mid = mid * (1 - green) + np.array([142, 142, 68]) * green
    t = smooth(0.02, 0.5, r)[:, None]
    col = base * (1 - t) + mid * t
    e = (smooth(0.86, 1.0, r) * (0.45 + 0.35 * np.clip(mottle, -1, 1)))[:, None]
    col = col * (1 - e) + rim * e
    col *= (1 + 0.09 * mottle - 0.17 * vein)[:, None]

    L = np.array([0.42, -0.62, 0.66]); L /= np.linalg.norm(L)
    lam = n @ L
    light = 0.40 + 0.62 * np.clip(lam, 0, 1) + 0.16 * np.clip(-lam, 0, 1)
    gloss = np.clip(n @ np.array([0.24, -0.35, 0.906]), 0, 1) ** 26 * 0.13
    col = col * light[:, None] + 255 * gloss[:, None] * np.array([1, 0.95, 0.82])

    s = 0.52 * N
    px = np.clip((X * s + 0.5 * N).astype(int), 0, N - 1)
    py = np.clip((Y * s + 0.2 * N).astype(int), 0, N - 1)
    o = np.argsort(Z)
    img = np.zeros((N, N, 4), np.uint8)
    img[py[o], px[o], :3] = np.clip(col[o], 0, 255)
    img[py[o], px[o], 3] = 255
    im = Image.fromarray(img, "RGBA")
    return Image.fromarray(np.asarray(im.convert("RGBa").resize((CELL, CELL), Image.LANCZOS)), "RGBa").convert("RGBA")


def with_shadow(im):
    """A soft dark halo, so a leaf in front separates from the ones behind it."""
    a = im.getchannel("A").filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.42))
    s = Image.new("RGBA", im.size, (6, 14, 9, 255)); s.putalpha(a)
    return Image.alpha_composite(s, im)


def far(im):
    px = np.asarray(im.resize((128, 128), Image.LANCZOS)).astype(float)
    px[..., :3] = px[..., :3] * 0.5 + np.array([19, 36, 27]) * 0.5
    return Image.fromarray(px.astype(np.uint8), "RGBA").convert("RGBa").filter(ImageFilter.GaussianBlur(1.7)).convert("RGBA")


if __name__ == "__main__":
    sheet = Image.new("RGBA", (CELL * 6, CELL * 3))
    with Pool(4) as pool:
        for i, im in enumerate(pool.imap(leaf, range(12))):
            sheet.paste(with_shadow(im), (i % 6 * CELL, i // 6 * CELL))
            sheet.paste(far(im), (i % 6 * 128, 512 + i // 6 * 128))
    sheet.save(OUT, quality=84, method=6)
    print(OUT.name, OUT.stat().st_size // 1024, "KB")
