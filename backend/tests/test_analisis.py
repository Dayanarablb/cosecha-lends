# Pruebas de subida de imagen y analisis (D5).
import io
import os
import importlib

from fastapi.testclient import TestClient
from PIL import Image


class FakeDetector:
    model_version = "fake-yolo"

    def detect(self, imagen):
        # Devuelve 2 detecciones de ejemplo (una con baja confianza)
        return [
            {"x1": 1, "y1": 2, "x2": 3, "y2": 4, "conf": 0.9},
            {"x1": 10, "y1": 20, "x2": 30, "y2": 40, "conf": 0.2},
        ]


def crear_cliente(tmp_path, monkeypatch):
    # BD y carpeta de uploads temporales
    os.environ["DATABASE_URL"] = f"sqlite:///{tmp_path}/test.db"
    os.environ["UPLOAD_DIR"] = str(tmp_path / "uploads")

    import app.db as db
    importlib.reload(db)
    db.crear_tablas()
    import app.auth as auth
    importlib.reload(auth)
    import app.lotes as lotes
    importlib.reload(lotes)
    import app.analisis as analisis
    importlib.reload(analisis)
    # Reemplaza el detector real por uno falso
    monkeypatch.setattr(analisis, "get_detector", lambda: FakeDetector())

    import app.main as main
    importlib.reload(main)
    client = TestClient(main.app)
    client.post(
        "/auth/register",
        json={"name": "Ana", "email": "ana@example.test", "password": "test-password-123"},
    )
    client.post(
        "/auth/login",
        json={"email": "ana@example.test", "password": "test-password-123"},
    )
    return client


def imagen_bytes(formato="PNG"):
    # Genera una imagen pequena valida en memoria
    buf = io.BytesIO()
    Image.new("RGB", (10, 10), color="green").save(buf, format=formato)
    buf.seek(0)
    return buf


def test_subir_y_analizar_imagen(tmp_path, monkeypatch):
    client = crear_cliente(tmp_path, monkeypatch)

    # Crear lote
    r = client.post("/lots", json={"variedad": "Barraganete"})
    lote_id = r.json()["id"]

    # Subir imagen valida
    files = {"file": ("foto.png", imagen_bytes("PNG"), "image/png")}
    r2 = client.post(f"/lots/{lote_id}/images", files=files)
    assert r2.status_code == 200
    image_id = r2.json()["id"]
    assert r2.json()["lote_id"] == lote_id
    info = client.get(f"/images/{image_id}")
    assert info.status_code == 200
    assert info.json()["lot_id"] == lote_id
    assert info.json()["variedad"] == "Barraganete"
    assert client.get(f"/images/{image_id}/file").status_code == 200

    # Analizar
    r3 = client.post(f"/images/{image_id}/analyze")
    assert r3.status_code == 200
    data = r3.json()
    assert data["count_estimate"] == 2
    assert data["model_version"] == "fake-yolo"
    assert len(data["detections"]) == 2
    # Hay una deteccion con conf 0.2, debe marcar baja confianza
    assert data["low_confidence"] is True


def test_subir_archivo_no_imagen_da_400(tmp_path, monkeypatch):
    client = crear_cliente(tmp_path, monkeypatch)
    r = client.post("/lots", json={"variedad": "Barraganete"})
    lote_id = r.json()["id"]

    files = {"file": ("mal.txt", io.BytesIO(b"no soy imagen"), "text/plain")}
    r2 = client.post(f"/lots/{lote_id}/images", files=files)
    assert r2.status_code == 400
