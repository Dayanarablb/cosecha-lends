import json
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.db import (
    AnalisisVision,
    ImagenLote,
    Lote,
    Pago,
    Plan,
    SolicitudPlan,
    Suscripcion,
    Usuario,
    get_db,
)

router = APIRouter(prefix="/billing", tags=["billing"])

DEMO_PLANS = [
    {
        "code": "free",
        "name": "Gratis",
        "audience": "all",
        "price_cents": 0,
        "analysis_limit": 10,
        "lot_limit": 10,
        "storage_gb": 1,
        "supplier_limit": 0,
        "features": ["10 análisis y 10 lotes al mes", "Revisión manual", "Ficha QR pública"],
    },
    {
        "code": "pro",
        "name": "Pro",
        "audience": "producer",
        "price_cents": 1299,
        "analysis_limit": 100,
        "lot_limit": 50,
        "storage_gb": 20,
        "supplier_limit": 0,
        "features": ["100 análisis al mes", "Historial y reportes", "Gestión de lotes"],
    },
    {
        "code": "premium",
        "name": "Premium",
        "audience": "producer",
        "price_cents": 2999,
        "analysis_limit": 500,
        "lot_limit": 250,
        "storage_gb": 100,
        "supplier_limit": 0,
        "features": ["500 análisis al mes", "Más almacenamiento", "Reportes avanzados"],
    },
    {
        "code": "enterprise",
        "name": "Empresarial",
        "audience": "all",
        "price_cents": None,
        "analysis_limit": None,
        "lot_limit": None,
        "storage_gb": None,
        "supplier_limit": None,
        "features": ["Capacidad configurable", "Productores y técnicos", "Reportes para asociaciones y centros de acopio"],
    },
    {
        "code": "buyer",
        "name": "Compradores",
        "audience": "buyer",
        "price_cents": 899,
        "analysis_limit": 0,
        "lot_limit": 0,
        "storage_gb": 5,
        "supplier_limit": 50,
        "features": ["Consulta avanzada", "Seguimiento de hasta 50 proveedores", "Historial de fichas compartidas"],
    },
]


class PlanOut(BaseModel):
    code: str
    name: str
    audience: str
    price_cents: int | None
    analysis_limit: int | None
    lot_limit: int | None
    storage_gb: int | None
    supplier_limit: int | None
    features: list[str]
    active: bool


class PlanUpdate(BaseModel):
    price_cents: int | None = Field(default=None, ge=0)
    analysis_limit: int | None = Field(default=None, ge=0)
    lot_limit: int | None = Field(default=None, ge=0)
    storage_gb: int | None = Field(default=None, ge=0)
    supplier_limit: int | None = Field(default=None, ge=0)
    active: bool | None = None


class PlanRequestIn(BaseModel):
    plan_code: str = Field(min_length=2, max_length=30)


class PlanRequestStatus(BaseModel):
    status: str


class AssignPlanIn(BaseModel):
    plan_code: str = Field(min_length=2, max_length=30)


class PaymentOut(BaseModel):
    id: int
    amount_cents: int
    currency: str
    status: str
    reference: str | None
    paid_at: datetime | None
    created_at: datetime


def ensure_demo_plans(db: Session) -> None:
    changed = False
    for data in DEMO_PLANS:
        if db.query(Plan).filter(Plan.code == data["code"]).first():
            continue
        values = {key: value for key, value in data.items() if key != "features"}
        values["features_json"] = json.dumps(data["features"])
        db.add(Plan(**values))
        changed = True
    if changed:
        db.commit()


def _plan_out(plan: Plan) -> dict:
    return {
        "code": plan.code,
        "name": plan.name,
        "audience": plan.audience,
        "price_cents": plan.price_cents,
        "analysis_limit": plan.analysis_limit,
        "lot_limit": plan.lot_limit,
        "storage_gb": plan.storage_gb,
        "supplier_limit": plan.supplier_limit,
        "features": json.loads(plan.features_json),
        "active": plan.active,
    }


