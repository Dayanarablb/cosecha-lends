# Pruebas del CRUD de lotes (D4).
# Usa una base SQLite temporal para no tocar datos reales.
import os
import importlib

from fastapi.testclient import TestClient


def crear_cliente(tmp_path):
    # Configura una BD temporal antes de importar la app.
    os.environ["DATABASE_URL"] = f"sqlite:///{tmp_path}/test.db"
    import app.db as db
    importlib.reload(db)
    db.crear_tablas()
    import app.main as main
    importlib.reload(main)
    return TestClient(main.app), db


def test_crear_listar_y_obtener_lote(tmp_path):
    client, db = crear_cliente(tmp_path)

    # Crear
    r = client.post("/lots", json={"owner": "Juan", "variedad": "Barraganete"})
    assert r.status_code == 200
    data = r.json()
    assert data["owner"] == "Juan"
    assert data["variedad"] == "Barraganete"
    assert data["estado"] == "Borrador"
    assert data["public_code"].startswith("CL-")
    lote_id = data["id"]

    # Listar
    r2 = client.get("/lots")
    assert r2.status_code == 200
    lista = r2.json()
    assert any(l["id"] == lote_id for l in lista)

    # Obtener por id
    r3 = client.get(f"/lots/{lote_id}")
    assert r3.status_code == 200
    assert r3.json()["public_code"] == data["public_code"]


def test_obtener_lote_inexistente(tmp_path):
    client, _ = crear_cliente(tmp_path)
    r = client.get("/lots/9999")
    assert r.status_code == 404
