import time
from pathlib import Path
import joblib
import numpy as np

from app.core.config import settings
from app.schemas.transaction import DecisionResponse, IeeeRequest, PaysimRequest

BASE_DIR = Path(__file__).resolve().parent.parent.parent

modelo_paysim = None
modelo_ieee = None
booster_paysim = None
booster_ieee = None

PAYSIM_MODEL_VERSION = "xgboost_paysim_v1"
IEEE_MODEL_VERSION = "xgboost_ieee_v1"


def load_models() -> None:
    """Carrega artefatos XGBoost na RAM e fixa nthread=1 para inferência single-row sem contenção."""
    global modelo_paysim, modelo_ieee, booster_paysim, booster_ieee

    path_paysim = BASE_DIR / settings.PAYSIM_MODEL_PATH
    path_ieee = BASE_DIR / settings.IEEE_MODEL_PATH

    try:
        modelo_paysim = joblib.load(path_paysim)
        modelo_ieee = joblib.load(path_ieee)

        if hasattr(modelo_paysim, "set_params"):
            modelo_paysim.set_params(n_jobs=1)
        if hasattr(modelo_ieee, "set_params"):
            modelo_ieee.set_params(n_jobs=1)

        booster_paysim = modelo_paysim.get_booster() if hasattr(modelo_paysim, "get_booster") else None
        booster_ieee = modelo_ieee.get_booster() if hasattr(modelo_ieee, "get_booster") else None

        if booster_paysim is not None:
            booster_paysim.set_param({"nthread": 1})
        if booster_ieee is not None:
            booster_ieee.set_param({"nthread": 1})

        print("Motores Sentinel (PaySim e IEEE-CIS) prontos em float32 (nthread=1).")
    except Exception as e:
        print(f"CRITICO: Falha ao carregar artefatos ML: {e}")


def limpar_modelos() -> None:
    global modelo_paysim, modelo_ieee, booster_paysim, booster_ieee
    modelo_paysim = None
    modelo_ieee = None
    booster_paysim = None
    booster_ieee = None


def extract_paysim_vector(tx: PaysimRequest) -> np.ndarray:
    error_bal_orig = round(tx.newbalanceOrig - (tx.oldbalanceOrg - tx.amount), 2)
    error_bal_dest = round(tx.newbalanceDest - (tx.oldbalanceDest + tx.amount), 2)

    tx_type = tx.type.value if hasattr(tx.type, "value") else str(tx.type)
    t_out = 1.0 if tx_type == "CASH_OUT" else 0.0
    t_deb = 1.0 if tx_type == "DEBIT" else 0.0
    t_pay = 1.0 if tx_type == "PAYMENT" else 0.0
    t_tra = 1.0 if tx_type == "TRANSFER" else 0.0

    return np.ascontiguousarray(
        [[
            tx.step, tx.amount, tx.oldbalanceOrg, tx.newbalanceOrig,
            tx.oldbalanceDest, tx.newbalanceDest, t_out, t_deb,
            t_pay, t_tra, error_bal_orig, error_bal_dest,
        ]],
        dtype=np.float32,
    )


def extract_ieee_vector(tx: IeeeRequest) -> np.ndarray:
    vals = [
        tx.V258, tx.V156, tx.V70, tx.V91, tx.V130,
        tx.C14, tx.V294, tx.C12, tx.V172, tx.V281,
        tx.C1, tx.V72, tx.V308, tx.V149, tx.V283,
        tx.V219, tx.V147, tx.V201, tx.C13, tx.V64,
    ]
    return np.ascontiguousarray(
        [[np.nan if v is None else v for v in vals]],
        dtype=np.float32,
    )


def predict_paysim_score(tx: PaysimRequest) -> float:
    features = extract_paysim_vector(tx)
    if booster_paysim is not None:
        return float(booster_paysim.inplace_predict(features)[0])
    return float(modelo_paysim.predict_proba(features)[0][1])


def predict_ieee_score(tx: IeeeRequest) -> float:
    features = extract_ieee_vector(tx)
    if booster_ieee is not None:
        return float(booster_ieee.inplace_predict(features)[0])
    return float(modelo_ieee.predict_proba(features)[0][1])


def process_paysim_transaction(tx: PaysimRequest) -> DecisionResponse:
    start_time = time.perf_counter()
    probabilidade = predict_paysim_score(tx)
    decisao = "BLOCK" if probabilidade >= 0.5 else "APPROVE"
    tempo_ms = round((time.perf_counter() - start_time) * 1000, 3)
    return DecisionResponse(decision=decisao, score=probabilidade, processing_time_ms=tempo_ms)


def process_ieee_transaction(tx: IeeeRequest) -> DecisionResponse:
    start_time = time.perf_counter()
    probabilidade = predict_ieee_score(tx)
    decisao = "BLOCK" if probabilidade >= 0.5 else "APPROVE"
    tempo_ms = round((time.perf_counter() - start_time) * 1000, 3)
    return DecisionResponse(decision=decisao, score=probabilidade, processing_time_ms=tempo_ms)