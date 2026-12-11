"""
Modelos y conexion a la base de datos (SQLite para el MVP).

Entidades: Lote, ImagenLote, AnalisisVision, Correccion.
"""
from datetime import date, datetime
import os
import secrets
import string

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Text, create_engine, inspect, text
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

# SQLite local (archivo). Cambiar esta URL permite usar PostgreSQL despues.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./cosechalens.db")

# check_same_thread=False lo pide SQLite cuando se usa con FastAPI.
_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def generar_public_code() -> str:
    # Codigo publico aleatorio tipo CL-XXXXXX (no expone el id interno).
    chars = string.ascii_uppercase + string.digits
    sufijo = "".join(secrets.choice(chars) for _ in range(6))
    return f"CL-{sufijo}"


class Lote(Base):
    __tablename__ = "lotes"

    id = Column(Integer, primary_key=True, index=True)
    public_code = Column(String(20), unique=True, index=True, default=generar_public_code)
    owner_id = Column(Integer, ForeignKey("usuarios.id"), nullable=True, index=True)
    owner = Column(String(100), nullable=True)
    cultivo = Column(String(100), default="Platano")
    variedad = Column(String(100), default="Barraganete")
    fecha = Column(Date, default=date.today)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=True)
    # Estados: Borrador, Pendiente de revision, Revisado, Compartido
    estado = Column(String(40), default="Borrador")

    imagenes = relationship("ImagenLote", back_populates="lote")
    propietario = relationship("Usuario", back_populates="lotes")


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    correo = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    rol = Column(String(30), nullable=False, default="productor")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    lotes = relationship("Lote", back_populates="propietario")
    sesiones = relationship("Sesion", back_populates="usuario", cascade="all, delete-orphan")


class Sesion(Base):
    __tablename__ = "sesiones"

    id = Column(Integer, primary_key=True, index=True)
    token_hash = Column(String(64), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)

    usuario = relationship("Usuario", back_populates="sesiones")


class Plan(Base):
    __tablename__ = "planes"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(30), unique=True, nullable=False, index=True)
    name = Column(String(80), nullable=False)
    audience = Column(String(20), nullable=False, default="all")
    price_cents = Column(Integer, nullable=True)
    analysis_limit = Column(Integer, nullable=True)
    lot_limit = Column(Integer, nullable=True)
    storage_gb = Column(Integer, nullable=True)
    supplier_limit = Column(Integer, nullable=True)
    features_json = Column(Text, nullable=False, default="[]")
    active = Column(Boolean, nullable=False, default=True)


class Suscripcion(Base):
    __tablename__ = "suscripciones"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("usuarios.id"), unique=True, nullable=False)
    plan_id = Column(Integer, ForeignKey("planes.id"), nullable=False)
    status = Column(String(30), nullable=False, default="active")
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    usuario = relationship("Usuario")
    plan = relationship("Plan")


class SolicitudPlan(Base):
    __tablename__ = "solicitudes_planes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("planes.id"), nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    usuario = relationship("Usuario")
    plan = relationship("Plan")


class Pago(Base):
    __tablename__ = "pagos"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("planes.id"), nullable=True)
    amount_cents = Column(Integer, nullable=False)
    currency = Column(String(3), nullable=False, default="USD")
    status = Column(String(30), nullable=False)
    reference = Column(String(120), unique=True, nullable=True)
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ImagenLote(Base):
    __tablename__ = "imagenes"

    id = Column(Integer, primary_key=True, index=True)
    lote_id = Column(Integer, ForeignKey("lotes.id"), nullable=False)
    file_path = Column(String(300), nullable=False)
    captured_at = Column(DateTime, default=datetime.utcnow)

    lote = relationship("Lote", back_populates="imagenes")
    analisis = relationship("AnalisisVision", back_populates="imagen", uselist=False)


class AnalisisVision(Base):
    __tablename__ = "analisis"

    id = Column(Integer, primary_key=True, index=True)
    image_id = Column(Integer, ForeignKey("imagenes.id"), nullable=False)
    model_version = Column(String(100), nullable=False)
    count_estimate = Column(Integer, nullable=False)
    detections_json = Column(Text, nullable=False)  # lista de cajas en JSON
    low_confidence = Column(Boolean, default=False)  # True si hay detecciones con baja confianza
    created_at = Column(DateTime, default=datetime.utcnow, nullable=True)

    imagen = relationship("ImagenLote", back_populates="analisis")
    correccion = relationship("Correccion", back_populates="analisis", uselist=False)


class Correccion(Base):
    __tablename__ = "correcciones"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("analisis.id"), nullable=False)
    notes = Column(Text, nullable=True)
    corrected_count = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    analisis = relationship("AnalisisVision", back_populates="correccion")


def crear_tablas():
    # Crea las tablas si no existen (suficiente para el MVP).
    Base.metadata.create_all(bind=engine)
    columns = {column["name"] for column in inspect(engine).get_columns("lotes")}
    if "owner_id" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE lotes ADD COLUMN owner_id INTEGER REFERENCES usuarios(id)"))
    if "created_at" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE lotes ADD COLUMN created_at DATETIME"))
    analysis_columns = {column["name"] for column in inspect(engine).get_columns("analisis")}
    if "created_at" not in analysis_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE analisis ADD COLUMN created_at DATETIME"))


def get_db():
    # Dependencia de FastAPI: abre una sesion por request y la cierra al final.
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
