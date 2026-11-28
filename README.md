# FlowShield (Sentinel) — Real-Time Anti-Fraud & MLOps Governance Platform

Plataforma *enterprise* de prevenção a fraudes financeiras em tempo real, projetada para operar em baixa latência com inferência **XGBoost (`float32`)**, tomada de decisão orientada a impacto financeiro (**Expected Value Framework**), fila concorrente livre de colisão (**PostgreSQL `SKIP LOCKED`**), explicabilidade local (**TreeSHAP**), governança **RBAC/LGPD** e *backoffice* operacional em **React + TypeScript**.

---

## 1. Arquitetura do Sistema

```text
                        ┌─────────────────────────────────────────┐
                        │     Backoffice Operacional (Port 3000)  │
                        │   React 18 + TypeScript + Tailwind CSS  │
                        └────────────────────┬────────────────────┘
                                             │ HTTP /api/*
                                             ▼
┌───────────────────┐   X-API-Key   ┌─────────────────────────────┐
│ Gateways Clientes │──────────────▶│   Nginx Reverse Proxy       │
└───────────────────┘               └──────────────┬──────────────┘
                                                   │
                                                   ▼
                                    ┌─────────────────────────────┐
                                    │   FastAPI Inference Engine  │
                                    │  • Token Bucket (Redis Lua) │
                                    │  • Whitelist / Blacklist    │
                                    │  • XGBoost PaySim & IEEE    │
                                    │  • Expected Value Matrix    │
                                    └───┬─────────────────────┬───┘
                                        │                     │
                       Cache / Rate     │                     │ Persistência & Fila
                       & Regras EV      ▼                     ▼
                        ┌───────────────────────┐   ┌─────────────────────────────┐
                        │       Redis 7         │   │       PostgreSQL 16         │
                        │ • Token Bucket SHA    │   │ • Transações & Scores       │
                        │ • Cost Rules (<1s)    │   │ • Fila (SKIP LOCKED)        │
                        │ • Restriction Lists   │   │ • RBAC (ADMIN/ANALISTA/AUD) │
                        └───────────────────────┘   │ • Logs Imutáveis (LGPD)     │
                                                    └──────────────┬──────────────┘
                                                                   │
                                                    ┌──────────────▼──────────────┐
                                                    │       Celery Worker         │
                                                    │ • TreeSHAP Top-10 Features  │
                                                    │ • SLA < 500 ms              │
                                                    └─────────────────────────────┘
```

---

## 2. Principais Capacidades

* **Motor Dual-Domain (`float32`):** Suporte nativo e simultâneo para transferências/pagamentos móveis (**PaySim**) e transações de cartão/e-commerce (**IEEE-CIS**), com serialização otimizada e `nthread=1` para evitar contenção de CPU.
* **Proteção de Borda & Bypass Determinístico:** Autenticação de integradores via `X-API-Key` (hash SHA-256), *rate limiting* distribuído via **Token Bucket** atômico (`EVALSHA` no Redis) e avaliação instantânea de **Whitelist** e **Blacklist** antes da inferência ML.
* **Expected Value (EV) Framework:** Converte a probabilidade calibrada de fraude ($p$) em perda financeira esperada para cada ação possível, eliminando *thresholds* estáticos desconectados do valor transacionado.
* **Fila Concorrente & Explicabilidade Local (TreeSHAP):** Transações na zona cinzenta (`ANALYSIS`) são enfileiradas no PostgreSQL e alocadas sem bloqueio mútuo entre analistas via `SELECT FOR UPDATE SKIP LOCKED`, acompanhadas das 10 *features* mais influentes calculadas via **TreeSHAP** ($56\text{ ms}$ – $134\text{ ms}$).
* **MLOps Sem Downtime & Monitoramento de Drift:** Troca atômica (*Hot-Swap*) e reversão (*Rollback*) de artefatos `.pkl` diretamente em memória RAM sem reiniciar *containers*, aliada ao cálculo contínuo de **Population Stability Index (PSI)**.
* **Governança RBAC & Conformidade LGPD:** Controle de acesso baseado em papéis (`ADMIN`, `ANALISTA`, `AUDITOR`) com JWT, mascaramento de dados sensíveis e trilha de auditoria imutável protegida por *trigger* no banco de dados, com exportação regulatória em CSV.

---

## 3. Formulação Matemática — Expected Value Framework

Dado o valor da transação $V$, a probabilidade estimada de fraude $p = P(\text{Fraude} \mid \mathbf{x})$, o multiplicador de perda por Falso Negativo $\alpha_{\text{FN}}$, o custo operacional/fricção de Falso Positivo $C_{\text{FP}}$ e o custo unitário de revisão humana $C_{\text{rev}}$, o motor calcula a perda esperada ($EL$) de cada decisão:

$$EL_{\text{approve}} = p \cdot (V \cdot \alpha_{\text{FN}})$$

$$EL_{\text{reject}} = (1 - p) \cdot C_{\text{FP}}$$

$$EL_{\text{analysis}} = C_{\text{rev}} + p \cdot (1 - \eta) \cdot (V \cdot \alpha_{\text{FN}})$$

Onde $\eta$ representa a eficiência esperada da revisão humana. A política ótima seleciona a ação de menor perda esperada:

$$d^* = \arg\min_{d \in \{\text{APPROVED},\, \text{REJECTED},\, \text{ANALYSIS}\}} EL_d$$

