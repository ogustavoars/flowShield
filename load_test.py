import os
import random
from locust import HttpUser, task, between

# --- 1. Padrão Factory: Funções de Geração de Payload ---

def generate_paysim_payload():
    """Gera dados simulando uma transferência bancária (Pix)"""
    return {
        "step": random.randint(1, 744),
        "type": random.choice(["TRANSFER", "CASH_OUT", "PAYMENT", "DEBIT"]),
        "amount": round(random.uniform(10.0, 100000.0), 2),
        "oldbalanceOrg": round(random.uniform(100000.0, 500000.0), 2),
        "newbalanceOrig": 0.0,
        "oldbalanceDest": round(random.uniform(0.0, 1000.0), 2),
        "newbalanceDest": round(random.uniform(1000.0, 100000.0), 2)
    }

def generate_ieee_payload():
    """Gera dados simulando o ruído de cartão de crédito (E-commerce)"""
    ieee_features = [
        'V258', 'V156', 'V70', 'V91', 'V130', 'C14', 'V294', 'C12', 'V172', 'V281', 
        'C1', 'V72', 'V308', 'V149', 'V283', 'V219', 'V147', 'V201', 'C13', 'V64'
    ]
    
    payload = {}
    for feature in ieee_features:
        # Simula ruído: 10% de chance do dado faltar (vir nulo/NaN), igual no mundo real
        if random.random() < 0.10:
            payload[feature] = None
        else:
            payload[feature] = round(random.uniform(0.0, 500.0), 4)
            
    return payload

# --- 2. O Utilizador Virtual (O Robô) ---

class FlowShieldLoadTester(HttpUser):
    wait_time = between(0.1, 0.5)

    def on_start(self):
        """ Executado quando um utilizador virtual 'nasce' """
        # Lê a variável de ambiente. Se não existir, o padrão será o modelo de transferências
        self.alvo_teste = os.getenv("TARGET_MODEL", "Paysim")
        print(f"Iniciando simulação de utilizador FlowShield (Alvo: {self.alvo_teste})...")

    @task
    def predict_fraud(self):
        # Roteamento dinâmico na origem do ataque
        if self.alvo_teste == "train_transaction":
            payload = generate_ieee_payload()
            nome_display = "POST /v1/decide [IEEE-CIS]"
        else:
            payload = generate_paysim_payload()
            nome_display = "POST /v1/decide [PaySim]"
        
        # Disparo único. A API recebe, inspeciona e processa.
        self.client.post("/v1/decide", json=payload, name=nome_display)