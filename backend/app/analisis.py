# Rutas de imagenes y analisis (D5).
import json
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from PIL import Image, UnidentifiedImageError

from app.auth import require_roles
from app.db import AnalisisVision, ImagenLote, Lote, get_db
from app.db import Usuario
from app.billing import enforce_analysis_limit
from app.inference import Detector

router = APIRouter()

# Carpeta donde se guardan las imagenes subidas
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "backend/uploads"))
MAX_SIZE = 5 * 1024 * 1024  # 5 MB
# Umbral para marcar detecciones de baja confianza
CONF_BAJA = 0.4


class AnalisisOut(BaseModel):
    id: int
    image_id: int
    model_version: str
    count_estimate: int
    detections: list
    low_confidence: bool


class ImageInfo(BaseModel):
    id: int
    lot_id: int
    public_code: str
    variedad: str
    fecha: str


def _guardar_imagen(file: UploadFile) -> str:
    # Lee el contenido y valida tamano
    contenido = file.file.read()
    if len(contenido) == 0:
        raise HTTPException(status_code=400, detail="El archivo esta vacio")
    if len(contenido) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="La imagen supera el tamano maximo (5MB)")

    # Valida que sea una imagen real con Pillow
    try:
        from io import BytesIO

        img = Image.open(BytesIO(contenido))
        img.verify()  # verifica integridad
        formato = (img.format or "").lower()
    except (UnidentifiedImageError, Exception):
        raise HTTPException(status_code=400, detail="El archivo no es una imagen valida")

    extensiones = {"jpeg": ".jpg", "jpg": ".jpg", "png": ".png", "webp": ".webp"}
    ext = extensiones.get(formato)
    if not ext:
        raise HTTPException(status_code=400, detail="Formato de imagen no permitido (usa jpg, png o webp)")

    # Nombre generado por el servidor (no se usa el nombre del usuario)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    nombre = f"{uuid.uuid4().hex}{ext}"
    ruta = UPLOAD_DIR / nombre
    ruta.write_bytes(contenido)
    return str(ruta)


def get_detector() -> Detector:
    # Funcion separada para poder reemplazar el detector en pruebas.
    return Detector()


@router.post("/lots/{lote_id}/images")
def subir_imagen(
    lote_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("productor", "admin")),
):
    lote = db.query(Lote).filter(Lote.id == lote_id).first()
    if not lote or lote.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Lote no encontrado")

    ruta = _guardar_imagen(file)
    imagen = ImagenLote(lote_id=lote_id, file_path=ruta)
    db.add(imagen)
    db.commit()
    db.refresh(imagen)
    return {"id": imagen.id, "lote_id": imagen.lote_id, "file_path": imagen.file_path}


@router.get("/images/{image_id}", response_model=ImageInfo)
def obtener_imagen(
    image_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico")),
):
    image = db.query(ImagenLote).filter(ImagenLote.id == image_id).first()
    lot = db.query(Lote).filter(Lote.id == image.lote_id).first() if image else None
    if not lot or (user.rol == "productor" and lot.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Imagen no encontrada")
    return ImageInfo(
        id=image.id,
        lot_id=lot.id,
        public_code=lot.public_code,
        variedad=lot.variedad,
        fecha=lot.fecha.isoformat() if lot.fecha else "",
    )


@router.get("/images/{image_id}/file")
def obtener_archivo_imagen(
    image_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico")),
):
    image = db.query(ImagenLote).filter(ImagenLote.id == image_id).first()
    lot = db.query(Lote).filter(Lote.id == image.lote_id).first() if image else None
    if not lot or (user.rol == "productor" and lot.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Imagen no encontrada")
    if not Path(image.file_path).is_file():
        raise HTTPException(status_code=404, detail="El archivo de imagen ya no está disponible")
    return FileResponse(image.file_path)


@router.post("/images/{image_id}/analyze", response_model=AnalisisOut)
def analizar_imagen(
    image_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico")),
):
    imagen = db.query(ImagenLote).filter(ImagenLote.id == image_id).first()
    if not imagen:
        raise HTTPException(status_code=404, detail="Imagen no encontrada")
    lote = db.query(Lote).filter(Lote.id == imagen.lote_id).first()
    if not lote or (user.rol == "productor" and lote.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Imagen no encontrada")

    if user.rol != "admin" and lote.owner_id is not None:
        enforce_analysis_limit(db, lote.owner_id)

    detector = get_detector()
    detecciones = detector.detect(imagen.file_path)
    conteo = len(detecciones)
    # Marca baja confianza si alguna deteccion esta por debajo del umbral
    low_conf = any(d.get("conf", 1.0) < CONF_BAJA for d in detecciones)

    analisis = AnalisisVision(
        image_id=imagen.id,
        model_version=detector.model_version,
        count_estimate=conteo,
        detections_json=json.dumps(detecciones),
        low_confidence=low_conf,
    )
    db.add(analisis)

    # Actualiza estado del lote
    lote.estado = "Pendiente de revision"

    db.commit()
    db.refresh(analisis)

    return AnalisisOut(
        id=analisis.id,
        image_id=analisis.image_id,
        model_version=analisis.model_version,
        count_estimate=analisis.count_estimate,
        detections=detecciones,
        low_confidence=analisis.low_confidence,
    )
