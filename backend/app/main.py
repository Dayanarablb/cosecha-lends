# App FastAPI de CosechaLens.
# Aqui se crea la app, se configura CORS y se registran las rutas.
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db import SessionLocal, crear_tablas
from app.lotes import router as lotes_router
from app.analisis import router as analisis_router
from app.revision import router as revision_router
from app.auth import router as auth_router
from app.billing import ensure_demo_plans, router as billing_router

app = FastAPI(title="CosechaLens API", version="0.1.0")

# CORS: permite que el frontend (Vite) llame a la API en desarrollo.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    # Crea las tablas al iniciar (MVP con SQLite).
    crear_tablas()
    db = SessionLocal()
    try:
        ensure_demo_plans(db)
    finally:
        db.close()


@app.get("/health")
def health():
    # Endpoint simple para comprobar que la API esta viva.
    return {"status": "ok"}


# Rutas de lotes, analisis y revision/publico
app.include_router(lotes_router)
app.include_router(analisis_router)
app.include_router(revision_router)
app.include_router(auth_router)
app.include_router(billing_router)
