import os
import sys
from datetime import date, timedelta
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault(
    "DATABASE_URL",
    f"sqlite:///{(BACKEND_DIR / 'cosechalens_demo.db').as_posix()}",
)

from app.auth import hash_password
from app.db import Lote, SessionLocal, Usuario, crear_tablas


def main():
    password = os.getenv("COSECHALENS_DEMO_PASSWORD")
    if not password or len(password) < 10:
        raise SystemExit("Define COSECHALENS_DEMO_PASSWORD con al menos 10 caracteres.")

    crear_tablas()
    db = SessionLocal()
    try:
        demo_users = [
            ("Admin Demo", "admin@cosechalens.local", "admin"),
            ("Productor Demo", "productor@cosechalens.local", "productor"),
            ("Técnico Demo", "tecnico@cosechalens.local", "tecnico"),
            ("Comprador Demo", "comprador@cosechalens.local", "comprador"),
        ]
        users = {}
        for name, email, role in demo_users:
            user = db.query(Usuario).filter(Usuario.correo == email).first()
            if not user:
                user = Usuario(
                    nombre=name,
                    correo=email,
                    password_hash=hash_password(password),
                    rol=role,
                )
                db.add(user)
                db.flush()
            users[role] = user

        producer = users["productor"]
        if not db.query(Lote).filter(Lote.owner_id == producer.id).first():
            db.add_all(
                [
                    Lote(
                        owner_id=producer.id,
                        owner=producer.nombre,
                        cultivo="Plátano",
                        variedad="Barraganete",
                        fecha=date.today(),
                        estado="Compartido",
                    ),
                    Lote(
                        owner_id=producer.id,
                        owner=producer.nombre,
                        cultivo="Plátano",
                        variedad="Dominico",
                        fecha=date.today() - timedelta(days=1),
                        estado="Borrador",
                    ),
                ]
            )
        db.commit()
        print("Base de prueba lista.")
        for name, email, role in demo_users:
            print(f"{role}: {email}")
        print("Usa la contraseña definida en COSECHALENS_DEMO_PASSWORD.")
        print(f"SQLite: {os.environ['DATABASE_URL']}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
