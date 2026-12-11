# Pruebas de correccion, ficha publica y QR (D6).
import io
import os
import importlib

from fastapi.testclient import TestClient
from PIL import Image


class FakeDetector:
    model_version = "fake-yolo"

    def detect(self, imagen):
        return [{"x1": 1, "y1": 2, "x2": 3, "y2": 4, "conf": 0.9}]


def crear_cliente(tmp_path, monkeypatch):
    os.environ["DATABASE_URL"] = f"sqlite:///{tmp_path}/test.db"
    os.environ["UPLOAD_DIR"] = str(tmp_path / "uploads")
    os.environ["PUBLIC_BASE_URL"] = "http://localhost:5173/p"

    import app.db as db
    importlib.reload(db)
    db.crear_tablas()
    import app.auth as auth
    importlib.reload(auth)
    import app.lotes as lotes
    importlib.reload(lotes)
    import app.analisis as analisis
    importlib.reload(analisis)
    monkeypatch.setattr(analisis, "get_detector", lambda: FakeDetector())
    import app.revision as revision
    importlib.reload(revision)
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


def imagen_bytes():
    buf = io.BytesIO()
    Image.new("RGB", (10, 10), color="green").save(buf, format="PNG")
    buf.seek(0)
    return buf


def preparar_analisis(client):
    # Crea lote, sube imagen y analiza; devuelve (lote_id, public_code, analysis_id)
    r = client.post("/lots", json={"variedad": "Barraganete"})
    lote = r.json()
    files = {"file": ("foto.png", imagen_bytes(), "image/png")}
    r2 = client.post(f"/lots/{lote['id']}/images", files=files)
    image_id = r2.json()["id"]
    r3 = client.post(f"/images/{image_id}/analyze")
    return lote["id"], lote["public_code"], r3.json()["id"]


def test_correccion_conserva_original(tmp_path, monkeypatch):
    client = crear_cliente(tmp_path, monkeypatch)
    lote_id, _, analysis_id = preparar_analisis(client)

    r = client.put(f"/analyses/{analysis_id}/correction", json={"corrected_count": 5, "notes": "ajuste"})
    assert r.status_code == 200
    data = r.json()
    assert data["corrected_count"] == 5
    assert data["original_count"] == 1  # el original se conserva
    assert data["notes"] == "ajuste"


def test_ficha_publica_y_qr(tmp_path, monkeypatch):
    client = crear_cliente(tmp_path, monkeypatch)
    lote_id, public_code, analysis_id = preparar_analisis(client)
    client.put(f"/analyses/{analysis_id}/correction", json={"corrected_count": 3})

    lot = next(item for item in client.get("/lots").json() if item["id"] == lote_id)
    assert lot["count_estimate"] == 1
    assert lot["photos_analyzed"] == 1
    assert lot["latest_analysis"]["count_estimate"] == 1

    client.post(f"/lots/{lote_id}/share")

    # Ficha publica (sin datos privados)
    r = client.get(f"/public/lots/{public_code}")
    assert r.status_code == 200
    data = r.json()
    assert data["public_code"] == public_code
    assert "owner" not in data
    assert data["aviso"] == "Estimacion visual, no certificacion oficial."
    assert data["imagenes"][0]["conteo_estimado"] == 3  # muestra corregido

    public_image = client.get(
        f"/public/lots/{public_code}/images/{data['imagenes'][0]['image_id']}"
    )
    assert public_image.status_code == 200
    assert public_image.headers["content-type"] == "image/png"

    # QR
    r2 = client.get(f"/lots/{lote_id}/qr")
    assert r2.status_code == 200
    assert r2.headers["content-type"] == "image/png"
    assert len(r2.content) > 100
