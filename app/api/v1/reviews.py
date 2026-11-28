import uuid
from datetime import datetime, timezone
from typing import Literal

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import record_audit_log, require_permission
from app.db.models import ListaRestricao, RevisaoManual, Transacao, Usuario
from app.db.session import get_db
from app.services.edge_service import get_redis
from app.services.restriction_service import RESTRICTIONS_CACHE_KEY
from app.worker import compute_shap_payload

router = APIRouter(prefix="/v1/reviews", tags=["Fila de Revisão Manual & SHAP"])


class ResolveReviewRequest(BaseModel):
    decisao_final: Literal["APPROVED", "REJECTED"]
    fraude_confirmada: bool
    justificativa: str = Field(..., min_length=15, max_length=1000)
    adicionar_lista: Literal["BLACKLIST", "WHITELIST"] | None = None


def _serialize_review(rev: RevisaoManual) -> dict:
    tx = rev.transacao
    return {
        "review_id": str(rev.id),
        "status": rev.status,
        "analista_id": str(rev.analista_id) if rev.analista_id else None,
        "decisao_final": rev.decisao_final,
        "fraude_confirmada": rev.fraude_confirmada,
        "justificativa": rev.justificativa,
        "atribuido_em": rev.atribuido_em,
        "resolvido_em": rev.resolvido_em,
        "criado_em": rev.criado_em,
        "transacao": {
            "id": str(tx.id),
            "external_tx_id": tx.external_tx_id,
            "dominio": tx.dominio,
            "modelo_versao": tx.modelo_versao,
            "valor": float(tx.valor),
            "entidade_origem_mascarada": tx.entidade_origem_mascarada,
            "fraud_score": float(tx.fraud_score),
            "expected_loss": {
                "approve": float(tx.expected_loss_approve or 0),
                "reject": float(tx.expected_loss_reject or 0),
                "analysis": float(tx.expected_loss_analysis or 0),
            },
            "decisao": tx.decisao,
            "origem_decisao": tx.origem_decisao,
            "latencia_ms": float(tx.latencia_ms),
            "payload_resumo": tx.payload_resumo,
            "shap_valores": tx.shap_valores,
            "criado_em": tx.criado_em,
        },
    }


# 2) Em list_reviews (linha ~62): juntar Transacao para ordenar por maior risco primeiro e FIFO em seguida
@router.get("")
async def list_reviews(
    status_filter: str | None = Query(default="PENDENTE", alias="status"),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _user: Usuario = Depends(require_permission("reviews:read")),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(RevisaoManual)
        .join(RevisaoManual.transacao)
        .options(selectinload(RevisaoManual.transacao))
    )
    count_stmt = select(func.count(RevisaoManual.id))

    if status_filter and status_filter != "ALL":
        stmt = stmt.where(RevisaoManual.status == status_filter)
        count_stmt = count_stmt.where(RevisaoManual.status == status_filter)

    total = await db.scalar(count_stmt) or 0
    rows = (
        await db.scalars(
            stmt.order_by(Transacao.fraud_score.desc(), RevisaoManual.criado_em.asc())
            .limit(limit)
            .offset(offset)
        )
    ).all()

    return {
        "total": total,
        "items": [_serialize_review(r) for r in rows],
    }


@router.post("/claim-next")
async def claim_next_review(
    request: Request,
    current_user: Usuario = Depends(require_permission("reviews:resolve")),
    db: AsyncSession = Depends(get_db),
):
    """Captura atomicamente o próximo caso PENDENTE usando SELECT FOR UPDATE SKIP LOCKED."""
    stmt = (
        select(RevisaoManual)
        .options(selectinload(RevisaoManual.transacao))
        .where(RevisaoManual.status == "PENDENTE")
        .order_by(RevisaoManual.criado_em.asc())
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    rev = await db.scalar(stmt)
    if not rev:
        return {"item": None, "message": "Nenhuma revisão pendente disponível."}

    rev.status = "EM_ANALISE"
    rev.analista_id = current_user.id
    rev.atribuido_em = datetime.now(timezone.utc)

    if not rev.transacao.shap_valores:
        rev.transacao.shap_valores = compute_shap_payload(
            rev.transacao.dominio, rev.transacao.payload_resumo
        )

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="REVIEW_CLAIMED",
        entidade_afetada="REVISAO_MANUAL",
        entidade_id=str(rev.id),
        dados_novos={"transacao_id": str(rev.transacao_id), "status": "EM_ANALISE"},
        request=request,
    )
    await db.commit()
    return {"item": _serialize_review(rev)}


@router.get("/{review_id}")
async def get_review_detail(
    review_id: uuid.UUID,
    _user: Usuario = Depends(require_permission("reviews:read")),
    db: AsyncSession = Depends(get_db),
):
    rev = await db.scalar(
        select(RevisaoManual)
        .options(selectinload(RevisaoManual.transacao))
        .where(RevisaoManual.id == review_id)
    )
    if not rev:
        raise HTTPException(status_code=404, detail="Revisão manual não encontrada.")

    if not rev.transacao.shap_valores:
        rev.transacao.shap_valores = compute_shap_payload(
            rev.transacao.dominio, rev.transacao.payload_resumo
        )
        await db.commit()

    return _serialize_review(rev)


@router.post("/{review_id}/resolve")
async def resolve_review(
    review_id: uuid.UUID,
    body: ResolveReviewRequest,
    request: Request,
    current_user: Usuario = Depends(require_permission("reviews:resolve")),
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    rev = await db.scalar(
        select(RevisaoManual)
        .options(selectinload(RevisaoManual.transacao))
        .where(RevisaoManual.id == review_id)
        .with_for_update()
    )
    if not rev:
        raise HTTPException(status_code=404, detail="Revisão manual não encontrada.")
    if rev.status == "CONCLUIDA":
        raise HTTPException(status_code=409, detail="Esta revisão já foi concluída.")

    prev_status = rev.status
    rev.status = "CONCLUIDA"
    rev.analista_id = current_user.id
    rev.decisao_final = body.decisao_final
    rev.fraude_confirmada = body.fraude_confirmada
    rev.justificativa = body.justificativa
    rev.resolvido_em = datetime.now(timezone.utc)

    if body.adicionar_lista and rev.transacao.entidade_origem_hash:
        db.add(
            ListaRestricao(
                tipo_lista=body.adicionar_lista,
                tipo_entidade="CPF_HASH",
                valor=rev.transacao.entidade_origem_hash,
                motivo=f"Revisão {rev.id}: {body.justificativa[:180]}",
                ativo=True,
                criado_por=current_user.id,
            )
        )
        await redis.delete(RESTRICTIONS_CACHE_KEY)

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="REVIEW_RESOLVED",
        entidade_afetada="REVISAO_MANUAL",
        entidade_id=str(rev.id),
        dados_anteriores={"status": prev_status},
        dados_novos={
            "status": "CONCLUIDA",
            "decisao_final": body.decisao_final,
            "fraude_confirmada": body.fraude_confirmada,
            "adicionar_lista": body.adicionar_lista,
        },
        request=request,
    )
    await db.commit()
    return _serialize_review(rev)