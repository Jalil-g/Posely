"""Render the app icon, Android adaptive icon and splash image.

The figure is pose 289 from the committed pose library (api/data/pose_arr.npy),
drawn the way the app draws suggestions: the person's left limbs amber, right
limbs cyan, torso white, inside a white photo-booth frame on booth violet.

    python tools/make_app_icons.py    # needs numpy and pillow (api/requirements.txt)
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "app" / "assets"
POSE_ID = 289

VIOLET = (59, 17, 133)       # theme violet800
VIOLET_RAISED = (78, 25, 173)  # theme violet700
AMBER = (255, 178, 26)
CYAN = (79, 227, 240)
WHITE = (255, 255, 255)
OUTLINE = (26, 6, 56)        # theme violet950

BONES = [
    (1, 3, AMBER), (3, 5, AMBER), (2, 4, CYAN), (4, 6, CYAN),
    (1, 2, WHITE), (1, 7, WHITE), (2, 8, WHITE), (7, 8, WHITE),
    (7, 9, AMBER), (9, 11, AMBER), (8, 10, CYAN), (10, 12, CYAN),
]

SS = 4  # supersampling factor


def load_pose():
    poses = np.load(ROOT / "api" / "data" / "pose_arr.npy")
    return poses[POSE_ID, :, :2]


def fit(pose, box, aspect=0.75):
    """Scale pose (normalised photo coords) into box=(x0, y0, x1, y1)."""
    pts = pose * [aspect, 1.0]
    lo, hi = pts.min(0), pts.max(0)
    span = hi - lo
    bw, bh = box[2] - box[0], box[3] - box[1]
    s = min(bw / span[0], bh / span[1])
    off = np.array([box[0] + (bw - span[0] * s) / 2, box[1] + (bh - span[1] * s) / 2])
    return (pts - lo) * s + off


def draw_figure(draw, pts, stroke):
    shoulder = np.linalg.norm(pts[1] - pts[2])
    head_r = max(stroke * 2.4, shoulder * 0.42)
    nose = pts[0]
    for width, colour_of in ((stroke + stroke // 3, lambda c: OUTLINE), (stroke, lambda c: c)):
        for a, b, colour in BONES:
            draw.line([tuple(pts[a]), tuple(pts[b])], fill=colour_of(colour), width=width)
            for p in (pts[a], pts[b]):
                r = width / 2
                draw.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=colour_of(colour))
        draw.ellipse(
            [nose[0] - head_r, nose[1] - head_r, nose[0] + head_r, nose[1] + head_r],
            outline=colour_of(WHITE), width=width,
        )


def render(size, background, frame_box, figure_box, stroke, frame_width):
    big = size * SS
    img = Image.new("RGBA", (big, big), background)
    d = ImageDraw.Draw(img)
    if frame_box is not None:
        fb = [v * SS for v in frame_box]
        d.rectangle(fb, fill=VIOLET_RAISED, outline=WHITE, width=frame_width * SS)
    pts = fit(load_pose(), [v * SS for v in figure_box])
    draw_figure(d, pts, stroke * SS)
    return img.resize((size, size), Image.LANCZOS)


def main():
    # iOS / store icon: full-bleed violet, booth frame centred.
    icon = render(1024, VIOLET + (255,), (262, 150, 762, 874), (322, 230, 702, 800), 26, 22)
    icon.convert("RGB").save(ASSETS / "icon.png", optimize=True)

    # Android adaptive foreground: transparent, content inside the 66% safe zone.
    fg = render(1024, (0, 0, 0, 0), (342, 262, 682, 762), (382, 312, 642, 712), 20, 16)
    fg.save(ASSETS / "adaptive-icon.png", optimize=True)

    # Splash image: shown centred at imageWidth on the violet splash background.
    splash = render(512, (0, 0, 0, 0), (131, 60, 381, 452), (161, 100, 351, 412), 14, 12)
    splash.save(ASSETS / "splash-icon.png", optimize=True)


if __name__ == "__main__":
    main()
