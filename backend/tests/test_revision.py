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
    import app.analisis as analisis
    importlib.reload(analisis)
    monkeypatch.setattr(analisis, "get_detector", lambda: FakeDetector())
    import app.revision as revision
    importlib.reload(revision)
    import app.main as main
    importlib.reload(main)
    return TestClient(main.app)


def imagen_bytes():
    buf = io.BytesIO()
    Image.new("RGB", (10, 10), color="green").save(buf, format="PNG")
    buf.seek(0)
    return buf


def preparar_analisis(client):
    # Crea lote, sube imagen y analiza; devuelve (lote_id, public_code, analysis_id)
    r = client.post("/lots", json={"owner": "Ana"})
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

    # Ficha publica (sin datos privados)
    r = client.get(f"/public/lots/{public_code}")
    assert r.status_code == 200
    data = r.json()
    assert data["public_code"] == public_code
    assert "owner" not in data
    assert data["aviso"] == "Estimacion visual, no certificacion oficial."
    assert data["imagenes"][0]["conteo_estimado"] == 3  # muestra corregido

    # QR
    r2 = client.get(f"/lots/{lote_id}/qr")
    assert r2.status_code == 200
    assert r2.headers["content-type"] == "image/png"
    assert len(r2.content) > 100
