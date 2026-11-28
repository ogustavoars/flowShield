import uuid
from decimal import Decimal
from typing import Literal

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import record_audit_log, require_permission
from app.core.security import generate_api_key
from app.db.models import GatewayCliente, ListaRestricao, RegraCusto, Usuario
from app.db.session import get_db
from app.services.edge_service import get_redis
from app.services.restriction_service import RESTRICTIONS_CACHE_KEY

router = APIRouter(prefix="/v1/governance", tags=["Governança Dinâmica (EV, Listas & Gateways)"])


class CreateCostRuleRequest(BaseModel):
    dominio: Literal["PAYSIM", "IEEE_CIS"]
    custo_fn_multiplicador: float = Field(..., gt=0, le=100)
    custo_fp_fixo: float = Field(..., ge=0, le=100000)
    custo_revisao_manual: float = Field(..., ge=0, le=10000)
    threshold_aprovacao: float = Field(..., ge=0.0, lt=1.0)
    threshold_rejeicao: float = Field(..., gt=0.0, le=1.0)


class CreateRestrictionRequest(BaseModel):
    tipo_lista: Literal["WHITELIST", "BLACKLIST"]
    tipo_entidade: Literal["CPF_HASH", "CONTA_ORIGEM", "CARTAO_BIN", "IP"]
    valor: str = Field(..., min_length=2, max_length=255)
    motivo: str = Field(..., min_length=3, max_length=255)


class CreateGatewayRequest(BaseModel):
    nome: str = Field(..., min_length=3, max_length=100)
    rate_limit_rps: int = Field(default=500, ge=10, le=20000)
    burst_capacity: int = Field(default=1000, ge=20, le=50000)


class UpdateGatewayRequest(BaseModel):
    ativo: bool | None = None
    rate_limit_rps: int | None = Field(default=None, ge=10, le=20000)
    burst_capacity: int | None = Field(default=None, ge=20, le=50000)


@router.get("/cost-rules")
async def list_cost_rules(
    _user: Usuario = Depends(require_permission("dashboard:read")),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(RegraCusto).order_by(RegraCusto.dominio.asc(), RegraCusto.versao.desc())
        )
    ).all()
    return [
        {
            "id": str(r.id),
            "dominio": r.dominio,
            "versao": r.versao,
            "custo_fn_multiplicador": float(r.custo_fn_multiplicador),
            "custo_fp_fixo": float(r.custo_fp_fixo),
            "custo_revisao_manual": float(r.custo_revisao_manual),
            "threshold_aprovacao": float(r.threshold_aprovacao),
            "threshold_rejeicao": float(r.threshold_rejeicao),
            "ativa": r.ativa,
            "criado_em": r.criado_em,
        }
        for r in rows
    ]


@router.post("/cost-rules")
async def create_cost_rule(
    body: CreateCostRuleRequest,
    request: Request,
    current_user: Usuario = Depends(require_permission("cost_rules:write")),
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    if body.threshold_aprovacao >= body.threshold_rejeicao:
        raise HTTPException(
            status_code=422,
            detail="threshold_aprovacao deve ser estritamente menor que threshold_rejeicao.",
        )

    prev = await db.scalar(
        select(RegraCusto)
        .where(RegraCusto.dominio == body.dominio, RegraCusto.ativa.is_(True))
        .order_by(RegraCusto.versao.desc())
    )
    next_version = (prev.versao + 1) if prev else 1

    await db.execute(
        update(RegraCusto)
        .where(RegraCusto.dominio == body.dominio, RegraCusto.ativa.is_(True))
        .values(ativa=False)
    )

    new_rule = RegraCusto(
        dominio=body.dominio,
        versao=next_version,
        custo_fn_multiplicador=Decimal(f"{body.custo_fn_multiplicador:.4f}"),
        custo_fp_fixo=Decimal(f"{body.custo_fp_fixo:.2f}"),
        custo_revisao_manual=Decimal(f"{body.custo_revisao_manual:.2f}"),
        threshold_aprovacao=Decimal(f"{body.threshold_aprovacao:.5f}"),
        threshold_rejeicao=Decimal(f"{body.threshold_rejeicao:.5f}"),
        ativa=True,
        criado_por=current_user.id,
    )
    db.add(new_rule)
    await db.flush()

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="COST_RULE_UPDATED",
        entidade_afetada="REGRA_CUSTO",
        entidade_id=str(new_rule.id),
        dados_anteriores={"versao": prev.versao} if prev else None,
        dados_novos={
            "dominio": body.dominio,
            "versao": next_version,
            "custo_fn_multiplicador": body.custo_fn_multiplicador,
            "custo_fp_fixo": body.custo_fp_fixo,
            "custo_revisao_manual": body.custo_revisao_manual,
            "threshold_aprovacao": body.threshold_aprovacao,
            "threshold_rejeicao": body.threshold_rejeicao,
        },
        request=request,
    )
    await db.commit()

    # Invalidação imediata do cache Redis (< 1s)
    await redis.delete(f"flowshield:cost_rule:{body.dominio}")

    return {"id": str(new_rule.id), "dominio": new_rule.dominio, "versao": new_rule.versao, "ativa": True}


