# Rutas CRUD de lotes (D4).
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db import Lote, get_db

router = APIRouter()


class LoteCreate(BaseModel):
    owner: Optional[str] = None
    cultivo: str = "Platano"
    variedad: str = "Barraganete"
    fecha: Optional[date] = None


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

    class Config:
        from_attributes = True


def _enriquecer(lote: Lote) -> dict:
    # Agrega conteo estimado (del ultimo analisis) y fotos analizadas.
    imagenes = lote.imagenes or []
    analizadas = [img for img in imagenes if img.analisis is not None]
    conteo = None
    if analizadas:
        ultimo = analizadas[-1].analisis
        # Si hay correccion mostrar la corregida, si no la estimada
        conteo = ultimo.correccion.corrected_count if ultimo.correccion else ultimo.count_estimate
    return {
        "id": lote.id,
        "public_code": lote.public_code,
        "owner": lote.owner,
        "cultivo": lote.cultivo,
        "variedad": lote.variedad,
        "fecha": lote.fecha,
        "estado": lote.estado,
        "count_estimate": conteo,
        "photos_analyzed": len(analizadas),
    }


@router.post("/lots", response_model=LoteOut)
def crear_lote(data: LoteCreate, db: Session = Depends(get_db)):
    # Crea un lote nuevo con codigo publico aleatorio.
    lote = Lote(
        owner=data.owner,
        cultivo=data.cultivo,
        variedad=data.variedad,
        fecha=data.fecha or date.today(),
        estado="Borrador",
    )
    db.add(lote)
    db.commit()
    db.refresh(lote)
    return _enriquecer(lote)


@router.get("/lots", response_model=list[LoteOut])
def listar_lotes(db: Session = Depends(get_db)):
    # Devuelve los lotes mas recientes primero.
    lotes = db.query(Lote).order_by(Lote.id.desc()).all()
    return [_enriquecer(l) for l in lotes]


@router.get("/lots/{lote_id}", response_model=LoteOut)
def obtener_lote(lote_id: int, db: Session = Depends(get_db)):
    lote = db.query(Lote).filter(Lote.id == lote_id).first()
    if not lote:
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    return _enriquecer(lote)
