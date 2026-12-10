"""Posely API: POST a photo of a person, get back suggested poses as landmarks.

Run with ``python app.py`` (or ``python api/app.py`` from the repo root).
Configuration comes from environment variables:

- POSELY_HOST  interface to bind, default 127.0.0.1. Use 0.0.0.0 so a phone
               on the same Wi-Fi network can reach the server.
- POSELY_PORT  port, default 5002.
- FLASK_DEBUG  set to 1 to enable Flask's debugger. Never do this on a
               server that other machines can reach.
"""

from __future__ import annotations

import logging
import math
import os
import sys
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

# Make ``posely`` importable no matter which directory the server starts from.
sys.path.insert(0, str(Path(__file__).resolve().parent))

from posely import (  # noqa: E402
    CONNECTIONS,
    LANDMARK_NAMES,
    InvalidImageError,
    PoseDetector,
    decode_image,
    load_library,
    match,
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
NUM_SUGGESTIONS = 3

log = logging.getLogger("posely")


def _points(pose) -> list:
    """(13, 2) array with NaN for missing -> list of [x, y] or None."""
    out = []
    for x, y in pose:
        if math.isnan(x) or math.isnan(y):
            out.append(None)
        else:
            out.append([round(float(x), 4), round(float(y), 4)])
    return out


def _error(status: int, code: str, message: str):
    return jsonify({"error": {"code": code, "message": message}}), status


def create_app(detector: PoseDetector | None = None) -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES
    CORS(app)

    detector = detector or PoseDetector()
    library = load_library()

    @app.get("/")
    def health():
        return jsonify({"status": "ok", "poses_in_library": len(library)})

    @app.post("/api/photo")
    def photo():
        upload = request.files.get("image")
        if upload is None or upload.filename == "":
            return _error(400, "missing_image", "Send the photo as multipart form field 'image'.")

        try:
            rgb = decode_image(upload.read())
        except InvalidImageError as exc:
            return _error(400, "invalid_image", str(exc))

        user_pose = detector.detect(rgb)
        if user_pose is None:
            return _error(422, "no_person", "No person was found in the photo.")

        matches = match(user_pose, library, k=NUM_SUGGESTIONS)
        if not matches:
            return _error(
                422,
                "pose_incomplete",
                "Not enough of the body is visible. Step back so your shoulders, "
                "arms and hips are in the frame.",
            )

        return jsonify(
            {
                "landmarks": list(LANDMARK_NAMES),
                "connections": [list(c) for c in CONNECTIONS],
                "image_size": {"width": int(rgb.shape[1]), "height": int(rgb.shape[0])},
                "user_pose": _points(user_pose),
                "suggestions": [
                    {
                        "id": m.id,
                        "score": round(m.score, 4),
                        "pose": _points(m.pose),
                        "aligned_pose": _points(m.aligned_pose),
                    }
                    for m in matches
                ],
            }
        )

    @app.errorhandler(HTTPException)
    def http_error(exc: HTTPException):
        if exc.code == 413:
            limit_mb = MAX_UPLOAD_BYTES // (1024 * 1024)
            return _error(413, "too_large", f"The photo is larger than {limit_mb} MB.")
        return _error(exc.code or 500, "http_error", exc.description or exc.name)

    @app.errorhandler(Exception)
    def unexpected_error(exc: Exception):
        log.exception("Unhandled error")
        return _error(500, "server_error", "Something went wrong on the server.")

    return app


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    host = os.environ.get("POSELY_HOST", "127.0.0.1")
    port = int(os.environ.get("POSELY_PORT", "5002"))
    debug = os.environ.get("FLASK_DEBUG") == "1"
    create_app().run(host=host, port=port, debug=debug)


if __name__ == "__main__":
    main()
