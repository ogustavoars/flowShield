from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.models import LogAuditoria, Usuario
from app.db.session import get_db

bearer_scheme = HTTPBearer(auto_error=False)
ALGORITHM = "HS256"


def create_access_token(user: Usuario) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "nome": user.nome,
        "role": user.perfil.nome,
        "permissions": user.perfil.permissoes,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Usuario:
    if not creds or not creds.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token Bearer JWT obrigatório.",
        )
    try:
        payload = jwt.decode(creds.credentials, settings.SECRET_KEY, algorithms=[ALGORITHM])
        user_id = uuid.UUID(payload["sub"])
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token JWT inválido ou expirado.",
        )

    user = await db.scalar(
        select(Usuario)
        .options(selectinload(Usuario.perfil))
        .where(Usuario.id == user_id)
    )
    if not user or not user.ativo:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário inativo ou inexistente.",
        )
    return user


def require_permission(permission: str):
    async def _checker(current_user: Usuario = Depends(get_current_user)) -> Usuario:
        perms = current_user.perfil.permissoes or []
        if "*" in perms or permission in perms:
            return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Permissão insuficiente ({permission}) para o perfil {current_user.perfil.nome}.",
        )
    return _checker


async def record_audit_log(
    db: AsyncSession,
    *,
    usuario_id: uuid.UUID | None,
    acao: str,
    entidade_afetada: str,
    entidade_id: str,
    dados_anteriores: dict[str, Any] | None = None,
    dados_novos: dict[str, Any] | None = None,
    request: Request | None = None,
) -> None:
    ip_origem = request.client.host if (request and request.client) else None
    db.add(
        LogAuditoria(
            usuario_id=usuario_id,
            acao=acao,
            entidade_afetada=entidade_afetada,
            entidade_id=entidade_id,
            dados_anteriores=dados_anteriores,
            dados_novos=dados_novos,
            ip_origem=ip_origem,
        )
    )