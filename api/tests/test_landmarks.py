import io

import numpy as np
import pytest
from PIL import Image

from posely.landmarks import InvalidImageError, PoseDetector, decode_image


@pytest.fixture(scope="module")
def detector():
    return PoseDetector()


def test_detects_person_in_fixture(detector, person_jpeg):
    pose = detector.detect(decode_image(person_jpeg))
    assert pose is not None
    assert pose.shape == (13, 2)
    present = ~np.isnan(pose).any(axis=1)
    assert present.sum() >= 10
    # Coordinates are normalised to the image.
    assert np.all((pose[present] > -0.1) & (pose[present] < 1.1))
    nose_y, left_ankle_y = pose[0, 1], pose[11, 1]
    if present[0] and present[11]:
        assert nose_y < left_ankle_y  # standing upright: head above feet


def test_no_person_returns_none(detector, empty_scene_jpeg):
    assert detector.detect(decode_image(empty_scene_jpeg)) is None


def test_exif_rotation_is_applied():
    img = Image.new("RGB", (40, 20))
    exif = Image.Exif()
    exif[0x0112] = 6  # rotate 90 degrees clockwise on display
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif)
    assert decode_image(buf.getvalue()).shape[:2] == (40, 20)


def test_rejects_non_image():
    with pytest.raises(InvalidImageError):
        decode_image(b"definitely not a jpeg")
