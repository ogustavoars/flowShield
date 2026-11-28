import time
import uuid
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import shap
import xgboost as xgb
from celery import Celery
from sqlalchemy import select

from app.core.config import settings
from app.db.models import Transacao
from app.db.session import SyncSessionLocal
from app.schemas.transaction import IeeeRequest, PaysimRequest
from app.services.ml_service import extract_ieee_vector, extract_paysim_vector

BASE_DIR = Path(__file__).resolve().parent.parent

celery_app = Celery(
    "flowshield_worker",
    broker=settings.redis_url,
    backend=settings.redis_url,
)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)

PAYSIM_FEATURE_NAMES = [
    "step", "amount", "oldbalanceOrg", "newbalanceOrig",
    "oldbalanceDest", "newbalanceDest", "type_CASH_OUT", "type_DEBIT",
    "type_PAYMENT", "type_TRANSFER", "errorBalanceOrig", "errorBalanceDest",
]

IEEE_FEATURE_NAMES = [
    "V258", "V156", "V70", "V91", "V130", "C14", "V294", "C12", "V172", "V281",
    "C1", "V72", "V308", "V149", "V283", "V219", "V147", "V201", "C13", "V64",
]

_cached_models: dict[str, Any] = {}
_cached_explainers: dict[str, Any] = {}


def _get_model_and_explainer(dominio: str):
    if dominio not in _cached_models:
        path = BASE_DIR / (settings.PAYSIM_MODEL_PATH if dominio == "PAYSIM" else settings.IEEE_MODEL_PATH)
        model = joblib.load(path)
        booster = model.get_booster() if hasattr(model, "get_booster") else model
        if hasattr(booster, "set_param"):
            booster.set_param({"nthread": 1})
        _cached_models[dominio] = booster
        try:
            _cached_explainers[dominio] = shap.TreeExplainer(booster)
        except Exception:
            _cached_explainers[dominio] = None
    return _cached_models[dominio], _cached_explainers[dominio]


def compute_shap_payload(dominio: str, payload_resumo: dict[str, Any]) -> dict[str, Any]:
    t0 = time.perf_counter()
    if dominio == "PAYSIM":
        tx_obj = PaysimRequest(**payload_resumo)
        vec = extract_paysim_vector(tx_obj)
        feat_names = PAYSIM_FEATURE_NAMES
    else:
        tx_obj = IeeeRequest(**payload_resumo)
        vec = extract_ieee_vector(tx_obj)
        feat_names = IEEE_FEATURE_NAMES

    booster, explainer = _get_model_and_explainer(dominio)

    if explainer is not None:
        raw_shap = explainer.shap_values(vec)
        if isinstance(raw_shap, list):
            sv_row = np.asarray(raw_shap[-1])[0]
        else:
            sv_row = np.asarray(raw_shap)[0]
        ev = explainer.expected_value
        base_value = float(ev[-1] if isinstance(ev, (list, np.ndarray)) else ev)
    else:
        # Fallback nativo exact TreeSHAP via XGBoost C++ pred_contribs
        contribs = booster.predict(xgb.DMatrix(vec), pred_contribs=True)[0]
        sv_row = contribs[:-1]
        base_value = float(contribs[-1])

    items = []
    for idx, fname in enumerate(feat_names):
        raw_val = float(vec[0, idx])
        items.append({
            "feature": fname,
            "value": None if np.isnan(raw_val) else round(raw_val, 4),
            "shap_value": round(float(sv_row[idx]), 6),
        })

    items.sort(key=lambda x: abs(x["shap_value"]), reverse=True)
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)

    return {
        "base_value": round(base_value, 6),
        "computation_ms": elapsed_ms,
        "top_features": items[:10],
        "all_features": items,
    }


@celery_app.task(name="flowshield.compute_shap_for_transaction")
def compute_shap_for_transaction(transaction_id: str) -> dict[str, Any]:
    tx_uuid = uuid.UUID(transaction_id)
    with SyncSessionLocal() as db:
        tx = db.scalar(select(Transacao).where(Transacao.id == tx_uuid))
        if not tx:
            return {"status": "not_found", "transaction_id": transaction_id}
        if tx.shap_valores:
            return {"status": "already_computed", "transaction_id": transaction_id}

        shap_data = compute_shap_payload(tx.dominio, tx.payload_resumo)
        tx.shap_valores = shap_data
        db.commit()
        return {
            "status": "ok",
            "transaction_id": transaction_id,
            "computation_ms": shap_data["computation_ms"],
        }