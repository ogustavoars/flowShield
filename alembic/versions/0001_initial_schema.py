"""initial_schema_8_entidades_e_auditoria_imutavel

Revision ID: 0001_initial
Revises:
Create Date: 2026-11-23
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "perfis_rbac",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nome", sa.String(50), nullable=False, unique=True),
        sa.Column("descricao", sa.String(255)),
        sa.Column("permissoes", postgresql.JSONB(), nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "usuarios",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("perfil_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("perfis_rbac.id"), nullable=False),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("email", sa.String(180), nullable=False, unique=True),
        sa.Column("senha_hash", sa.String(255), nullable=False),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("ultimo_login_em", sa.DateTime(timezone=True)),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_usuarios_email", "usuarios", ["email"], unique=True)

    op.create_table(
        "gateways_clientes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nome", sa.String(100), nullable=False, unique=True),
        sa.Column("api_key_prefix", sa.String(12), nullable=False),
        sa.Column("api_key_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("rate_limit_rps", sa.Integer(), nullable=False, server_default="500"),
        sa.Column("burst_capacity", sa.Integer(), nullable=False, server_default="1000"),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_gateways_clientes_api_key_hash", "gateways_clientes", ["api_key_hash"], unique=True)

    op.create_table(
        "regras_custo",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("dominio", sa.String(30), nullable=False),
        sa.Column("versao", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("custo_fn_multiplicador", sa.Numeric(10, 4), nullable=False, server_default="1.0000"),
        sa.Column("custo_fp_fixo", sa.Numeric(12, 2), nullable=False, server_default="15.00"),
        sa.Column("custo_revisao_manual", sa.Numeric(12, 2), nullable=False, server_default="4.50"),
        sa.Column("threshold_aprovacao", sa.Numeric(6, 5), nullable=False, server_default="0.25000"),
        sa.Column("threshold_rejeicao", sa.Numeric(6, 5), nullable=False, server_default="0.80000"),
        sa.Column("ativa", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("criado_por", postgresql.UUID(as_uuid=True), sa.ForeignKey("usuarios.id")),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_regras_custo_dominio", "regras_custo", ["dominio"])

    op.create_table(
        "listas_restricao",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tipo_lista", sa.String(15), nullable=False),
        sa.Column("tipo_entidade", sa.String(30), nullable=False),
        sa.Column("valor", sa.String(255), nullable=False),
        sa.Column("motivo", sa.String(255), nullable=False),
        sa.Column("expira_em", sa.DateTime(timezone=True)),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("criado_por", postgresql.UUID(as_uuid=True), sa.ForeignKey("usuarios.id")),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_listas_restricao_lookup", "listas_restricao", ["tipo_entidade", "valor", "ativo"])

    op.create_table(
        "transacoes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("external_tx_id", sa.String(100), nullable=False, unique=True),
        sa.Column("gateway_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("gateways_clientes.id"), nullable=False),
        sa.Column("dominio", sa.String(30), nullable=False),
        sa.Column("modelo_versao", sa.String(60), nullable=False),
        sa.Column("valor", sa.Numeric(14, 2), nullable=False),
        sa.Column("entidade_origem_mascarada", sa.String(64)),
        sa.Column("entidade_origem_hash", sa.String(64)),
        sa.Column("fraud_score", sa.Numeric(7, 6), nullable=False),
        sa.Column("expected_loss_approve", sa.Numeric(14, 4)),
        sa.Column("expected_loss_reject", sa.Numeric(14, 4)),
        sa.Column("expected_loss_analysis", sa.Numeric(14, 4)),
        sa.Column("decisao", sa.String(20), nullable=False),
        sa.Column("origem_decisao", sa.String(30), nullable=False),
        sa.Column("latencia_ms", sa.Numeric(8, 3), nullable=False),
        sa.Column("payload_resumo", postgresql.JSONB(), nullable=False),
        sa.Column("shap_valores", postgresql.JSONB()),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_transacoes_entidade_origem_hash", "transacoes", ["entidade_origem_hash"])
    op.create_index("ix_transacoes_criado_em", "transacoes", ["criado_em"])
    op.create_index("ix_transacoes_decisao_criado_em", "transacoes", ["decisao", "criado_em"])
    op.create_index("ix_transacoes_dominio_criado_em", "transacoes", ["dominio", "criado_em"])

    op.create_table(
        "revisoes_manuais",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("transacao_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("transacoes.id"), nullable=False, unique=True),
        sa.Column("analista_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("usuarios.id")),
        sa.Column("status", sa.String(20), nullable=False, server_default="PENDENTE"),
        sa.Column("decisao_final", sa.String(20)),
        sa.Column("fraude_confirmada", sa.Boolean()),
        sa.Column("justificativa", sa.Text()),
        sa.Column("atribuido_em", sa.DateTime(timezone=True)),
        sa.Column("resolvido_em", sa.DateTime(timezone=True)),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "logs_auditoria",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("usuario_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("usuarios.id")),
        sa.Column("acao", sa.String(80), nullable=False),
        sa.Column("entidade_afetada", sa.String(50), nullable=False),
        sa.Column("entidade_id", sa.String(64), nullable=False),
        sa.Column("dados_anteriores", postgresql.JSONB()),
        sa.Column("dados_novos", postgresql.JSONB()),
        sa.Column("ip_origem", sa.String(45)),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_logs_auditoria_criado_em", "logs_auditoria", ["criado_em"])
    op.create_index("ix_logs_auditoria_entidade", "logs_auditoria", ["entidade_afetada", "entidade_id"])

    # Trigger de imutabilidade exigido na trilha de auditoria (append-only)
    op.execute(
        """
        CREATE OR REPLACE FUNCTION fn_prevent_audit_mutation()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION 'Operacao % proibida: logs_auditoria e uma trilha imutavel (append-only).', TG_OP
                USING ERRCODE = '42501';
        END;
        $$ LANGUAGE plpgsql;

        CREATE TRIGGER trg_prevent_audit_mutation
        BEFORE UPDATE OR DELETE ON logs_auditoria
        FOR EACH ROW
        EXECUTE FUNCTION fn_prevent_audit_mutation();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_prevent_audit_mutation ON logs_auditoria;")
    op.execute("DROP FUNCTION IF EXISTS fn_prevent_audit_mutation();")
    op.drop_table("logs_auditoria")
    op.drop_table("revisoes_manuais")
    op.drop_table("transacoes")
    op.drop_table("listas_restricao")
    op.drop_table("regras_custo")
    op.drop_table("gateways_clientes")
    op.drop_table("usuarios")
    op.drop_table("perfis_rbac")