def _get_plan(db: Session, code: str) -> Plan:
    ensure_demo_plans(db)
    plan = db.query(Plan).filter(Plan.code == code).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan no encontrado")
    return plan


def _get_subscription(db: Session, user: Usuario) -> Suscripcion:
    subscription = db.query(Suscripcion).filter(Suscripcion.user_id == user.id).first()
    if subscription:
        return subscription
    free = _get_plan(db, "free")
    subscription = Suscripcion(user_id=user.id, plan_id=free.id, status="active")
    db.add(subscription)
    db.commit()
    db.refresh(subscription)
    return subscription


def _monthly_usage(db: Session, user_id: int) -> tuple[int, int]:
    today = date.today()
    month_start = today.replace(day=1)
    period_start = datetime.combine(month_start, datetime.min.time())
    lots_used = (
        db.query(func.count(Lote.id))
        .filter(
            Lote.owner_id == user_id,
            or_(
                Lote.created_at >= period_start,
                and_(Lote.created_at.is_(None), Lote.fecha >= month_start),
            ),
        )
        .scalar()
        or 0
    )
    analyses_used = (
        db.query(func.count(func.distinct(AnalisisVision.image_id)))
        .join(ImagenLote, ImagenLote.id == AnalisisVision.image_id)
        .join(Lote, Lote.id == ImagenLote.lote_id)
        .filter(
            Lote.owner_id == user_id,
            or_(
                AnalisisVision.created_at >= period_start,
                and_(
                    AnalisisVision.created_at.is_(None),
                    ImagenLote.captured_at >= period_start,
                ),
            ),
        )
        .scalar()
        or 0
    )
    return analyses_used, lots_used


def _subscription_out(db: Session, user: Usuario) -> dict:
    subscription = _get_subscription(db, user)
    analysis_used, lots_used = _monthly_usage(db, user.id)
    pending_requests = (
        db.query(SolicitudPlan)
        .filter(SolicitudPlan.user_id == user.id, SolicitudPlan.status == "pending")
        .order_by(SolicitudPlan.created_at.desc())
        .all()
    )
    return {
        "plan": _plan_out(subscription.plan),
        "status": subscription.status,
        "updated_at": subscription.updated_at,
        "analysis_used": analysis_used,
        "lot_used": lots_used,
        "period_start": date.today().replace(day=1).isoformat(),
        "pending_requests": [
            {"plan_code": item.plan.code, "plan_name": item.plan.name, "created_at": item.created_at}
            for item in pending_requests
        ],
    }


def _check_audience(plan: Plan, user: Usuario) -> None:
    if plan.audience == "buyer" and user.rol != "comprador":
        raise HTTPException(status_code=403, detail="Este plan es para cuentas compradoras")
    if plan.audience == "producer" and user.rol != "productor":
        raise HTTPException(status_code=403, detail="Este plan es para cuentas productoras")


def enforce_lot_limit(db: Session, user_id: int) -> None:
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        return
    subscription = _get_subscription(db, user)
    limit = subscription.plan.lot_limit
    _, lots_used = _monthly_usage(db, user_id)
    if limit is not None and lots_used >= limit:
        raise HTTPException(
            status_code=429,
            detail=f"Alcanzaste el límite mensual de {limit} lotes. Revisa los planes disponibles.",
        )


def enforce_analysis_limit(db: Session, user_id: int) -> None:
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        return
    subscription = _get_subscription(db, user)
    limit = subscription.plan.analysis_limit
    analyses_used, _ = _monthly_usage(db, user_id)
    if limit is not None and analyses_used >= limit:
        raise HTTPException(
            status_code=429,
            detail=f"Alcanzaste el límite mensual de {limit} análisis. Revisa los planes disponibles.",
        )


