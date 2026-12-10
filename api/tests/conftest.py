import io
from pathlib import Path

import pytest
from PIL import Image

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture(scope="session")
def person_jpeg() -> bytes:
    return (FIXTURES / "person.jpg").read_bytes()


@pytest.fixture(scope="session")
def empty_scene_jpeg() -> bytes:
    """A plain gradient with nobody in it."""
    img = Image.linear_gradient("L").resize((480, 640)).convert("RGB")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture(scope="session")
def client():
    from app import create_app

    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()
