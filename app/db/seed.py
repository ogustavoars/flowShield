from decimal import Decimal
from sqlalchemy import select

from app.core.security import generate_api_key, hash_password
from app.db.models import (
    GatewayCliente,
    ListaRestricao,
    LogAuditoria,
    PerfilRBAC,
    RegraCusto,
    Usuario,
)
from app.db.session import SyncSessionLocal


def run_seed() -> None:
    with SyncSessionLocal() as db:
        # 1. Perfis RBAC
        perfis_padrao = [
            {
                "nome": "ADMIN",
                "descricao": "Acesso irrestrito a operacoes, modelos, custos, gateways e usuarios",
                "permissoes": ["*"],
            },
            {
                "nome": "ANALISTA_FRAUDE",
                "descricao": "Revisao manual de transacoes suspeitas e gestao de listas de restricao",
                "permissoes": ["dashboard:read", "reviews:read", "reviews:resolve", "restrictions:write"],
            },
            {
                "nome": "OPERADOR_RISCO",
                "descricao": "Calibracao da matriz Expected Value e observabilidade de modelos",
                "permissoes": ["dashboard:read", "cost_rules:write", "models:read", "alerts:read"],
            },
            {
                "nome": "AUDITOR",
                "descricao": "Leitura de trilhas de auditoria e exportacao em conformidade LGPD",
                "permissoes": ["dashboard:read", "audit:read", "audit:export"],
            },
        ]

        perfis_map: dict[str, PerfilRBAC] = {}
        for p in perfis_padrao:
            existing = db.scalar(select(PerfilRBAC).where(PerfilRBAC.nome == p["nome"]))
            if not existing:
                existing = PerfilRBAC(**p)
                db.add(existing)
                db.flush()
            perfis_map[p["nome"]] = existing

        # 2. Usuario Admin Inicial
        admin_email = "admin@flowshield.io"
        admin_user = db.scalar(select(Usuario).where(Usuario.email == admin_email))
        if not admin_user:
            admin_user = Usuario(
                perfil_id=perfis_map["ADMIN"].id,
                nome="Gustavo Santana (Admin)",
                email=admin_email,
                senha_hash=hash_password("FlowShield@2026"),
                ativo=True,
            )
            db.add(admin_user)
            db.flush()

        # 3. Gateway Cliente Padrao
        gw_nome = "Gateway Principal Core Banking"
        gateway = db.scalar(select(GatewayCliente).where(GatewayCliente.nome == gw_nome))
        if not gateway:
            raw_key, prefix, key_hash = generate_api_key()
            gateway = GatewayCliente(
                nome=gw_nome,
                api_key_prefix=prefix,
                api_key_hash=key_hash,
                rate_limit_rps=600,
                burst_capacity=1200,
                ativo=True,
            )
            db.add(gateway)
            db.flush()
            print(f"[SEED] Gateway criado. GUARDE ESTA API KEY (exibida uma unica vez): {raw_key}")

        # 4. Regras de Custo Padrao (Expected Value Framework)
        for dominio, fn_mult, fp_fixo, rev_custo in [
            ("PAYSIM", Decimal("1.0000"), Decimal("12.00"), Decimal("4.50")),
            ("IEEE_CIS", Decimal("1.0000"), Decimal("18.00"), Decimal("5.00")),
        ]:
            regra = db.scalar(
                select(RegraCusto).where(RegraCusto.dominio == dominio, RegraCusto.ativa.is_(True))
            )
            if not regra:
                db.add(
                    RegraCusto(
                        dominio=dominio,
                        versao=1,
                        custo_fn_multiplicador=fn_mult,
                        custo_fp_fixo=fp_fixo,
                        custo_revisao_manual=rev_custo,
                        threshold_aprovacao=Decimal("0.20000"),
                        threshold_rejeicao=Decimal("0.80000"),
                        ativa=True,
                        criado_por=admin_user.id,
                    )
                )

        # 5. Exemplo de Whitelist/Blacklist Inicial
        restricao_teste = db.scalar(
            select(ListaRestricao).where(ListaRestricao.valor == "BLACKLIST_TEST_ACCOUNT_001")
        )
        if not restricao_teste:
            db.add(
                ListaRestricao(
                    tipo_lista="BLACKLIST",
                    tipo_entidade="CONTA_ORIGEM",
                    valor="BLACKLIST_TEST_ACCOUNT_001",
                    motivo="Conta sintetica para teste automatizado de bloqueio pre-modelo",
                    ativo=True,
                    criado_por=admin_user.id,
                )
            )

        # 6. Registro Inicial na Trilha de Auditoria Imutavel
        has_audit = db.scalar(select(LogAuditoria.id).limit(1))
        if not has_audit:
            db.add(
                LogAuditoria(
                    usuario_id=admin_user.id,
                    acao="SYSTEM_BOOTSTRAP_SEED",
                    entidade_afetada="SISTEMA",
                    entidade_id="v2.1.0",
                    dados_novos={"status": "initialized"},
                )
            )

        db.commit()
        print("[SEED] Banco de dados FlowShield populado com sucesso.")


if __name__ == "__main__":
    run_seed()