#!/usr/bin/env python3
"""Generate PoseGhost's bundled sample silhouettes and app icons.

Everything is drawn from scratch so the repository ships no third-party
imagery and anybody can regenerate the assets with `npm run assets`.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SAMPLES = ASSETS / "samples"

SAMPLE_SIZE = (1080, 1350)
SUPERSAMPLE = 3

GHOST_WHITE = (245, 245, 247, 236)
INK = (10, 10, 11, 255)
ACCENT = (232, 255, 90, 255)

Point = tuple[float, float]


@dataclass(frozen=True)
class Segment:
    start: Point
    end: Point
    width: int


@dataclass(frozen=True)
class Pose:
    slug: str
    head: tuple[Point, int]
    segments: tuple[Segment, ...]


def scaled(value: float, factor: int) -> float:
    return value * factor


def draw_capsule(
    draw: ImageDraw.ImageDraw,
    start: Point,
    end: Point,
    width: int,
    fill: tuple[int, int, int, int],
    factor: int,
) -> None:
    """Draw a rounded limb: a thick line plus rounded caps on both ends."""
    a = (scaled(start[0], factor), scaled(start[1], factor))
    b = (scaled(end[0], factor), scaled(end[1], factor))
    w = scaled(width, factor)
    draw.line([a, b], fill=fill, width=int(w))
    radius = w / 2
    for x, y in (a, b):
        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=fill)


def draw_pose(pose: Pose) -> Image.Image:
    width, height = SAMPLE_SIZE
    factor = SUPERSAMPLE
    image = Image.new("RGBA", (width * factor, height * factor), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    for segment in pose.segments:
        draw_capsule(draw, segment.start, segment.end, segment.width, GHOST_WHITE, factor)

    (head_x, head_y), head_radius = pose.head
    cx = scaled(head_x, factor)
    cy = scaled(head_y, factor)
    r = scaled(head_radius, factor)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GHOST_WHITE)

    return image.resize((width, height), Image.LANCZOS)


POSES: tuple[Pose, ...] = (
    Pose(
        slug="standing-contrapposto",
        head=((540, 248), 62),
        segments=(
            Segment((540, 300), (540, 386), 76),
            Segment((450, 420), (630, 420), 138),
            Segment((540, 420), (540, 590), 148),
            Segment((540, 590), (540, 700), 166),
            Segment((602, 720), (632, 1000), 58),
            Segment((632, 1000), (676, 1245), 54),
            Segment((478, 720), (452, 995), 58),
            Segment((452, 995), (436, 1250), 54),
            Segment((630, 420), (706, 545), 44),
            Segment((706, 545), (612, 690), 42),
            Segment((450, 420), (400, 548), 44),
            Segment((400, 548), (388, 690), 42),
        ),
    ),
    Pose(
        slug="walking-stride",
        head=((540, 252), 60),
        segments=(
            Segment((540, 304), (540, 388), 74),
            Segment((455, 425), (635, 425), 138),
            Segment((545, 425), (545, 588), 146),
            Segment((545, 588), (545, 696), 162),
            Segment((608, 716), (668, 972), 58),
            Segment((668, 972), (762, 1235), 54),
            Segment((485, 716), (392, 965), 58),
            Segment((392, 965), (300, 1205), 54),
            Segment((635, 425), (742, 505), 44),
            Segment((742, 505), (806, 612), 42),
            Segment((455, 425), (330, 520), 44),
            Segment((330, 520), (272, 638), 42),
        ),
    ),
    Pose(
        slug="arms-raised",
        head=((540, 240), 62),
        segments=(
            Segment((540, 294), (540, 384), 76),
            Segment((455, 421), (625, 421), 140),
            Segment((540, 421), (540, 588), 146),
            Segment((540, 588), (540, 700), 164),
            Segment((600, 720), (660, 975), 58),
            Segment((660, 975), (720, 1195), 54),
            Segment((480, 720), (420, 975), 58),
            Segment((420, 975), (360, 1195), 54),
            Segment((455, 421), (392, 300), 44),
            Segment((392, 300), (420, 168), 42),
            Segment((625, 421), (688, 300), 44),
            Segment((688, 300), (660, 168), 42),
        ),
    ),
    Pose(
        slug="half-body-portrait",
        head=((540, 400), 116),
        segments=(
            Segment((540, 505), (540, 590), 96),
            Segment((428, 690), (652, 690), 186),
            Segment((540, 690), (540, 1330), 252),
            Segment((410, 700), (338, 900), 58),
            Segment((338, 900), (386, 1120), 52),
            Segment((670, 700), (742, 900), 58),
            Segment((742, 900), (694, 1120), 52),
        ),
    ),
)


def ghost_layer(size: int) -> Image.Image:
    """A lime ghost mark with two punched-out eyes, rendered on transparency."""
    factor = 4
    canvas = Image.new("RGBA", (size * factor, size * factor), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    def rect(values: tuple[float, float, float, float]) -> list[float]:
        return [scaled(value, factor) for value in values]

    draw.ellipse(rect((262, 180, 762, 700)), fill=ACCENT)
    draw.rectangle(rect((262, 440, 762, 760)), fill=ACCENT)
    for center_x in (345, 512, 679):
        radius = 83
        draw.ellipse(
            rect((center_x - radius, 760 - radius, center_x + radius, 760 + radius)),
            fill=ACCENT,
        )
    for eye_x in (430, 594):
        radius = 44
        draw.ellipse(rect((eye_x - radius, 430, eye_x + radius, 518)), fill=(0, 0, 0, 0))

    return canvas.resize((size, size), Image.LANCZOS)


def write_app_icon() -> None:
    size = 1024
    icon = Image.new("RGBA", (size, size), INK)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size, size], radius=220, fill=255)
    icon.putalpha(mask)
    icon.alpha_composite(ghost_layer(int(size * 0.78)), (int(size * 0.11), int(size * 0.11)))
    icon.save(ASSETS / "icon.png")

    adaptive = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    adaptive.alpha_composite(ghost_layer(int(size * 0.56)), (int(size * 0.22), int(size * 0.22)))
    adaptive.save(ASSETS / "adaptive-icon.png")

    splash = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    splash.alpha_composite(ghost_layer(320), (96, 96))
    splash.save(ASSETS / "splash-icon.png")


def write_grain() -> None:
    """Seamless 256px noise tile for the 3% film-grain overlay."""
    noise = Image.effect_noise((256, 256), 46).convert("L")
    grain = Image.merge("RGBA", (noise, noise, noise, Image.new("L", (256, 256), 255)))
    grain.save(ASSETS / "grain.png", optimize=True)


def write_samples() -> None:
    SAMPLES.mkdir(parents=True, exist_ok=True)
    for pose in POSES:
        draw_pose(pose).save(SAMPLES / f"{pose.slug}.png", optimize=True)


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    write_app_icon()
    write_grain()
    write_samples()
    print(f"Wrote assets to {ASSETS}")


if __name__ == "__main__":
    main()
