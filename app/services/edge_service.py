import json
import time
from typing import Any

import redis.asyncio as aioredis
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select

from app.core.security import hash_api_key
from app.db.models import GatewayCliente
from app.db.session import AsyncSessionLocal

TOKEN_BUCKET_LUA = """
local key = KEYS[1]
local rate = tonumber(ARGV[1])
local capacity = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local bucket = redis.call('HMGET', key, 'tokens', 'last_refill')
local tokens = tonumber(bucket[1])
local last_refill = tonumber(bucket[2])
if tokens == nil then
    tokens = capacity
    last_refill = now
else
    local delta = math.max(0, now - last_refill)
    tokens = math.min(capacity, tokens + (delta * rate))
    last_refill = now
end
if tokens >= 1 then
    tokens = tokens - 1
    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', last_refill)
    redis.call('EXPIRE', key, 60)
    return {1, math.floor(tokens)}
else
    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', last_refill)
    redis.call('EXPIRE', key, 60)
    return {0, 0}
end
"""

_gw_local_cache: dict[str, tuple[float, dict[str, Any]]] = {}
_lua_script = None


def get_redis() -> aioredis.Redis:
    from app.main import redis_client
    if redis_client is None:
        raise HTTPException(status_code=503, detail="Cache Redis indisponível.")
    return redis_client


async def verify_gateway_and_rate_limit(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    redis: aioredis.Redis = Depends(get_redis),
) -> dict[str, Any]:
    global _lua_script
    if not x_api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Header X-API-Key obrigatório.")

    raw_key = x_api_key.strip()
    now = time.monotonic()
    local_entry = _gw_local_cache.get(raw_key)

    if local_entry and local_entry[0] > now:
        gw_data = local_entry[1]
    else:
        key_hash = hash_api_key(raw_key)
        cache_key = f"flowshield:gw:{key_hash}"
        cached = await redis.get(cache_key)
        if cached:
            gw_data = json.loads(cached)
        else:
            async with AsyncSessionLocal() as db:
                gw = await db.scalar(select(GatewayCliente).where(GatewayCliente.api_key_hash == key_hash))
            if not gw:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="X-API-Key inválida.")
            gw_data = {
                "id": str(gw.id),
                "nome": gw.nome,
                "rate_limit_rps": gw.rate_limit_rps,
                "burst_capacity": gw.burst_capacity,
                "ativo": gw.ativo,
            }
            await redis.setex(cache_key, 30, json.dumps(gw_data))
        _gw_local_cache[raw_key] = (now + 1.0, gw_data)

    if not gw_data.get("ativo", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Gateway cliente inativo.")

    if _lua_script is None:
        _lua_script = redis.register_script(TOKEN_BUCKET_LUA)

    allowed, _ = await _lua_script(
        keys=[f"flowshield:ratelimit:{gw_data['id']}"],
        args=[gw_data["rate_limit_rps"], gw_data["burst_capacity"], time.time()],
    )
    if int(allowed) == 0:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Rate limit excedido.", headers={"Retry-After": "1"})

    return gw_data