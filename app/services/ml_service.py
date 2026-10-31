import joblib
import numpy as np
import time
from pathlib import Path
from app.schemas.transaction import PaysimRequest, IeeeRequest, DecisionResponse

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Variáveis globais para segurar os modelos na RAM
modelo_paysim = None
modelo_ieee = None

def load_models():
    """Função chamada no momento que a API liga (Lifespan)"""
    global modelo_paysim, modelo_ieee
    
    path_paysim = BASE_DIR / "artifacts" / "xgboost_v1.pkl"
    path_ieee = BASE_DIR / "artifacts" / "xgboost_train_transaction_v1.pkl"
    
    try:
        modelo_paysim = joblib.load(path_paysim)
        modelo_ieee = joblib.load(path_ieee)
        print("✅ Motores Sentinel carregados na RAM com sucesso.")
    except Exception as e:
        print(f"❌ CRÍTICO: Falha ao carregar os artefatos. Erro: {e}")

def limpar_modelos():
    """Função chamada no momento que a API desliga"""
    global modelo_paysim, modelo_ieee
    modelo_paysim = None
    modelo_ieee = None

def process_paysim_transaction(tx: PaysimRequest) -> DecisionResponse:
    start_time = time.time()

    # Feature Engineering Matemática
    error_bal_orig = round(tx.newbalanceOrig - (tx.oldbalanceOrg - tx.amount), 2)
    error_bal_dest = round(tx.newbalanceDest - (tx.oldbalanceDest + tx.amount), 2)

    # One-Hot Encoding
    t_out = 1 if tx.type == "CASH_OUT" else 0
    t_deb = 1 if tx.type == "DEBIT" else 0
    t_pay = 1 if tx.type == "PAYMENT" else 0
    t_tra = 1 if tx.type == "TRANSFER" else 0

    features = np.array([[
        tx.step, tx.amount, tx.oldbalanceOrg, tx.newbalanceOrig, 
        tx.oldbalanceDest, tx.newbalanceDest, t_out, t_deb, 
        t_pay, t_tra, error_bal_orig, error_bal_dest
    ]])
    
    probabilidade = float(modelo_paysim.predict_proba(features)[0][1])
    decisao = "BLOCK" if probabilidade >= 0.5 else "APPROVE"
    tempo_ms = round((time.time() - start_time) * 1000, 2)
    
    return DecisionResponse(decision=decisao, score=probabilidade, processing_time_ms=tempo_ms)

def process_ieee_transaction(tx: IeeeRequest) -> DecisionResponse:
    start_time = time.time()

    # O XGBoost precisa de np.nan onde os dados forem nulos
    def get_val(val):
        return np.nan if val is None else val

    # Montamos a matriz na ordem EXATA que foi treinada no Jupyter
    features = np.array([[
        get_val(tx.V258), get_val(tx.V156), get_val(tx.V70), get_val(tx.V91), 
        get_val(tx.V130), get_val(tx.C14), get_val(tx.V294), get_val(tx.C12), 
        get_val(tx.V172), get_val(tx.V281), get_val(tx.C1), get_val(tx.V72), 
        get_val(tx.V308), get_val(tx.V149), get_val(tx.V283), get_val(tx.V219), 
        get_val(tx.V147), get_val(tx.V201), get_val(tx.C13), get_val(tx.V64)
    ]])

    probabilidade = float(modelo_ieee.predict_proba(features)[0][1])
    # No e-commerce, o limiar costuma ser mais alto para evitar bloqueios falsos, mas vamos manter 0.5 por padrão
    decisao = "BLOCK" if probabilidade >= 0.5 else "APPROVE" 
    tempo_ms = round((time.time() - start_time) * 1000, 2)
    
    return DecisionResponse(decision=decisao, score=probabilidade, processing_time_ms=tempo_ms)