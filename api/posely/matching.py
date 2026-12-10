"""Nearest-neighbour matching against the committed pose library.

The library (``api/data/pose_arr.npy``) holds 895 poses that the hackathon
team extracted with MediaPipe from photos scraped from Unsplash. The photos
themselves were never committed; only the landmarks and file names remain.

Poses are compared with a similarity alignment on the landmarks that both
poses have: each pose is centred on the mean of those shared landmarks and
scaled to unit RMS radius, then the mean squared distance is taken. That makes
the score independent of where the person stands in the frame and how large
they appear, and a missing landmark never counts as a point in the corner of
the image (which is what the original zero-filled Euclidean distance did).
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import numpy as np

from .landmarks import NUM_LANDMARKS

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
POSE_FILE = DATA_DIR / "pose_arr.npy"
NAME_FILE = DATA_DIR / "name_arr.json"

# Two poses must share at least this many landmarks to be compared.
MIN_SHARED_LANDMARKS = 6

# Added to the score per unit of the user's landmarks a library pose lacks.
# Without it, upper-body-only library poses (about 30% of the library has no
# hips or legs) win for full-body photos, and the overlay has no legs to match.
COVERAGE_WEIGHT = 0.3

# Knees and ankles. When the user's legs are visible, library poses with
# fewer than LEG_MIN of these rank after every pose that has legs: an overlay
# without legs gives a full-body photo nothing to line the legs up with.
LEG_INDICES = (9, 10, 11, 12)
LEG_MIN = 2


@dataclass(frozen=True)
class Match:
    id: int
    score: float
    pose: np.ndarray  # (13, 2) library pose, NaN where missing
    aligned_pose: np.ndarray  # (13, 2) library pose moved onto the user's body


@dataclass(frozen=True)
class PoseLibrary:
    poses: np.ndarray  # (N, 13, 2), NaN where missing
    names: tuple[str, ...]

    def __len__(self) -> int:
        return len(self.poses)


def library_from_array(raw: np.ndarray, names=None) -> PoseLibrary:
    """Build a library from an (N, 13, 2 or 3) array that uses 0 for missing."""
    raw = np.asarray(raw, dtype=np.float64)
    if raw.ndim != 3 or raw.shape[1] != NUM_LANDMARKS:
        raise ValueError(f"expected (N, {NUM_LANDMARKS}, 2|3), got {raw.shape}")
    xy = raw[:, :, :2].copy()
    missing = np.all(raw == 0, axis=2)
    xy[missing] = np.nan
    if names is None:
        names = [str(i) for i in range(len(xy))]
    return PoseLibrary(poses=xy, names=tuple(names))


@lru_cache(maxsize=1)
def load_library() -> PoseLibrary:
    """Load the committed pose library. Paths do not depend on the cwd."""
    raw = np.load(POSE_FILE)
    with NAME_FILE.open(encoding="utf-8") as f:
        names = json.load(f)
    return library_from_array(raw, names)


def _normalise(points: np.ndarray, mask: np.ndarray, count: np.ndarray):
    """Centre and scale each row of ``points`` over the landmarks in ``mask``.

    points: (N, 13, 2) with no NaNs; mask: (N, 13) bool; count: (N,)
    Returns (normalised points, centroid (N, 2), scale (N,)).
    """
    w = mask[..., None].astype(np.float64)
    safe = np.maximum(count, 1)[:, None]
    centroid = (points * w).sum(axis=1) / safe
    centred = (points - centroid[:, None, :]) * w
    scale = np.sqrt((centred**2).sum(axis=(1, 2)) / np.maximum(count, 1))
    scale = np.where(scale > 1e-9, scale, 1.0)
    return centred / scale[:, None, None], centroid, scale


def match(
    user_pose: np.ndarray,
    library: PoseLibrary,
    k: int = 3,
    min_shared: int = MIN_SHARED_LANDMARKS,
    coverage_weight: float = COVERAGE_WEIGHT,
) -> list[Match]:
    """Return the ``k`` library poses closest to ``user_pose``, best first.

    user_pose: (13, 2) with NaN for missing landmarks.
    Returns an empty list when the user pose has fewer than ``min_shared``
    landmarks or no library pose shares enough of them.
    """
    user_pose = np.asarray(user_pose, dtype=np.float64)
    user_present = ~np.isnan(user_pose).any(axis=1)
    if user_present.sum() < min_shared:
        return []

    lib = library.poses
    lib_present = ~np.isnan(lib).any(axis=2)
    shared = lib_present & user_present[None, :]
    count = shared.sum(axis=1)

    user_filled = np.nan_to_num(user_pose)[None].repeat(len(lib), axis=0)
    lib_filled = np.nan_to_num(lib)

    u_norm, u_centroid, u_scale = _normalise(user_filled, shared, count)
    l_norm, l_centroid, l_scale = _normalise(lib_filled, shared, count)

    sq = ((u_norm - l_norm) ** 2).sum(axis=2)  # (N, 13), 0 where not shared
    score = np.sqrt(sq.sum(axis=1) / np.maximum(count, 1))
    score = score + coverage_weight * (1 - count / user_present.sum())
    score = np.where(count >= min_shared, score, np.inf)

    lacks_legs = np.zeros(len(lib), dtype=bool)
    if user_present[list(LEG_INDICES)].sum() >= LEG_MIN:
        lacks_legs = lib_present[:, list(LEG_INDICES)].sum(axis=1) < LEG_MIN
    # Primary key: has legs (when the user does); secondary: score.
    order = np.lexsort((score, lacks_legs))
    results: list[Match] = []
    for idx in order[:k]:
        if not np.isfinite(score[idx]):
            break
        # Move the whole library pose (including landmarks the user lacks)
        # onto the user's position and size, using the shared-landmark fit.
        aligned = (lib[idx] - l_centroid[idx]) / l_scale[idx] * u_scale[idx] + u_centroid[idx]
        results.append(
            Match(
                id=int(idx),
                score=float(score[idx]),
                pose=lib[idx].copy(),
                aligned_pose=aligned,
            )
        )
    return results
