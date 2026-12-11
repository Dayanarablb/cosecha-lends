# CosechaLens

App web para contar platanos barraganete en una foto (conteo visible estimado), con revision/correccion humana y ficha publica por QR. MVP para el concurso de programacion (Santo Domingo de los Tsachilas).

> Aviso: el resultado es una **estimacion visual** de unidades visibles. No es una certificacion oficial ni detecta defectos/enfermedades.

## Tecnologias
- Frontend: React + Vite + Tailwind (carpeta `frontend/`)
- Backend: Python + FastAPI + SQLAlchemy (carpeta `backend/`)
- IA: Ultralytics YOLO preentrenado COCO (clase `banana`) detras de un `Detector` intercambiable
- BD: SQLite (MVP)

## Estructura
```
backend/          API FastAPI, modelos BD, inferencia YOLO
  app/main.py     App, CORS y registro de rutas
  app/db.py       Modelos (Lote, ImagenLote, AnalisisVision, Correccion) y sesion SQLite
  app/lotes.py    CRUD de lotes
  app/analisis.py Subida de imagen y analisis con Detector
  app/revision.py Correccion, ficha publica y QR
  app/inference.py Detector YOLO intercambiable
  scripts/        probar_yolo.py (D2) y evaluar_conteo.py (D7)
frontend/         App React (panel, nuevo lote, analisis, ficha publica)
data/eval/        Fotos de evaluacion y conteos_manuales.csv
docs/             resultados-ia.md, pruebas, modelo de negocio
```

## Como ejecutar (desarrollo)

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API en `http://localhost:8000` (salud: `GET /health`).

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App en `http://localhost:5173`.

## Como ejecutar con Docker
```bash
docker compose up --build
```
Levanta frontend y backend. (Requiere Docker/Docker Compose).

## API (MVP)
- `POST /lots` · `GET /lots` · `GET /lots/{id}`
- `POST /lots/{id}/images` · `POST /images/{id}/analyze`
- `PUT /analyses/{id}/correction`
- `GET /public/lots/{public_code}` · `GET /lots/{id}/qr`

## Limitaciones de la IA
- Cuenta solo unidades **visibles** en la foto (no estima las ocultas).
- El modelo es COCO preentrenado (clase banana): puede fallar en racimos amontonados, fruta verde o angulos no vistos. Ver `docs/resultados-ia.md`.
- La correccion humana se guarda aparte y no borra el resultado original.

## Equipo
Daya y Andy.
