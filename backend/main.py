# Permite ejecutar: python -m uvicorn app.main:app --reload desde backend/
from app.main import app

__all__ = ["app"]
