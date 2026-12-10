import numpy as np
import pytest

from posely.matching import library_from_array, load_library, match


@pytest.fixture(scope="module")
def library():
    return load_library()


def full_pose_index(library):
    """Index of a library pose that has all 13 landmarks."""
    present = ~np.isnan(library.poses).any(axis=2)
    return int(np.flatnonzero(present.all(axis=1))[0])


def test_library_loads_with_names(library):
    assert library.poses.shape == (895, 13, 2)
    assert len(library.names) == 895
    # Missing landmarks are stored as 0 on disk and must become NaN.
    assert not (library.poses == 0).all(axis=2).any()


def test_exact_pose_matches_itself(library):
    i = full_pose_index(library)
    best = match(library.poses[i], library, k=1)[0]
    assert best.id == i
    assert best.score == pytest.approx(0.0, abs=1e-9)


@pytest.mark.parametrize("scale, shift", [(0.5, (0.3, 0.1)), (1.7, (-0.2, 0.25)), (1.0, (0.4, -0.3))])
def test_shifted_and_scaled_pose_matches_same_entry(library, scale, shift):
    i = full_pose_index(library)
    moved = library.poses[i] * scale + np.array(shift)
    best = match(moved, library, k=1)[0]
    assert best.id == i
    assert best.score == pytest.approx(0.0, abs=1e-9)
    # The aligned suggestion lands on the moved pose.
    np.testing.assert_allclose(best.aligned_pose, moved, atol=1e-9)


def test_pose_with_two_missing_landmarks_still_matches(library):
    i = full_pose_index(library)
    partial = library.poses[i].copy()
    partial[[9, 12]] = np.nan  # left knee, right ankle
    best = match(partial, library, k=1)[0]
    assert best.id == i
    # The suggestion still includes the landmarks the user was missing.
    assert not np.isnan(best.aligned_pose[[9, 12]]).any()


def test_missing_landmarks_are_not_treated_as_corner_points():
    # Two library poses: B is identical to the user's pose except that its
    # ankles are missing; A has ankles but a very different upper body. The old
    # zero-filled distance preferred A. Shared-landmark matching picks B.
    user = np.array(
        [[0.5, 0.1], [0.4, 0.2], [0.6, 0.2], [0.35, 0.3], [0.65, 0.3], [0.3, 0.4], [0.7, 0.4],
         [0.45, 0.5], [0.55, 0.5], [0.45, 0.7], [0.55, 0.7], [0.45, 0.9], [0.55, 0.9]]
    )
    b = user.copy()
    b[11:] = 0
    a = user.copy()
    a[3:7] = [[0.4, 0.05], [0.6, 0.05], [0.4, 0.0], [0.6, 0.0]]  # arms straight up
    lib = library_from_array(np.stack([a, b]))
    best = match(user, lib, k=1)[0]
    assert best.id == 1


def test_returns_k_distinct_suggestions_best_first(library):
    i = full_pose_index(library)
    results = match(library.poses[i], library, k=3)
    assert len(results) == 3
    assert len({r.id for r in results}) == 3
    scores = [r.score for r in results]
    assert scores == sorted(scores)


def test_too_few_landmarks_gives_no_match(library):
    pose = np.full((13, 2), np.nan)
    pose[:5] = library.poses[full_pose_index(library)][:5]
    assert match(pose, library) == []


def test_prefers_library_poses_that_cover_the_users_landmarks():
    # Same upper body; the full-body library pose should beat the one with
    # no legs, even though both fit the shared landmarks perfectly.
    user = np.array(
        [[0.5, 0.1], [0.4, 0.2], [0.6, 0.2], [0.35, 0.3], [0.65, 0.3], [0.3, 0.4], [0.7, 0.4],
         [0.45, 0.5], [0.55, 0.5], [0.45, 0.7], [0.55, 0.7], [0.45, 0.9], [0.55, 0.9]]
    )
    upper_only = user.copy()
    upper_only[7:] = 0
    lib = library_from_array(np.stack([upper_only, user]))
    assert [m.id for m in match(user, lib, k=2)] == [1, 0]


def test_full_body_photo_ranks_poses_with_legs_first(library):
    # A real full-body pose: every top suggestion must include legs.
    i = full_pose_index(library)
    for result in match(library.poses[i], library, k=3):
        legs = ~np.isnan(result.pose[9:13]).any(axis=1)
        assert legs.sum() >= 2


def test_legless_pose_still_matches_when_user_has_no_legs():
    user = np.array(
        [[0.5, 0.1], [0.4, 0.2], [0.6, 0.2], [0.35, 0.3], [0.65, 0.3], [0.3, 0.4], [0.7, 0.4],
         [0.45, 0.5], [0.55, 0.5], [0, 0], [0, 0], [0, 0], [0, 0]]
    )
    lib = library_from_array(np.stack([user]))
    user_nan = library_from_array(user[None]).poses[0]
    assert match(user_nan, lib, k=1)[0].id == 0
