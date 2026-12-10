"""Body landmark extraction with MediaPipe Pose.

Posely uses 13 of MediaPipe's 33 pose landmarks: the nose plus shoulders,
elbows, wrists, hips, knees and ankles. Coordinates are normalised to the
image: x runs 0..1 from the left edge, y runs 0..1 from the top edge.
"Left" and "right" are the person's own left and right.
"""

from __future__ import annotations

import io
import threading

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

# Order of the 13 landmarks in every pose array, request and response.
LANDMARK_NAMES = (
    "nose",
    "left_shoulder",
    "right_shoulder",
    "left_elbow",
    "right_elbow",
    "left_wrist",
    "right_wrist",
    "left_hip",
    "right_hip",
    "left_knee",
    "right_knee",
    "left_ankle",
    "right_ankle",
)

# Index of each of the 13 landmarks in MediaPipe's 33-landmark pose model.
MEDIAPIPE_INDICES = (0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28)

# Pairs of indices into LANDMARK_NAMES that form the stick figure.
CONNECTIONS = (
    (1, 3), (3, 5),    # left arm
    (2, 4), (4, 6),    # right arm
    (1, 2),            # shoulders
    (1, 7), (2, 8),    # torso sides
    (7, 8),            # hips
    (7, 9), (9, 11),   # left leg
    (8, 10), (10, 12), # right leg
)

# Landmarks MediaPipe is less sure about than this are treated as missing.
# The pose library was built with the same threshold.
VISIBILITY_THRESHOLD = 0.6

# Photos are downscaled to this longest side before detection. MediaPipe
# works on a 256x256 input internally, so larger images only cost time.
MAX_SIDE = 640

NUM_LANDMARKS = len(LANDMARK_NAMES)


class InvalidImageError(ValueError):
    """The uploaded bytes are not an image Pillow can read."""


def decode_image(data: bytes) -> np.ndarray:
    """Decode image bytes into an RGB uint8 array, honouring EXIF rotation.

    Phone cameras often store photos sideways with an EXIF orientation tag;
    without exif_transpose the pose would be detected rotated by 90 degrees.
    """
    try:
        with Image.open(io.BytesIO(data)) as img:
            img = ImageOps.exif_transpose(img)
            img = img.convert("RGB")
            img.thumbnail((MAX_SIDE, MAX_SIDE))
            return np.asarray(img, dtype=np.uint8).copy()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise InvalidImageError("The upload is not a readable image.") from exc


class PoseDetector:
    """Thread-safe wrapper around a single MediaPipe Pose instance.

    MediaPipe is imported lazily so that importing this module (for example
    in the matching tests) does not load the model.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pose = None

    def _get_pose(self):
        if self._pose is None:
            import mediapipe as mp

            self._pose = mp.solutions.pose.Pose(
                static_image_mode=True,
                model_complexity=1,
                min_detection_confidence=0.5,
            )
        return self._pose

    def detect(self, rgb: np.ndarray) -> np.ndarray | None:
        """Return a (13, 2) array of x, y, with NaN for missing landmarks.

        Returns None when no person is found at all.
        """
        with self._lock:
            result = self._get_pose().process(rgb)
        if result.pose_landmarks is None:
            return None
        lms = result.pose_landmarks.landmark
        pose = np.full((NUM_LANDMARKS, 2), np.nan)
        for out_i, mp_i in enumerate(MEDIAPIPE_INDICES):
            lm = lms[mp_i]
            if lm.visibility > VISIBILITY_THRESHOLD:
                pose[out_i] = (lm.x, lm.y)
        return pose
