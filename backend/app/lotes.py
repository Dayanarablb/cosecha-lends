# Rutas CRUD de lotes (D4).
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.db import Lote, Usuario, get_db
from app.billing import enforce_lot_limit

router = APIRouter()


class LoteCreate(BaseModel):
    cultivo: str = "Platano"
    variedad: str = "Barraganete"
    fecha: Optional[date] = None


class LoteUpdate(BaseModel):
    variedad: Optional[str] = Field(default=None, min_length=2, max_length=100)
    fecha: Optional[date] = None


class AnalysisSummary(BaseModel):
    id: int
    image_id: int
    model_version: str
    count_estimate: int
    detections: list


class LoteOut(BaseModel):
    id: int
    public_code: str
    owner: Optional[str]
    cultivo: str
    variedad: str
    fecha: date
    estado: str
    count_estimate: Optional[int] = None
    photos_analyzed: int = 0
    photos_count: int = 0
    latest_analysis: Optional[AnalysisSummary] = None

    class Config:
        from_attributes = True


def _lote_out(lote: Lote, *, include_private: bool = True) -> LoteOut:
    analyses = [
        image.analisis for image in lote.imagenes if image.analisis is not None
    ]
    latest = max(analyses, key=lambda analysis: analysis.id, default=None)
    latest_analysis = None
    if latest and include_private:
        import json

        latest_analysis = AnalysisSummary(
            id=latest.id,
            image_id=latest.image_id,
            model_version=latest.model_version,
            count_estimate=latest.count_estimate,
            detections=json.loads(latest.detections_json),
        )
    return LoteOut(
        id=lote.id,
        public_code=lote.public_code,
        owner=lote.owner if include_private else None,
        cultivo=lote.cultivo,
        variedad=lote.variedad,
        fecha=lote.fecha,
        estado=lote.estado,
        count_estimate=latest.count_estimate if latest else None,
        photos_analyzed=len(analyses),
        photos_count=len(lote.imagenes),
        latest_analysis=latest_analysis,
    )


def _owned_lot(db: Session, lot_id: int, user: Usuario) -> Lote:
    lot = db.query(Lote).filter(Lote.id == lot_id).first()
    if not lot or (user.rol == "productor" and lot.owner_id != user.id):
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    if user.rol == "comprador" and lot.estado != "Compartido":
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    return lot


@router.post("/lots", response_model=LoteOut)
def crear_lote(
    data: LoteCreate,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("productor", "admin")),
):
    # Crea un lote nuevo con codigo publico aleatorio.
    if user.rol != "admin":
        enforce_lot_limit(db, user.id)
    lote = Lote(
        owner_id=user.id,
        owner=user.nombre,
        cultivo=data.cultivo,
        variedad=data.variedad,
        fecha=data.fecha or date.today(),
        estado="Borrador",
    )
    db.add(lote)
    db.commit()
    db.refresh(lote)
    return _lote_out(lote)


@router.get("/lots", response_model=list[LoteOut])
def listar_lotes(
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico", "comprador")),
):
    # Devuelve los lotes mas recientes primero.
    query = db.query(Lote)
    if user.rol == "productor":
        query = query.filter(Lote.owner_id == user.id)
    elif user.rol == "comprador":
        query = query.filter(Lote.estado == "Compartido")
    lots = query.order_by(Lote.id.desc()).all()
    return [_lote_out(lot, include_private=user.rol != "comprador") for lot in lots]


@router.get("/lots/{lote_id}", response_model=LoteOut)
def obtener_lote(
    lote_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico", "comprador")),
):
    lote = _owned_lot(db, lote_id, user)
    return _lote_out(lote, include_private=user.rol != "comprador")


@router.put("/lots/{lote_id}", response_model=LoteOut)
def actualizar_lote(
    lote_id: int,
    data: LoteUpdate,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("productor", "admin")),
):
    lote = _owned_lot(db, lote_id, user)
    if lote.estado != "Borrador" or lote.imagenes:
        raise HTTPException(status_code=409, detail="Solo se pueden editar borradores sin fotografías")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lote, field, value)
    db.commit()
    db.refresh(lote)
    return _lote_out(lote)


@router.delete("/lots/{lote_id}", status_code=204)
def eliminar_lote(
    lote_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("productor", "admin")),
):
    lote = _owned_lot(db, lote_id, user)
    if lote.estado != "Borrador" or lote.imagenes:
        raise HTTPException(status_code=409, detail="Solo se pueden eliminar borradores sin fotografías")
    db.delete(lote)
    db.commit()
    return Response(status_code=204)


@router.post("/lots/{lote_id}/share", response_model=LoteOut)
def compartir_lote(
    lote_id: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("productor", "admin")),
):
    lote = _owned_lot(db, lote_id, user)
    if lote.estado not in {"Revisado", "Compartido"}:
        raise HTTPException(status_code=409, detail="Revisa el lote antes de compartirlo")
    lote.estado = "Compartido"
    db.commit()
    db.refresh(lote)
    return _lote_out(lote)
