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

## Guia Completo do Zero Absoluto (Sem Experiência Prévia)

Este guia foi escrito para que **qualquer pessoa** consiga baixar, configurar e rodar o **FlowShield (Sentinel)** no próprio computador — mesmo que você nunca tenha usado Docker, banco de dados, Redis ou linha de comando antes.

> **Importante:** Você **não precisa instalar** Python, PostgreSQL, Redis, Node.js ou Nginx no seu computador. Todo o sistema já está empacotado com **Docker**, que cria ambientes isolados e prontos para uso automaticamente.

---

### Glossário Rápido: O que é cada coisa que você vai usar?

Antes de começar, entenda em 1 frase o papel de cada ferramenta:

* **Git / GitHub:** O GitHub guarda o código-fonte na nuvem; o **Git** é o programa que baixa esse código para uma pasta no seu computador.
* **Terminal (Prompt de Comando / PowerShell / Bash):** A tela de texto onde você digita comandos curtos para o computador executar tarefas.
* **Docker & Docker Compose:** Em vez de você instalar e configurar 5 servidores diferentes na mão, o Docker cria 5 "caixinhas isoladas" (*containers*) que já vêm configuradas e conversam entre si:
  1. `flowshield-db` (**PostgreSQL 16**): O banco de dados onde ficam salvas as transações, usuários, regras e logs de auditoria.
  2. `flowshield-redis` (**Redis 7**): Uma memória ultra-rápida usada para controlar o limite de requisições por segundo (*Rate Limit*) e guardar regras financeiras em cache.
  3. `flowshield-api` (**FastAPI + XGBoost**): O cérebro em Python que recebe transações e calcula o risco de fraude em milissegundos.
  4. `flowshield-worker` (**Celery + TreeSHAP**): O motor auxiliar que explica *por que* uma transação foi considerada suspeita.
  5. `flowshield-frontend` (**React + Nginx**): O painel visual (site) que você abre no navegador para operar o sistema.
* **Arquivo `.env`:** Um arquivo de texto simples onde ficam guardadas as senhas e configurações do projeto.

---

### Passo 0: Instalar as 2 Únicas Ferramentas Necessárias no Seu Computador

Você precisa ter apenas **Git** e **Docker Desktop** instalados:

