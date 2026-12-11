# Rutas de correccion humana, ficha publica y QR (D6).
import io
import os
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
import qrcode

from app.auth import require_roles
from app.db import AnalisisVision, Correccion, ImagenLote, Lote, get_db
from app.db import Usuario

router = APIRouter()

# URL base del frontend para el QR (apunta a la ficha publica)
PUBLIC_BASE_URL = os.getenv("PUBLIC_BASE_URL", "http://localhost:5173/p")


class CorreccionIn(BaseModel):
    corrected_count: int
    notes: Optional[str] = None


class CorreccionOut(BaseModel):
    id: int
    analysis_id: int
    corrected_count: int
    notes: Optional[str]
    original_count: int


@router.put("/analyses/{analysis_id}/correction", response_model=CorreccionOut)
def corregir_analisis(
    analysis_id: int,
    data: CorreccionIn,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico")),
):
    analisis = db.query(AnalisisVision).filter(AnalisisVision.id == analysis_id).first()
    if not analisis:
        raise HTTPException(status_code=404, detail="Analisis no encontrado")
    imagen = db.query(ImagenLote).filter(ImagenLote.id == analisis.image_id).first()
    lote = db.query(Lote).filter(Lote.id == imagen.lote_id).first() if imagen else None
    if not lote or (user.rol == "productor" and lote.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Analisis no encontrado")

    # Conserva el resultado original (no se modifica); se guarda la correccion aparte.
    correccion = Correccion(
        analysis_id=analisis.id,
        corrected_count=data.corrected_count,
        notes=data.notes,
    )
    db.add(correccion)

    # Marca el lote como Revisado
    lote.estado = "Revisado"

    db.commit()
    db.refresh(correccion)

    return CorreccionOut(
        id=correccion.id,
        analysis_id=correccion.analysis_id,
        corrected_count=correccion.corrected_count,
        notes=correccion.notes,
        original_count=analisis.count_estimate,
    )


@router.get("/public/lots/{public_code}")
def ficha_publica(public_code: str, db: Session = Depends(get_db)):
    lote = db.query(Lote).filter(Lote.public_code == public_code).first()
    if not lote or lote.estado != "Compartido":
        raise HTTPException(status_code=404, detail="Lote no encontrado")

    # Solo campos autorizados (sin datos privados como owner interno)
    imagenes = []
    for img in lote.imagenes:
        analisis = img.analisis
        conteo = None
        if analisis:
            # Si hay correccion, mostrar el conteo corregido; si no, el estimado
            conteo = analisis.correccion.corrected_count if analisis.correccion else analisis.count_estimate
        imagenes.append({"image_id": img.id, "conteo_estimado": conteo})

    return {
        "public_code": lote.public_code,
        "cultivo": lote.cultivo,
        "variedad": lote.variedad,
        "fecha": lote.fecha.isoformat() if lote.fecha else None,
        "estado": lote.estado,
        "imagenes": imagenes,
        "aviso": "Estimacion visual, no certificacion oficial.",
    }


@router.get("/public/lots/{public_code}/images/{image_id}")
def imagen_ficha_publica(
    public_code: str,
    image_id: int,
    db: Session = Depends(get_db),
):
    lote = db.query(Lote).filter(Lote.public_code == public_code).first()
    if not lote or lote.estado != "Compartido":
        raise HTTPException(status_code=404, detail="Imagen pública no encontrada")
    imagen = (
        db.query(ImagenLote)
        .filter(ImagenLote.id == image_id, ImagenLote.lote_id == lote.id)
        .first()
    )
    if not imagen or not Path(imagen.file_path).is_file():
        raise HTTPException(status_code=404, detail="Imagen pública no encontrada")
    return FileResponse(imagen.file_path)


@router.get("/lots/{lote_id}/qr")
def qr_lote(
    lote_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico")),
):
    lote = db.query(Lote).filter(Lote.id == lote_id).first()
    if not lote or (user.rol == "productor" and lote.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Lote no encontrado")

    # Genera un QR que apunta a la ficha publica del lote
    url = f"{PUBLIC_BASE_URL}/{lote.public_code}"
    img = qrcode.make(url)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")
