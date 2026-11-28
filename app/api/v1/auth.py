from datetime import datetime, timezone
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import create_access_token, get_current_user, record_audit_log
from app.core.security import verify_password
from app.db.models import Usuario
from app.db.session import get_db

router = APIRouter(prefix="/v1/auth", tags=["Autenticação & RBAC"])


class LoginRequest(BaseModel):
    email: str
    senha: str


@router.post("/login")
async def login(body: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(
        select(Usuario)
        .options(selectinload(Usuario.perfil))
        .where(Usuario.email == body.email.lower().strip())
    )
    if not user or not verify_password(body.senha, user.senha_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciais inválidas.",
        )
    if not user.ativo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuário desativado.",
        )

    user.ultimo_login_em = datetime.now(timezone.utc)
    token = create_access_token(user)

    await record_audit_log(
        db,
        usuario_id=user.id,
        acao="USER_LOGIN",
        entidade_afetada="USUARIO",
        entidade_id=str(user.id),
        dados_novos={"email": user.email, "perfil": user.perfil.nome},
        request=request,
    )
    await db.commit()

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "nome": user.nome,
            "email": user.email,
            "perfil": user.perfil.nome,
            "permissoes": user.perfil.permissoes,
        },
    }


@router.get("/me")
async def me(current_user: Usuario = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "nome": current_user.nome,
        "email": current_user.email,
        "perfil": current_user.perfil.nome,
        "permissoes": current_user.perfil.permissoes,
    }