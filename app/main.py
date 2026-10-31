from fastapi import FastAPI, HTTPException
from contextlib import asynccontextmanager
from typing import Dict, Any

# Importando os novos schemas e o serviço de ML
from app.schemas.transaction import PaysimRequest, IeeeRequest, DecisionResponse
from app.services import ml_service

# 1. O Lifespan Event: Gerencia a memória RAM na inicialização e desligamento
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Iniciando FlowShield: Carregando motores XGBoost na memória...")
    ml_service.load_models()
    
    if ml_service.modelo_paysim is None or ml_service.modelo_ieee is None:
        print("⚠️ ALERTA: Falha ao carregar um dos motores preditivos.")
    else:
        print("✅ Motores Sentinel (PaySim e IEEE-CIS) prontos para inferência.")
        
    yield  # A API fica rodando e recebendo requisições neste ponto
    
    print("Desligando FlowShield: Limpando memória RAM...")
    ml_service.limpar_modelos()

# 2. Inicialização da API com o Lifespan acoplado
app = FastAPI(
    title="FlowShield Anti-Fraud API",
    description="Motor de inferência de Roteamento Dinâmico para detecção de fraudes financeiras.",
    version="2.0.0",
    lifespan=lifespan
)

# 3. O Endpoint Único com Model Routing
@app.post("/v1/decide", response_model=DecisionResponse)
async def decide_transaction(payload: Dict[str, Any]):
    """
    Recebe um payload genérico, inspeciona a assinatura (chaves) e roteia 
    para o motor especialista (PaySim ou IEEE-CIS).
    """
    # Verifica a integridade dos motores
    if ml_service.modelo_paysim is None or ml_service.modelo_ieee is None:
        raise HTTPException(status_code=503, detail="Motores de Machine Learning indisponíveis no momento.")
    
    try:
        # Rota 1: PaySim (Transferências / Pix)
        # Se a requisição tem a chave 'type' ou 'oldbalanceOrg', sabemos que é uma transferência bancária
        if "type" in payload or "oldbalanceOrg" in payload:
            # O Pydantic valida se os campos obrigatórios estão presentes e corretos
            dados_validados = PaysimRequest(**payload)
            return ml_service.process_paysim_transaction(dados_validados)
            
        # Rota 2: IEEE-CIS (E-commerce / Cartão)
        # Se a requisição possui as variáveis V ou C do e-commerce, roteamos para o IEEE
        elif "V258" in payload or "V156" in payload or "C1" in payload:
            # O Pydantic valida os dados do cartão
            dados_validados = IeeeRequest(**payload)
            return ml_service.process_ieee_transaction(dados_validados)
            
        else:
            # Se mandarem um JSON que não bate com nenhum dos domínios conhecidos
            raise HTTPException(
                status_code=400, 
                detail="Assinatura de transação desconhecida. Roteamento falhou."
            )
            
    except ValueError as e:
        # Captura erros do Pydantic (ex: mandaram texto onde era para ser número, ou faltou um campo obrigatório no PaySim)
        raise HTTPException(status_code=422, detail=f"Erro de validação de dados: {str(e)}")
    except Exception as e:
        # Captura erros inesperados durante o processamento
        raise HTTPException(status_code=500, detail=f"Erro interno de processamento: {str(e)}")