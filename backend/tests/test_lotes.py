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
    import app.auth as auth
    importlib.reload(auth)
    import app.lotes as lotes
    importlib.reload(lotes)
    import app.main as main
    importlib.reload(main)
    client = TestClient(main.app)
    client.post(
        "/auth/register",
        json={"name": "Juan", "email": "juan@example.test", "password": "test-password-123"},
    )
    client.post(
        "/auth/login",
        json={"email": "juan@example.test", "password": "test-password-123"},
    )
    return client, db


def test_crear_listar_y_obtener_lote(tmp_path):
    client, db = crear_cliente(tmp_path)

    # Crear
    r = client.post("/lots", json={"variedad": "Barraganete"})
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


def test_editar_y_eliminar_borrador(tmp_path):
    client, _ = crear_cliente(tmp_path)
    created = client.post("/lots", json={"variedad": "Dominico"}).json()

    updated = client.put(f"/lots/{created['id']}", json={"variedad": "Hartón"})
    assert updated.status_code == 200
    assert updated.json()["variedad"] == "Hartón"

    deleted = client.delete(f"/lots/{created['id']}")
    assert deleted.status_code == 204
    assert client.get(f"/lots/{created['id']}").status_code == 404


def test_roles_restringen_lotes(tmp_path):
    client, db = crear_cliente(tmp_path)
    lot = client.post("/lots", json={"variedad": "Barraganete"}).json()
    import app.auth as auth
    session = db.SessionLocal()
    session.add(
        db.Usuario(
            nombre="Comprador",
            correo="buyer@example.test",
            password_hash=auth.hash_password("test-password-123"),
            rol="comprador",
        )
    )
    session.commit()
    session.close()
    client.post(
        "/auth/login",
        json={"email": "buyer@example.test", "password": "test-password-123"},
    )

    assert client.get("/lots").json() == []
    assert client.get(f"/lots/{lot['id']}").status_code == 404
    assert client.post("/lots", json={}).status_code == 403


def test_login_logout_y_sesion(tmp_path):
    client, _ = crear_cliente(tmp_path)
    client.post("/auth/logout")
    assert client.get("/auth/me").status_code == 401
    assert client.post(
        "/auth/login",
        json={"email": "juan@example.test", "password": "incorrecta"},
    ).status_code == 401

    assert client.post(
        "/auth/login",
        json={"email": "juan@example.test", "password": "test-password-123"},
    ).status_code == 200
    assert client.get("/auth/me").json()["role"] == "productor"
    assert client.post("/auth/logout").status_code == 204
    assert client.get("/auth/me").status_code == 401


def test_admin_gestiona_usuarios_y_sus_permisos(tmp_path):
    client, db = crear_cliente(tmp_path)
    auth = __import__("app.auth", fromlist=["hash_password"])
    session = db.SessionLocal()
    session.add(
        db.Usuario(
            nombre="Administradora",
            correo="admin@example.test",
            password_hash=auth.hash_password("admin-password-123"),
            rol="admin",
        )
    )
    session.commit()
    admin = session.query(db.Usuario).filter_by(correo="admin@example.test").first()
    admin_id = admin.id
    session.close()

    client.post("/auth/login", json={"email": "admin@example.test", "password": "admin-password-123"})
    assert client.get("/auth/users").status_code == 200

    created = client.post(
        "/auth/users",
        json={
            "name": "Tecnica",
            "email": "tecnica@example.test",
            "password": "test-password-456",
            "role": "tecnico",
        },
    )
    assert created.status_code == 201
    user_id = created.json()["id"]
    assert created.json()["role"] == "tecnico"

    updated = client.patch(f"/auth/users/{user_id}", json={"role": "comprador"})
    assert updated.status_code == 200
    assert updated.json()["role"] == "comprador"

    assert client.patch(f"/auth/users/{admin_id}", json={"role": "productor"}).status_code == 409
    assert client.delete(f"/auth/users/{user_id}").status_code == 204
    assert client.delete(f"/auth/users/{admin_id}").status_code == 409


def test_solo_admin_puede_listar_usuarios(tmp_path):
    client, _ = crear_cliente(tmp_path)
    assert client.get("/auth/users").status_code == 403
