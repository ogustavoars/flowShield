import json
import time
from dataclasses import dataclass
import redis.asyncio as aioredis
from sqlalchemy import select

from app.db.models import RegraCusto
from app.db.session import AsyncSessionLocal

_local_cost_rules: dict[str, tuple[float, dict[str, float]]] = {}


@dataclass(slots=True)
class EVDecisionResult:
    decisao: str
    el_approve: float
    el_reject: float
    el_analysis: float


async def get_active_cost_rule(dominio: str, redis: aioredis.Redis) -> dict[str, float]:
    now_mono = time.monotonic()
    local_entry = _local_cost_rules.get(dominio)
    if local_entry and local_entry[0] > now_mono:
        return local_entry[1]

    cache_key = f"flowshield:cost_rule:{dominio}"
    cached = await redis.get(cache_key)
    if cached:
        rule_dict = json.loads(cached)
    else:
        async with AsyncSessionLocal() as db:
            regra = await db.scalar(
                select(RegraCusto)
                .where(RegraCusto.dominio == dominio, RegraCusto.ativa.is_(True))
                .order_by(RegraCusto.versao.desc())
            )
        if regra:
            rule_dict = {
                "custo_fn_multiplicador": float(regra.custo_fn_multiplicador),
                "custo_fp_fixo": float(regra.custo_fp_fixo),
                "custo_revisao_manual": float(regra.custo_revisao_manual),
                "threshold_aprovacao": float(regra.threshold_aprovacao),
                "threshold_rejeicao": float(regra.threshold_rejeicao),
            }
        else:
            rule_dict = {
                "custo_fn_multiplicador": 1.0,
                "custo_fp_fixo": 15.0,
                "custo_revisao_manual": 4.5,
                "threshold_aprovacao": 0.20,
                "threshold_rejeicao": 0.80,
            }
        await redis.setex(cache_key, 10, json.dumps(rule_dict))

    _local_cost_rules[dominio] = (now_mono + 0.5, rule_dict)
    return rule_dict


def compute_expected_value_decision(fraud_score: float, amount: float, rule: dict[str, float]) -> EVDecisionResult:
    p = max(0.0, min(1.0, float(fraud_score)))
    val = max(0.0, float(amount))

    el_approve = round(p * val * rule["custo_fn_multiplicador"], 4)
    el_reject = round((1.0 - p) * rule["custo_fp_fixo"], 4)
    el_analysis = round(rule["custo_revisao_manual"], 4)

    if p <= rule["threshold_aprovacao"] and el_approve <= el_analysis:
        decisao = "APPROVED"
    elif p >= rule["threshold_rejeicao"] and el_reject <= el_analysis:
        decisao = "REJECTED"
    else:
        losses = {"APPROVED": el_approve, "REJECTED": el_reject, "ANALYSIS": el_analysis}
        decisao = min(losses, key=losses.get)

    return EVDecisionResult(decisao=decisao, el_approve=el_approve, el_reject=el_reject, el_analysis=el_analysis)