#### 1. Instalar o Git (para baixar o projeto)
* **Windows:** Baixe o instalador em [git-scm.com/download/win](https://git-scm.com/download/win) e clique em *Next* até concluir.
* **macOS:** Abra o app **Terminal** e digite `git --version` (se não estiver instalado, o próprio macOS abrirá uma janela oferecendo a instalação automática).
* **Linux (Ubuntu/Debian):** Rode `sudo apt update && sudo apt install -y git`.

#### 2. Instalar o Docker Desktop (para rodar o sistema)
* **Windows:**
  1. Baixe o **Docker Desktop for Windows** em [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/).
  2. Instale mantendo a opção **Use WSL 2 instead of Hyper-V** marcada e reinicie o computador se solicitado.
  3. **Abra o programa Docker Desktop** pelo Menu Iniciar e aguarde até que o ícone da baleia no canto inferior esquerdo fique verde com a mensagem **`Engine running`**. *(O Docker Desktop precisa estar aberto sempre que você for rodar o projeto).*
* **macOS:** Baixe o **Docker Desktop for Mac** (escolha *Apple Silicon* para chips M1/M2/M3/M4 ou *Intel Chip*), arraste para *Applications* e abra o aplicativo até aparecer **`Engine running`**.
* **Linux (Ubuntu/Debian):** Instale o Docker Engine e o plugin Compose seguindo [docs.docker.com/engine/install/ubuntu](https://docs.docker.com/engine/install/ubuntu/).

#### 3. Confirmar que tudo instalou corretamente
Abra o terminal do seu sistema (**PowerShell** no Windows ou **Terminal** no Mac/Linux) e rode os comandos abaixo:

```bash
git --version
docker --version
docker compose version
```

Se todos retornarem um número de versão (ex.: `git version 2.x`, `Docker version 27.x`), você está pronto para o próximo passo.

---

### Passo 1: Baixar o Código do GitHub para o Seu Computador

1. No terminal, navegue até a pasta onde você costuma guardar seus projetos (por exemplo, `Downloads` ou `Documentos`):
   ```bash
   cd Downloads
   ```
2. Faça uma cópia completa (*clone*) do repositório do GitHub (substitua a URL abaixo pela URL do seu repositório, caso tenha feito um *fork*):
   ```bash
   git clone [https://github.com/gustavosantana/Sentinel.git](https://github.com/gustavosantana/Sentinel.git)
   ```
   *(Alternativa sem Git: na página do GitHub, clique no botão verde **`<> Code`** $\rightarrow$ **`Download ZIP`**, extraia a pasta no seu computador e abra o terminal dentro da pasta `Sentinel`).*
3. Entre na pasta do projeto que acabou de ser criada:
   ```bash
   cd Sentinel
   ```

---

### Passo 2: Configurar as Variáveis de Ambiente (`.env`)

O projeto precisa de um arquivo chamado `.env` na raiz da pasta `Sentinel` com as senhas do banco de dados e os caminhos dos modelos de Inteligência Artificial.

1. Copie o arquivo de exemplo `.env.example` para criar o seu `.env`:
   * **No Windows (PowerShell):**
     ```powershell
     Copy-Item .env.example .env
     ```
   * **No Linux ou macOS:**
     ```bash
     cp .env.example .env
     ```
2. Garanta que o conteúdo do arquivo `.env` contenha todas as variáveis abaixo (você pode abri-lo no Bloco de Notas ou VS Code para conferir):

```env
APP_ENV=development
APP_VERSION=2.1.0
SECRET_KEY=1f462e72d78e1d252b3a86765c8e47e47e52bd7278604ca785fca3520f12c003
ACCESS_TOKEN_EXPIRE_MINUTES=480

# PostgreSQL 16
POSTGRES_USER=postgres
POSTGRES_PASSWORD=psg%40123
POSTGRES_DB=flowshield_db
POSTGRES_HOST=db
POSTGRES_PORT=5432

# Redis 7
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0

# Paths dos Artefatos ML
PAYSIM_MODEL_PATH=artifacts/xgboost_v1.pkl
IEEE_MODEL_PATH=artifacts/xgboost_train_transaction_v1.pkl
IEEE_FEATURES_PATH=artifacts/train_transaction_feature_names.pkl
```

---

### Passo 3: Conferir os Modelos de Inteligência Artificial (`artifacts/`)

Verifique se dentro da pasta `Sentinel/artifacts/` existem os 3 arquivos pré-treinados que o motor de fraude carrega na memória RAM ao iniciar:

* `artifacts/xgboost_v1.pkl` (modelo de transferências e pagamentos móveis — PaySim)
* `artifacts/xgboost_train_transaction_v1.pkl` (modelo de cartão e e-commerce — IEEE-CIS)
* `artifacts/train_transaction_feature_names.pkl` (mapa de colunas do modelo IEEE-CIS)

---

### Passo 4: Ligar Todos os Servidores com 1 Único Comando

Certifique-se de que o **Docker Desktop está aberto e rodando** (`Engine running`) e que o seu terminal está dentro da pasta `Sentinel`. Execute:

```bash
docker compose up -d --build
```

**O que esse comando faz?**
* `docker compose`: Lê o arquivo `docker-compose.yml` do projeto.
* `up`: Cria a rede interna e liga os 5 servidores (`db`, `redis`, `api`, `worker`, `frontend`).
* `-d`: Roda tudo em segundo plano (*detached*), deixando seu terminal livre para outros comandos.
* `--build`: Monta as imagens do backend Python e do painel React.

> **Tempo de espera:** Na **primeira vez**, esse processo leva entre **2 e 5 minutos** porque o Docker baixa as imagens base e instala as bibliotecas do Python e do React. Nas próximas vezes, levará menos de **10 segundos**.

#### Verificar se os 5 containers estão ativos
Quando o comando terminar, rode:

```bash
docker compose ps
```

Você deverá ver os 5 serviços (`flowshield-db`, `flowshield-redis`, `flowshield-api`, `flowshield-worker` e `flowshield-frontend`) com o status **`Up`** (ou `healthy`).

---

### Passo 5: Acessar o Sistema no Navegador

Abra o seu navegador (Chrome, Edge, Firefox ou Safari) e acesse:

* **Painel Operacional (Backoffice React):** [http://localhost:3000](http://localhost:3000)

#### Credenciais de Acesso Inicial (Administrador)
Na tela de login, preencha exatamente:
* **E-mail:** `admin@flowshield.io`
* **Senha:** `FlowShield@2026`

#### Outros Endereços Úteis da Plataforma
* **Documentação Interativa da API (Swagger UI):** [http://localhost:8000/docs](http://localhost:8000/docs) — permite testar todos os endpoints diretamente pelo navegador.
* **Status de Saúde do Sistema (Healthcheck):** [http://localhost:8000/health](http://localhost:8000/health) — mostra em formato JSON se o PostgreSQL, o Redis e os dois modelos XGBoost estão carregados.

---

### Passo 6: Testar o Sistema na Prática (Primeira Simulação de Fraude)

Depois de fazer login em `http://localhost:3000`, você já pode simular uma transação financeira passando pelo motor anti-fraude sem escrever nenhuma linha de código:

1. No menu lateral esquerdo, clique em **Simulador Real-Time**.
2. No topo da tela, clique no botão **PaySim (Transferência Suspeita)** (ou **IEEE-CIS (E-commerce)**) para preencher automaticamente um exemplo de transação.
   * *Nota:* O campo **X-API-Key do Gateway** já vem preenchido com a chave padrão de integração:
     `fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g`
3. Clique no botão verde **Executar Avaliação em Tempo Real**.
4. Observe o painel da direita exibir instantaneamente:
   * **Decisão Final:** `APPROVED` (aprovada), `ANALYSIS` (enviada para revisão humana) ou `REJECTED` (bloqueada por fraude).
   * **Fraud Score:** A probabilidade calculada pelo modelo XGBoost.
   * **Matriz Expected Loss:** O cálculo financeiro em reais (`R$`) comparando o prejuízo de aprovar, rejeitar ou revisar o caso.
   * **Latência:** O tempo total de resposta em milissegundos.
5. Para ver a explicação da Inteligência Artificial (**TreeSHAP**), clique em **Fila de Revisão Manual** no menu lateral e depois em **Capturar Próximo Caso**. O sistema abrirá o gráfico mostrando quais dados da transação mais aumentaram ou diminuíram o risco de fraude.

---

### Passo 7: Rodar os Testes Automatizados e o Teste de Carga (Opcional)

Se você quiser comprovar automaticamente que todas as regras de segurança, permissões RBAC, filas e exportações LGPD estão funcionando, rode a suíte de 8 testes ponta a ponta:

```bash
docker compose cp tests/test_e2e.py api:/app/test_e2e.py
docker compose exec api python -m unittest -v /app/test_e2e.py
```

Resultado esperado no final do terminal:
```text
Ran 8 tests in 4.965s
OK
```

Para simular **50 usuários enviando transações simultaneamente** durante 30 segundos (teste de estresse com Locust):

```bash
docker compose exec -e FLOWSHIELD_API_KEY="fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g" api locust -f load_test.py --headless -u 50 -r 10 -t 30s --host http://localhost:8000 --only-summary
```

---

### Passo 8: Comandos do Dia a Dia e Solução de Problemas

#### Comandos úteis de gerenciamento
| O que você quer fazer | Comando no terminal (dentro da pasta `Sentinel`) |
| :--- | :--- |
| **Desligar o sistema** (mantendo os dados salvos no banco) | `docker compose down` |
| **Ligar novamente** depois de desligar | `docker compose up -d` |
| **Ver os logs em tempo real** da API (para investigar erros) | `docker compose logs -f api` *(pressione `Ctrl + C` para sair)* |
| **Apagar tudo e recomeçar do zero** (zera banco e volumes) | `docker compose down -v` e depois `docker compose up -d --build` |

#### Solução para problemas comuns de quem está começando

1. **Erro: `Cannot connect to the Docker daemon` ou `error during connect`**
   * **Causa:** O programa **Docker Desktop** está fechado ou ainda está inicializando.
   * **Solução:** Abra o Docker Desktop, aguarde o status ficar `Engine running` e rode `docker compose up -d` novamente.

2. **Erro: `Bind for 0.0.0.0:3000 failed: port is already allocated` (ou portas `8000`, `5432`, `6379`)**
   * **Causa:** Outro programa no seu computador já está ocupando uma dessas portas (por exemplo, um PostgreSQL instalado localmente na porta `5432`).
   * **Solução:** Feche o outro serviço que usa a porta ou altere a porta externa no arquivo `docker-compose.yml` (por exemplo, trocar `"5432:5432"` para `"5433:5432"`).

3. **Erro `Failed to fetch` ao tentar fazer login em `http://localhost:3000`**
   * **Causa:** O painel visual abriu antes de o backend Python terminar de carregar os modelos XGBoost na memória RAM (nos primeiros 5 a 10 segundos após ligar).
   * **Solução:** Aguarde 10 segundos, pressione `Ctrl + F5` no navegador e tente entrar novamente.

4. **Os números do Dashboard aparecem zerados (`0`)**
   * **Causa:** O filtro de período no canto superior direito pode estar restrito a uma janela curta.
   * **Solução:** Selecione **Todo o histórico** no seletor do canto superior direito do Dashboard para visualizar todas as transações acumuladas.
