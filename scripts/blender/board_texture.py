# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11"]
# ///
"""Draws the printed logic board: colour and a metal/roughness map.

Usage: uv run scripts/blender/board_texture.py [out_dir]
"""

import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import stack_layout as L  # noqa: E402

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "public/models")
SCALE = 2  # drawn at 2x, then reduced
W = 1536 * SCALE
PX = W / L.BOARD[0]
H = round(L.BOARD[1] * PX)

MASK = (13, 52, 62)
TRACE = (28, 84, 97)
SILK = (206, 214, 212)
GOLD = (222, 178, 98)

colour = Image.new("RGB", (W, H), MASK)
metal = Image.new("L", (W, H), 0)
draw = ImageDraw.Draw(colour)
mdraw = ImageDraw.Draw(metal)
rng = random.Random(7)


def pt(x, y):
    return ((x + L.BOARD[0] / 2) * PX, (L.BOARD[1] / 2 - y) * PX)


def line(points, width=0.011, fill=TRACE):
    draw.line([pt(*p) for p in points], fill=fill, width=round(width * PX), joint="curve")


def via(x, y, r=0.013):
    cx, cy = pt(x, y)
    for d, radius, fill in ((draw, r, GOLD), (mdraw, r, 255), (draw, r * 0.5, (6, 16, 19)), (mdraw, r * 0.5, 0)):
        q = radius * PX
        d.ellipse((cx - q, cy - q, cx + q, cy + q), fill=fill)


def pad(x, y, w, h):
    x0, y0 = pt(x - w / 2, y + h / 2)
    x1, y1 = pt(x + w / 2, y - h / 2)
    draw.rectangle((x0, y0, x1, y1), fill=GOLD)
    mdraw.rectangle((x0, y0, x1, y1), fill=255)


def outline(x, y, w, h, pad_by=0.025):
    x0, y0 = pt(x - w / 2 - pad_by, y + h / 2 + pad_by)
    x1, y1 = pt(x + w / 2 + pad_by, y - h / 2 - pad_by)
    draw.rectangle((x0, y0, x1, y1), outline=SILK, width=round(0.006 * PX))


def bus(x0, y0, x1, y1, count, pitch=0.022, end_pitch=None):
    """Parallel traces with one 45 degree jog, horizontal at both ends."""
    end_pitch = end_pitch or pitch
    for i in range(count):
        k = i - (count - 1) / 2
        a, b = y0 + k * pitch, y1 + k * end_pitch
        span, dy = x1 - x0, b - a
        mid = x0 + span / 2 - k * pitch * (0.41 if dy > 0 else -0.41)
        run = min(abs(dy), abs(span)) / 2
        s = 1 if span > 0 else -1
        line([(x0, a), (mid - s * run, a), (mid + s * run, b), (x1, b)])


def vbus(x0, y0, x1, y1, count, pitch=0.026):
    for i in range(count):
        k = i - (count - 1) / 2
        a, b = x0 + k * pitch, x1 + k * pitch
        dy, dx = y1 - y0, b - a
        run = min(abs(dx), abs(dy)) / 2
        s = 1 if dy > 0 else -1
        mid = (y0 + y1) / 2 - k * pitch * (0.41 if dx * s > 0 else -0.41)
        line([(a, y0), (a, mid - s * run), (b, mid + s * run), (b, y1)])


cx, cy, size = L.CPU
half = size / 2
# copper pours, just visible under the solder mask
for box in ((-1.45, 0.62, -0.2, 0.93), (0.9, -0.93, 1.45, -0.68), (-1.45, -0.93, -0.8, -0.72)):
    x0, y0 = pt(box[0], box[3])
    x1, y1 = pt(box[2], box[1])
    draw.rounded_rectangle((x0, y0, x1, y1), radius=0.03 * PX, fill=(17, 62, 73))

for i, (mx, my) in enumerate(L.MEMORY):
    bus(cx + half, cy + 0.27 - i * 0.18, mx - L.MEMORY_SIZE[0] / 2, my, 7)
for (px, py, _), ty in zip(L.PORTS, (0.24, 0.06, -0.2)):
    bus(px, py, cx - half, cy + ty, 5)
for x, y, s in L.CONTROLLERS[:2]:
    bus(0.62 + 0.23, y + 0.1, x - s / 2, y, 6)
    bus(x + s / 2, y, 1.46, y + 0.06, 4)
vbus(cx, cy - half, -0.02, -0.86, 20)
vbus(-0.32, 0.7, cx, cy + half, 12, 0.034)
bus(-0.84, -0.52, cx - half + 0.05, cy - 0.32, 5)

parts = L.small_parts()
for x, y, rotated in parts:
    w, h = (0.034, 0.03) if rotated else (0.03, 0.034)
    for s in (-1, 1):
        pad(x + (0 if rotated else s * 0.026), y + (s * 0.026 if rotated else 0), w, h)

blocked = [(cx, cy, size + 0.1, size + 0.1)]
blocked += [(x, y, L.MEMORY_SIZE[0] + 0.04, L.MEMORY_SIZE[1] + 0.04) for x, y in L.MEMORY]
blocked += [(x, y, s + 0.05, s + 0.05) for x, y, s in L.CONTROLLERS]
placed = 0
while placed < 190:
    x, y = rng.uniform(-1.42, 1.42), rng.uniform(-0.84, 0.88)
    if any(abs(x - bx) < bw / 2 and abs(y - by) < bh / 2 for bx, by, bw, bh in blocked):
        continue
    via(x, y, rng.choice((0.01, 0.012, 0.014)))
    placed += 1

outline(cx, cy, size, size, 0.035)
for x, y in L.MEMORY:
    outline(x, y, *L.MEMORY_SIZE)
for x, y, s in L.CONTROLLERS:
    outline(x, y, s, s, 0.05)
for x, y in L.HOLES:
    q = 0.085 * PX
    px, py = pt(x, y)
    draw.ellipse((px - q, py - q, px + q, py + q), fill=GOLD)
    mdraw.ellipse((px - q, py - q, px + q, py + q), fill=255)

font = ImageFont.load_default(size=round(0.05 * PX))
small = ImageFont.load_default(size=round(0.034 * PX))
for i, (x, y) in enumerate(L.MEMORY):
    draw.text(pt(x - 0.22, y + 0.225), f"U{i + 2}", font=small, fill=SILK)
draw.text(pt(cx - half - 0.02, cy + half + 0.17), "U1", font=small, fill=SILK)
draw.text(pt(0.9, -0.76), "MG-API REV A", font=font, fill=SILK)

colour = colour.resize((W // SCALE, H // SCALE), Image.LANCZOS)
metal = metal.resize(colour.size, Image.LANCZOS)
# glTF/three convention: green = roughness, blue = metalness
rough = metal.point(lambda v: round(128 - v * 0.22))
orm = Image.merge("RGB", (Image.new("L", colour.size, 255), rough, metal))
OUT.mkdir(parents=True, exist_ok=True)
colour.save(OUT / "stack-board.webp", quality=84, method=6)
orm.filter(ImageFilter.GaussianBlur(0.4)).save(OUT / "stack-board-orm.webp", quality=80, method=6)
for name in ("stack-board.webp", "stack-board-orm.webp"):
    print(name, colour.size, (OUT / name).stat().st_size)
