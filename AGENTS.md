# CosechaLens - contexto para el agente

Reto: concurso de programación (Santo Domingo de los Tsáchilas), equipo de 2, 4 horas.
Producto: app web que cuenta plátanos barraganete en una foto con YOLO, el productor revisa/corrige, guarda el lote y comparte una ficha pública por QR.

## Stack
- Frontend: React + Vite + Tailwind (carpeta `frontend/`), móvil primero, verde agrícola.
- Backend: Python + FastAPI (carpeta `backend/`), SQLAlchemy con **SQLite** (MVP), Pillow/OpenCV.
- IA: Ultralytics YOLO preentrenado COCO (clase `banana`), detrás de una clase `Detector` intercambiable (`backend/app/inference.py`).
- Datos de evaluación: `data/eval/` + `data/eval/conteos_manuales.csv` (archivo,conteo_manual,notas).
- Docs: `docs/`.

## API
POST /lots · GET /lots · GET /lots/{id} · POST /lots/{id}/images · POST /images/{id}/analyze · PUT /analyses/{id}/correction · GET /public/lots/{public_code} · GET /lots/{id}/qr

## Modelo de datos
Lote(id, public_code, owner, cultivo, variedad, fecha, estado) · ImagenLote(id, lote_id, file_path, captured_at) · AnalisisVision(id, image_id, model_version, count_estimate, detections_json) · Correccion(id, analysis_id, notes, corrected_count, created_at).
Estados de lote: Borrador, Pendiente de revisión, Revisado, Compartido. `public_code` aleatorio tipo CL-XXXXXX, nunca el id.

## Reglas de producto
- Decir siempre "unidades visibles estimadas", nunca "conteo exacto".
- Conservar el resultado original de la IA; la corrección se guarda aparte.
- No afirmar detección de defectos ni enfermedades (fuera del MVP).
- Ficha pública sin datos privados. Aviso: estimación visual, no certificación oficial.
- Validar imágenes con Pillow, nombres de archivo generados por el servidor.

## Reglas de trabajo (importante)
- Somos dos estudiantes y ambos defendemos el código ante un jurado: escribe código **simple, corto y comentado**, sin capas innecesarias, y al terminar explica en 5 líneas qué hace cada archivo nuevo.
- Haz solo lo que pide la tarea; no agregues funciones extra.
- Git: trabaja SOLO en tu rama personal (`daya` o `andy`, la que indique el prompt). Antes de empezar: `git checkout <rama> && git merge develop`. Nunca hagas push a `develop` ni `main`, nunca `--force`.
- Al terminar: commit, `git push`, y `gh pr create --base develop --head <rama> --title "<título de la tarea>" --body "Closes #<n>"`. Busca el número con `gh issue list --search "<código de tarea>"`.
- Un bot fusiona el PR a develop cuando el CI pasa. No lo fusiones tú.
- No subas modelos `.pt`, bases de datos ni `node_modules`.
