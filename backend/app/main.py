# App FastAPI de CosechaLens.
# Aqui se crea la app, se configura CORS y se registran las rutas.
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


@app.get("/health")
def health():
    # Endpoint simple para comprobar que la API esta viva.
    return {"status": "ok"}
