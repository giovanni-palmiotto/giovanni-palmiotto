"""Generates assets/avatar.png: the heartbeat line from the ClinicFlow AI mark, in the banner's colours.

Needs Pillow.
Run from the repository root:  python tools/generate_avatar.py
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUTPUT = Path(__file__).resolve().parent.parent / "assets" / "avatar.png"

FINAL = 1024
SCALE = 2  # drawn at twice the size, then reduced, for smooth edges
SIZE = FINAL * SCALE

SURFACE_FROM = (14, 22, 38)
SURFACE_TO = (11, 18, 32)
TEAL = (45, 212, 191)
SKY = (96, 165, 250)

# The heartbeat path from clinicflow-mark.svg, in the mark's own 64 x 64 units.
HEARTBEAT = [(21.5, 34), (27, 34), (30, 30), (32, 34), (34, 24), (36.5, 43), (39, 34), (51, 34)]
UNIT = SIZE * 0.6 / 29.5  # the line is 29.5 units wide and fills 60% of the picture
STROKE = 2.2  # units; the mark uses 2
CENTRE = (36.25, 33.5)


def place(point: tuple) -> tuple:
    return SIZE / 2 + (point[0] - CENTRE[0]) * UNIT, SIZE / 2 + (point[1] - CENTRE[1]) * UNIT


def blend(start: tuple, end: tuple, amount: float) -> tuple:
    return tuple(round(a + (b - a) * amount) for a, b in zip(start, end))


def horizontal_gradient(start: tuple, end: tuple, left: float, right: float) -> Image.Image:
    row = Image.new("RGB", (SIZE, 1))

    row.putdata([
        blend(start, end, min(1, max(0, (x - left) / (right - left))))
        for x in range(SIZE)
    ])

    return row.resize((SIZE, SIZE))


def surface() -> Image.Image:
    diagonal = Image.linear_gradient("L").resize((SIZE, SIZE))
    diagonal = ImageChops.add(diagonal, diagonal.rotate(90), scale=2)
    image = Image.composite(Image.new("RGB", (SIZE, SIZE), SURFACE_TO), Image.new("RGB", (SIZE, SIZE), SURFACE_FROM), diagonal)

    halo = Image.new("L", (SIZE, SIZE), 0)
    centre_x, centre_y, radius = 0.78 * SIZE, 0.19 * SIZE, 0.42 * SIZE

    ImageDraw.Draw(halo).ellipse(
        (centre_x - radius, centre_y - radius, centre_x + radius, centre_y + radius),
        fill=40)

    halo = halo.filter(ImageFilter.GaussianBlur(0.17 * SIZE))

    return Image.composite(Image.new("RGB", (SIZE, SIZE), SKY), image, halo)


def heartbeat_mask(stroke: float) -> Image.Image:
    mask = Image.new("L", (SIZE, SIZE), 0)
    draw = ImageDraw.Draw(mask)
    points = [place(point) for point in HEARTBEAT]
    draw.line(points, fill=255, width=round(stroke * UNIT), joint="curve")
    radius = stroke * UNIT / 2

    for x, y in points:
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=255)

    return mask


def main() -> None:
    image = surface()
    accent = horizontal_gradient(TEAL, SKY, place(HEARTBEAT[0])[0], place(HEARTBEAT[-1])[0])

    glow = heartbeat_mask(STROKE * 1.5).filter(ImageFilter.GaussianBlur(0.022 * SIZE)).point(lambda value: round(value * 0.6))
    image = Image.composite(accent, image, glow)
    image = Image.composite(accent, image, heartbeat_mask(STROKE))

    image.resize((FINAL, FINAL), Image.LANCZOS).save(OUTPUT, optimize=True)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
