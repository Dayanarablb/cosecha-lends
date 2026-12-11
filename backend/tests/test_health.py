# Pruebas basicas de la API.
# Se usa TestClient de FastAPI para llamar /health sin levantar el servidor.
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    # /health debe responder 200 y status ok.
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
