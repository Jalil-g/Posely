import io

from app import MAX_UPLOAD_BYTES


def post(client, payload=None, filename="photo.jpg"):
    data = {} if payload is None else {"image": (io.BytesIO(payload), filename)}
    return client.post("/api/photo", data=data, content_type="multipart/form-data")


def test_health(client):
    r = client.get("/")
    assert r.status_code == 200
    assert r.get_json()["poses_in_library"] == 895


def test_photo_with_person_returns_three_suggestions(client, person_jpeg):
    r = post(client, person_jpeg)
    assert r.status_code == 200
    body = r.get_json()
    assert len(body["landmarks"]) == 13
    assert [1, 3] in body["connections"]
    assert len(body["user_pose"]) == 13
    suggestions = body["suggestions"]
    assert len(suggestions) == 3
    assert len({s["id"] for s in suggestions}) == 3
    for s in suggestions:
        assert len(s["pose"]) == 13
        assert len(s["aligned_pose"]) == 13
        for point in s["aligned_pose"]:
            assert point is None or len(point) == 2


def test_missing_file_is_400(client):
    r = post(client)
    assert r.status_code == 400
    assert r.get_json()["error"]["code"] == "missing_image"


def test_unreadable_file_is_400(client):
    r = post(client, b"not an image")
    assert r.status_code == 400
    assert r.get_json()["error"]["code"] == "invalid_image"


def test_photo_without_person_is_422(client, empty_scene_jpeg):
    r = post(client, empty_scene_jpeg)
    assert r.status_code == 422
    assert r.get_json()["error"]["code"] == "no_person"


def test_oversized_upload_is_413(client):
    r = post(client, b"\0" * (MAX_UPLOAD_BYTES * 2))
    assert r.status_code == 413
    assert r.get_json()["error"]["code"] == "too_large"


def test_cors_preflight(client):
    r = client.options(
        "/api/photo",
        headers={"Origin": "http://example.test", "Access-Control-Request-Method": "POST"},
    )
    assert r.status_code == 200
    assert r.headers.get("Access-Control-Allow-Origin") in ("*", "http://example.test")
