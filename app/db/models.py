import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class PerfilRBAC(Base):
    __tablename__ = "perfis_rbac"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    descricao: Mapped[Optional[str]] = mapped_column(String(255))
    permissoes: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    usuarios: Mapped[list["Usuario"]] = relationship(back_populates="perfil")


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    perfil_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("perfis_rbac.id"), nullable=False)
    nome: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    senha_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ultimo_login_em: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    perfil: Mapped["PerfilRBAC"] = relationship(back_populates="usuarios")


class GatewayCliente(Base):
    __tablename__ = "gateways_clientes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    api_key_prefix: Mapped[str] = mapped_column(String(12), nullable=False)
    api_key_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    rate_limit_rps: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    burst_capacity: Mapped[int] = mapped_column(Integer, default=1000, nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class RegraCusto(Base):
    __tablename__ = "regras_custo"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dominio: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    versao: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    custo_fn_multiplicador: Mapped[Decimal] = mapped_column(Numeric(10, 4), default=Decimal("1.0000"), nullable=False)
    custo_fp_fixo: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("15.00"), nullable=False)
    custo_revisao_manual: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("4.50"), nullable=False)
    threshold_aprovacao: Mapped[Decimal] = mapped_column(Numeric(6, 5), default=Decimal("0.25000"), nullable=False)
    threshold_rejeicao: Mapped[Decimal] = mapped_column(Numeric(6, 5), default=Decimal("0.80000"), nullable=False)
    ativa: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    criado_por: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class ListaRestricao(Base):
    __tablename__ = "listas_restricao"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tipo_lista: Mapped[str] = mapped_column(String(15), nullable=False)
    tipo_entidade: Mapped[str] = mapped_column(String(30), nullable=False)
    valor: Mapped[str] = mapped_column(String(255), nullable=False)
    motivo: Mapped[str] = mapped_column(String(255), nullable=False)
    expira_em: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    criado_por: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        Index("ix_listas_restricao_lookup", "tipo_entidade", "valor", "ativo"),
    )


class Transacao(Base):
    __tablename__ = "transacoes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    external_tx_id: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    gateway_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("gateways_clientes.id"), nullable=False)
    dominio: Mapped[str] = mapped_column(String(30), nullable=False)
    modelo_versao: Mapped[str] = mapped_column(String(60), nullable=False)
    valor: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    entidade_origem_mascarada: Mapped[Optional[str]] = mapped_column(String(64))
    entidade_origem_hash: Mapped[Optional[str]] = mapped_column(String(64), index=True)
    fraud_score: Mapped[Decimal] = mapped_column(Numeric(7, 6), nullable=False)
    expected_loss_approve: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 4))
    expected_loss_reject: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 4))
    expected_loss_analysis: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 4))
    decisao: Mapped[str] = mapped_column(String(20), nullable=False)
    origem_decisao: Mapped[str] = mapped_column(String(30), nullable=False)
    latencia_ms: Mapped[Decimal] = mapped_column(Numeric(8, 3), nullable=False)
    payload_resumo: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    shap_valores: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    revisao: Mapped[Optional["RevisaoManual"]] = relationship(back_populates="transacao", uselist=False)

    __table_args__ = (
        Index("ix_transacoes_criado_em", "criado_em"),
        Index("ix_transacoes_decisao_criado_em", "decisao", "criado_em"),
        Index("ix_transacoes_dominio_criado_em", "dominio", "criado_em"),
    )


class RevisaoManual(Base):
    __tablename__ = "revisoes_manuais"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    transacao_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("transacoes.id"), unique=True, nullable=False
    )
    analista_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    status: Mapped[str] = mapped_column(String(20), default="PENDENTE", nullable=False)
    decisao_final: Mapped[Optional[str]] = mapped_column(String(20))
    fraude_confirmada: Mapped[Optional[bool]] = mapped_column(Boolean)
    justificativa: Mapped[Optional[str]] = mapped_column(Text)
    atribuido_em: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    resolvido_em: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    transacao: Mapped["Transacao"] = relationship(back_populates="revisao")


class LogAuditoria(Base):
    __tablename__ = "logs_auditoria"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    usuario_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    acao: Mapped[str] = mapped_column(String(80), nullable=False)
    entidade_afetada: Mapped[str] = mapped_column(String(50), nullable=False)
    entidade_id: Mapped[str] = mapped_column(String(64), nullable=False)
    dados_anteriores: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    dados_novos: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    ip_origem: Mapped[Optional[str]] = mapped_column(String(45))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        Index("ix_logs_auditoria_criado_em", "criado_em"),
        Index("ix_logs_auditoria_entidade", "entidade_afetada", "entidade_id"),
    )