Os parâmetros financeiros são versionados no PostgreSQL e invalidados no Redis em menos de $1\text{ s}$ sempre que calibrados pelo backoffice.

---

## 4. Benchmarks de Desempenho & Qualidade

### Bateria Final de Carga (Locust 2.32.4 — Headless)
Executada com **50 usuários virtuais simultâneos** (*ramp-up* de 10 usuários/s durante 30 segundos) contra `POST /v1/transactions/eval` em ambiente Docker restrito (**2 vCPUs / 1,82 GB RAM**):

| Fluxo / Endpoint | Requisições | Falhas | Vazão (RPS) | Mediana (P50) | P90 | P95 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `POST /v1/transactions/eval [PaySim]` | 4.435 | 0 (0,00%) | 156,76 req/s | 130 ms | 320 ms | 440 ms |
| `POST /v1/transactions/eval [IEEE-CIS]` | 1.849 | 0 (0,00%) | 65,36 req/s | 130 ms | 320 ms | 420 ms |
| **Agregado Total** | **6.284** | **0 (0,00%)** | **222,12 req/s** | **130 ms** | **320 ms** | **430 ms** |

### Cobertura de Testes Automatizados E2E (`tests/test_e2e.py`)
Suíte completa executada em **4,965s** (`8/8 OK`):
1. `test_01_health_and_frontend_proxy`: Saúde do PostgreSQL, Redis, modelos PaySim/IEEE-CIS e proxy reverso Nginx (`/api/health`).
2. `test_02_edge_security_api_key`: Bloqueio `HTTP 401` para requisições sem `X-API-Key` ou com chave inválida.
3. `test_03_blacklist_and_expected_value_inference`: Rejeição determinística via `BLACKLIST` e inferência ML + cálculo de matriz `expected_loss`.
4. `test_04_rbac_protection_without_jwt`: Proteção de endpoints internos contra acesso anônimo (`HTTP 401`).
5. `test_05_skip_locked_claim_treeshap_and_resolve`: Captura atômica de caso pendente (`SKIP LOCKED`), cálculo TreeSHAP $< 500\text{ ms}$ e registro de parecer.
6. `test_06_mlops_hotswap_rollback_and_drift`: Troca atômica de modelo em RAM, *rollback* para versão anterior e cálculo de PSI.
7. `test_07_audit_logs_and_lgpd_csv_export`: Consulta à trilha imutável de auditoria e exportação CSV regulatória.
8. `test_08_users_crud_and_rbac_403_enforcement`: Provisionamento de operadores, proteção contra autodesativação e bloqueio `HTTP 403 Forbidden` para perfis `ANALISTA` em rotas administrativas.

---

## 5. Estrutura do Projeto

```text
Sentinel/
├── app/
│   ├── api/v1/
│   │   ├── auth.py            # Autenticação JWT e emissão de tokens
│   │   ├── transactions.py    # Inferência real-time, Token Bucket, Listas e EV
│   │   ├── reviews.py         # Fila SKIP LOCKED, TreeSHAP e resolução de casos
│   │   ├── governance.py      # Matriz EV, Whitelist/Blacklist e Gateways API Key
│   │   ├── mlops_audit.py     # Hot-Swap/Rollback, Drift PSI, Dashboard e LGPD CSV
│   │   └── users.py           # Gestão de operadores e perfis RBAC
│   ├── core/                  # Segurança JWT, hashing SHA-256/bcrypt e auditoria
│   ├── db/                    # Modelos SQLAlchemy Async e sessões PostgreSQL
│   ├── ml/                    # Carregamento float32 e explicabilidade TreeSHAP
│   └── worker.py              # Tarefas assíncronas Celery
├── artifacts/                 # Artefatos XGBoost serializados (.pkl)
├── frontend/
│   ├── src/
│   │   ├── lib/api.ts         # Cliente HTTP com interceptor global 401
│   │   ├── screens/           # 10 telas operacionais do Command Center
│   │   └── App.tsx            # Layout e navegação dinâmica por escopo RBAC
│   ├── nginx.conf             # Proxy reverso SPA + /api/
│   └── Dockerfile             # Multi-stage build (Node 20 -> Nginx Alpine)
├── tests/
│   └── test_e2e.py            # Suíte automatizada de integração ponta a ponta
├── load_test.py               # Benchmark de carga distribuída (Locust)
├── docker-compose.yml         # Orquestração completa (db, redis, api, worker, frontend)
└── Dockerfile                 # Imagem da API FastAPI e Worker Celery
```

---

## 6. Como Executar

### Pré-requisitos
* Docker e Docker Compose instalados.

### Inicialização da Stack Completa
```bash
docker compose up -d --build
```

* **Backoffice Operacional (React):** `http://localhost:3000`
* **Documentação Interativa OpenAPI (Swagger):** `http://localhost:8000/docs`
* **Healthcheck da API:** `http://localhost:8000/health`

### Credenciais Padrão do Ambiente
* **Administrador (`ADMIN`):** `admin@flowshield.io` / `FlowShield@2026`

### Executar Testes Automatizados E2E
```bash
docker compose cp tests/test_e2e.py api:/app/test_e2e.py
docker compose exec api python -m unittest -v /app/test_e2e.py
```

### Executar Benchmark de Carga (Locust)
```bash
docker compose exec -e FLOWSHIELD_API_KEY="fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g" \
  api locust -f load_test.py --headless -u 50 -r 10 -t 30s --host http://localhost:8000 --only-summary
```