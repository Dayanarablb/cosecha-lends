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

    class Config:
        from_attributes = True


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
    return lote


@router.get("/lots", response_model=list[LoteOut])
def listar_lotes(db: Session = Depends(get_db)):
    # Devuelve los lotes mas recientes primero.
    return db.query(Lote).order_by(Lote.id.desc()).all()


@router.get("/lots/{lote_id}", response_model=LoteOut)
def obtener_lote(lote_id: int, db: Session = Depends(get_db)):
    lote = db.query(Lote).filter(Lote.id == lote_id).first()
    if not lote:
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    return lote