@router.get("/plans", response_model=list[PlanOut])
def list_plans(db: Session = Depends(get_db)):
    ensure_demo_plans(db)
    plans = db.query(Plan).filter(Plan.active.is_(True)).order_by(Plan.id).all()
    return [_plan_out(plan) for plan in plans]


@router.get("/me")
def my_subscription(
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico", "comprador")),
):
    return _subscription_out(db, user)


@router.get("/payments", response_model=list[PaymentOut])
def my_payments(
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico", "comprador")),
):
    return db.query(Pago).filter(Pago.user_id == user.id).order_by(Pago.created_at.desc()).all()


@router.post("/requests", status_code=status.HTTP_201_CREATED)
def request_plan(
    data: PlanRequestIn,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_roles("admin", "productor", "tecnico", "comprador")),
):
    plan = _get_plan(db, data.plan_code)
    if not plan.active:
        raise HTTPException(status_code=409, detail="El plan no está disponible")
    _check_audience(plan, user)
    pending = (
        db.query(SolicitudPlan)
        .filter(
            SolicitudPlan.user_id == user.id,
            SolicitudPlan.plan_id == plan.id,
            SolicitudPlan.status == "pending",
        )
        .first()
    )
    if pending:
        raise HTTPException(status_code=409, detail="Ya tienes una solicitud pendiente para este plan")
    request = SolicitudPlan(user_id=user.id, plan_id=plan.id)
    db.add(request)
    db.commit()
    db.refresh(request)
    return {
        "id": request.id,
        "plan_code": plan.code,
        "status": request.status,
        "message": "Solicitud registrada; el equipo se pondrá en contacto. No se realizó ningún cobro.",
    }


@router.get("/admin/plans", response_model=list[PlanOut])
def admin_plans(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    ensure_demo_plans(db)
    return [_plan_out(plan) for plan in db.query(Plan).order_by(Plan.id).all()]


@router.patch("/admin/plans/{code}", response_model=PlanOut)
def update_plan(
    code: str,
    data: PlanUpdate,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    plan = _get_plan(db, code)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(plan, field, value)
    db.commit()
    db.refresh(plan)
    return _plan_out(plan)


@router.get("/admin/clients")
def admin_clients(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    ensure_demo_plans(db)
    clients = []
    for user in db.query(Usuario).order_by(Usuario.id).all():
        subscription = _get_subscription(db, user)
        analysis_used, lots_used = _monthly_usage(db, user.id)
        clients.append(
            {
                "id": user.id,
                "name": user.nombre,
                "email": user.correo,
                "role": user.rol,
                "plan_code": subscription.plan.code,
                "status": subscription.status,
                "analysis_used": analysis_used,
                "lot_used": lots_used,
            }
        )
    return clients


@router.put("/admin/clients/{user_id}")
def assign_client_plan(
    user_id: int,
    data: AssignPlanIn,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    plan = _get_plan(db, data.plan_code)
    _check_audience(plan, user)
    subscription = _get_subscription(db, user)
    subscription.plan_id = plan.id
    subscription.status = "assigned_by_admin"
    subscription.updated_at = datetime.utcnow()
    db.commit()
    return _subscription_out(db, user)


@router.get("/admin/requests")
def admin_requests(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    requests = db.query(SolicitudPlan).order_by(SolicitudPlan.created_at.desc()).all()
    return [
        {
            "id": item.id,
            "name": item.usuario.nombre,
            "email": item.usuario.correo,
            "plan_code": item.plan.code,
            "plan_name": item.plan.name,
            "status": item.status,
            "created_at": item.created_at,
        }
        for item in requests
    ]


@router.patch("/admin/requests/{request_id}")
def update_request_status(
    request_id: int,
    data: PlanRequestStatus,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
):
    if data.status not in {"contacted", "rejected", "closed"}:
        raise HTTPException(status_code=422, detail="Estado de solicitud no válido")
    request = db.query(SolicitudPlan).filter(SolicitudPlan.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    request.status = data.status
    db.commit()
    return {"id": request.id, "status": request.status}
