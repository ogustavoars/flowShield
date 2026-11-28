import time
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException

from app.schemas.transaction import (
    ExpectedLossBreakdown,
    IeeeRequest,
    PaysimRequest,
    TransactionEvalResponse,
)
from app.services import ml_service
from app.services.edge_service import get_redis, verify_gateway_and_rate_limit
from app.services.ev_service import compute_expected_value_decision, get_active_cost_rule
from app.services.persistence_service import hash_entity, mask_entity, persist_evaluated_transaction
from app.services.restriction_service import check_restriction_lists

router = APIRouter(prefix="/v1/transactions", tags=["Motor de Decisão em Tempo Real"])


@router.post("/eval", response_model=TransactionEvalResponse)
async def evaluate_transaction(
    payload: dict[str, Any],
    gateway: dict[str, Any] = Depends(verify_gateway_and_rate_limit),
    redis: aioredis.Redis = Depends(get_redis),
):
    start_time = time.perf_counter()

    if ml_service.modelo_paysim is None or ml_service.modelo_ieee is None:
        raise HTTPException(status_code=503, detail="Motores de Machine Learning indisponíveis.")

    try:
        if "type" in payload or "oldbalanceOrg" in payload:
            dominio = "PAYSIM"
            tx_model = PaysimRequest(**payload)
            amount = float(tx_model.amount)
            modelo_versao = ml_service.PAYSIM_MODEL_VERSION
        elif any(k in payload for k in ("V258", "V156", "C1", "C14", "V294")):
            dominio = "IEEE_CIS"
            tx_model = IeeeRequest(**payload)
            amount = float(payload.get("amount") or payload.get("TransactionAmt") or 150.0)
            modelo_versao = ml_service.IEEE_MODEL_VERSION
        else:
            raise HTTPException(status_code=400, detail="Assinatura de transação desconhecida.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Payload transacional inválido: {e}")

    external_tx_id = str(payload.get("external_tx_id") or f"tx_{uuid.uuid4().hex}")
    raw_origem = payload.get("entidade_origem") or payload.get("nameOrig") or payload.get("account_id")

    entities_to_check = {
        "CONTA_ORIGEM": str(raw_origem) if raw_origem else None,
        "CPF_HASH": payload.get("cpf_hash"),
        "CARTAO_BIN": payload.get("cartao_bin"),
        "IP": payload.get("ip_origem"),
    }
    list_hit = await check_restriction_lists(entities_to_check, redis)
    cost_rule = await get_active_cost_rule(dominio, redis)

    if list_hit == "BLACKLIST":
        fraud_score = 1.0
        ev_res = compute_expected_value_decision(fraud_score, amount, cost_rule)
        decisao = "REJECTED"
        origem_decisao = "BLACKLIST"
    elif list_hit == "WHITELIST":
        fraud_score = 0.0
        ev_res = compute_expected_value_decision(fraud_score, amount, cost_rule)
        decisao = "APPROVED"
        origem_decisao = "WHITELIST"
    else:
        if dominio == "PAYSIM":
            fraud_score = ml_service.predict_paysim_score(tx_model)  # type: ignore[arg-type]
        else:
            fraud_score = ml_service.predict_ieee_score(tx_model)  # type: ignore[arg-type]
        ev_res = compute_expected_value_decision(fraud_score, amount, cost_rule)
        decisao = ev_res.decisao
        origem_decisao = "MODEL_EV"

    tx_uuid = uuid.uuid4()
    now_utc = datetime.now(timezone.utc)
    latencia_ms = round((time.perf_counter() - start_time) * 1000, 3)

    await persist_evaluated_transaction({
        "id": tx_uuid,
        "external_tx_id": external_tx_id,
        "gateway_id": uuid.UUID(gateway["id"]),
        "dominio": dominio,
        "modelo_versao": modelo_versao,
        "valor": Decimal(f"{amount:.2f}"),
        "entidade_origem_mascarada": mask_entity(str(raw_origem)) if raw_origem else None,
        "entidade_origem_hash": hash_entity(str(raw_origem)) if raw_origem else None,
        "fraud_score": Decimal(f"{fraud_score:.6f}"),
        "expected_loss_approve": Decimal(f"{ev_res.el_approve:.4f}"),
        "expected_loss_reject": Decimal(f"{ev_res.el_reject:.4f}"),
        "expected_loss_analysis": Decimal(f"{ev_res.el_analysis:.4f}"),
        "decisao": decisao,
        "origem_decisao": origem_decisao,
        "latencia_ms": Decimal(f"{latencia_ms:.3f}"),
        "payload_resumo": tx_model.model_dump(mode="json"),
        "criado_em": now_utc,
    })

    return TransactionEvalResponse(
        transaction_id=str(tx_uuid),
        external_tx_id=external_tx_id,
        dominio=dominio,
        decisao=decisao,
        origem_decisao=origem_decisao,
        fraud_score=round(fraud_score, 6),
        expected_loss=ExpectedLossBreakdown(
            approve=ev_res.el_approve,
            reject=ev_res.el_reject,
            analysis=ev_res.el_analysis,
        ),
        modelo_versao=modelo_versao,
        latencia_ms=latencia_ms,
        timestamp=now_utc,
    )