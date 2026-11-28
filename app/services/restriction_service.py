import json
import time
from datetime import datetime, timezone
import redis.asyncio as aioredis
from sqlalchemy import or_, select

from app.db.models import ListaRestricao
from app.db.session import AsyncSessionLocal

RESTRICTIONS_CACHE_KEY = "flowshield:restrictions:active"
_local_restrictions: tuple[float, dict[str, str]] | None = None


async def check_restriction_lists(entities: dict[str, str | None], redis: aioredis.Redis) -> str | None:
    global _local_restrictions
    valid_entities = {k: v.strip() for k, v in entities.items() if v and v.strip()}
    if not valid_entities:
        return None

    now_mono = time.monotonic()
    if _local_restrictions and _local_restrictions[0] > now_mono:
        rules_map = _local_restrictions[1]
    else:
        cached = await redis.get(RESTRICTIONS_CACHE_KEY)
        if cached:
            rules_map = json.loads(cached)
        else:
            now_utc = datetime.now(timezone.utc)
            async with AsyncSessionLocal() as db:
                stmt = select(ListaRestricao).where(
                    ListaRestricao.ativo.is_(True),
                    or_(ListaRestricao.expira_em.is_(None), ListaRestricao.expira_em > now_utc),
                )
                rows = (await db.scalars(stmt)).all()
            rules_map = {}
            for r in rows:
                ck = f"{r.tipo_entidade}:{r.valor}"
                if rules_map.get(ck) != "BLACKLIST":
                    rules_map[ck] = r.tipo_lista
            await redis.setex(RESTRICTIONS_CACHE_KEY, 10, json.dumps(rules_map))
        _local_restrictions = (now_mono + 0.5, rules_map)

    matched_whitelist = False
    for tipo_entidade, valor in valid_entities.items():
        match = rules_map.get(f"{tipo_entidade}:{valor}")
        if match == "BLACKLIST":
            return "BLACKLIST"
        if match == "WHITELIST":
            matched_whitelist = True
    return "WHITELIST" if matched_whitelist else None