import base64
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta
from typing import Callable

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db import Lote, Sesion, Usuario, get_db

router = APIRouter(prefix="/auth", tags=["auth"])

COOKIE_NAME = "cosechalens_session"
SESSION_HOURS = 12
PASSWORD_ITERATIONS = 200_000
ROLES = {"admin", "productor", "tecnico", "comprador"}


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=10, max_length=128)


class LoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class AdminUserIn(RegisterIn):
    role: str


class AdminUserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    role: str | None = None
    password: str | None = Field(default=None, min_length=10, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
    )
    return "pbkdf2_sha256${}${}${}".format(
        PASSWORD_ITERATIONS,
        base64.urlsafe_b64encode(salt).decode("ascii"),
        base64.urlsafe_b64encode(digest).decode("ascii"),
    )


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations, salt_text, digest_text = stored_hash.split("$")
        if algorithm != "pbkdf2_sha256":
            return False
        salt = base64.urlsafe_b64decode(salt_text)
        expected = base64.urlsafe_b64decode(digest_text)
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, int(iterations)
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(actual, expected)


def _user_out(user: Usuario) -> UserOut:
    return UserOut(id=user.id, name=user.nombre, email=user.correo, role=user.rol)


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_current_user(
    request: Request, db: Session = Depends(get_db)
) -> Usuario:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Inicia sesión para continuar")

    session = db.query(Sesion).filter(Sesion.token_hash == _token_hash(token)).first()
    if not session or session.expires_at <= datetime.utcnow():
        if session:
            db.delete(session)
            db.commit()
        raise HTTPException(status_code=401, detail="La sesión expiró")
    return session.usuario


def require_roles(*roles: str) -> Callable:
    def check_role(user: Usuario = Depends(get_current_user)) -> Usuario:
        if user.rol not in roles:
            raise HTTPException(status_code=403, detail="No tienes permiso para esta acción")
        return user

    return check_role


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    if "@" not in email or "." not in email.rsplit("@", 1)[-1]:
        raise HTTPException(status_code=422, detail="Ingresa un correo válido")
    if db.query(Usuario).filter(Usuario.correo == email).first():
        raise HTTPException(status_code=409, detail="Ya existe una cuenta con ese correo")

    user = Usuario(
        nombre=data.name.strip(),
        correo=email,
        password_hash=hash_password(data.password),
        rol="productor",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _user_out(user)


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    return [_user_out(user) for user in db.query(Usuario).order_by(Usuario.id).all()]


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(
    data: AdminUserIn,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    email = data.email.strip().lower()
    if "@" not in email or "." not in email.rsplit("@", 1)[-1]:
        raise HTTPException(status_code=422, detail="Ingresa un correo válido")
    if data.role not in ROLES:
        raise HTTPException(status_code=422, detail="El rol no es válido")
    if db.query(Usuario).filter(Usuario.correo == email).first():
        raise HTTPException(status_code=409, detail="Ya existe una cuenta con ese correo")
    user = Usuario(
        nombre=data.name.strip(),
        correo=email,
        password_hash=hash_password(data.password),
        rol=data.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _user_out(user)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    data: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_roles("admin")),
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    updates = data.model_dump(exclude_unset=True)
    role = updates.get("role")
    if role and role not in ROLES:
        raise HTTPException(status_code=422, detail="El rol no es válido")
    if user.id == admin.id and role and role != "admin":
        raise HTTPException(status_code=409, detail="No puedes cambiar tu propio rol de administrador")
    if user.rol == "admin" and role and role != "admin":
        admins = db.query(func.count(Usuario.id)).filter(Usuario.rol == "admin").scalar()
        if admins <= 1:
            raise HTTPException(status_code=409, detail="Debe mantenerse al menos un administrador")
    if "name" in updates:
        user.nombre = updates["name"].strip()
    if role:
        user.rol = role
    if updates.get("password"):
        user.password_hash = hash_password(updates["password"])
    db.commit()
    db.refresh(user)
    return _user_out(user)


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    response: Response,
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_roles("admin")),
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if user.id == admin.id:
        raise HTTPException(status_code=409, detail="No puedes eliminar tu propia cuenta")
    if user.rol == "admin":
        admins = db.query(func.count(Usuario.id)).filter(Usuario.rol == "admin").scalar()
        if admins <= 1:
            raise HTTPException(status_code=409, detail="Debe mantenerse al menos un administrador")
    if db.query(Lote).filter(Lote.owner_id == user.id).first():
        raise HTTPException(status_code=409, detail="No se puede eliminar un usuario que tiene lotes")
    db.delete(user)
    db.commit()
    return Response(status_code=204)


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.query(Usuario).filter(Usuario.correo == email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")

    token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=SESSION_HOURS)
    db.add(Sesion(token_hash=_token_hash(token), user_id=user.id, expires_at=expires_at))
    db.commit()
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
        samesite="lax",
        max_age=SESSION_HOURS * 60 * 60,
        path="/",
    )
    return _user_out(user)


@router.get("/me", response_model=UserOut)
def current_user(user: Usuario = Depends(get_current_user)):
    return _user_out(user)


@router.post("/logout", status_code=204)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    token = request.cookies.get(COOKIE_NAME)
    if token:
        session = db.query(Sesion).filter(Sesion.token_hash == _token_hash(token)).first()
        if session:
            db.delete(session)
            db.commit()
    response.delete_cookie(COOKIE_NAME, path="/", samesite="lax")
