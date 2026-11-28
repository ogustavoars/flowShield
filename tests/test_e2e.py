import json
import os
import unittest
import urllib.error
import urllib.request
import uuid

API_URL = os.getenv("API_URL", "http://localhost:8000")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://frontend:80")
API_KEY = os.getenv("FLOWSHIELD_API_KEY", "fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g")


def http_json(url: str, method: str = "GET", body: dict | None = None, headers: dict | None = None):
    req_headers = dict(headers or {})
    data = None
    if body is not None:
        req_headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            raw = resp.read().decode("utf-8")
            ct = resp.headers.get("Content-Type", "")
            return resp.status, (json.loads(raw) if "application/json" in ct else raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


class TestFlowShieldE2E(unittest.TestCase):
    jwt_token: str = ""

    @classmethod
    def setUpClass(cls):
        code, data = http_json(
            f"{API_URL}/v1/auth/login",
            method="POST",
            body={"email": "admin@flowshield.io", "senha": "FlowShield@2026"},
        )
        assert code == 200, f"Falha no login admin: {code} - {data}"
        cls.jwt_token = data["access_token"]

    @property
    def auth_headers(self) -> dict:
        return {"Authorization": f"Bearer {self.jwt_token}"}

    def test_01_health_and_frontend_proxy(self):
        code, data = http_json(f"{API_URL}/health")
        self.assertEqual(code, 200)
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["components"]["ml_models"]["paysim"], "loaded")
        self.assertEqual(data["components"]["ml_models"]["ieee_cis"], "loaded")

        fe_code, _ = http_json(f"{FRONTEND_URL}/")
        self.assertEqual(fe_code, 200)
        proxy_code, proxy_data = http_json(f"{FRONTEND_URL}/api/health")
        self.assertEqual(proxy_code, 200)
        self.assertEqual(proxy_data["status"], "healthy")

    def test_02_edge_security_api_key(self):
        code_missing, _ = http_json(f"{API_URL}/v1/transactions/eval", method="POST", body={})
        self.assertEqual(code_missing, 401)

        code_invalid, _ = http_json(
            f"{API_URL}/v1/transactions/eval",
            method="POST",
            body={},
            headers={"X-API-Key": "fs_live_chave_invalida"},
        )
        self.assertEqual(code_invalid, 401)

    def test_03_blacklist_and_expected_value_inference(self):
        gw_headers = {"X-API-Key": API_KEY}

        code_bl, res_bl = http_json(
            f"{API_URL}/v1/transactions/eval",
            method="POST",
            headers=gw_headers,
            body={
                "external_tx_id": "e2e_bl_01",
                "entidade_origem": "BLACKLIST_TEST_ACCOUNT_001",
                "step": 10,
                "type": "TRANSFER",
                "amount": 500.0,
                "oldbalanceOrg": 1000.0,
                "newbalanceOrig": 500.0,
                "oldbalanceDest": 0.0,
                "newbalanceDest": 500.0,
            },
        )
        self.assertEqual(code_bl, 200)
        self.assertEqual(res_bl["decisao"], "REJECTED")
        self.assertEqual(res_bl["origem_decisao"], "BLACKLIST")

        code_ev, res_ev = http_json(
            f"{API_URL}/v1/transactions/eval",
            method="POST",
            headers=gw_headers,
            body={
                "external_tx_id": "e2e_ev_01",
                "entidade_origem": "C987654321",
                "step": 12,
                "type": "PAYMENT",
                "amount": 120.0,
                "oldbalanceOrg": 2500.0,
                "newbalanceOrig": 2380.0,
                "oldbalanceDest": 300.0,
                "newbalanceDest": 420.0,
            },
        )
        self.assertEqual(code_ev, 200)
        self.assertEqual(res_ev["decisao"], "APPROVED")
        self.assertEqual(res_ev["origem_decisao"], "MODEL_EV")
        self.assertIn("approve", res_ev["expected_loss"])

    def test_04_rbac_protection_without_jwt(self):
        code, _ = http_json(f"{API_URL}/v1/governance/gateways")
        self.assertEqual(code, 401)

    def test_05_skip_locked_claim_treeshap_and_resolve(self):
        code, claim = http_json(
            f"{API_URL}/v1/reviews/claim-next",
            method="POST",
            headers=self.auth_headers,
        )
        self.assertEqual(code, 200)
        if claim.get("item"):
            item = claim["item"]
            shap_data = item["transacao"]["shap_valores"]
            self.assertIsNotNone(shap_data)
            self.assertLess(shap_data["computation_ms"], 500.0)
            self.assertGreater(len(shap_data["top_features"]), 0)

            res_code, resolved = http_json(
                f"{API_URL}/v1/reviews/{item['review_id']}/resolve",
                method="POST",
                headers=self.auth_headers,
                body={
                    "decisao_final": "APPROVED",
                    "fraude_confirmada": False,
                    "justificativa": "Validado automaticamente via suite E2E.",
                },
            )
            self.assertEqual(res_code, 200)
            self.assertEqual(resolved["status"], "CONCLUIDA")

    def test_06_mlops_hotswap_rollback_and_drift(self):
        swap_code, swap_res = http_json(
            f"{API_URL}/v1/mlops/models/hotswap",
            method="POST",
            headers=self.auth_headers,
            body={
                "dominio": "PAYSIM",
                "artifact_filename": "xgboost_v1.pkl",
                "versao_label": "xgboost_paysim_e2e_v2",
            },
        )
        self.assertEqual(swap_code, 200)
        self.assertEqual(swap_res["status"], "swapped")

        rb_code, rb_res = http_json(
            f"{API_URL}/v1/mlops/models/rollback?dominio=PAYSIM",
            method="POST",
            headers=self.auth_headers,
        )
        self.assertEqual(rb_code, 200)
        self.assertEqual(rb_res["event"]["to_version"], "xgboost_paysim_v1")

        drift_code, drift_res = http_json(
            f"{API_URL}/v1/observability/drift",
            headers=self.auth_headers,
        )
        self.assertEqual(drift_code, 200)
        self.assertIn("psi_score", drift_res)

    def test_07_audit_logs_and_lgpd_csv_export(self):
        logs_code, logs_res = http_json(
            f"{API_URL}/v1/audit/logs?limit=5",
            headers=self.auth_headers,
        )
        self.assertEqual(logs_code, 200)
        self.assertGreater(logs_res["total"], 0)

        csv_code, csv_text = http_json(
            f"{API_URL}/v1/audit/export",
            headers=self.auth_headers,
        )
        self.assertEqual(csv_code, 200)
        self.assertIn("id,usuario_id,acao,entidade_afetada", csv_text)

    def test_08_users_crud_and_rbac_403_enforcement(self):
        # 1. Validar perfis RBAC semeados
        roles_code, roles = http_json(f"{API_URL}/v1/users/roles", headers=self.auth_headers)
        self.assertEqual(roles_code, 200)
        role_names = {r["nome"] for r in roles}
        self.assertTrue({"ADMIN", "ANALISTA", "AUDITOR"}.issubset(role_names))

        # 2. Criar operador com perfil ANALISTA
        analyst_email = f"analista.e2e.{uuid.uuid4().hex[:8]}@flowshield.io"
        analyst_pass = "Analista@2026!"
        create_code, created = http_json(
            f"{API_URL}/v1/users",
            method="POST",
            headers=self.auth_headers,
            body={
                "nome": "Analista Fraude E2E",
                "email": analyst_email,
                "senha": analyst_pass,
                "perfil_nome": "ANALISTA",
            },
        )
        self.assertEqual(create_code, 200)
        self.assertEqual(created["perfil"], "ANALISTA")
        self.assertTrue(created["ativo"])
        analyst_id = created["id"]

        # 3. Confirmar presença na listagem de usuários e proteger conta admin
        list_code, users_list = http_json(f"{API_URL}/v1/users", headers=self.auth_headers)
        self.assertEqual(list_code, 200)
        self.assertTrue(any(u["id"] == analyst_id for u in users_list))
        admin_entry = next(u for u in users_list if u["email"] == "admin@flowshield.io")
        self_disable_code, _ = http_json(
            f"{API_URL}/v1/users/{admin_entry['id']}",
            method="PATCH",
            headers=self.auth_headers,
            body={"ativo": False},
        )
        self.assertEqual(self_disable_code, 400)

        # 4. Autenticar como ANALISTA
        login_code, login_data = http_json(
            f"{API_URL}/v1/auth/login",
            method="POST",
            body={"email": analyst_email, "senha": analyst_pass},
        )
        self.assertEqual(login_code, 200)
        analyst_headers = {"Authorization": f"Bearer {login_data['access_token']}"}

        # 5. Validar rotas permitidas ao ANALISTA (HTTP 200)
        dash_code, _ = http_json(f"{API_URL}/v1/observability/dashboard?hours=0", headers=analyst_headers)
        self.assertEqual(dash_code, 200)

        # 6. Validar bloqueio HTTP 403 Forbidden nas rotas restritas
        restricted_calls = [
            ("GET", "/v1/users", None),
            ("GET", "/v1/users/roles", None),
            ("POST", "/v1/users", {"nome": "X", "email": "x@flowshield.io", "senha": "Password@123", "perfil_nome": "ADMIN"}),
            ("GET", "/v1/governance/gateways", None),
            ("POST", "/v1/governance/cost-rules", {"dominio": "PAYSIM", "custo_fn_ratio": 1.0, "custo_fp_fixo": 15.0, "custo_revisao_manual": 4.5}),
            ("POST", "/v1/governance/restrictions", {"tipo_lista": "BLACKLIST", "tipo_entidade": "CONTA_ORIGEM", "valor": "C000", "motivo": "Teste RBAC"}),
            ("POST", "/v1/mlops/models/hotswap", {"dominio": "PAYSIM", "artifact_filename": "xgboost_v1.pkl", "versao_label": "v_blocked"}),
            ("POST", "/v1/mlops/models/rollback?dominio=PAYSIM", None),
        ]
        for method, path, payload in restricted_calls:
            status_code, _ = http_json(f"{API_URL}{path}", method=method, body=payload, headers=analyst_headers)
            self.assertEqual(status_code, 403, f"Esperado 403 em {method} {path}, recebido {status_code}")

        # 7. Desativar conta ANALISTA e confirmar bloqueio de novo login
        patch_code, patched = http_json(
            f"{API_URL}/v1/users/{analyst_id}",
            method="PATCH",
            headers=self.auth_headers,
            body={"ativo": False},
        )
        self.assertEqual(patch_code, 200)
        self.assertFalse(patched["ativo"])

        blocked_login_code, _ = http_json(
            f"{API_URL}/v1/auth/login",
            method="POST",
            body={"email": analyst_email, "senha": analyst_pass},
        )
        self.assertIn(blocked_login_code, (401, 403))


if __name__ == "__main__":
    unittest.main(verbosity=2)