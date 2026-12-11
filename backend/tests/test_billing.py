import io
import importlib

from fastapi.testclient import TestClient
from PIL import Image


class FakeDetector:
    model_version = "fake-yolo"

    def detect(self, image_path):
        return []


def create_client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'billing.db'}")
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path / "uploads"))

    import app.db as db
    importlib.reload(db)
    db.crear_tablas()
    import app.auth as auth
    importlib.reload(auth)
    import app.billing as billing
    importlib.reload(billing)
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
    admin_db = db.SessionLocal()
    admin_db.add(
        db.Usuario(
            nombre="Admin",
            correo="admin@example.test",
            password_hash=auth.hash_password("admin-password-123"),
            rol="admin",
        )
    )
    admin_db.commit()
    admin_db.close()
    client.post(
        "/auth/login",
        json={"email": "ana@example.test", "password": "test-password-123"},
    )
    return client


def login(client, email, password):
    response = client.post("/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200


def test_plan_request_does_not_charge_or_activate_plan(tmp_path, monkeypatch):
    client = create_client(tmp_path, monkeypatch)

    plans = client.get("/billing/plans")
    assert plans.status_code == 200
    assert {plan["code"] for plan in plans.json()} >= {"free", "pro", "premium", "enterprise", "buyer"}

    response = client.post("/billing/requests", json={"plan_code": "pro"})
    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    assert "No se realizó ningún cobro" in response.json()["message"]
    assert client.get("/billing/me").json()["plan"]["code"] == "free"
    assert client.get("/billing/payments").json() == []

    login(client, "admin@example.test", "admin-password-123")
    requests = client.get("/billing/admin/requests")
    assert requests.status_code == 200
    assert requests.json()[0]["status"] == "pending"


def test_admin_configured_limits_are_enforced(tmp_path, monkeypatch):
    client = create_client(tmp_path, monkeypatch)
    lot = client.post("/lots", json={"variedad": "Barraganete"}).json()
    image = Image.new("RGB", (10, 10), color="green")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")

    upload = client.post(
        f"/lots/{lot['id']}/images",
        files={"file": ("sample.png", buffer.getvalue(), "image/png")},
    )
    assert upload.status_code == 200

    login(client, "admin@example.test", "admin-password-123")
    configured = client.patch(
        "/billing/admin/plans/free",
        json={"analysis_limit": 0, "lot_limit": 0},
    )
    assert configured.status_code == 200

    login(client, "ana@example.test", "test-password-123")
    analysis = client.post(f"/images/{upload.json()['id']}/analyze")
    assert analysis.status_code == 429
    assert "límite mensual" in analysis.json()["detail"]

    rejected_lot = client.post("/lots", json={"variedad": "Dominico"})
    assert rejected_lot.status_code == 429
