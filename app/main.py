from contextlib import asynccontextmanager
from typing import Any, Dict

import redis.asyncio as aioredis
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.auth import router as auth_router
from app.api.v1.governance import router as governance_router
from app.api.v1.mlops_audit import router as mlops_audit_router
from app.api.v1.reviews import router as reviews_router
from app.api.v1.transactions import router as transactions_router
from app.api.v1.users import router as users_router
from app.core.config import settings
from app.db.session import get_db
from app.schemas.transaction import DecisionResponse, IeeeRequest, PaysimRequest
from app.services import ml_service
from app.services.persistence_service import start_persistence_worker, stop_persistence_worker

redis_client: aioredis.Redis | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global redis_client
    print("Iniciando FlowShield: Carregando motores XGBoost na memória...")
    ml_service.load_models()

    if ml_service.modelo_paysim is None or ml_service.modelo_ieee is None:
        print("ALERTA: Falha ao carregar um dos motores preditivos.")
    else:
        print("Motores Sentinel (PaySim e IEEE-CIS) prontos para inferência.")

    redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)
    start_persistence_worker()
    yield

    print("Desligando FlowShield: Liberando recursos...")
    await stop_persistence_worker()
    if redis_client:
        await redis_client.aclose()
    ml_service.limpar_modelos()


app = FastAPI(
    title="FlowShield Anti-Fraud API",
    description="Motor de inferência em tempo real e governança de risco transacional.",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(transactions_router)
app.include_router(reviews_router)
app.include_router(governance_router)
app.include_router(mlops_audit_router)
app.include_router(users_router)


@app.get("/health", tags=["Infraestrutura"])
async def health_check(db: AsyncSession = Depends(get_db)):
    db_ok = False
    redis_ok = False
    models_ok = (ml_service.modelo_paysim is not None) and (ml_service.modelo_ieee is not None)

    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    try:
        if redis_client:
            redis_ok = bool(await redis_client.ping())
    except Exception:
        redis_ok = False

    overall_healthy = db_ok and redis_ok and models_ok
    payload = {
        "status": "healthy" if overall_healthy else "degraded",
        "version": settings.APP_VERSION,
        "components": {
            "postgres": "up" if db_ok else "down",
            "redis": "up" if redis_ok else "down",
            "ml_models": {
                "paysim": "loaded" if ml_service.modelo_paysim is not None else "missing",
                "ieee_cis": "loaded" if ml_service.modelo_ieee is not None else "missing",
            },
        },
    }
    return JSONResponse(
        status_code=status.HTTP_200_OK if overall_healthy else status.HTTP_503_SERVICE_UNAVAILABLE,
        content=payload,
    )


@app.post("/v1/decide", response_model=DecisionResponse, tags=["Inferência Legada"])
async def decide_transaction(payload: Dict[str, Any]):
    if ml_service.modelo_paysim is None or ml_service.modelo_ieee is None:
        raise HTTPException(status_code=503, detail="Motores de Machine Learning indisponíveis no momento.")

    try:
        if "type" in payload or "oldbalanceOrg" in payload:
            dados_validados = PaysimRequest(**payload)
            return ml_service.process_paysim_transaction(dados_validados)
        elif "V258" in payload or "V156" in payload or "C1" in payload:
            dados_validados = IeeeRequest(**payload)
            return ml_service.process_ieee_transaction(dados_validados)
        else:
            raise HTTPException(status_code=400, detail="Assinatura de transação desconhecida. Roteamento falhou.")
    except ValueError as e:
        raise HTTPException(status_code=422, detail=f"Erro de validação de dados: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno de processamento: {str(e)}")