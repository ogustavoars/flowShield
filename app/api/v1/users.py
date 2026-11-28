import uuid
from fastapi import APIRouter, Depends, HTTPException, Request
from passlib.context import CryptContext
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import record_audit_log, require_permission
from app.db.models import PerfilRBAC, Usuario
from app.db.session import get_db

router = APIRouter(prefix="/v1/users", tags=["Gestão de Usuários & RBAC"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class CreateUserRequest(BaseModel):
    nome: str = Field(..., min_length=3, max_length=120)
    email: str = Field(..., min_length=5, max_length=150)
    senha: str = Field(..., min_length=8, max_length=128)
    perfil_nome: str = Field(..., min_length=2, max_length=50)


class ToggleUserRequest(BaseModel):
    ativo: bool


@router.get("/roles")
async def list_roles(_user: Usuario = Depends(require_permission("*")), db: AsyncSession = Depends(get_db)):
    roles = (await db.scalars(select(PerfilRBAC).order_by(PerfilRBAC.nome.asc()))).all()
    return [{"id": str(r.id), "nome": r.nome, "descricao": r.descricao, "permissoes": r.permissoes} for r in roles]


@router.get("")
async def list_users(_user: Usuario = Depends(require_permission("*")), db: AsyncSession = Depends(get_db)):
    rows = (await db.scalars(select(Usuario).options(selectinload(Usuario.perfil)).order_by(Usuario.criado_em.desc()))).all()
    return [
        {"id": str(u.id), "nome": u.nome, "email": u.email, "perfil": u.perfil.nome, "ativo": u.ativo, "ultimo_login_em": u.ultimo_login_em}
        for u in rows
    ]


@router.post("")
async def create_user(body: CreateUserRequest, request: Request, current_user: Usuario = Depends(require_permission("*")), db: AsyncSession = Depends(get_db)):
    email_norm = body.email.lower().strip()
    if await db.scalar(select(Usuario).where(Usuario.email == email_norm)):
        raise HTTPException(status_code=409, detail="E-mail já cadastrado.")
    role = await db.scalar(select(PerfilRBAC).where(PerfilRBAC.nome == body.perfil_nome.upper().strip()))
    if not role:
        raise HTTPException(status_code=404, detail="Perfil RBAC não encontrado.")
    user = Usuario(nome=body.nome.strip(), email=email_norm, senha_hash=pwd_context.hash(body.senha), perfil=role, ativo=True)
    db.add(user)
    await db.flush()
    await record_audit_log(db, usuario_id=current_user.id, acao="USER_CREATED", entidade_afetada="USUARIO", entidade_id=str(user.id), dados_novos={"email": user.email, "perfil": role.nome}, request=request)
    await db.commit()
    return {"id": str(user.id), "nome": user.nome, "email": user.email, "perfil": role.nome, "ativo": True}


@router.patch("/{user_id}")
async def toggle_user_status(user_id: uuid.UUID, body: ToggleUserRequest, request: Request, current_user: Usuario = Depends(require_permission("*")), db: AsyncSession = Depends(get_db)):
    if user_id == current_user.id and not body.ativo:
        raise HTTPException(status_code=400, detail="Não é permitido desativar a própria conta ativa.")
    target = await db.scalar(select(Usuario).options(selectinload(Usuario.perfil)).where(Usuario.id == user_id))
    if not target:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    prev = target.ativo
    target.ativo = body.ativo
    await record_audit_log(db, usuario_id=current_user.id, acao="USER_STATUS_UPDATED", entidade_afetada="USUARIO", entidade_id=str(target.id), dados_anteriores={"ativo": prev}, dados_novos={"ativo": target.ativo}, request=request)
    await db.commit()
    return {"id": str(target.id), "ativo": target.ativo}
