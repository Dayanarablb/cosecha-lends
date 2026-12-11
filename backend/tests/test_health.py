# Pruebas basicas de la API.
# Se usa TestClient de FastAPI para llamar /health sin levantar el servidor.
import os
import importlib

from fastapi.testclient import TestClient


def test_health(tmp_path, monkeypatch):
    # /health debe responder 200 y status ok.
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path}/test.db")
    import app.db as db
    importlib.reload(db)
    db.crear_tablas()
    import app.main as main
    importlib.reload(main)
    client = TestClient(main.app)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