@router.get("/restrictions")
async def list_restrictions(
    _user: Usuario = Depends(require_permission("dashboard:read")),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(ListaRestricao).order_by(ListaRestricao.ativo.desc(), ListaRestricao.criado_em.desc())
        )
    ).all()
    return [
        {
            "id": str(r.id),
            "tipo_lista": r.tipo_lista,
            "tipo_entidade": r.tipo_entidade,
            "valor": r.valor,
            "motivo": r.motivo,
            "ativo": r.ativo,
            "criado_em": r.criado_em,
        }
        for r in rows
    ]


@router.post("/restrictions")
async def create_restriction(
    body: CreateRestrictionRequest,
    request: Request,
    current_user: Usuario = Depends(require_permission("restrictions:write")),
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    item = ListaRestricao(
        tipo_lista=body.tipo_lista,
        tipo_entidade=body.tipo_entidade,
        valor=body.valor.strip(),
        motivo=body.motivo.strip(),
        ativo=True,
        criado_por=current_user.id,
    )
    db.add(item)
    await db.flush()

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="RESTRICTION_CREATED",
        entidade_afetada="LISTA_RESTRICAO",
        entidade_id=str(item.id),
        dados_novos={
            "tipo_lista": item.tipo_lista,
            "tipo_entidade": item.tipo_entidade,
            "valor": item.valor,
            "motivo": item.motivo,
        },
        request=request,
    )
    await db.commit()
    await redis.delete(RESTRICTIONS_CACHE_KEY)

    return {"id": str(item.id), "tipo_lista": item.tipo_lista, "valor": item.valor, "ativo": True}


@router.delete("/restrictions/{restriction_id}")
async def deactivate_restriction(
    restriction_id: uuid.UUID,
    request: Request,
    current_user: Usuario = Depends(require_permission("restrictions:write")),
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    item = await db.scalar(select(ListaRestricao).where(ListaRestricao.id == restriction_id))
    if not item:
        raise HTTPException(status_code=404, detail="Regra de restrição não encontrada.")

    item.ativo = False
    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="RESTRICTION_DEACTIVATED",
        entidade_afetada="LISTA_RESTRICAO",
        entidade_id=str(item.id),
        dados_anteriores={"ativo": True, "valor": item.valor},
        dados_novos={"ativo": False},
        request=request,
    )
    await db.commit()
    await redis.delete(RESTRICTIONS_CACHE_KEY)
    return {"id": str(item.id), "ativo": False}


@router.get("/gateways")
async def list_gateways(
    _user: Usuario = Depends(require_permission("*")),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(GatewayCliente).order_by(GatewayCliente.criado_em.desc()))).all()
    return [
        {
            "id": str(g.id),
            "nome": g.nome,
            "api_key_prefix": g.api_key_prefix,
            "rate_limit_rps": g.rate_limit_rps,
            "burst_capacity": g.burst_capacity,
            "ativo": g.ativo,
            "criado_em": g.criado_em,
        }
        for g in rows
    ]


@router.post("/gateways")
async def create_gateway(
    body: CreateGatewayRequest,
    request: Request,
    current_user: Usuario = Depends(require_permission("*")),
    db: AsyncSession = Depends(get_db),
):
    raw_key, prefix, key_hash = generate_api_key()
    gw = GatewayCliente(
        nome=body.nome.strip(),
        api_key_prefix=prefix,
        api_key_hash=key_hash,
        rate_limit_rps=body.rate_limit_rps,
        burst_capacity=body.burst_capacity,
        ativo=True,
    )
    db.add(gw)
    await db.flush()

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="GATEWAY_CREATED",
        entidade_afetada="GATEWAY_CLIENTE",
        entidade_id=str(gw.id),
        dados_novos={"nome": gw.nome, "prefix": prefix, "rate_limit_rps": gw.rate_limit_rps},
        request=request,
    )
    await db.commit()

    return {
        "id": str(gw.id),
        "nome": gw.nome,
        "api_key_prefix": prefix,
        "api_key_once": raw_key,
        "rate_limit_rps": gw.rate_limit_rps,
        "burst_capacity": gw.burst_capacity,
        "ativo": True,
    }


@router.patch("/gateways/{gateway_id}")
async def update_gateway(
    gateway_id: uuid.UUID,
    body: UpdateGatewayRequest,
    request: Request,
    current_user: Usuario = Depends(require_permission("*")),
    db: AsyncSession = Depends(get_db),
):
    gw = await db.scalar(select(GatewayCliente).where(GatewayCliente.id == gateway_id))
    if not gw:
        raise HTTPException(status_code=404, detail="Gateway não encontrado.")

    prev = {"ativo": gw.ativo, "rate_limit_rps": gw.rate_limit_rps, "burst_capacity": gw.burst_capacity}
    if body.ativo is not None:
        gw.ativo = body.ativo
    if body.rate_limit_rps is not None:
        gw.rate_limit_rps = body.rate_limit_rps
    if body.burst_capacity is not None:
        gw.burst_capacity = body.burst_capacity

    await record_audit_log(
        db,
        usuario_id=current_user.id,
        acao="GATEWAY_UPDATED",
        entidade_afetada="GATEWAY_CLIENTE",
        entidade_id=str(gw.id),
        dados_anteriores=prev,
        dados_novos={"ativo": gw.ativo, "rate_limit_rps": gw.rate_limit_rps, "burst_capacity": gw.burst_capacity},
        request=request,
    )
    await db.commit()
    return {"id": str(gw.id), "ativo": gw.ativo, "rate_limit_rps": gw.rate_limit_rps}